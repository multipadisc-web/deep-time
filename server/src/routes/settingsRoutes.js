import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import {
  getDailyGoal, setDailyGoal,
  getPreferences, setPreferences,
  getSubjects, createSubject, updateSubject, deleteSubject
} from "../controllers/settingsController.js";

const router = Router();

router.get("/daily-goal", authMiddleware, getDailyGoal);
router.put("/daily-goal", authMiddleware, setDailyGoal);
router.get("/preferences", authMiddleware, getPreferences);
router.put("/preferences", authMiddleware, setPreferences);
router.get("/subjects", authMiddleware, getSubjects);
router.post("/subjects", authMiddleware, createSubject);
router.put("/subjects/:id", authMiddleware, updateSubject);
router.delete("/subjects/:id", authMiddleware, deleteSubject);

export default router;
