import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { getAchievements, checkAchievements } from "../controllers/achievementController.js";

const router = Router();

router.get("/", authMiddleware, getAchievements);
router.post("/check", authMiddleware, checkAchievements);

export default router;