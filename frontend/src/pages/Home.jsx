import { useEffect, useState } from "react";
import api from "../api/axios.js";
import Sidebar from "../components/Sidebar.jsx";
import ChatWindow from "../components/ChatWindow.jsx";
import AppShell from "../components/AppShell.jsx";

const Home = () => {
  const [contacts, setContacts] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);

  useEffect(() => {
    api
      .get("/requests/contacts")
      .then((res) => setContacts(res.data))
  }, []);

  // Called by ChatWindow after sending a message, so the sidebar preview
  // (last message text) updates immediately without a full refetch.
  const handleMessageActivity = (conversationId, message) => {
    setContacts((prev) =>
      prev.map((c) => (c._id === conversationId ? { ...c, lastMessage: message } : c))
    );
  };

  return (
    <AppShell>
    <div className="h-[calc(100vh-57px)] flex">
      <Sidebar
        contacts={contacts}
        setContacts={setContacts}
        activeConversation={activeConversation}
        setActiveConversation={setActiveConversation}
      />
      {activeConversation ? (
        <ChatWindow conversation={activeConversation} onMessageActivity={handleMessageActivity} />
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-400">
          Select a chat to start messaging
        </div>
      )}
    </div>
    </AppShell>
  );
};

export default Home;
