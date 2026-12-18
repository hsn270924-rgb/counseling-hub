import { useEffect, useRef, useState } from "react";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import MessageBubble from "./MessageBubble.jsx";
import { ChevronLeftIcon } from "lucide-react";

const ChatWindow = ({ conversation, onMessageActivity, onBack }) => {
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
    <div className="flex-1 min-w-0 flex flex-col bg-cream">
      <div className="px-3 sm:px-5 h-14 border-b border-line bg-white flex items-center gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="sm:hidden p-1.5 rounded-lg text-ink-soft hover:bg-sage-100"
            aria-label="Back to conversations"
          >
            <ChevronLeftIcon size={20} />
          </button>
        )}
        <div className="w-9 h-9 rounded-full bg-sage-100 text-sage-700 flex items-center justify-center font-semibold">
          {otherUser.username[0].toUpperCase()}
        </div>
        <div>
          <p className="text-sm font-medium text-ink leading-tight">{otherUser.username}</p>
          <p className="text-xs text-ink-muted">
            {otherTyping ? "typing..." : onlineUsers.has(otherUser._id) ? "online" : "offline"}
          </p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-4">
        {messages.map((m) => (
          <MessageBubble key={m._id} message={m} onDelete={handleDelete} />
        ))}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSend} className="p-3 border-t border-line bg-white flex items-center gap-2">
        <label className="cursor-pointer text-xl text-ink-muted hover:text-ink">
          📎
          <input
            type="file"
            className="hidden"
            onChange={(e) => setFile(e.target.files[0] || null)}
          />
        </label>
        {file && (
          <span className="text-xs bg-mint text-sage-800 px-2 py-1 rounded-lg truncate max-w-[100px]">
            {file.name}
          </span>
        )}
        <input
          value={text}
          onChange={(e) => handleTyping(e.target.value)}
          placeholder="Type a message"
          className="flex-1 rounded-full border border-line bg-cream px-4 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-sage focus:outline-none focus:ring-2 focus:ring-sage/20"
        />
        <button
          type="submit"
          className="bg-sage text-white rounded-full px-5 py-2.5 text-sm font-medium hover:bg-sage-700"
        >
          Send
        </button>
      </form>
    </div>
  );
};

export default ChatWindow;
