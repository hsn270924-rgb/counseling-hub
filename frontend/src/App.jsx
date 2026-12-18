
import { Routes, Route, Navigate } from "react-router-dom";

import Login from "./pages/auth/Login.jsx";
import Register from "./pages/auth/Register.jsx";
import ForgotPassword from "./pages/auth/ForgotPassword.jsx";
import ResetPassword from "./pages/auth/ResetPassword.jsx";
import Home from "./pages/Home.jsx";
import UserDashboard from "./pages/UserDashboard.jsx";
import CounselorDashboard from "./pages/CounselorDashboard.jsx";
import AdminDashboard from "./pages/admin/AdminDashboard.jsx";
import AdminManageUsers from "./pages/admin/ManageUsers.jsx";

import ProtectedRoute from "./components/ProtectedRoute.jsx";
import AppShell from "./components/AppShell.jsx";
import { SocketProvider } from "./context/SocketContext.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { homePathForUser } from "./utils/roles.js";
import { PageLoader } from "./components/Loader.jsx";

const RoleHome = () => {
  const { user, loading } = useAuth();

  // if (loading) return <PageLoader />;
  if (!user) return <Navigate to="/login" replace />;

  return <Navigate to={homePathForUser(user)} replace />;
};

function App() {
  const { loading: authLoading } = useAuth();

  if (authLoading) {
    return <PageLoader />;
  }

  return (
    <SocketProvider>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/" element={<RoleHome />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />

        {/* Authenticated area: one persistent shell (sidebar + top bar) shared by
            every page. Per-role authorization stays on each route below. */}
        <Route
          element={
            <ProtectedRoute>
              <AppShell />
            </ProtectedRoute>
          }
        >
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute allowedRoles={["user"]}>
                <UserDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/counselor"
            element={
              <ProtectedRoute allowedRoles={["counselor"]}>
                <CounselorDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />

          <Route
            path="/admin/manage-users"
            element={
              <ProtectedRoute allowedRoles={["admin"]}>
                <AdminManageUsers />
              </ProtectedRoute>
            }
          />

          <Route path="/messages" element={<Home />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </SocketProvider>
  );
}

export default App;
