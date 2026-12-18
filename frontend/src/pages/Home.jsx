import { useEffect, useState } from "react";
import api from "../api/axios.js";
import Sidebar from "../components/Sidebar.jsx";
import ChatWindow from "../components/ChatWindow.jsx";
import { MessageCircleIcon } from "lucide-react";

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
    <>
    <div className="h-[calc(100vh-64px)] flex">
      <div className={activeConversation ? "hidden sm:flex" : "flex w-full sm:w-auto"}>
        <Sidebar
          contacts={contacts}
          setContacts={setContacts}
          activeConversation={activeConversation}
          setActiveConversation={setActiveConversation}
        />
      </div>
      {activeConversation ? (
        <ChatWindow
          conversation={activeConversation}
          onMessageActivity={handleMessageActivity}
          onBack={() => setActiveConversation(null)}
        />
      ) : (
        <div className="flex-1 hidden sm:flex flex-col items-center justify-center gap-3 bg-cream text-ink-muted">
          <span className="p-4 rounded-full bg-mint text-sage">
            <MessageCircleIcon size={28} />
          </span>
          <p className="text-sm">Select a conversation to start messaging</p>
        </div>
      )}
    </div>
    </>
  );
};

export default Home;
