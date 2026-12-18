import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { homePathForUser } from "../../utils/roles.js";
import { EyeIcon, EyeOffIcon } from "lucide-react";
import AuthLayout from "../../components/AuthLayout.jsx";
import { Alert, Button, inputClass } from "../../components/ui.jsx";

const Login = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault(); // stop the browser's default full-page form submit
    setError("");
    try {
      const loggedIn = await login(email, password);
      navigate(homePathForUser(loggedIn));
    } catch (err) {
      setError(err.response?.data?.message || "Login failed");
    }
  };

  return (
    <AuthLayout
      title="Welcome back"
      subtitle="Log in to continue to your space."
      footer={
        <>
          No account?{" "}
          <Link to="/register" className="font-medium text-sage hover:text-sage-700">
            Register
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          required
        />
        <div className="relative">
          <input
            type={showPassword ? "text" : "password"}
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={`${inputClass} pr-11`}
            required
          />
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-ink-muted hover:text-ink"
            aria-label={showPassword ? "Hide password" : "Show password"}
          >
            {showPassword ? <EyeOffIcon size={18} /> : <EyeIcon size={18} />}
          </button>
        </div>

        <div className="flex justify-end">
          <Link to="/forgot-password" className="text-sm text-sage hover:text-sage-700">
            Forgot password?
          </Link>
        </div>
        <Button type="submit" className="w-full">
          Log in
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Login;
