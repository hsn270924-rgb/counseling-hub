import jwt from "jsonwebtoken";
import User from "../models/User.js";

// "Middleware" is just a function that runs BEFORE your route handler.
// This one's job: check the request has a valid JWT, and if so, attach
// the logged-in user to req.user so every route after it knows "who is
// making this request" without re-checking the database logic each time.
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization; // expected: "Bearer <token>"

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Not authorized, no token" });
    }

    const token = authHeader.split(" ")[1];

    // jwt.verify throws if the token is invalid or expired
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    // decoded.id was baked into the token when the user logged in (see authController.js)
    const user = await User.findOne({
        _id: decoded.id,
        is_active: true,
      })
      .select("-password")
      .populate("role_id", "name");

    if (!user) {
      return res.status(401).json({ message: "User no longer exists" });
    }

    req.user = user; // now available in every controller after this middleware
    next(); // hand control to the next middleware / route handler
  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Access token expired",
      });
    }
    return res.status(401).json({ message: "Not authorized, token failed" });
  }
};

export default protect;
