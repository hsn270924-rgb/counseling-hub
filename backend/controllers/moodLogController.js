import Mood from "../models/Mood.js";
import MoodLog from "../models/MoodLog.js";
import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import { getRoleName } from "../utils/roles.js";

const todayString = (value) => {
  if (value && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  return new Date().toISOString().slice(0, 10);
};

const toAverages = (logs) => {
  if (!logs.length) {
    return { count: 0, averageRating: 0, byMood: [] };
  }

  const total = logs.reduce((sum, log) => sum + log.rating, 0);
  const grouped = {};

  for (const log of logs) {
    const moodId = log.mood?._id?.toString() || "unknown";
    if (!grouped[moodId]) {
      grouped[moodId] = {
        mood: log.mood,
        count: 0,
        total: 0,
      };
    }
    grouped[moodId].count += 1;
    grouped[moodId].total += log.rating;
  }

  return {
    count: logs.length,
    averageRating: Number((total / logs.length).toFixed(2)),
    byMood: Object.values(grouped).map((g) => ({
      mood: g.mood,
      count: g.count,
      averageRating: Number((g.total / g.count).toFixed(2)),
    })),
  };
};

export const upsertTodayLog = async (req, res) => {
  try {
    if (getRoleName(req.user) !== "user") {
      return res.status(403).json({ message: "Only users can submit daily moods" });
    }

    const { moodId, rating, note, logDate } = req.body;
    if (!moodId || rating == null) {
      return res.status(400).json({ message: "Mood and rating are required" });
    }

    const numericRating = Number(rating);
    if (Number.isNaN(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({ message: "Rating must be between 1 and 5" });
    }

    const mood = await Mood.findById(moodId);
    if (!mood || !mood.isActive) {
      return res.status(400).json({ message: "Invalid mood" });
    }

    const date = todayString(logDate);
    const log = await MoodLog.findOneAndUpdate(
      { user: req.user._id, logDate: date },
      {
        mood: mood._id,
        rating: numericRating,
        note: note?.trim() || "",
      },
      { new: true, upsert: true, runValidators: true }
    ).populate("mood", "name emoji");

    res.json(log);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyLogs = async (req, res) => {
  try {
    const logs = await MoodLog.find({ user: req.user._id })
      .populate("mood", "name emoji")
      .sort({ logDate: -1 })
      .limit(90);
    res.json({ logs, averages: toAverages(logs) });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getTodayLog = async (req, res) => {
  try {
    const date = todayString(req.query.logDate);
    const log = await MoodLog.findOne({ user: req.user._id, logDate: date }).populate(
      "mood",
      "name emoji"
    );
    res.json(log);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const getClientIdsForCounselor = async (counselorId) => {
  const conversations = await Conversation.find({ participants: counselorId });
  const ids = conversations.flatMap((c) =>
    c.participants
      .map((p) => p.toString())
      .filter((id) => id !== counselorId.toString())
  );
  return [...new Set(ids)];
};

export const getCounselorClients = async (req, res) => {
  try {
    const clientIds = await getClientIdsForCounselor(req.user._id);
    const clients = await User.find({ _id: { $in: clientIds } })
      .select("username email avatar isOnline lastSeen")
      .populate("role_id", "name");

    const users = clients.filter((u) => u.role_id?.name === "user");
    const logs = await MoodLog.find({ user: { $in: users.map((u) => u._id) } })
      .populate("mood", "name emoji")
      .sort({ logDate: -1 });

    const logsByUser = {};
    for (const log of logs) {
      const id = log.user.toString();
      if (!logsByUser[id]) logsByUser[id] = [];
      logsByUser[id].push(log);
    }

    const clientSummaries = users.map((u) => {
      const userLogs = logsByUser[u._id.toString()] || [];
      const averages = toAverages(userLogs);
      return {
        user: u,
        lastLog: userLogs[0] || null,
        averages,
      };
    });

    const allLogs = logs.filter((l) =>
      users.some((u) => u._id.toString() === l.user.toString())
    );

    res.json({
      clients: clientSummaries,
      overall: toAverages(allLogs),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getClientMoodDetail = async (req, res) => {
  try {
    const clientIds = await getClientIdsForCounselor(req.user._id);
    if (!clientIds.includes(req.params.userId)) {
      return res.status(403).json({ message: "This user is not connected to you" });
    }

    const client = await User.findById(req.params.userId).select("username email avatar");
    if (!client) return res.status(404).json({ message: "User not found" });

    const logs = await MoodLog.find({ user: client._id })
      .populate("mood", "name emoji")
      .sort({ logDate: -1 })
      .limit(90);

    res.json({
      user: client,
      logs,
      averages: toAverages(logs),
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
