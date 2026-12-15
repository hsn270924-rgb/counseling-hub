import express from "express";
import { register, login, getMe, searchUsers, listCounselors, listUsers, updateUserStatus, refreshAccessToken, forgotPassword, resetPassword } from "../controllers/authController.js";
import protect from "../middleware/authMiddleware.js";

const router = express.Router();

// Public routes - anyone can hit these without a token
router.post("/register", register);
router.post("/login", login);

// Protected routes - "protect" middleware runs first and blocks the
// request if there's no valid token
router.get("/me", protect, getMe);
router.get("/search", protect, searchUsers);
router.get("/counselors", protect, listCounselors);
router.get("/admin/listUsers", protect, listUsers);
router.patch("/admin/users/:id/status",
    protect,
    updateUserStatus
  );

router.post("/refresh-token", refreshAccessToken);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password", resetPassword);

export default router;
