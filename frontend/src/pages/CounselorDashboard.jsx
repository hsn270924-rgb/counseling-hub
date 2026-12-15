import { useEffect, useState } from "react";
import api from "../api/axios.js";
import AppShell from "../components/AppShell.jsx";

const CounselorDashboard = () => {
  const [clients, setClients] = useState([]);
  const [overall, setOverall] = useState(null);
  const [requests, setRequests] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");

  const load = async () => {
    const [clientRes, requestRes] = await Promise.all([
      api.get("/mood-logs/clients"),
      api.get("/requests/incoming"),
    ]);
    setClients(clientRes.data.clients || []);
    setOverall(clientRes.data.overall);
    setRequests(requestRes.data);
  };

  useEffect(() => {
    load()
      .catch(() => setError("Could not load counselor dashboard"))
      .finally(() => setPageLoading(false));
  }, []);

  const respondToRequest = async (requestId, action) => {
    try {
      await api.patch(`/requests/${requestId}`, { action });
      await load();
      setSelected(null);
      setDetail(null);
    } catch (err) {
      setError(err.response?.data?.message || "Could not update request");
    }
  };

  const openClient = async (userId) => {
    setSelected(userId);
    try {
      const res = await api.get(`/mood-logs/clients/${userId}`);
      setDetail(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Could not load client moods");
    }
  };

  return (
    <AppShell>
      <div className="max-w-6xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Counselor dashboard</h1>
          <p className="text-slate-500 text-sm">
            Accept counseling requests and monitor connected users' daily moods.
          </p>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}

        <div className="grid sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-xs text-slate-500">Connected users</p>
            <p className="text-2xl font-semibold">{clients.length}</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-xs text-slate-500">Overall mood average</p>
            <p className="text-2xl font-semibold">{overall?.averageRating || 0}/5</p>
            <p className="text-xs text-slate-400">{overall?.count || 0} logs</p>
          </div>
          <div className="bg-white rounded-xl p-4 shadow-sm">
            <p className="text-xs text-slate-500">Pending requests</p>
            <p className="text-2xl font-semibold">{requests.length}</p>
          </div>
        </div>

        {overall?.byMood?.length > 0 && (
          <section className="bg-white rounded-xl p-5 shadow-sm">
            <h2 className="font-semibold mb-3">Average by mood</h2>
            <div className="grid sm:grid-cols-3 gap-3">
              {overall.byMood.map((item) => (
                <div key={item.mood?._id || item.mood?.name} className="border rounded-lg p-3">
                  <p className="font-medium">
                    {item.mood?.emoji} {item.mood?.name}
                  </p>
                  <p className="text-sm text-slate-500">
                    Avg {item.averageRating}/5 · {item.count} logs
                  </p>
                </div>
              ))}
            </div>
          </section>
        )}

        {requests.length > 0 && (
          <section className="bg-white rounded-xl p-5 shadow-sm">
            <h2 className="font-semibold mb-3">Counseling requests</h2>
            <div className="space-y-3">
              {requests.map((r) => (
                <div key={r._id} className="flex items-center justify-between border-b pb-3">
                  <span className="font-medium">{r.sender.username}</span>
                  <div className="flex gap-2">
                    <button
                      onClick={() => respondToRequest(r._id, "accept")}
                      className="text-xs bg-blue-600 text-white px-3 py-1.5 rounded"
                    >
                      Accept
                    </button>
                    <button
                      onClick={() => respondToRequest(r._id, "reject")}
                      className="text-xs bg-gray-200 px-3 py-1.5 rounded"
                    >
                      Reject
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <div className="grid md:grid-cols-2 gap-6">
          <section className="bg-white rounded-xl p-5 shadow-sm">
            <h2 className="font-semibold mb-3">Connected users</h2>
            {clients.length === 0 ? (
              <p className="text-sm text-slate-500">No connected users yet. Accept a request to start.</p>
            ) : (
              <div className="space-y-2">
                {clients.map((c) => (
                  <button
                    key={c.user._id}
                    onClick={() => openClient(c.user._id)}
                    className={`w-full text-left border rounded-lg p-3 hover:bg-slate-50 ${
                      selected === c.user._id ? "border-blue-600 bg-blue-50" : ""
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{c.user.username}</p>
                      <p className="text-sm text-blue-700">Avg {c.averages.averageRating || 0}/5</p>
                    </div>
                    <p className="text-xs text-slate-500 mt-1">
                      {c.lastLog
                        ? `Last: ${c.lastLog.mood?.emoji} ${c.lastLog.mood?.name} (${c.lastLog.rating}/5) on ${c.lastLog.logDate}`
                        : "No mood logs yet"}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>

          <section className="bg-white rounded-xl p-5 shadow-sm">
            <h2 className="font-semibold mb-3">User mood detail</h2>
            {!detail ? (
              <p className="text-sm text-slate-500">Select a connected user to see their moods and averages.</p>
            ) : (
              <div className="space-y-4">
                <div>
                  <p className="font-medium">{detail.user.username}</p>
                  <p className="text-sm text-slate-500">
                    Average {detail.averages.averageRating || 0}/5 across {detail.averages.count} days
                  </p>
                </div>
                {detail.averages.byMood?.length > 0 && (
                  <div className="space-y-2">
                    {detail.averages.byMood.map((item) => (
                      <div key={item.mood?._id || item.mood?.name} className="flex justify-between text-sm">
                        <span>
                          {item.mood?.emoji} {item.mood?.name}
                        </span>
                        <span>
                          {item.averageRating}/5 ({item.count})
                        </span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="max-h-64 overflow-y-auto space-y-2">
                  {detail.logs.map((log) => (
                    <div key={log._id} className="text-sm border-b pb-2">
                      <div className="flex justify-between">
                        <span>
                          {log.mood?.emoji} {log.mood?.name}
                        </span>
                        <span className="text-slate-500">
                          {log.rating}/5 · {log.logDate}
                        </span>
                      </div>
                      {log.note && <p className="text-xs text-slate-500 mt-1">{log.note}</p>}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        </div>
      </div>
    </AppShell>
  );
};

export default CounselorDashboard;
