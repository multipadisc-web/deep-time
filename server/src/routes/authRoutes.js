import { Router } from "express";
import { getCurrentUser, login } from "../controllers/authController.js";
import authMiddleware from "../middleware/authMiddleware.js";

const router = Router();

router.post("/login", login);
router.get("/me", authMiddleware, getCurrentUser);

export default router;
