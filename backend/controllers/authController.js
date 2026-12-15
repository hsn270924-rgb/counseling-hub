import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import crypto from 'crypto';
import { User, Role, PasswordReset } from "../models/index.js"; // destructuring import
import ChatRequest from "../models/ChatRequest.js";
import { getRoleName } from "../utils/roles.js";
import { sendEmail } from "../services/emailService.js";

const formatUser = (user, roleName, accessToken, refreshToken) => ({
  _id: user._id,
  username: user.username,
  email: user.email,
  role: roleName,
  avatar: user.avatar,
  ...(accessToken ? { accessToken } : {}),
  ...(refreshToken ? { refreshToken } : {})
});

// Helper: creates a signed JWT containing the user's id.
// The frontend will store this token and send it back on every request
// (in the Authorization header) to prove "I am this logged-in user".
const accessToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "10m",
  });
};

const refreshToken = (userId) => {
  return jwt.sign({ id: userId }, process.env.JWT_REFRESH_SECRET, {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRY || "7d",
  });
};

// POST /api/auth/register
export const register = async (req, res) => {
  try {
    const { username, email, password, role } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ message: "All fields are required" });
    }

    const requestedRole = (role || "user").toLowerCase();
    if (requestedRole === "admin" || requestedRole === "administrator") {
      return res.status(400).json({ message: "You cannot register as admin" });
    }

    const roleData = await Role.findOne({ name: requestedRole });
    if (!roleData) {
      return res.status(400).json({ message: "Invalid role" });
    }

    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    });
    if (existingUser) {
      return res
        .status(400)
        .json({ message: "Username or email already in use" });
    }

    // NEVER store plain-text passwords. bcrypt.hash scrambles it one-way,
    // so even if the database leaks, the original password can't be recovered.
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      role_id: roleData._id,
    });

    res.status(201).json(formatUser(user, roleData.name, accessToken(user._id), refreshToken(user._id)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// POST /api/auth/login
export const login = async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email, is_active: true }).populate("role_id", "name");
    if (!user) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    // bcrypt.compare re-hashes the entered password with the same salt
    // stored inside user.password and checks if they match.
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(400).json({ message: "Invalid email or password" });
    }

    res.json(formatUser(user, user.role_id?.name, accessToken(user._id), refreshToken(user._id)));
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// GET /api/auth/me  (requires the "protect" middleware)
export const getMe = async (req, res) => {
  res.json(formatUser(req.user, getRoleName(req.user)));
};

