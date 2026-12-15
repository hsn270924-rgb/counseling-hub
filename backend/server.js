import express from "express";
import http from "http";
import { Server } from "socket.io";
import cors from "cors";
import dotenv from "dotenv";

import connectDB from "./config/db.js";
import authRoutes from "./routes/authRoutes.js";
import requestRoutes from "./routes/requestRoutes.js";
import messageRoutes from "./routes/messageRoutes.js";
import roleRoutes from "./routes/roleRoutes.js";
import moodRoutes from "./routes/moodRoutes.js";
import moodLogRoutes from "./routes/moodLogRoutes.js";
import notificationRoutes from "./routes/notificationRoutes.js";
import { initSocket, getReceiverSocketId } from "./socket/socket.js";
import { initializeEmailService } from "./services/emailService.js";  // Import the email service

dotenv.config();
connectDB();

const app = express();
await initializeEmailService();

// Built-in middleware to parse incoming JSON request bodies into req.body
app.use(express.json());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));

// Mount our route groups. Everything under /api/auth goes to authRoutes, etc.
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/requests", requestRoutes);
app.use("/api/v1/messages", messageRoutes);
app.use("/api/v1/roles", roleRoutes);
app.use("/api/v1/moods", moodRoutes);
app.use("/api/v1/mood-logs", moodLogRoutes);
app.use("/api/v1/notifications", notificationRoutes);

// A plain http server is needed (instead of app.listen directly) because
// Socket.io needs to attach itself to the same underlying server as Express.
const server = http.createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL, credentials: true },
});

initSocket(io);
io.on("connection", (socket) => {
  console.log("Socket connected:", socket.id);

  socket.on("disconnect", (reason) => {
    console.log("Socket disconnected:", reason);
  });
});

// Make io (and the userId->socket lookup) available inside controllers via
// req.app.get(...) without importing socket.js everywhere.
app.set("io", io);
app.set("getReceiverSocketId", getReceiverSocketId);

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));
