import { Request, Response } from "express";
import mongoose from "mongoose";
import Slot from "../models/slot.model";
import Booking from "../models/Booking.model";

interface AuthRequest extends Request {
  user?: {
    id: string;
  };
}

export const listSlots = async (_req: Request, res: Response) => {
  try {
    const slots = await Slot.find({}).sort({ date: 1, startTime: 1 });
    return res.status(200).json({ success: true, slots });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch slots", error });
  }
};

export const bookSlot = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const slotId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(slotId)) {
      return res.status(400).json({ success: false, message: "Invalid slot id" });
    }

    const activeBookingsCount = await Booking.countDocuments({ user: userId, status: "ACTIVE" });
    if (activeBookingsCount >= 2) {
      return res.status(409).json({ success: false, message: "You can hold at most 2 active bookings" });
    }

    const slot = await Slot.findById(slotId);
    if (!slot) {
      return res.status(404).json({ success: false, message: "Slot not found" });
    }

    if (slot.availableSeats <= 0 || slot.status === "FULL") {
      return res.status(409).json({ success: false, message: "Slot is already full" });
    }

    const booking = await Booking.findOneAndUpdate(
      { user: userId, slot: slotId, status: "ACTIVE" },
      { $setOnInsert: { user: userId, slot: slotId, status: "ACTIVE" } },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    const updatedSlot = await Slot.findOneAndUpdate(
      {
        _id: slotId,
        availableSeats: { $gt: 0 },
      },
      {
        $inc: { availableSeats: -1 },
        $set: { status: "$set" },
      },
      { new: true }
    );

    if (!updatedSlot) {
      await Booking.deleteOne({ _id: booking._id });
      return res.status(409).json({ success: false, message: "Booking could not be completed" });
    }

    if (updatedSlot.availableSeats === 0) {
      await Slot.findByIdAndUpdate(slotId, { status: "FULL" });
    }

    return res.status(201).json({
      success: true,
      message: "Slot booked successfully",
      booking,
      slot: updatedSlot,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to book slot", error });
  }
};

export const getMyBookings = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const bookings = await Booking.find({ user: userId, status: "ACTIVE" })
      .populate({ path: "slot", model: Slot })
      .sort({ createdAt: -1 });

    return res.status(200).json({ success: true, bookings });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch bookings", error });
  }
};

export const cancelBooking = async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user?.id;
    if (!userId) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const bookingId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      return res.status(400).json({ success: false, message: "Invalid booking id" });
    }

    const booking = await Booking.findById(bookingId);
    if (!booking) {
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    if (booking.user.toString() !== userId) {
      return res.status(403).json({ success: false, message: "You are not allowed to cancel this booking" });
    }

    if (booking.status === "CANCELLED") {
      return res.status(409).json({ success: false, message: "Booking already cancelled" });
    }

    const slot = await Slot.findById(booking.slot);
    if (!slot) {
      return res.status(404).json({ success: false, message: "Associated slot not found" });
    }

    booking.status = "CANCELLED";
    await booking.save();

    await Slot.findByIdAndUpdate(
      booking.slot,
      {
        $inc: { availableSeats: 1 },
        $set: { status: "AVAILABLE" },
      },
      { new: true }
    );

    return res.status(200).json({ success: true, message: "Booking cancelled successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to cancel booking", error });
  }
};
