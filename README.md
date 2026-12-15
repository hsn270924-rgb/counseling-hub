# Counseling Hub

**Counseling Hub** is a full-stack MERN real-time 1-to-1 messaging application built with React, Vite, Tailwind CSS, Express, MongoDB, and Socket.io. Users can register, send and accept chat requests, exchange text messages and Cloudinary-hosted file attachments, and soft-delete messages with instant live updates via WebSockets.

## Stack
- **M**ongoDB (Mongoose) - database
- **E**xpress - REST API
- **R**eact (Vite + Tailwind) - frontend
- **N**ode.js - runtime
- **Socket.io** - real-time push (new messages, requests, typing, presence)
- **Cloudinary** - stores uploaded attachments

## Architecture, in one paragraph
The REST API does all the actual work: registering users, creating chat
requests, saving messages, soft-deleting messages. Socket.io's only job is
to notify the OTHER connected user the moment something happens, so their
screen updates without refreshing. This keeps all your business logic in
one place (the controllers) instead of split between two systems.

## Setup

### 1. Clone the repository

git clone https://github.com/hsn270924-rgb/counseling-hub.git
cd counseling-hub

### 2. Backend
```bash
cd backend
npm install
cp .env.example .env   # then fill in your MongoDB URI, JWT secret, Cloudinary keys
npm run dev
```
Needs a running MongoDB (local `mongod`, or a free MongoDB Atlas cluster —
just paste its connection string into `MONGO_URI`).

Needs a free Cloudinary account (cloudinary.com) — the dashboard shows your
Cloud Name, API Key, and API Secret to paste into `.env`.

### 3. Frontend
```bash
cd frontend
npm install
npm run dev
```
Opens on http://localhost:5173, talking to the backend on http://localhost:5000.

## How the pieces fit together

- **Register/Login** (`authController.js`) — password is hashed with bcrypt,
  a JWT is returned and stored in `localStorage` on the frontend. Every
  future request attaches it as `Authorization: Bearer <token>`
  (`api/axios.js` interceptor), and `authMiddleware.js` verifies it.
- **Chat requests** (`ChatRequest` model + `requestController.js`) — sending
  a request creates a `pending` document. Accepting it flips the status and
  creates a `Conversation` linking the two users.
- **Messages** (`Message` model + `messageController.js`) — text and/or a
  file. Files go through `multer` (parses the upload) →
  `utils/cloudinary.js` (pushes it to Cloudinary) → we save just the
  resulting URL in Mongo.
- **Delete = soft delete** — `isDeleted: true` is set on the document
  instead of removing it. The frontend (`MessageBubble.jsx`) checks that
  flag and renders "Message deleted" instead of the content, for both
  users, permanently.
- **Real-time** (`socket/socket.js`) — when you connect, the server maps
  your `userId` to your live `socket.id`. After any REST action (new
  message, new request, delete...) the controller looks up the OTHER
  user's socket and emits an event directly to them.

## Notes / things to add if you keep building
- Message pagination (currently loads the whole history at once)
- Read receipts
- Group chats (currently 1-to-1 only)
- Refresh tokens (currently a single 30-day JWT)
