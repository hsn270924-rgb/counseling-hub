import { useEffect, useState, useRef } from "react";
import { Link } from "react-router-dom";
import { UsersIcon, UserCheckIcon, ActivityIcon, SmileIcon } from "lucide-react";
import api from "../../api/axios.js";
import EmojiPicker from "emoji-picker-react";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  PageSkeleton,
  StatCard,
  inputClass,
} from "../../components/ui.jsx";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

const AdminDashboard = () => {
  const [moods, setMoods] = useState([]);
  const [users, setUsers] = useState([]);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🙂");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [loading, setLoading] = useState(true);
  const emojiPickerRef = useRef(null);

  const load = async () => {
    const res = await api.get("/moods/admin");
    setMoods(res.data);
  };

  useEffect(() => {
    Promise.all([
      load(),
      // Platform stats are derived from the existing user list endpoint
      api
        .get("/auth/admin/listUsers")
        .then((res) => setUsers(res.data.users || []))
        .catch(() => {}),
    ])
      .catch(() => setError("Could not load moods"))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (emojiPickerRef.current && !emojiPickerRef.current.contains(event.target)) {
        setShowEmojiPicker(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const resetForm = () => {
    setName("");
    setEmoji("🙂");
    setEditingId(null);
  };

  const saveMood = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    try {
      if (editingId) {
        await api.put(`/moods/${editingId}`, { name, emoji });
        setMessage("Mood updated");
      } else {
        await api.post("/moods", { name, emoji });
        setMessage("Mood added");
      }
      resetForm();
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not save mood");
    }
  };

  const startEdit = (mood) => {
    setEditingId(mood._id);
    setName(mood.name);
    setEmoji(mood.emoji || "🙂");
  };

  const toggleActive = async (mood) => {
    try {
      await api.put(`/moods/${mood._id}`, { isActive: !mood.isActive });
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not update mood");
    }
  };

  const removeMood = async (id) => {
    try {
      const res = await api.delete(`/moods/${id}`);
      setMessage(res.data.message || "Mood deleted");
      await load();
    } catch (err) {
      setError(err.response?.data?.message || "Could not delete mood");
    }
  };

  if (loading) return <PageSkeleton />;

  const roleOf = (u) => u.role_id?.name || u.role || "user";
  const counselorCount = users.filter((u) => roleOf(u) === "counselor").length;
  const memberCount = users.length - counselorCount;
  const activeThisWeek = users.filter(
    (u) => u.lastSeen && Date.now() - new Date(u.lastSeen).getTime() < WEEK_MS
  ).length;
  const recent = [...users]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Platform overview"
        subtitle="A calm look at your community and the moods people can choose."
        action={
          <Link to="/admin/manage-users">
            <Button variant="outline">Manage users</Button>
          </Link>
        }
      />

      {error && <Alert>{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Total users" value={users.length} icon={UsersIcon} />
        <StatCard
          label="Members"
          value={memberCount}
          hint={`${counselorCount} counselors`}
          icon={UserCheckIcon}
          tone="lavender"
        />
        <StatCard label="Active this week" value={activeThisWeek} icon={ActivityIcon} />
        <StatCard
          label="Moods available"
          value={moods.filter((m) => m.isActive).length}
          hint={`${moods.length} total`}
          icon={SmileIcon}
          tone="lavender"
        />
      </div>

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader
              title={editingId ? "Edit mood" : "Add a mood"}
              subtitle="Moods appear on every member's daily check-in."
            />
            <form onSubmit={saveMood}>
              <CardBody className="space-y-4">
                <div className="flex gap-3 relative">
                  <button
                    type="button"
                    onClick={() => setShowEmojiPicker((prev) => !prev)}
                    className="w-12 h-12 shrink-0 rounded-ctl border border-line bg-white text-2xl flex items-center justify-center hover:bg-cream"
                    aria-label="Choose emoji"
                  >
                    {emoji}
                  </button>

                  {showEmojiPicker && (
                    <div className="absolute top-14 left-0 z-50" ref={emojiPickerRef}>
                      <EmojiPicker
                        onEmojiClick={(emojiData) => {
                          setEmoji(emojiData.emoji);
                          setShowEmojiPicker(false);
                        }}
                        emojiStyle="native"
                        previewConfig={{ showPreview: false }}
                        height={350}
                      />
                    </div>
                  )}
                  <input
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Mood name (e.g. Calm)"
                    className={inputClass}
                    required
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit">{editingId ? "Update mood" : "Add mood"}</Button>
                  {editingId && (
                    <Button variant="ghost" onClick={resetForm}>
                      Cancel
                    </Button>
                  )}
                </div>
              </CardBody>
            </form>
          </Card>

          <Card>
            <CardHeader title="All moods" />
            <CardBody className="pt-3">
              {moods.length === 0 ? (
                <EmptyState
                  icon={SmileIcon}
                  title="No moods yet"
                  text="Add the first one above."
                />
              ) : (
                <ul className="divide-y divide-line">
                  {moods.map((mood) => (
                    <li
                      key={mood._id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3"
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{mood.emoji}</span>
                        <span className="text-sm font-medium text-ink">{mood.name}</span>
                        {!mood.isActive && <Badge>Inactive</Badge>}
                      </div>
                      <div className="flex gap-1">
                        <Button size="sm" variant="ghost" onClick={() => startEdit(mood)}>
                          Edit
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => toggleActive(mood)}>
                          {mood.isActive ? "Deactivate" : "Activate"}
                        </Button>
                        <Button size="sm" variant="ghost" className="text-red-600 hover:bg-red-50" onClick={() => removeMood(mood._id)}>
                          Delete
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>

        <Card>
          <CardHeader title="Recent registrations" />
          <CardBody className="pt-3">
            {recent.length === 0 ? (
              <p className="text-sm text-ink-muted">No users yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {recent.map((u) => (
                  <li key={u._id} className="flex items-center gap-3 py-3">
                    <Avatar name={u.username} tone={roleOf(u) === "counselor" ? "lavender" : "sage"} />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink truncate">{u.username}</p>
                      <p className="text-xs text-ink-muted">
                        {new Date(u.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <Badge tone={roleOf(u) === "counselor" ? "info" : "neutral"}>
                      {roleOf(u)}
                    </Badge>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;
