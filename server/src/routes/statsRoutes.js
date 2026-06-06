import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { getToday, getStreak, getWeekly, getOverview } from "../controllers/statsController.js";

const router = Router();

router.get("/today", authMiddleware, getToday);
router.get("/streak", authMiddleware, getStreak);
router.get("/weekly", authMiddleware, getWeekly);
router.get("/overview", authMiddleware, getOverview);

export default router;
