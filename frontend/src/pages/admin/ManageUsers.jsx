import { useEffect, useMemo, useRef, useState } from "react";
import { MoreVerticalIcon, SearchIcon, UsersIcon, XIcon } from "lucide-react";
import api from "../../api/axios.js";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  EmptyState,
  PageHeader,
  Skeleton,
  inputClass,
} from "../../components/ui.jsx";

const roleOf = (u) => u.role_id?.name || u.role || "user";
const fmt = (d) => (d ? new Date(d).toLocaleString() : "Never");

const StatusBadge = ({ active }) => (
  <Badge tone={active ? "success" : "neutral"}>
    <span className={`w-1.5 h-1.5 rounded-full ${active ? "bg-sage" : "bg-ink-muted"}`} />
    {active ? "Active" : "Inactive"}
  </Badge>
);

// Per-row "..." menu
const RowMenu = ({ user, onView, onToggle }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const close = (e) => {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((p) => !p)}
        className="p-2 rounded-lg text-ink-muted hover:bg-sage-100"
        aria-label={`Actions for ${user.username}`}
        aria-haspopup="menu"
      >
        <MoreVerticalIcon size={18} />
      </button>
      {open && (
        <div
          className="absolute right-0 mt-1 w-44 bg-white border border-line rounded-ctl shadow-pop z-20 py-1"
          role="menu"
        >
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onView(user);
            }}
            className="w-full text-left px-4 py-2 text-sm text-ink-soft hover:bg-cream"
          >
            View profile
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              setOpen(false);
              onToggle(user);
            }}
            className={`w-full text-left px-4 py-2 text-sm hover:bg-cream ${
              user.is_active ? "text-red-600" : "text-sage-700"
            }`}
          >
            {user.is_active ? "Deactivate" : "Activate"}
          </button>
        </div>
      )}
    </div>
  );
};

const ProfileModal = ({ user, onClose, onToggle }) => {
  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  const rows = [
    ["Email", user.email],
    ["Role", <span className="capitalize">{roleOf(user)}</span>],
    ["Status", <StatusBadge active={user.is_active} />],
    ["Joined", fmt(user.createdAt)],
    ["Last seen", fmt(user.lastSeen)],
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-ink/40"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="w-full max-w-md bg-white rounded-card shadow-pop border border-line"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between p-5 border-b border-line">
          <div className="flex items-center gap-3">
            <Avatar name={user.username} size={44} />
            <div>
              <p className="font-semibold text-ink">{user.username}</p>
              <p className="text-sm text-ink-muted capitalize">{roleOf(user)}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-ink-muted hover:bg-sage-100"
            aria-label="Close"
          >
            <XIcon size={18} />
          </button>
        </div>
        <dl className="p-5 space-y-3">
          {rows.map(([label, value]) => (
            <div key={label} className="flex justify-between gap-4 text-sm">
              <dt className="text-ink-muted">{label}</dt>
              <dd className="text-ink text-right break-all">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="flex justify-end gap-2 p-5 border-t border-line">
          <Button variant="ghost" onClick={onClose}>
            Close
          </Button>
          <Button
            variant={user.is_active ? "danger" : "primary"}
            onClick={() => onToggle(user)}
          >
            {user.is_active ? "Deactivate" : "Activate"}
          </Button>
        </div>
      </div>
    </div>
  );
};

const ManageUsers = () => {
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [profileId, setProfileId] = useState(null);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true);
        setError("");
        const response = await api.get("/auth/admin/listUsers", {
          params: { role: roleFilter || undefined },
        });
        setUsers(response.data.users);
      } catch (err) {
        console.error("Failed to fetch users:", err);
        setError(err.response?.data?.message || "Failed to load users.");
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, [roleFilter]);

  const handleStatusChange = async (target) => {
    try {
      await api.patch(`/auth/admin/users/${target._id}/status`, {
        is_active: !target.is_active,
      });
      setUsers((prev) =>
        prev.map((u) => (u._id === target._id ? { ...u, is_active: !target.is_active } : u))
      );
    } catch (err) {
      console.error("Failed to update user status:", err);
      setError(err.response?.data?.message || "Could not update user status.");
    }
  };

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (statusFilter === "active" && !u.is_active) return false;
      if (statusFilter === "inactive" && u.is_active) return false;
      if (!q) return true;
      return (
        u.username?.toLowerCase().includes(q) || u.email?.toLowerCase().includes(q)
      );
    });
  }, [users, search, statusFilter]);

  const profileUser = users.find((u) => u._id === profileId) || null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Manage users"
        subtitle={loading ? "Loading..." : `${visible.length} of ${users.length} people`}
      />

      {error && <Alert>{error}</Alert>}

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <SearchIcon
            size={16}
            className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-muted"
          />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name or email"
            className={`${inputClass} pl-10`}
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className={`${inputClass} sm:w-44`}
          aria-label="Filter by role"
        >
          <option value="">All roles</option>
          <option value="user">Users</option>
          <option value="counselor">Counselors</option>
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className={`${inputClass} sm:w-40`}
          aria-label="Filter by status"
        >
          <option value="">Any status</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
        </select>
      </div>

      <Card className="overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
            <Skeleton className="h-10" />
          </div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={UsersIcon}
            title="No users found"
            text="Try a different search or filter."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs font-semibold uppercase tracking-wide text-ink-muted bg-cream">
                  <th className="px-5 py-3">Name</th>
                  <th className="px-5 py-3 hidden md:table-cell">Role</th>
                  <th className="px-5 py-3 hidden lg:table-cell">Joined</th>
                  <th className="px-5 py-3 hidden lg:table-cell">Last seen</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3 w-12" />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {visible.map((u) => (
                  <tr key={u._id} className="hover:bg-cream/60">
                    <td className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => setProfileId(u._id)}
                        className="flex items-center gap-3 text-left"
                      >
                        <Avatar
                          name={u.username}
                          tone={roleOf(u) === "counselor" ? "lavender" : "sage"}
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-ink truncate">{u.username}</p>
                          <p className="text-xs text-ink-muted truncate">{u.email}</p>
                        </div>
                      </button>
                    </td>
                    <td className="px-5 py-3 hidden md:table-cell">
                      <Badge tone={roleOf(u) === "counselor" ? "info" : "neutral"}>
                        {roleOf(u)}
                      </Badge>
                    </td>
                    <td className="px-5 py-3 text-ink-soft hidden lg:table-cell">
                      {new Date(u.createdAt).toLocaleDateString()}
                    </td>
                    <td className="px-5 py-3 text-ink-soft hidden lg:table-cell">
                      {fmt(u.lastSeen)}
                    </td>
                    <td className="px-5 py-3">
                      <StatusBadge active={u.is_active} />
                    </td>
                    <td className="px-3 py-3 text-right">
                      <RowMenu
                        user={u}
                        onView={(x) => setProfileId(x._id)}
                        onToggle={handleStatusChange}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {profileUser && (
        <ProfileModal
          user={profileUser}
          onClose={() => setProfileId(null)}
          onToggle={handleStatusChange}
        />
      )}
    </div>
  );
};

export default ManageUsers;
