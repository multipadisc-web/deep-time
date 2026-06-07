import { Router } from "express";
import authMiddleware from "../middleware/authMiddleware.js";
import { ssePresence } from "../controllers/presenceController.js";

const router = Router();

// SSE doesn't work well with standard auth middleware (needs raw res),
// but we still accept a token via query param and optionally verify
router.get("/", authMiddleware, ssePresence);

export default router;