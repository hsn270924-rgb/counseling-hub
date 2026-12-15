import express from "express";
import multer from "multer";
import protect from "../middleware/authMiddleware.js";
import { getMessages, sendMessage, deleteMessage } from "../controllers/messageController.js";

const router = express.Router();

// multer handles parsing multipart/form-data (i.e. file uploads).
// memoryStorage keeps the file as a Buffer in RAM (req.file.buffer) instead
// of writing it to disk, since we immediately forward it to Cloudinary.
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB cap
});

router.use(protect);

router.get("/:conversationId", getMessages);
// "attachment" here must match the field name the frontend uses in FormData
router.post("/:conversationId", upload.single("attachment"), sendMessage);
router.delete("/:messageId", deleteMessage);

export default router;
