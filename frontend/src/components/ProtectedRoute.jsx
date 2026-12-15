import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { getRole, homePathForUser, isAdmin } from "../utils/roles.js";
import { PageLoader } from "./Loader.jsx";

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;

  if (allowedRoles?.length) {
    const role = getRole(user);
    const allowed =
      allowedRoles.includes(role) ||
      (allowedRoles.includes("admin") && isAdmin(user));
    if (!allowed) return <Navigate to={homePathForUser(user)} replace />;
  }

  return children;
};

export default ProtectedRoute;
