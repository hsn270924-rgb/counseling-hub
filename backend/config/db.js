import mongoose from "mongoose";

// This function's only job is to open one connection to MongoDB when the
// server starts. We call it once from server.js. Keeping it in its own
// file means server.js doesn't get cluttered with connection details.
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`MongoDB connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`MongoDB connection failed: ${error.message}`);
    // If the DB can't connect, the app is useless - exit so it's obvious
    // something is wrong (instead of running with a broken DB layer).
    process.exit(1);
  }
};

export default connectDB;
