import { useEffect, useState, useRef } from "react";
import api from "../../api/axios.js";
import AppShell from "../../components/AppShell.jsx";
import EmojiPicker from "emoji-picker-react";

const AdminDashboard = () => {
  const [moods, setMoods] = useState([]);
  const [name, setName] = useState("");
  const [emoji, setEmoji] = useState("🙂");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const emojiPickerRef = useRef(null);
  const load = async () => {
    const res = await api.get("/moods/admin");
    setMoods(res.data);
  };

  useEffect(() => {
    load()
      .catch(() => setError("Could not load moods"))
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        emojiPickerRef.current &&
        !emojiPickerRef.current.contains(event.target)
      ) {
        setShowEmojiPicker(false);
      }
    };
  
    document.addEventListener("mousedown", handleClickOutside);
  
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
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

  return (
    <AppShell>
      <div className="max-w-3xl mx-auto p-6 space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Admin moods</h1>
          <p className="text-slate-500 text-sm">
            Add the moods users can choose from on their daily check-in.
          </p>
        </div>

        {error && <p className="text-red-500 text-sm">{error}</p>}
        {message && <p className="text-green-600 text-sm">{message}</p>}

        <form onSubmit={saveMood} className="bg-white rounded-xl shadow-sm p-5 space-y-3">
          <h2 className="font-semibold">{editingId ? "Edit mood" : "Add mood"}</h2>
          <div className="flex gap-3">
            <button
              type="button"
              onClick={() => setShowEmojiPicker((prev) => !prev)}
              className="w-16 h-16 border rounded-lg text-3xl flex items-center justify-center hover:bg-slate-50">
              {emoji}
            </button>

            {showEmojiPicker && (
              <div className="absolute z-50 mt-2" ref={emojiPickerRef}>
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
              className="flex-1 border rounded-lg px-3 py-2"
              required
            />
          </div>
          <div className="flex gap-2">
            <button type="submit" className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm">
              {editingId ? "Update mood" : "Add mood"}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className="px-4 py-2 text-sm text-slate-500">
                Cancel
              </button>
            )}
          </div>
        </form>

        <section className="bg-white rounded-xl shadow-sm p-5">
          <h2 className="font-semibold mb-3">All moods</h2>
          {moods.length === 0 ? (
            <p className="text-sm text-slate-500">No moods yet. Add the first one above.</p>
          ) : (
            <div className="space-y-2">
              {moods.map((mood) => (
                <div key={mood._id} className="flex items-center justify-between border-b pb-2">
                  <div>
                    <span className="text-xl mr-2">{mood.emoji}</span>
                    <span className="font-medium">{mood.name}</span>
                    {!mood.isActive && (
                      <span className="ml-2 text-xs text-slate-400">inactive</span>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => startEdit(mood)} className="text-xs text-blue-600">
                      Edit
                    </button>
                    <button onClick={() => toggleActive(mood)} className="text-xs text-slate-500">
                      {mood.isActive ? "Deactivate" : "Activate"}
                    </button>
                    <button onClick={() => removeMood(mood._id)} className="text-xs text-red-500">
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
};

export default AdminDashboard;
