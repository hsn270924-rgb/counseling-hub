import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircleIcon, SparklesIcon } from "lucide-react";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageSkeleton,
  inputClass,
} from "../components/ui.jsx";

const ratings = [1, 2, 3, 4, 5];

const INSIGHTS = [
  "Small, steady habits matter more than big, rare efforts.",
  "Naming a feeling is often the first step to easing it.",
  "A few slow breaths can change how the next hour feels.",
  "Rest is productive. You are allowed to pause.",
  "Talking to someone you trust lightens what you carry.",
  "Progress is not a straight line, and that is okay.",
  "Notice one thing today that went a little better than expected.",
];

const dateKey = (d) => {
  const tz = d.getTimezoneOffset() * 60000;
  return new Date(d.getTime() - tz).toISOString().slice(0, 10);
};
const localDate = () => dateKey(new Date());

const greeting = () => {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
};

// Last 7 calendar days (oldest first) with that day's log if any
const buildWeek = (history) => {
  const byDate = {};
  history.forEach((log) => {
    byDate[log.logDate] = log;
  });
  const days = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = dateKey(d);
    days.push({
      key,
      label: d.toLocaleDateString(undefined, { weekday: "short" }),
      log: byDate[key] || null,
    });
  }
  return days;
};

const WeeklyChart = ({ history }) => {
  const week = buildWeek(history);
  const logged = week.filter((d) => d.log);
  return (
    <div>
      <div className="flex items-end gap-2 sm:gap-3 h-36">
        {week.map((day) => (
          <div key={day.key} className="flex-1 flex flex-col items-center justify-end h-full gap-2">
            <span className="text-base leading-none h-5">{day.log?.mood?.emoji || ""}</span>
            <div className="w-full flex-1 flex items-end">
              <div
                className={`w-full rounded-lg ${day.log ? "bg-sage-300" : "bg-sage-100"}`}
                style={{ height: day.log ? `${(day.log.rating / 5) * 100}%` : "6px" }}
                title={day.log ? `${day.log.mood?.name} · ${day.log.rating}/5` : "No log"}
              />
            </div>
            <span className="text-xs text-ink-muted">{day.label}</span>
          </div>
        ))}
      </div>
      <p className="text-xs text-ink-muted mt-4">
        {logged.length === 0
          ? "Log your mood to start seeing your week here."
          : `${logged.length} of 7 days logged this week.`}
      </p>
    </div>
  );
};

