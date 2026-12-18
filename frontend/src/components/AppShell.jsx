
import { useState, useEffect, useRef } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";

import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import { getRole, isAdmin } from "../utils/roles.js";
import api from "../api/axios.js";
import Logo from "./Logo.jsx";
import { HomeIcon, MessageCircleIcon, BellIcon, UsersIcon, SmileIcon, LogOutIcon } from "lucide-react";
import { ContentLoader } from "./ContentLoader.jsx";

const AppShell = ({ children }) => {
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const notificationRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const location = useLocation();

  const role = getRole(user);
  const links = [];


  useEffect(() => {
    setLoading(true);

    const timer = setTimeout(() => {
      setLoading(false);
    }, 350);

    const handleClickOutside = (event) => {
      if (
        notificationRef.current &&
        !notificationRef.current.contains(event.target)
      ) {
        setShowNotifications(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [location.pathname]);


  if (role === "user") {
    links.push({
      to: "/dashboard",
      label: "Dashboard",
      icon: <HomeIcon size={20} />,
    });

    links.push({
      to: "/messages",
      label: "Messages",
      icon: <MessageCircleIcon size={20} />,
    });
  } else if (role === "counselor") {
    links.push({
      to: "/counselor",
      label: "Dashboard",
      icon: <HomeIcon size={20} />,
    });

    links.push({
      to: "/messages",
      label: "Messages",
      icon: <MessageCircleIcon size={20} />,
    });
  } else if (isAdmin(user)) {
    links.push({
      to: "/admin",
      label: "Moods",
      icon: <SmileIcon size={20} />,
    });
    links.push({
      to: "/admin/manage-users",
      label: "Manage Users",
      icon: <UsersIcon size={20} />,
    });
  } else {
    links.push({
      to: "/messages",
      label: "Messages",
      icon: <MessageCircleIcon size={20} />,
    });
  }

  const fetchNotifications = async () => {
    try {
      const [list, count] = await Promise.all([
        api.get("/notifications/list-notifications"),
        api.get("/notifications/unread-counts"),
      ]);
      setNotifications(list.data.notifications);
      setUnreadCount(count.data.count);
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  // Load once on mount, and again whenever the socket (re)connects so
  // anything missed while offline shows up - no page reload needed.
  useEffect(() => {
    fetchNotifications();
    if (!socket) return;
    socket.on("connect", fetchNotifications);
    return () => socket.off("connect", fetchNotifications);
  }, [socket]);

  // Live notifications pushed by the server (e.g. a new chat message)
  useEffect(() => {
    if (!socket) return;
    const onNewNotification = (notification) => {
      setNotifications((prev) => [notification, ...prev]);
      setUnreadCount((prev) => prev + 1);
    };
    socket.on("new_notification", onNewNotification);
    return () => socket.off("new_notification", onNewNotification);
  }, [socket]);

  const markAllAsRead = async () => {
    try {
      await api.patch("/notifications/read-all");
      setUnreadCount(0);
    } catch (error) {
      console.error("Failed to mark notifications as read:", error);
    }
  };

  // Opening the bell marks everything read. The list keeps its "new"
  // highlighting until the next refetch so the user can see what was new.
  const toggleNotifications = async () => {
    const opening = !showNotifications;
    setShowNotifications(opening);
    if (opening) {
      // Refresh first (so the list is current), then mark as read
      await fetchNotifications();
      markAllAsRead();
    }
  };

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <div className="min-h-screen bg-slate-100">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-screen
          bg-slate-900 text-white
          transition-all duration-300
          ${sidebarCollapsed ? "w-20" : "w-64"}
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {/* Logo */}
        <div className="h-16 flex items-center px-5 border-b border-slate-700">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex items-center justify-center">
              <Logo size={32} showWordmark={false} />
            </div>

            {!sidebarCollapsed && (
              <span className="font-semibold text-lg whitespace-nowrap">
                COUNSELING HUB
              </span>
            )}
          </div>
        </div>

        {/* Navigation */}
        <nav className="p-3 space-y-1">
          {!sidebarCollapsed && (
            <p className="px-3 py-3 text-xs font-semibold uppercase tracking-wider text-slate-500">
              Main Navigation
            </p>
          )}

          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/admin"}
              onClick={() => setSidebarOpen(false)}
              className={({ isActive }) =>
                `
                flex items-center gap-3 px-3 py-3 rounded-lg
                transition-colors
                ${isActive
                  ? "bg-blue-600 text-white"
                  : "text-slate-300 hover:bg-slate-800 hover:text-white"
                }
                ${sidebarCollapsed ? "justify-center" : ""}
                `
              }
              title={sidebarCollapsed ? link.label : ""}
            >
              <span className="text-lg shrink-0">{link.icon}</span>

              {!sidebarCollapsed && (
                <span className="text-sm font-medium">
                  {link.label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Sidebar bottom */}
        <div className="absolute bottom-0 left-0 right-0 p-3 border-t border-slate-700">
          <button
            onClick={handleLogout}
            className={`
              w-full flex items-center gap-3
              px-3 py-3 rounded-lg
              text-slate-300
              hover:bg-red-500/10 hover:text-red-400
              transition-colors
              ${sidebarCollapsed ? "justify-center" : ""}
            `}
            title={sidebarCollapsed ? "Logout" : ""}
          >
            <span className="text-lg"><LogOutIcon size={20} /></span>

            {!sidebarCollapsed && (
              <span className="text-sm font-medium">
                Logout
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Main wrapper */}
      <div
        className={`
          min-h-screen
          transition-all duration-300
          ${sidebarCollapsed ? "lg:ml-20" : "lg:ml-64"}
        `}
      >
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200">
          <div className="h-full px-4 flex items-center justify-between">
            {/* Left side */}
            <div className="flex items-center gap-3">
              {/* Mobile menu */}
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
              >
                ☰
              </button>

              {/* Desktop sidebar toggle */}
              <button
                type="button"
                onClick={() =>
                  setSidebarCollapsed((prev) => !prev)
                }
                className="hidden lg:block p-2 rounded-lg text-slate-600 hover:bg-slate-100"
                title="Toggle sidebar"
              >
                ☰
              </button>

              <span className="text-sm text-slate-500 hidden sm:block">
                Counseling Hub
              </span>
            </div>

            {/* Notification ICON */}
            <div className="flex items-center gap-4">
              <div className="relative" ref={notificationRef}>
                <button
                  type="button"
                  onClick={toggleNotifications}
                  className="relative p-2 text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  <BellIcon size={20} />

                  {unreadCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 flex items-center justify-center bg-red-500 text-white text-xs rounded-full">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-96 bg-white border border-slate-200 rounded-xl shadow-lg z-50">

                    {/* Header */}
                    <div className="px-4 py-3 border-b border-slate-200 flex items-center justify-between">
                      <h3 className="font-semibold text-slate-800">
                        Notifications
                      </h3>

                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="text-xs text-blue-600 hover:text-blue-700"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

                    {/* Notifications */}
                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-slate-500">
                          No notifications
                        </div>
                      ) : (
                        notifications.map((notification) => (
                          <div
                            key={notification._id}
                            className={`px-4 py-3 border-b border-slate-100 hover:bg-slate-50 cursor-pointer ${!notification.is_read
                              ? "bg-blue-50"
                              : ""
                              }`}
                          >
                            <div className="flex gap-3">

                              {/* Unread indicator */}
                              {!notification.is_read && (
                                <span className="mt-2 w-2 h-2 bg-blue-500 rounded-full flex-shrink-0" />
                              )}

                              <div>
                                <p className="text-sm font-semibold text-slate-800">
                                  {notification.title}
                                </p>

                                <p className="text-sm text-slate-600 mt-1">
                                  {notification.message}
                                </p>

                                <p className="text-xs text-slate-400 mt-1">
                                  {new Date(
                                    notification.createdAt
                                  ).toLocaleString()}
                                </p>
                              </div>
                            </div>
                          </div>
                        ))
                      )}
                    </div>

                  </div>
                )}
              </div>

              {/* User section */}
              <div className="flex items-center gap-3">
                <div className="hidden sm:block text-right">
                  <p className="text-sm font-medium text-slate-700">
                    {user?.username}
                  </p>

                  <p className="text-xs uppercase tracking-wide text-slate-400">
                    {role}
                  </p>
                </div>

                <div className="w-9 h-9 rounded-full bg-blue-100 text-blue-700 flex items-center justify-center font-semibold">
                  {user?.username?.charAt(0)?.toUpperCase() || "U"}
                </div>
              </div>
            </div>
          </div>
        </header>

        {/* Page content */}
        <main className="relative min-h-[calc(100vh-64px)] p-4 sm:p-6">
          {loading ? (
            <ContentLoader />
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
};

export default AppShell;
