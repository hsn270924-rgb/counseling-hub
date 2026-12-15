import { useEffect, useRef, useState } from "react";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import MessageBubble from "./MessageBubble.jsx";

const ChatWindow = ({ conversation, onMessageActivity }) => {
  const { user } = useAuth();
  const { socket, onlineUsers } = useSocket();

  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [file, setFile] = useState(null);
  const [otherTyping, setOtherTyping] = useState(false);
  const bottomRef = useRef(null);
  const typingTimeout = useRef(null);

  const otherUser = conversation.participants.find((p) => p._id !== user._id);

  // Load the full message history whenever the user switches conversations
  useEffect(() => {
    api.get(`/messages/${conversation._id}`).then((res) => setMessages(res.data));
  }, [conversation._id]);

  // Listen for events relevant to THIS open conversation
  useEffect(() => {
    if (!socket) return;

    const onNewMessage = (message) => {
      if (message.conversation !== conversation._id) return;
      setMessages((prev) => [...prev, message]);
    };

    const onMessageDeleted = ({ messageId }) => {
      setMessages((prev) =>
        prev.map((m) => (m._id === messageId ? { ...m, isDeleted: true, text: "", attachment: {} } : m))
      );
    };

    const onTyping = ({ fromUserId, conversationId }) => {
      if (conversationId === conversation._id && fromUserId === otherUser._id) {
        setOtherTyping(true);
      }
    };
    const onStopTyping = ({ fromUserId, conversationId }) => {
      if (conversationId === conversation._id && fromUserId === otherUser._id) {
        setOtherTyping(false);
      }
    };

    socket.on("new_message", onNewMessage);
    socket.on("message_deleted", onMessageDeleted);
    socket.on("typing", onTyping);
    socket.on("stop_typing", onStopTyping);
    return () => {
      socket.off("new_message", onNewMessage);
      socket.off("message_deleted", onMessageDeleted);
      socket.off("typing", onTyping);
      socket.off("stop_typing", onStopTyping);
    };
  }, [socket, conversation._id, otherUser._id]);

  // Auto-scroll to the newest message
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleTyping = (value) => {
    setText(value);
    if (!socket) return;
    socket.emit("typing", { toUserId: otherUser._id, conversationId: conversation._id });
    clearTimeout(typingTimeout.current);
    // Stop broadcasting "typing" 1.5s after the user stops pressing keys
    typingTimeout.current = setTimeout(() => {
      socket.emit("stop_typing", { toUserId: otherUser._id, conversationId: conversation._id });
    }, 1500);
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (!text.trim() && !file) return;

    // FormData is required whenever we send a file - it lets the request
    // carry both plain text fields AND binary file data in one request.
    const formData = new FormData();
    if (text.trim()) formData.append("text", text.trim());
    if (file) formData.append("attachment", file);

    const res = await api.post(`/messages/${conversation._id}`, formData, {
      headers: { "Content-Type": "multipart/form-data" },
    });

    setMessages((prev) => [...prev, res.data]);
    onMessageActivity(conversation._id, res.data);
    setText("");
    setFile(null);
  };

  const handleDelete = async (messageId) => {
    await api.delete(`/messages/${messageId}`);
    setMessages((prev) =>
      prev.map((m) => (m._id === messageId ? { ...m, isDeleted: true, text: "", attachment: {} } : m))
    );
  };

  return (
    <div className="flex-1 flex flex-col">
      <div className="p-4 border-b flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-white font-semibold">
          {otherUser.username[0].toUpperCase()}
        </div>
        <div>
          <p className="font-medium">{otherUser.username}</p>
          <p className="text-xs text-gray-500">
            {otherTyping ? "typing..." : onlineUsers.has(otherUser._id) ? "online" : "offline"}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {messages.map((m) => (
          <MessageBubble key={m._id} message={m} onDelete={handleDelete} />
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="p-3 border-t flex items-center gap-2">
        <label className="cursor-pointer text-xl">
          📎
          <input
            type="file"
            className="hidden"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
        </label>
        {file && (
          <span className="text-xs bg-gray-100 px-2 py-1 rounded truncate max-w-[100px]">
            {file.name}
          </span>
        )}
        <input
          value={text}
          onChange={(e) => handleTyping(e.target.value)}
          placeholder="Type a message"
          className="flex-1 border rounded-full px-4 py-2 text-sm"
        />
        <button
          type="submit"
          className="bg-blue-600 text-white rounded-full px-4 py-2 text-sm font-medium hover:bg-blue-700"
        >
          Send
        </button>
      </form>
    </div>
  );
};

export default ChatWindow;
