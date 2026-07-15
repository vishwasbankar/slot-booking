import { Request, Response } from "express";
import mongoose from "mongoose";
import Slot from "../models/slot.model";

export const createSlot = async (req: Request, res: Response) => {
  try {
    const { date, startTime, endTime, capacity } = req.body;

    if (!date || !startTime || !endTime || capacity === undefined) {
      return res.status(400).json({ success: false, message: "date, startTime, endTime, and capacity are required" });
    }

    const slot = await Slot.create({
      date,
      startTime,
      endTime,
      capacity: Number(capacity),
      availableSeats: Number(capacity),
      status: "AVAILABLE",
    });

    return res.status(201).json({ success: true, message: "Slot created successfully", slot });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to create slot", error });
  }
};

export const getAllSlots = async (_req: Request, res: Response) => {
  try {
    const slots = await Slot.find({}).sort({ date: 1, startTime: 1 });
    return res.status(200).json({ success: true, count: slots.length, slots });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch slots", error });
  }
};

export const getSlotById = async (req: Request, res: Response) => {
  try {
    const slotId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!mongoose.Types.ObjectId.isValid(slotId)) {
      return res.status(400).json({ success: false, message: "Invalid slot id" });
    }

    const slot = await Slot.findById(slotId);
    if (!slot) {
      return res.status(404).json({ success: false, message: "Slot not found" });
    }

    return res.status(200).json({ success: true, slot });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to fetch slot", error });
  }
};

export const updateSlot = async (req: Request, res: Response) => {
  try {
    const slot = await Slot.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!slot) {
      return res.status(404).json({ success: false, message: "Slot not found" });
    }

    return res.status(200).json({ success: true, message: "Slot updated successfully", slot });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to update slot", error });
  }
};

export const deleteSlot = async (req: Request, res: Response) => {
  try {
    const slot = await Slot.findByIdAndDelete(req.params.id);
    if (!slot) {
      return res.status(404).json({ success: false, message: "Slot not found" });
    }

    return res.status(200).json({ success: true, message: "Slot deleted successfully" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Failed to delete slot", error });
  }
};
