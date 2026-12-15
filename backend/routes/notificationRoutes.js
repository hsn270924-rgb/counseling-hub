import express from "express";
import protect from "../middleware/authMiddleware.js";
import authorize from "../middleware/authorize.js";
import {
    getNotifications,
    getUnreadNotificationCount,
    markAllAsRead,
    markAsRead
} from "../controllers/notificationController.js";

const router = express.Router();

router.use(protect);

router.get("/list-notifications", protect, getNotifications);
router.get("/unread-counts", protect, getUnreadNotificationCount); //counts the unread notifications
router.patch("/:id/read", protect, markAsRead);
router.patch("/read-all", protect, markAllAsRead);

export default router;