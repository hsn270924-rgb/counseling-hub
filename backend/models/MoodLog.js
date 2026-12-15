import mongoose from "mongoose";

const moodLogSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    mood: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Mood",
      required: true,
    },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
    },
    note: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500,
    },
    // YYYY-MM-DD in the user's local day so they can log once per calendar day
    logDate: {
      type: String,
      required: true,
    },
  },
  { timestamps: true }
);

moodLogSchema.index({ user: 1, logDate: 1 }, { unique: true });

const MoodLog = mongoose.model("MoodLog", moodLogSchema);

export default MoodLog;
