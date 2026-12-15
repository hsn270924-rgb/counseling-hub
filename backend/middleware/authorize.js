import { getRoleName } from "../utils/roles.js";

const authorize = (...allowedRoles) => (req, res, next) => {
  const role = getRoleName(req.user);
  const allowed = allowedRoles.includes(role) ||
    (allowedRoles.includes("admin") && (role === "admin" || role === "administrator"));

  if (!allowed) {
    return res.status(403).json({ message: "You do not have access to this resource" });
  }
  next();
};

export default authorize;
