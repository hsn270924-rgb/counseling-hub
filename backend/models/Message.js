import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    text: {
      type: String,
      default: "",
    },
    // Attachments are uploaded to Cloudinary first; we only store the
    // resulting URL + metadata here, not the actual file bytes.
    attachment: {
      url: { type: String, default: null },
      publicId: { type: String, default: null }, // needed to delete from Cloudinary later
      resourceType: { type: String, default: null }, // "image", "video", "raw" (pdf/docs), etc.
      originalName: { type: String, default: null },
    },
    // "Soft delete": instead of removing the document from the DB, we flag
    // it. This lets us keep showing "This message was deleted" in the UI
    // for both users, which a hard delete couldn't do easily.
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

const Message = mongoose.model("Message", messageSchema);

export default Message;
