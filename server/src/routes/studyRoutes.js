import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { finishStudy, getStudyHistory, exportStudyHistory } from "../controllers/studyController.js";

const router = Router();

router.post("/finish", authMiddleware, finishStudy);
router.get("/history", authMiddleware, getStudyHistory);
router.get("/export", authMiddleware, exportStudyHistory);

export default router;
