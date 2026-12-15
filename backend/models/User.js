import mongoose from "mongoose";

// A Mongoose "Schema" describes the shape of a document in MongoDB -
// what fields it has, their types, and validation rules.
const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      minlength: 3,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    password: {
      type: String,
      required: true, // stored as a bcrypt HASH, never plain text
    },
    role_id: {
      type: mongoose.Schema.Types.ObjectId, // reference to the Role model
      ref: "Role",
      required: true, // user must have a role
    },
    avatar: {
      type: String,
      default: "", // Cloudinary URL, optional
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    lastSeen: {
      type: Date,
      default: Date.now,
    },
    is_active: {
      type: Boolean,
      default: true,
    }
  },
  { timestamps: true } // adds createdAt / updatedAt automatically
);

// "model()" turns the schema into an actual model we can query
// (User.find(), User.create(), etc). Mongoose will create a "users"
// collection in MongoDB automatically (lowercase + pluralized).
const User = mongoose.model("User", userSchema);

export default User;
