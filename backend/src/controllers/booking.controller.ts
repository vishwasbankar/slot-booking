import { Request, Response } from "express";
import mongoose from "mongoose";
import Slot from "../models/slot.model";
import Booking from "../models/Booking.model";
import User from "../models/User.model";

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
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const userId = req.user?.id;
    if (!userId) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const slotId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(slotId)) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(400).json({ success: false, message: "Invalid slot id" });
    }

    const existingUser = await User.findById(userId).session(session);
    if (!existingUser) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(404).json({ success: false, message: "User not found" });
    }

    const existingBooking = await Booking.findOne({ user: userId, slot: slotId, status: "ACTIVE" }).session(session);
    if (existingBooking) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(409).json({ success: false, message: "You already booked this slot" });
    }

    const updatedUser = await User.findOneAndUpdate(
      {
        _id: userId,
        activeBookingCount: { $lt: 2 },
      },
      {
        $inc: { activeBookingCount: 1 },
      },
      {
        new: true,
        session,
      }
    );

    if (!updatedUser) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(409).json({ success: false, message: "You can hold at most 2 active bookings" });
    }

    const slot = await Slot.findById(slotId).session(session);
    if (!slot) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(404).json({ success: false, message: "Slot not found" });
    }

    if (slot.availableSeats <= 0 || slot.status === "FULL") {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(409).json({ success: false, message: "Slot is already full" });
    }

    const nextAvailableSeats = slot.availableSeats - 1;
    const updatedSlot = await Slot.findOneAndUpdate(
      {
        _id: slotId,
        availableSeats: { $gt: 0 },
      },
      {
        $inc: { availableSeats: -1 },
        $set: { status: nextAvailableSeats > 0 ? "AVAILABLE" : "FULL" },
      },
      {
        new: true,
        session,
      }
    );

    if (!updatedSlot) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(409).json({ success: false, message: "Booking could not be completed" });
    }

    const booking = await Booking.create(
      [
        {
          user: userId,
          slot: slotId,
          status: "ACTIVE",
        },
      ],
      { session }
    );

    await session.commitTransaction();
    return res.status(201).json({
      success: true,
      message: "Slot booked successfully",
      booking: booking[0],
      slot: updatedSlot,
    });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    return res.status(500).json({ success: false, message: "Failed to book slot", error });
  } finally {
    session.endSession();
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
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const userId = req.user?.id;
    if (!userId) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const bookingId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(bookingId)) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(400).json({ success: false, message: "Invalid booking id" });
    }

    const booking = await Booking.findById(bookingId).session(session);
    if (!booking) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(404).json({ success: false, message: "Booking not found" });
    }

    if (booking.user.toString() !== userId) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(403).json({ success: false, message: "You are not allowed to cancel this booking" });
    }

    if (booking.status === "CANCELLED") {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(409).json({ success: false, message: "Booking already cancelled" });
    }

    const slot = await Slot.findById(booking.slot).session(session);
    if (!slot) {
      if (session.inTransaction()) {
        await session.abortTransaction();
      }
      return res.status(404).json({ success: false, message: "Associated slot not found" });
    }

    booking.status = "CANCELLED";
    await booking.save({ session });

    const nextAvailableSeats = slot.availableSeats + 1;
    await Slot.findByIdAndUpdate(
      booking.slot,
      {
        $inc: { availableSeats: 1 },
        $set: { status: nextAvailableSeats > 0 ? "AVAILABLE" : "FULL" },
      },
      { new: true, session }
    );

    await User.findByIdAndUpdate(
      userId,
      {
        $inc: { activeBookingCount: -1 },
      },
      { new: true, session }
    );

    await session.commitTransaction();
    return res.status(200).json({ success: true, message: "Booking cancelled successfully" });
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    return res.status(500).json({ success: false, message: "Failed to cancel booking", error });
  } finally {
    session.endSession();
  }
};
