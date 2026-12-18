import Message from "../models/Message.js";
import Conversation from "../models/Conversation.js";
import { uploadBufferToCloudinary } from "../utils/cloudinary.js";
import { createNotification } from "../services/notificationService.js";

// Small helper: given a conversation, find "the other person" relative
// to the currently logged-in user - that's who we notify over sockets.
const getOtherParticipant = (conversation, myId) =>
  conversation.participants.find((p) => p.toString() !== myId.toString());

// GET /api/messages/:conversationId
export const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });

    // Security check: only participants of this conversation can read it
    const isParticipant = conversation.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isParticipant) return res.status(403).json({ message: "Not authorized" });

    const messages = await Message.find({ conversation: conversationId })
      .populate("sender", "username avatar")
      .sort({ createdAt: 1 }); // oldest first, like a normal chat log

    res.json(messages);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/messages/:conversationId
// body: { text }  AND/OR a multipart file field named "attachment"
export const sendMessage = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { text } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) return res.status(404).json({ message: "Conversation not found" });

    const isParticipant = conversation.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isParticipant) return res.status(403).json({ message: "Not authorized" });

    if (!text && !req.file) {
      return res.status(400).json({ message: "Message needs text or an attachment" });
    }

    let attachment = { url: null, publicId: null, resourceType: null, originalName: null };

    // req.file is populated by multer (see routes/messageRoutes.js) when the
    // request includes a file. If present, push it up to Cloudinary.
    if (req.file) {
      const result = await uploadBufferToCloudinary(req.file.buffer);
      attachment = {
        url: result.secure_url,
        publicId: result.public_id,
        resourceType: result.resource_type,
        originalName: req.file.originalname,
      };
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      text: text || "",
      attachment,
    });

    conversation.lastMessage = message._id;
    await conversation.save();

    const populated = await message.populate("sender", "username avatar");

    // Real-time push to the other participant
    const io = req.app.get("io");
    const otherUserId = getOtherParticipant(conversation, req.user._id);
    const receiverSocketId = req.app.get("getReceiverSocketId")(otherUserId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("new_message", populated);
    }

    // Notify the receiver (bell icon). A failure here must not fail the send.
    if (otherUserId) {
      try {
        const preview = text
          ? text.length > 80 ? `${text.slice(0, 80)}...` : text
          : "Sent an attachment";
        const notification = await createNotification({
          recipient: otherUserId,
          sender: req.user._id,
          type: "message",
          title: `New message from ${req.user.username}`,
          message: preview,
          data: { conversation_id: conversationId, message_id: message._id },
        });
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("new_notification", notification);
        }
      } catch (notifyError) {
        console.error("Failed to create message notification:", notifyError);
      }
    }

    res.status(201).json(populated);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// DELETE /api/messages/:messageId
// This is a SOFT delete: we flag the message instead of removing it,
// so the other user's UI can render "This message was deleted".
export const deleteMessage = async (req, res) => {
  try {
    const { messageId } = req.params;

    const message = await Message.findById(messageId);
    if (!message) return res.status(404).json({ message: "Message not found" });

    if (message.sender.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "You can only delete your own messages" });
    }

    message.isDeleted = true;
    message.text = "";
    message.attachment = { url: null, publicId: null, resourceType: null, originalName: null };
    await message.save();

    const conversation = await Conversation.findById(message.conversation);
    const io = req.app.get("io");
    const otherUserId = getOtherParticipant(conversation, req.user._id);
    const receiverSocketId = req.app.get("getReceiverSocketId")(otherUserId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("message_deleted", { messageId: message._id });
    }

    res.json({ messageId: message._id });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
