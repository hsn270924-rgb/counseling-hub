import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { homePathForUser } from "../../utils/roles.js";
import api from "../../api/axios.js";
import AuthLayout from "../../components/AuthLayout.jsx";
import { Alert, Button, inputClass } from "../../components/ui.jsx";

const Register = () => {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState("user");
  const [roles, setRoles] = useState([]);
  const [error, setError] = useState("");
  const { register } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    api
      .get("/roles/get-roles")
      .then((res) => {
        const data = res.data.data || [];
        const allowed = data.filter((r) => r.name === "user" || r.name === "counselor");
        setRoles(allowed.length ? allowed : [{ name: "user" }, { name: "counselor" }]);
      })
      .catch(() => setRoles([{ name: "user" }, { name: "counselor" }]));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    try {
      const created = await register(username, email, password, role);
      navigate(homePathForUser(created));
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    }
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Start your journey in a calm, supportive space."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/login" className="font-medium text-sage hover:text-sage-700">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <Alert>{error}</Alert>}
        <input
          type="text"
          placeholder="Username"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          className={inputClass}
          required
        />
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className={inputClass}
          required
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={inputClass}
          required
        />
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className={`${inputClass} capitalize`}
          aria-label="Account type"
        >
          {roles.map((r) => (
            <option key={r.name} value={r.name}>
              {r.name}
            </option>
          ))}
        </select>
        <Button type="submit" className="w-full">
          Register
        </Button>
      </form>
    </AuthLayout>
  );
};

export default Register;