// GET /api/auth/search?query=someName
// Used to find users to send a chat request to.
export const searchUsers = async (req, res) => {
  try {
    const { query } = req.query;
    if (!query) return res.json([]);

    const users = await User.find({
      username: { $regex: query, $options: "i" }, // case-insensitive partial match
      _id: { $ne: req.user._id }, // don't return yourself
    })
      .select("username email avatar isOnline role_id")
      .populate("role_id", "name")
      .limit(20);

    const requesterRole = getRoleName(req.user);
    const filtered = users.filter((u) => {
      const targetRole = u.role_id?.name;
      if (requesterRole === "user") return targetRole === "counselor";
      if (requesterRole === "counselor") return targetRole === "user";
      return true;
    }).slice(0, 10);

    res.json(
      filtered.map((u) => ({
        _id: u._id,
        username: u.username,
        email: u.email,
        avatar: u.avatar,
        isOnline: u.isOnline,
        role: u.role_id?.name,
      }))
    );
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const listCounselors = async (req, res) => {
  try {
    const counselorRole = await Role.findOne({ name: "counselor" });
    if (!counselorRole) return res.json([]);

    const counselors = await User.find({
      role_id: counselorRole._id,
      _id: { $ne: req.user._id },
    }).select("username email avatar isOnline");

    const requests = await ChatRequest.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    });

    const withStatus = counselors.map((c) => {
      const request = requests.find(
        (r) =>
          r.sender.toString() === c._id.toString() ||
          r.receiver.toString() === c._id.toString()
      );
      return {
        _id: c._id,
        username: c.username,
        email: c.email,
        avatar: c.avatar,
        isOnline: c.isOnline,
        connectionStatus: request?.status || "none",
        requestId: request?._id || null,
      };
    });

    res.json(withStatus);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

//GET /api/auth/admin/listUsers
export const listUsers = async (req, res) => {
  try {
    const { role } = req.query;

    // Only allow these roles as filters
    const allowedRoles = ["user", "counselor"];

    if (role && !allowedRoles.includes(role)) {
      return res.status(400).json({
        message: "Invalid role filter.",
      });
    }

    let query = {
      // is_active: true,
    };

    if (role) {
      const roleDoc = await Role.findOne({ name: role });

      if (!roleDoc) {
        return res.status(404).json({
          message: "Role not found.",
        });
      }

      query.role_id = roleDoc._id;
    } else {
      // Get user and counselor roles only
      const roles = await Role.find({
        name: { $in: ["user", "counselor"] },
      }).select("_id");

      query.role_id = {
        $in: roles.map((role) => role._id),
      };
    }

    const users = await User.find(query)
      .select("-password")
      .populate("role_id", "name");

    return res.status(200).json({
      users,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const updateUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { is_active } = req.body;

    if (typeof is_active !== "boolean") {
      return res.status(400).json({
        message: "is_active must be a boolean.",
      });
    }

    const user = await User.findByIdAndUpdate(
      id,
      { is_active },
      { new: true }
    ).select("-password");

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    return res.status(200).json({
      message: "User status updated successfully.",
      user,
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
};

export const refreshAccessToken = async (req, res) => {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(401).json({
        message: "Refresh token is required",
      });
    }

    const decoded = jwt.verify(
      refreshToken,
      process.env.JWT_REFRESH_SECRET
    );

    const accessToken = jwt.sign(
      { id: decoded.id },
      process.env.JWT_SECRET,
      {
        expiresIn: process.env.ACCESS_TOKEN_EXPIRY || "10m",
      }
    );

    return res.status(200).json({
      accessToken,
    });
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Refresh token expired. Please login again.",
      });
    }

    return res.status(401).json({
      message: "Invalid refresh token",
    });
  }
};

export const forgotPassword = async (req, res) => {
  try {
    const {email} = req.body;
    if(!email){
      return res.status(400).json({
        message: "Please Provide Valid Email"
      });
    }

    const getUser = await User.findOne({
      email: email
    });

    if(!getUser){
      return res.status(400).json({
        message: "Please Provide Valid Email"
      });
    }

    const token = crypto.randomBytes(32).toString('hex');
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");
    await PasswordReset.create({
      user_id: getUser._id,
      token: hashedToken,
      expiresAt: new Date(Date.now() + 1000 * 60 * 15) // 15 minutes
    });

    await sendEmail({
      to: getUser.email,
      subject: "Forgot Password",
      html: `
        <h2>Forgot Password!</h2>
        <p>Please click the link below to reset your password.</p>
        <a href="http://localhost:5173/reset-password?token=${token}">
          Reset Password
        </a>
      `,
    });
    return res.status(200).json({
      message: `Email Sent Successfully to ${getUser.email}`
    });
  } catch (error) {
    return res.status(500).json({
      message: error.message,
    });
  }
}

export const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;

    if (!token || !password) {
      return res.status(400).json({
        message: "Token and password are required.",
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters long.",
      });
    }

    // Hash the received token
    const hashedToken = crypto
      .createHash("sha256")
      .update(token)
      .digest("hex");

    // Find valid reset token
    const resetRequest = await PasswordReset.findOne({
      token: hashedToken,
      expiresAt: { $gt: new Date() },
    });

    if (!resetRequest) {
      return res.status(400).json({
        message: "Invalid or expired password reset token.",
      });
    }

    // Find associated user
    const user = await User.findById(resetRequest.user_id);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
      });
    }

    // Hash new password
    user.password = await bcrypt.hash(password, 12);

    await user.save();

    // Delete reset token after successful password reset
    await PasswordReset.deleteOne({
      user_id: user._id,
    });

    return res.status(200).json({
      message: "Password reset successfully. Please login.",
    });

  } catch (error) {
    console.error("Reset password error:", error);

    return res.status(500).json({
      message: "Something went wrong while resetting password.",
    });
  }
};