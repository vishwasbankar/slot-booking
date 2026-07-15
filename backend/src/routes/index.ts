import { Router } from "express";
import authRoutes from "./auth.routes";
import slotRoutes from "./slot.routes";

const router = Router();

router.get("/health", (_req, res) => {
  res.status(200).json({ success: true, message: "API is healthy" });
});

router.use("/auth", authRoutes);
router.use("/slots", slotRoutes);

export default router;