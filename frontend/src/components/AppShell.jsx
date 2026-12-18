import { useState, useEffect, useRef } from "react";
import { NavLink, Outlet, useNavigate, useLocation } from "react-router-dom";
import {
  HomeIcon,
  MessageCircleIcon,
  BellIcon,
  UsersIcon,
  SmileIcon,
  LogOutIcon,
  MenuIcon,
  PanelLeftIcon,
  ChevronDownIcon,
  XIcon,
} from "lucide-react";

import { useAuth } from "../context/AuthContext.jsx";
import { useSocket } from "../context/SocketContext.jsx";
import { getRole, isAdmin } from "../utils/roles.js";
import api from "../api/axios.js";
import Logo from "./Logo.jsx";
import { Avatar } from "./ui.jsx";

// Application shell. Used as a layout route (see App.jsx) so the sidebar and
// top bar stay mounted while pages change; each page renders through <Outlet />.
const AppShell = ({ children }) => {
  const { user, logout } = useAuth();
  const { socket } = useSocket();
  const navigate = useNavigate();
  const location = useLocation();

  const [sidebarOpen, setSidebarOpen] = useState(false); // mobile drawer
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false); // desktop
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState([]);
  const notificationRef = useRef(null);
  const profileRef = useRef(null);

  const role = getRole(user);
  const isMessages = location.pathname === "/messages";

  const links = [];
  if (role === "user") {
    links.push({ to: "/dashboard", label: "Dashboard", icon: <HomeIcon size={20} /> });
    links.push({ to: "/messages", label: "Messages", icon: <MessageCircleIcon size={20} /> });
  } else if (role === "counselor") {
    links.push({ to: "/counselor", label: "Dashboard", icon: <HomeIcon size={20} /> });
    links.push({ to: "/messages", label: "Messages", icon: <MessageCircleIcon size={20} /> });
  } else if (isAdmin(user)) {
    links.push({ to: "/admin", label: "Overview", icon: <SmileIcon size={20} /> });
    links.push({ to: "/admin/manage-users", label: "Manage Users", icon: <UsersIcon size={20} /> });
  } else {
    links.push({ to: "/messages", label: "Messages", icon: <MessageCircleIcon size={20} /> });
  }

  // Close popovers when clicking outside them
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target)) {
        setShowNotifications(false);
      }
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setShowProfile(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Close the mobile drawer and popovers on navigation
  useEffect(() => {
    setSidebarOpen(false);
    setShowProfile(false);
  }, [location.pathname]);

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
    setShowProfile(false);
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
    <div className="min-h-screen bg-cream text-ink">
      {/* Mobile overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-ink/40 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          fixed top-0 left-0 z-50 h-screen flex flex-col
          bg-white border-r border-line
          transition-all duration-300
          ${sidebarCollapsed ? "lg:w-20" : "lg:w-64"} w-64
          ${sidebarOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        <div className="h-16 flex items-center justify-between px-5 border-b border-line">
          <div className="flex items-center min-w-0">
            {!sidebarCollapsed && <Logo size={44} />}
          </div>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-ink-soft hover:bg-sage-100"
            aria-label="Close menu"
          >
            <XIcon size={18} />
          </button>
        </div>

        <nav className="p-3 space-y-1 flex-1">
          {!sidebarCollapsed && (
            <p className="px-3 pt-2 pb-2 text-xs font-semibold uppercase tracking-wider text-ink-muted">
              Menu
            </p>
          )}
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end={link.to === "/admin"}
              title={sidebarCollapsed ? link.label : undefined}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-ctl text-sm font-medium transition-colors ${
                  isActive
                    ? "bg-mint text-sage-700"
                    : "text-ink-soft hover:bg-sage-50 hover:text-ink"
                } ${sidebarCollapsed ? "lg:justify-center" : ""}`
              }
            >
              <span className="shrink-0">{link.icon}</span>
              {!sidebarCollapsed && <span>{link.label}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="p-3 border-t border-line">
          <button
            type="button"
            onClick={handleLogout}
            title={sidebarCollapsed ? "Log out" : undefined}
            className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-ctl text-sm font-medium text-ink-soft hover:bg-red-50 hover:text-red-600 transition-colors ${
              sidebarCollapsed ? "lg:justify-center" : ""
            }`}
          >
            <LogOutIcon size={20} />
            {!sidebarCollapsed && <span>Log out</span>}
          </button>
        </div>
      </aside>

      {/* Main wrapper */}
      <div
        className={`min-h-screen transition-all duration-300 ${
          sidebarCollapsed ? "lg:ml-20" : "lg:ml-64"
        }`}
      >
        {/* Top bar */}
        <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur border-b border-line">
          <div className="h-full px-4 sm:px-6 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden p-2 rounded-lg text-ink-soft hover:bg-sage-100"
                aria-label="Open menu"
              >
                <MenuIcon size={20} />
              </button>
              <button
                type="button"
                onClick={() => setSidebarCollapsed((prev) => !prev)}
                className="hidden lg:block p-2 rounded-lg text-ink-soft hover:bg-sage-100"
                title="Toggle sidebar"
                aria-label="Toggle sidebar"
              >
                <PanelLeftIcon size={20} />
              </button>
            </div>

            <div className="flex items-center gap-2 sm:gap-3">
              {/* Notifications */}
              <div className="relative" ref={notificationRef}>
                <button
                  type="button"
                  onClick={toggleNotifications}
                  className="relative p-2 text-ink-soft hover:bg-sage-100 rounded-lg"
                  aria-label="Notifications"
                >
                  <BellIcon size={20} />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-5 h-5 px-1 flex items-center justify-center bg-sage text-white text-[11px] font-semibold rounded-full">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </button>

                {showNotifications && (
                  <div className="absolute right-0 mt-2 w-[22rem] max-w-[calc(100vw-2rem)] bg-white border border-line rounded-card shadow-pop z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-line flex items-center justify-between">
                      <h3 className="font-semibold text-ink">Notifications</h3>
                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={markAllAsRead}
                          className="text-xs font-medium text-sage hover:text-sage-700"
                        >
                          Mark all as read
                        </button>
                      )}
                    </div>

                    <div className="max-h-96 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-8 text-center text-sm text-ink-muted">
                          No notifications
                        </div>
                      ) : (
                        notifications.map((notification) => (
                          <div
                            key={notification._id}
                            className={`px-4 py-3 border-b border-line last:border-0 hover:bg-cream ${
                              !notification.is_read ? "bg-mint/60" : ""
                            }`}
                          >
                            <div className="flex gap-3">
                              {!notification.is_read && (
                                <span className="mt-1.5 w-2 h-2 bg-sage rounded-full shrink-0" />
                              )}
                              <div className="min-w-0">
                                <p className="text-sm font-semibold text-ink">
                                  {notification.title}
                                </p>
                                <p className="text-sm text-ink-soft mt-0.5 break-words">
                                  {notification.message}
                                </p>
                                <p className="text-xs text-ink-muted mt-1">
                                  {new Date(notification.createdAt).toLocaleString()}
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

              {/* Profile dropdown */}
              <div className="relative" ref={profileRef}>
                <button
                  type="button"
                  onClick={() => {
                    setShowProfile((prev) => !prev);
                    setShowNotifications(false);
                  }}
                  className="flex items-center gap-2.5 p-1.5 pr-2 rounded-ctl hover:bg-sage-100"
                  aria-haspopup="menu"
                  aria-expanded={showProfile}
                >
                  <Avatar name={user?.username} size={34} />
                  <div className="hidden sm:block text-left leading-tight">
                    <p className="text-sm font-medium text-ink">{user?.username}</p>
                    <p className="text-xs capitalize text-ink-muted">{role}</p>
                  </div>
                  <ChevronDownIcon size={16} className="hidden sm:block text-ink-muted" />
                </button>

                {showProfile && (
                  <div
                    className="absolute right-0 mt-2 w-56 bg-white border border-line rounded-card shadow-pop z-50 py-1"
                    role="menu"
                  >
                    <div className="px-4 py-3 border-b border-line">
                      <p className="text-sm font-semibold text-ink truncate">{user?.username}</p>
                      <p className="text-xs text-ink-muted truncate">{user?.email}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-ink-soft hover:bg-red-50 hover:text-red-600"
                      role="menuitem"
                    >
                      <LogOutIcon size={16} />
                      Log out
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </header>

        {/* Page content: the messages screen is full-bleed, everything else
            gets a consistent max width and spacing. */}
        <main>
          {isMessages ? (
            children ?? <Outlet />
          ) : (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
              {children ?? <Outlet />}
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default AppShell;
