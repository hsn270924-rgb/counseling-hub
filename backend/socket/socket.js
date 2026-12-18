import jwt from "jsonwebtoken";
import User from "../models/User.js";

// Design note (explained more in the chat reply): the REST API does the
// actual work (saving messages, requests, etc). Socket.io's only job here
// is to (1) know which userId is connected to which socket connection, and
// (2) push real-time events to that user. This keeps business logic in one
// place (controllers) instead of duplicated between REST and sockets.

// Maps a userId -> the set of their live socket ids (one per open tab or
// device). Lives in memory, so it resets if the server restarts - that's
// fine, clients just reconnect.
const userSocketMap = {};

// Returns an array of socket ids (usable directly with io.to(...)), or
// undefined when the user is offline so existing `if (id)` checks still work.
export const getReceiverSocketId = (userId) => {
  const sockets = userSocketMap[userId];
  return sockets && sockets.size ? [...sockets] : undefined;
};

export const initSocket = (io) => {
  // This middleware runs once per new socket connection, BEFORE
  // "connection" fires - it's how we authenticate the socket using the
  // same JWT the user already got from logging in.
  console.log("Socket initialized");

  io.engine.on("connection_error", (err) => {
    console.error("Socket engine connection error:", err.message);
    console.error("Error code:", err.code);
    console.error("Error context:", err.context);
  });



  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("No token provided"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (!user) return next(new Error("User not found"));

      socket.user = user; // attach the user to this socket for later use
      next();
    } catch (err) {
      next(new Error("Authentication failed"));
    }
  });

  io.on("connection", (socket) => {
    const userId = socket.user._id.toString();
    (userSocketMap[userId] ||= new Set()).add(socket.id);
    console.log(`User connected: ${socket.user.username} (${socket.id})`);

    // Let everyone know this user just came online, and mark it in the DB
    User.findByIdAndUpdate(userId, { isOnline: true }).catch(() => {});
    io.emit("user_online", { userId });

    // --- Typing indicator ---
    // Frontend emits this while the user is typing in a chat window.
    socket.on("typing", ({ toUserId, conversationId }) => {
      const receiverSocketId = getReceiverSocketId(toUserId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("typing", {
          fromUserId: userId,
          conversationId,
        });
      }
    });

    socket.on("stop_typing", ({ toUserId, conversationId }) => {
      const receiverSocketId = getReceiverSocketId(toUserId);
      if (receiverSocketId) {
        io.to(receiverSocketId).emit("stop_typing", {
          fromUserId: userId,
          conversationId,
        });
      }
    });

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.user.username}`);
      userSocketMap[userId]?.delete(socket.id);
      // Only go offline once their last tab/device has disconnected
      if (userSocketMap[userId]?.size) return;
      delete userSocketMap[userId];
      User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastSeen: new Date(),
      }).catch(() => {});
      io.emit("user_offline", { userId });
    });
  });
};
