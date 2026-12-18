
import { useState } from "react";
import { Link, useSearchParams, useNavigate } from "react-router-dom";
import api from "../../api/axios";
import AuthLayout from "../../components/AuthLayout.jsx";
import { Alert, Button, inputClass } from "../../components/ui.jsx";

const ResetPassword = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const token = searchParams.get("token");

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setError("");
    setMessage("");

    if (!token) {
      setError("Invalid or missing reset token.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      setLoading(true);

      const response = await api.post("/auth/reset-password", {
        token,
        password,
      });

      setMessage(response.data.message);

      setTimeout(() => {
        navigate("/login");
      }, 2000);

    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to reset password. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Reset password"
      subtitle="Enter your new password below."
      footer={
        <Link to="/login" className="font-medium text-sage hover:text-sage-700">
          Back to login
        </Link>
      }
    >
      <div className="space-y-4">
        {message && <Alert tone="success">{message}</Alert>}
        {error && <Alert>{error}</Alert>}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-ink-soft mb-2">New password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
              className={inputClass}
              placeholder="Enter new password"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-ink-soft mb-2">Confirm password</label>
            <input
              type="password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              minLength={8}
              required
              className={inputClass}
              placeholder="Confirm new password"
            />
          </div>
          <Button type="submit" disabled={loading || !token} className="w-full">
            {loading ? "Updating..." : "Reset password"}
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
};

export default ResetPassword;
