import { createContext, useContext, useEffect, useState } from "react";
import { io } from "socket.io-client";
import { useAuth } from "./AuthContext.jsx";

const SocketContext = createContext(null);

export const SocketProvider = ({ children }) => {
  const { user } = useAuth();
  const [socket, setSocket] = useState(null);
  const [onlineUsers, setOnlineUsers] = useState(new Set());

  // Whenever "user" changes (login/logout), open or close the socket
  // connection accordingly. We only want ONE connection alive at a time.
  useEffect(() => {
    if (!user) {
      if (socket) socket.close();
      setSocket(null);
      return;
    }

    const newSocket = io("http://localhost:5000", {
      // Read by backend's io.use() middleware in socket.js. A callback is
      // used so every (re)connect sends the current access token, which
      // axios may have refreshed since login.
      auth: (cb) => cb({ token: localStorage.getItem("accessToken") }),
      // WebSocket only: HTTP long-polling keeps a session id that goes stale
      // when the server restarts, causing "Session ID unknown" errors.
      transports: ["websocket"],
    });

    newSocket.on("user_online", ({ userId }) =>
      setOnlineUsers((prev) => new Set(prev).add(userId))
    );
    newSocket.on("user_offline", ({ userId }) =>
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      })
    );

    setSocket(newSocket);

    // Cleanup: close the socket if this effect re-runs or the component unmounts
    return () => newSocket.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  return (
    <SocketContext.Provider value={{ socket, onlineUsers }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => useContext(SocketContext);
