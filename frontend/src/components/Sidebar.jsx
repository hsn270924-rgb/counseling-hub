import { useEffect, useState } from "react";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";

const Sidebar = ({ contacts, setContacts, activeConversation, setActiveConversation }) => {
  const { user, logout } = useAuth();
  const { socket, onlineUsers } = useSocket();

  const [tab, setTab] = useState("chats"); // "chats" | "requests" | "search"
  const [requests, setRequests] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);

  // Load incoming pending requests once, and whenever a new one arrives live.
  useEffect(() => {
    api.get("/requests/incoming").then((res) => setRequests(res.data));
  }, []);

  useEffect(() => {
    if (!socket) return;

    const onNewRequest = (request) => setRequests((prev) => [request, ...prev]);

    // Fired on the SENDER's socket when the other person accepts/rejects
    const onRequestResponded = ({ request, conversation }) => {
      if (request.status === "accepted" && conversation) {
        setContacts((prev) => [conversation, ...prev]);
      }
    };

    socket.on("new_request", onNewRequest);
    socket.on("request_responded", onRequestResponded);
    return () => {
      socket.off("new_request", onNewRequest);
      socket.off("request_responded", onRequestResponded);
    };
  }, [socket, setContacts]);

  const handleSearch = async (e) => {
    const value = e.target.value;
    setSearchQuery(value);
    if (!value.trim()) return setSearchResults([]);
    const res = await api.get(`/auth/search?query=${encodeURIComponent(value)}`);
    setSearchResults(res.data);
  };

  const sendRequest = async (receiverId) => {
    await api.post(`/requests/${receiverId}`);
    setSearchResults((prev) => prev.filter((u) => u._id !== receiverId));
  };

  const respondToRequest = async (requestId, action) => {
    const res = await api.patch(`/requests/${requestId}`, { action });
    setRequests((prev) => prev.filter((r) => r._id !== requestId));
    if (action === "accept" && res.data.conversation) {
      setContacts((prev) => [res.data.conversation, ...prev]);
    }
  };

  const getOtherParticipant = (conversation) =>
    conversation.participants.find((p) => p._id !== user._id);

  return (
    <div className="w-80 border-r flex flex-col bg-white">
      <div className="p-4 border-b flex items-center justify-between">
        <span className="font-semibold">{user.username}</span>
        {/* <button onClick={logout} className="text-sm text-gray-500 hover:text-red-500">
          Log out
        </button> */}
      </div>

      <div className="flex border-b text-sm">
        {["chats", "requests", "search"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`flex-1 py-2 capitalize ${
              tab === t ? "border-b-2 border-blue-600 text-blue-600 font-medium" : "text-gray-500"
            }`}
          >
            {t}
            {t === "requests" && requests.length > 0 && (
              <span className="ml-1 text-xs bg-red-500 text-white rounded-full px-1.5">
                {requests.length}
              </span>
            )}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto">
        {tab === "chats" &&
          contacts.map((conv) => {
            const other = getOtherParticipant(conv);
            const isActive = activeConversation?._id === conv._id;
            const isOnline = onlineUsers.has(other?._id);
            return (
              <button
                key={conv._id}
                onClick={() => setActiveConversation(conv)}
                className={`w-full text-left px-4 py-3 flex items-center gap-3 hover:bg-gray-50 ${
                  isActive ? "bg-blue-50" : ""
                }`}
              >
                <div className="relative">
                  <div className="w-10 h-10 rounded-full bg-gray-300 flex items-center justify-center text-white font-semibold">
                    {other?.username?.[0]?.toUpperCase()}
                  </div>
                  {isOnline && (
                    <span className="absolute bottom-0 right-0 w-2.5 h-2.5 bg-green-500 border-2 border-white rounded-full" />
                  )}
                </div>
                <div className="min-w-0">
                  <p className="font-medium truncate">{other?.username}</p>
                  <p className="text-xs text-gray-500 truncate">
                    {conv.lastMessage
                      ? conv.lastMessage.isDeleted
                        ? "Message deleted"
                        : conv.lastMessage.text || "📎 Attachment"
                      : "Say hi 👋"}
                  </p>
                </div>
              </button>
            );
          })}

        {tab === "requests" &&
          requests.map((r) => (
            <div key={r._id} className="px-4 py-3 border-b flex items-center justify-between">
              <span className="font-medium">{r.sender.username}</span>
              <div className="flex gap-2">
                <button
                  onClick={() => respondToRequest(r._id, "accept")}
                  className="text-xs bg-blue-600 text-white px-2 py-1 rounded"
                >
                  Accept
                </button>
                <button
                  onClick={() => respondToRequest(r._id, "reject")}
                  className="text-xs bg-gray-200 px-2 py-1 rounded"
                >
                  Reject
                </button>
              </div>
            </div>
          ))}

        {tab === "search" && (
          <div className="p-3">
            <input
              value={searchQuery}
              onChange={handleSearch}
              placeholder="Search by username"
              className="w-full border rounded-lg px-3 py-2 text-sm mb-2"
            />
            {searchResults.map((u) => (
              <div key={u._id} className="flex items-center justify-between py-2">
                <span>{u.username}</span>
                <button
                  onClick={() => sendRequest(u._id)}
                  className="text-xs bg-blue-600 text-white px-2 py-1 rounded"
                >
                  Add
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Sidebar;