const UserDashboard = () => {
  const { user } = useAuth();
  const [moods, setMoods] = useState([]);
  const [selectedMood, setSelectedMood] = useState("");
  const [rating, setRating] = useState(3);
  const [note, setNote] = useState("");
  const [todayLog, setTodayLog] = useState(null);
  const [history, setHistory] = useState([]);
  const [counselors, setCounselors] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const date = localDate();
    const [moodRes, todayRes, historyRes, counselorRes, contactRes] = await Promise.all([
      api.get("/moods"),
      api.get(`/mood-logs/today?logDate=${date}`),
      api.get("/mood-logs/me"),
      api.get("/auth/counselors"),
      api.get("/requests/contacts"),
    ]);
    setMoods(moodRes.data);
    setTodayLog(todayRes.data);
    setHistory(historyRes.data.logs || []);
    setCounselors(counselorRes.data);
    setContacts(contactRes.data || []);
    if (todayRes.data) {
      setSelectedMood(todayRes.data.mood?._id || "");
      setRating(todayRes.data.rating || 3);
      setNote(todayRes.data.note || "");
    }
  };

  useEffect(() => {
    load()
      .catch(() => setError("Could not load dashboard data"))
      .finally(() => setLoading(false));
  }, []);

  const submitMood = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");
    if (!selectedMood) {
      setError("Please select a mood");
      return;
    }
    setSaving(true);
    try {
      const res = await api.post("/mood-logs", {
        moodId: selectedMood,
        rating,
        note,
        logDate: localDate(),
      });
      setTodayLog(res.data);
      setMessage("Today's mood saved");
      const historyRes = await api.get("/mood-logs/me");
      setHistory(historyRes.data.logs || []);
    } catch (err) {
      setError(err.response?.data?.message || "Could not save mood");
    } finally {
      setSaving(false);
    }
  };

  const connect = async (counselorId) => {
    setError("");
    try {
      await api.post(`/requests/${counselorId}`);
      setCounselors((prev) =>
        prev.map((c) => (c._id === counselorId ? { ...c, connectionStatus: "pending" } : c))
      );
    } catch (err) {
      setError(err.response?.data?.message || "Could not send request");
    }
  };

  if (loading) return <PageSkeleton />;

  const insight = INSIGHTS[Math.floor(Date.now() / 86400000) % INSIGHTS.length];
  const otherPerson = (conv) =>
    conv.participants?.find((p) => p._id !== user?._id) || conv.participants?.[0];
  const preview = (conv) => {
    const m = conv.lastMessage;
    if (!m) return "No messages yet";
    if (m.isDeleted) return "Message deleted";
    return m.text || "Attachment";
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-ink">
          {greeting()}, {user?.username}
        </h1>
        <p className="text-sm text-ink-muted mt-1">Take a moment to check in with yourself.</p>
      </div>

      <div className="flex items-start gap-3 rounded-card bg-lavender-soft px-5 py-4">
        <SparklesIcon size={18} className="text-lavender-deep mt-0.5 shrink-0" />
        <p className="text-sm text-ink-soft">{insight}</p>
      </div>

      {error && <Alert>{error}</Alert>}
      {message && <Alert tone="success">{message}</Alert>}

      <div className="grid lg:grid-cols-3 gap-6 items-start">
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader
              title="How are you feeling today?"
              action={
                todayLog && (
                  <Badge tone="success">
                    Logged {todayLog.mood?.emoji} {todayLog.mood?.name}
                  </Badge>
                )
              }
            />
            <form onSubmit={submitMood}>
              <CardBody className="space-y-6">
                {moods.length === 0 ? (
                  <p className="text-sm text-ink-muted">
                    No moods available yet. Ask an admin to add some.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {moods.map((mood) => (
                      <button
                        type="button"
                        key={mood._id}
                        onClick={() => setSelectedMood(mood._id)}
                        className={`flex items-center gap-2 rounded-full border px-4 py-2 text-sm transition-colors ${
                          selectedMood === mood._id
                            ? "border-sage bg-mint text-sage-800 font-medium"
                            : "border-line bg-white text-ink-soft hover:bg-cream"
                        }`}
                      >
                        <span className="text-lg leading-none">{mood.emoji}</span>
                        {mood.name}
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <p className="text-sm text-ink-soft mb-2.5">How strong is this feeling?</p>
                  <div className="flex gap-2">
                    {ratings.map((value) => (
                      <button
                        type="button"
                        key={value}
                        onClick={() => setRating(value)}
                        className={`w-10 h-10 rounded-full border text-sm transition-colors ${
                          rating === value
                            ? "bg-sage text-white border-sage"
                            : "border-line bg-white text-ink-soft hover:bg-cream"
                        }`}
                      >
                        {value}
                      </button>
                    ))}
                  </div>
                </div>

                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional note for your counselor"
                  className={inputClass}
                  rows={3}
                />

                <Button type="submit" disabled={saving || moods.length === 0}>
                  {todayLog ? "Update today's mood" : "Save today's mood"}
                </Button>
              </CardBody>
            </form>
          </Card>

          <Card>
            <CardHeader title="Your week" subtitle="Mood strength over the last 7 days" />
            <CardBody>
              <WeeklyChart history={history} />
            </CardBody>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader
              title="Recent conversations"
              action={
                <Link to="/messages" className="text-sm font-medium text-sage hover:text-sage-700">
                  Open
                </Link>
              }
            />
            <CardBody className="pt-3">
              {contacts.length === 0 ? (
                <EmptyState
                  icon={MessageCircleIcon}
                  title="No conversations yet"
                  text="Connect with a counselor to start chatting."
                />
              ) : (
                <ul className="divide-y divide-line">
                  {contacts.slice(0, 3).map((conv) => {
                    const other = otherPerson(conv);
                    return (
                      <li key={conv._id}>
                        <Link to="/messages" className="flex items-center gap-3 py-3">
                          <Avatar name={other?.username} />
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-ink truncate">{other?.username}</p>
                            <p className="text-xs text-ink-muted truncate">{preview(conv)}</p>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader title="Counselors" subtitle="Connect with someone who can support you" />
            <CardBody className="pt-3">
              {counselors.length === 0 ? (
                <p className="text-sm text-ink-muted">No counselors are available yet.</p>
              ) : (
                <ul className="divide-y divide-line">
                  {counselors.map((c) => (
                    <li key={c._id} className="flex items-center justify-between gap-3 py-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={c.username} tone="lavender" />
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-ink truncate">{c.username}</p>
                          <p className="text-xs text-ink-muted truncate">{c.email}</p>
                        </div>
                      </div>
                      {c.connectionStatus === "accepted" ? (
                        <Badge tone="success">Connected</Badge>
                      ) : c.connectionStatus === "pending" ? (
                        <Badge tone="warning">Pending</Badge>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => connect(c._id)}>
                          Connect
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default UserDashboard;
