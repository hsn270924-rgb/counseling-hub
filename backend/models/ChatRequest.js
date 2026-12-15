import mongoose from "mongoose";

// This models the "add friend / start chat" request flow:
// User A sends a request to User B. B can accept or reject it.
// Only after "accepted" do we create a Conversation for them.
const chatRequestSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId, // reference to a User document
      ref: "User",
      required: true,
    },
    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

// Prevent the same user sending duplicate pending requests to the same person.
chatRequestSchema.index({ sender: 1, receiver: 1 }, { unique: true });

const ChatRequest = mongoose.model("ChatRequest", chatRequestSchema);

export default ChatRequest;
