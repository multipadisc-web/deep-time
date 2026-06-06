import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { finishStudy, getStudyHistory } from "../controllers/studyController.js";

const router = Router();

router.post("/finish", authMiddleware, finishStudy);
router.get("/history", authMiddleware, getStudyHistory);

export default router;
