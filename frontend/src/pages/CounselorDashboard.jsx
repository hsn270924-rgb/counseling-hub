import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MessageCircleIcon, UsersIcon, SmileIcon, InboxIcon } from "lucide-react";
import api from "../api/axios.js";
import { useAuth } from "../context/AuthContext.jsx";
import {
  Alert,
  Avatar,
  Button,
  Card,
  CardBody,
  CardHeader,
  EmptyState,
  PageHeader,
  PageSkeleton,
  StatCard,
} from "../components/ui.jsx";

const CounselorDashboard = () => {
  const { user } = useAuth();
  const [clients, setClients] = useState([]);
  const [overall, setOverall] = useState(null);
  const [requests, setRequests] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [selected, setSelected] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = async () => {
    const [clientRes, requestRes, contactRes] = await Promise.all([
      api.get("/mood-logs/clients"),
      api.get("/requests/incoming"),
      api.get("/requests/contacts"),
    ]);
    setClients(clientRes.data.clients || []);
    setOverall(clientRes.data.overall);
    setRequests(requestRes.data);
    setContacts(contactRes.data || []);
  };

  useEffect(() => {
    load()
      .catch(() => setError("Could not load counselor dashboard"))
      .finally(() => setLoading(false));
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

  if (loading) return <PageSkeleton />;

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
      <PageHeader
        title={`Welcome, ${user?.username}`}
        subtitle="A quiet overview of the people you support."
      />

      {error && <Alert>{error}</Alert>}

      <div className="grid sm:grid-cols-3 gap-4">
        <StatCard label="Active clients" value={clients.length} icon={UsersIcon} />
        <StatCard
          label="Average mood"
          value={`${overall?.averageRating || 0}/5`}
          hint={`${overall?.count || 0} logs`}
          icon={SmileIcon}
          tone="lavender"
        />
        <StatCard label="Pending requests" value={requests.length} icon={InboxIcon} />
      </div>

      {requests.length > 0 && (
        <Card>
          <CardHeader title="Counseling requests" subtitle="People waiting to connect with you" />
          <CardBody className="pt-3">
            <ul className="divide-y divide-line">
              {requests.map((r) => (
                <li key={r._id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={r.sender.username} />
                    <span className="text-sm font-medium text-ink truncate">{r.sender.username}</span>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <Button size="sm" onClick={() => respondToRequest(r._id, "accept")}>
                      Accept
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => respondToRequest(r._id, "reject")}>
                      Reject
                    </Button>
                  </div>
                </li>
              ))}
            </ul>
          </CardBody>
        </Card>
      )}

      <div className="grid lg:grid-cols-5 gap-6 items-start">
        <Card className="lg:col-span-2">
          <CardHeader title="Your clients" subtitle="Select someone to see their moods" />
          <CardBody className="pt-3">
            {clients.length === 0 ? (
              <EmptyState
                icon={UsersIcon}
                title="No clients yet"
                text="Accept a request to start supporting someone."
              />
            ) : (
              <ul className="space-y-1.5">
                {clients.map((c) => (
                  <li key={c.user._id}>
                    <button
                      type="button"
                      onClick={() => openClient(c.user._id)}
                      className={`w-full text-left rounded-ctl p-3 transition-colors ${
                        selected === c.user._id ? "bg-mint" : "hover:bg-cream"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Avatar name={c.user.username} />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-sm font-medium text-ink truncate">{c.user.username}</p>
                            <span className="text-xs text-ink-muted shrink-0">
                              Avg {c.averages.averageRating || 0}/5
                            </span>
                          </div>
                          <p className="text-xs text-ink-muted truncate mt-0.5">
                            {c.lastLog
                              ? `${c.lastLog.mood?.emoji} ${c.lastLog.mood?.name} · ${c.lastLog.logDate}`
                              : "No mood logs yet"}
                          </p>
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </CardBody>
        </Card>

        <Card className="lg:col-span-3">
          <CardHeader title="Mood detail" />
          <CardBody>
            {!detail ? (
              <p className="text-sm text-ink-muted">
                Select a client to see their moods and averages.
              </p>
            ) : (
              <div className="space-y-6">
                <div className="flex items-center gap-3">
                  <Avatar name={detail.user.username} size={44} />
                  <div>
                    <p className="font-semibold text-ink">{detail.user.username}</p>
                    <p className="text-sm text-ink-muted">
                      Average {detail.averages.averageRating || 0}/5 across {detail.averages.count} days
                    </p>
                  </div>
                </div>

                {detail.averages.byMood?.length > 0 && (
                  <div className="flex flex-wrap gap-2">
                    {detail.averages.byMood.map((item) => (
                      <span
                        key={item.mood?._id || item.mood?.name}
                        className="rounded-full bg-cream border border-line px-3 py-1 text-xs text-ink-soft"
                      >
                        {item.mood?.emoji} {item.mood?.name} · {item.averageRating}/5 ({item.count})
                      </span>
                    ))}
                  </div>
                )}

                <ul className="max-h-72 overflow-y-auto divide-y divide-line">
                  {detail.logs.map((log) => (
                    <li key={log._id} className="py-3">
                      <div className="flex justify-between text-sm">
                        <span className="text-ink">
                          {log.mood?.emoji} {log.mood?.name}
                        </span>
                        <span className="text-ink-muted">
                          {log.rating}/5 · {log.logDate}
                        </span>
                      </div>
                      {log.note && <p className="text-xs text-ink-muted mt-1">{log.note}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </CardBody>
        </Card>
      </div>

      {overall?.byMood?.length > 0 && (
        <Card>
          <CardHeader title="Mood overview" subtitle="Average strength across all your clients" />
          <CardBody>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {overall.byMood.map((item) => (
                <div
                  key={item.mood?._id || item.mood?.name}
                  className="rounded-ctl bg-cream px-4 py-3"
                >
                  <p className="text-sm font-medium text-ink">
                    {item.mood?.emoji} {item.mood?.name}
                  </p>
                  <p className="text-xs text-ink-muted mt-0.5">
                    Avg {item.averageRating}/5 · {item.count} logs
                  </p>
                </div>
              ))}
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardHeader
          title="Recent messages"
          action={
            <Link to="/messages" className="text-sm font-medium text-sage hover:text-sage-700">
              Open messages
            </Link>
          }
        />
        <CardBody className="pt-3">
          {contacts.length === 0 ? (
            <EmptyState icon={MessageCircleIcon} title="No conversations yet" />
          ) : (
            <ul className="divide-y divide-line">
              {contacts.slice(0, 4).map((conv) => {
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
    </div>
  );
};

export default CounselorDashboard;
