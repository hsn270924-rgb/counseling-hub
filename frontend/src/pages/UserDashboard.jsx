import { useEffect, useState } from "react";
import api from "../api/axios.js";
import AppShell from "../components/AppShell.jsx";

const ratings = [1, 2, 3, 4, 5];

const localDate = () => {
  const now = new Date();
  const tzOffset = now.getTimezoneOffset() * 60000;
  return new Date(now.getTime() - tzOffset).toISOString().slice(0, 10);
};

const UserDashboard = () => {
  const [moods, setMoods] = useState([]);
  const [selectedMood, setSelectedMood] = useState("");
  const [rating, setRating] = useState(3);
  const [note, setNote] = useState("");
  const [todayLog, setTodayLog] = useState(null);
  const [history, setHistory] = useState([]);
  const [counselors, setCounselors] = useState([]);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const date = localDate();
    const [moodRes, todayRes, historyRes, counselorRes] = await Promise.all([
      api.get("/moods"),
      api.get(`/mood-logs/today?logDate=${date}`),
      api.get("/mood-logs/me"),
      api.get("/auth/counselors"),
    ]);
    setMoods(moodRes.data);
    setTodayLog(todayRes.data);
    setHistory(historyRes.data.logs || []);
    setCounselors(counselorRes.data);
    if (todayRes.data) {
      setSelectedMood(todayRes.data.mood?._id || "");
      setRating(todayRes.data.rating || 3);
      setNote(todayRes.data.note || "");
    }
  };

  useEffect(() => {
    load()
      .catch(() => setError("Could not load dashboard data"))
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

  return (
    <AppShell>
      <div className="max-w-5xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Your dashboard</h1>
          <p className="text-slate-500 text-sm">Log how you feel today and connect with a counselor.</p>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {message && <p className="text-green-600 text-sm">{message}</p>}

        <form onSubmit={submitMood} className="bg-white rounded-xl shadow-sm p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Daily mood</h2>
            {todayLog && (
              <span className="text-xs bg-blue-50 text-blue-700 px-2 py-1 rounded">
                Logged today: {todayLog.mood?.emoji} {todayLog.mood?.name} ({todayLog.rating}/5)
              </span>
            )}
          </div>

          {moods.length === 0 ? (
            <p className="text-sm text-slate-500">No moods available yet. Ask an admin to add some.</p>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {moods.map((mood) => (
                <button
                  type="button"
                  key={mood._id}
                  onClick={() => setSelectedMood(mood._id)}
                  className={`border rounded-xl p-3 text-center ${
                    selectedMood === mood._id ? "border-blue-600 bg-blue-50" : "hover:bg-slate-50"
                  }`}
                >
                  <div className="text-2xl">{mood.emoji}</div>
                  <div className="text-sm font-medium mt-1">{mood.name}</div>
                </button>
              ))}
            </div>
          )}

          <div>
            <p className="text-sm font-medium mb-2">How strong is this feeling? (1-5)</p>
            <div className="flex gap-2">
              {ratings.map((value) => (
                <button
                  type="button"
                  key={value}
                  onClick={() => setRating(value)}
                  className={`w-10 h-10 rounded-full border ${
                    rating === value ? "bg-blue-600 text-white border-blue-600" : "hover:bg-slate-50"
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
            className="w-full border rounded-lg px-3 py-2 text-sm"
            rows={3}
          />

          <button
            type="submit"
            disabled={saving || moods.length === 0}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
          >
            {todayLog ? "Update today's mood" : "Save today's mood"}
          </button>
        </form>

        <div className="grid md:grid-cols-2 gap-6">
          <section className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold mb-3">Connect with a counselor</h2>
            {counselors.length === 0 ? (
              <p className="text-sm text-slate-500">No counselors are available yet.</p>
            ) : (
              <div className="space-y-3">
                {counselors.map((c) => (
                  <div key={c._id} className="flex items-center justify-between border-b pb-3 last:border-0">
                    <div>
                      <p className="font-medium">{c.username}</p>
                      <p className="text-xs text-slate-500">{c.email}</p>
                    </div>
                    {c.connectionStatus === "accepted" ? (
                      <span className="text-xs text-green-700 bg-green-50 px-2 py-1 rounded">Connected</span>
                    ) : c.connectionStatus === "pending" ? (
                      <span className="text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded">Pending</span>
                    ) : (
                      <button
                        onClick={() => connect(c._id)}
                        className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded"
                      >
                        Connect
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-xl shadow-sm p-5">
            <h2 className="font-semibold mb-3">Recent moods</h2>
            {history.length === 0 ? (
              <p className="text-sm text-slate-500">No mood logs yet.</p>
            ) : (
              <div className="space-y-2 max-h-80 overflow-y-auto">
                {history.map((log) => (
                  <div key={log._id} className="flex items-center justify-between text-sm border-b pb-2">
                    <span>
                      {log.mood?.emoji} {log.mood?.name}
                    </span>
                    <span className="text-slate-500">
                      {log.rating}/5 · {log.logDate}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
};

export default UserDashboard;
