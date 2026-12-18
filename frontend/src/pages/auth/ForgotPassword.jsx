
import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../../api/axios";
import AuthLayout from "../../components/AuthLayout.jsx";
import { Alert, Button, inputClass } from "../../components/ui.jsx";

const ForgotPassword = () => {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const handleSubmit = async (e) => {
    e.preventDefault();

    setLoading(true);
    setMessage("");
    setError("");

    try {
      const response = await api.post("/auth/forgot-password", {
        email,
      });

      setMessage(response.data.message);
      setEmail("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      title="Forgot password?"
      subtitle="Enter your email address and we'll send you a password reset link."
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
            <label className="block text-sm font-medium text-ink-soft mb-2">Email address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              required
              className={inputClass}
            />
          </div>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? "Sending..." : "Send reset link"}
          </Button>
        </form>
      </div>
    </AuthLayout>
  );
};

export default ForgotPassword;
