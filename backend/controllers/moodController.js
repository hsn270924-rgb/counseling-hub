import Mood from "../models/Mood.js";
import MoodLog from "../models/MoodLog.js";

export const listActiveMoods = async (req, res) => {
  try {
    const moods = await Mood.find({ isActive: true }).sort({ name: 1 });
    res.json(moods);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const listAllMoods = async (req, res) => {
  try {
    const moods = await Mood.find().sort({ createdAt: -1 });
    res.json(moods);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const createMood = async (req, res) => {
  try {
    const { name, emoji } = req.body;
    if (!name?.trim()) {
      return res.status(400).json({ message: "Mood name is required" });
    }

    const existing = await Mood.findOne({ name: name.trim() });
    if (existing) {
      return res.status(400).json({ message: "A mood with this name already exists" });
    }

    const mood = await Mood.create({
      name: name.trim(),
      emoji: emoji?.trim() || "🙂",
    });
    res.status(201).json(mood);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updateMood = async (req, res) => {
  try {
    const { name, emoji, isActive } = req.body;
    const mood = await Mood.findById(req.params.id);
    if (!mood) return res.status(404).json({ message: "Mood not found" });

    if (name?.trim()) mood.name = name.trim();
    if (emoji !== undefined) mood.emoji = emoji.trim() || mood.emoji;
    if (typeof isActive === "boolean") mood.isActive = isActive;

    await mood.save();
    res.json(mood);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deleteMood = async (req, res) => {
  try {
    const mood = await Mood.findById(req.params.id);
    if (!mood) return res.status(404).json({ message: "Mood not found" });

    const used = await MoodLog.exists({ mood: mood._id });
    if (used) {
      mood.isActive = false;
      await mood.save();
      return res.json({
        mood,
        message: "Mood is in use, so it was deactivated instead of deleted",
      });
    }

    await mood.deleteOne();
    res.json({ message: "Mood deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
