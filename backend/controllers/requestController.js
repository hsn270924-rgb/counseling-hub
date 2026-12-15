import ChatRequest from "../models/ChatRequest.js";
import Conversation from "../models/Conversation.js";
import User from "../models/User.js";
import { createNotification } from "../services/notificationService.js";
import { getRoleName } from "../utils/roles.js";
import mongoose from "mongoose";

// POST /api/requests/:receiverId
// Sends a chat request from the logged-in user to another user.
export const sendRequest = async (req, res) => {
  const session = await mongoose.startSession();
  try {
    session.startTransaction();

    const senderId = req.user._id;
    const { receiverId } = req.params;

    if (senderId.toString() === receiverId) {
      return res.status(400).json({ message: "You can't message yourself" });
    }

    const receiver = await User.findById(receiverId).populate("role_id", "name");
    if (!receiver) return res.status(404).json({ message: "User not found" });

    const senderRole = getRoleName(req.user);
    const receiverRole = getRoleName(receiver);
    const validPair =
      (senderRole === "user" && receiverRole === "counselor") ||
      (senderRole === "counselor" && receiverRole === "user");
    if (!validPair) {
      return res.status(400).json({
        message: "Counseling connections are only between users and counselors",
      });
    }

    // Avoid duplicate requests in either direction
    const existing = await ChatRequest.findOne({
      $or: [
        { sender: senderId, receiver: receiverId },
        { sender: receiverId, receiver: senderId },
      ],
    });
    if (existing) {
      if (existing.status === "rejected") {
        existing.status = "pending";
        existing.sender = senderId;
        existing.receiver = receiverId;
        await existing.save();
        const populated = await existing.populate("sender", "username avatar");
        const io = req.app.get("io");
        const receiverSocketId = req.app.get("getReceiverSocketId")(receiverId);
        if (receiverSocketId) {
          io.to(receiverSocketId).emit("new_request", populated);
        }

        await createNotification({
          recipient: receiverId,
          sender: req.user._id,
          type: "request",
          title: "New Request",
          message: `You have a follow request from ${req.user.username}.`,
          data: {
            request_id: existing._id,
          },
        },
        {session}
      );
      await session.commitTransaction();
        return res.status(201).json(populated);
      }
      return res
        .status(400)
        .json({ message: `Request already ${existing.status}` });
    }

    const request = await ChatRequest.create({
      sender: senderId,
      receiver: receiverId,
    },
    {session}
  );
    const populated = await request.populate("sender", "username avatar");

    // Push a real-time notification to the receiver IF they're online.
    // req.io / getReceiverSocketId are attached in server.js - see socket/socket.js
    const io = req.app.get("io");
    const receiverSocketId = req.app.get("getReceiverSocketId")(receiverId);
    if (receiverSocketId) {
      io.to(receiverSocketId).emit("new_request", populated);
    }

    await createNotification({
      recipient: receiverId,
      sender: req.user._id,
      type: "request",
      title: "New Request",
      message: `You have a follow request from ${req.user.username}.`,
      data: {
        request_id: request._id,
      },
    },
    {session}
  );
    await session.commitTransaction();
    res.status(201).json(populated);
  } catch (error) {
    await session.abortTransaction();
    res.status(500).json({ message: error.message });
  } finally {
    await session.endSession();
  }
};

// PATCH /api/requests/:requestId  body: { action: "accept" | "reject" }
export const respondToRequest = async (req, res) => {
  try {
    const { requestId } = req.params;
    const { action } = req.body; // "accept" or "reject"

    const request = await ChatRequest.findById(requestId);
    if (!request) return res.status(404).json({ message: "Request not found" });

    if (request.receiver.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: "Not your request to respond to" });
    }

    request.status = action === "accept" ? "accepted" : "rejected";
    await request.save();

    let conversation = null;
    if (request.status === "accepted") {
      // Create the conversation now that both users have agreed to chat
      conversation = await Conversation.create({
        participants: [request.sender, request.receiver],
      });
    }

    const io = req.app.get("io");
    const senderSocketId = req.app.get("getReceiverSocketId")(request.sender);
    if (senderSocketId) {
      io.to(senderSocketId).emit("request_responded", {
        request,
        conversation,
      });
    }

    res.json({ request, conversation });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/requests/incoming - pending requests sent TO me
export const getIncomingRequests = async (req, res) => {
  try {
    const requests = await ChatRequest.find({
      receiver: req.user._id,
      status: "pending",
    }).populate("sender", "username avatar isOnline");
    res.json(requests);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/requests/contacts - my accepted conversations (i.e. my chat list)
export const getContacts = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate("participants", "username avatar isOnline lastSeen")
      .populate({
        path: "lastMessage",
        select: "text attachment isDeleted sender createdAt",
      })
      .sort({ updatedAt: -1 });

    res.json(conversations);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const removeConnection = async (req, res) => {
  try {
    const userId = req.query.user_id;
    if(!userId){
      return res.status(400).json({message: "Pls provide correct user id"});
    }
  } catch (error) {
    
  }
}