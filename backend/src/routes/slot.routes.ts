import { Router } from "express";
import { protect } from "../middleware/auth.middleware";
import {
  createSlot,
  getAllSlots,
  getSlotById,
  updateSlot,
  deleteSlot,
} from "../controllers/slot.controller";
import { bookSlot, cancelBooking, getMyBookings } from "../controllers/booking.controller";

const router = Router();

router.post("/", createSlot);
router.get("/", getAllSlots);
router.get("/me/bookings", protect, getMyBookings);
router.post("/:id/book", protect, bookSlot);
router.get("/:id", getSlotById);
router.put("/:id", updateSlot);
router.delete("/:id", deleteSlot);
router.delete("/bookings/:id", protect, cancelBooking);

export default router;