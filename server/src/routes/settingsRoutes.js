import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { getDailyGoal, setDailyGoal } from "../controllers/settingsController.js";

const router = Router();

router.get("/daily-goal", authMiddleware, getDailyGoal);
router.put("/daily-goal", authMiddleware, setDailyGoal);

export default router;
