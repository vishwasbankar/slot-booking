import mongoose, { Document, Schema } from "mongoose";

export interface ISlot extends Document {
  date: string;
  startTime: string;
  endTime: string;
  capacity: number;
  availableSeats: number;
  status: "AVAILABLE" | "FULL";
}

const slotSchema = new Schema<ISlot>(
  {
    date: {
      type: String,
      required: true,
    },

    startTime: {
      type: String,
      required: true,
    },

    endTime: {
      type: String,
      required: true,
    },

    capacity: {
      type: Number,
      required: true,
    },

    availableSeats: {
      type: Number,
      required: true,
    },

    status: {
      type: String,
      enum: ["AVAILABLE", "FULL"],
      default: "AVAILABLE",
    },
  },
  {
    timestamps: true,
  }
);

const Slot = mongoose.model<ISlot>("Slot", slotSchema);

export default Slot;