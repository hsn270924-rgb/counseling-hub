import { createContext, useContext, useState, useEffect } from "react";
import api from "../api/axios.js";

// React Context lets us share state (like "who's logged in") across the
// whole app without manually passing it down through every component's
// props. Any component can call useAuth() to read/update it.
const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true); // true while we check for an existing session

  // Runs once when the app first loads: if a token is already saved from a
  // previous visit, fetch the user's profile so they don't have to log in again.
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      setLoading(false);
      return;
    }
    api
      .get("/auth/me")
      .then((res) => setUser(res.data))
      .catch(() => localStorage.removeItem("accessToken"))
      .finally(() => setLoading(false));
  }, []);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    localStorage.setItem("accessToken", res.data.accessToken);
    localStorage.setItem("refreshToken", res.data.refreshToken);
    setUser(res.data);
    return res.data;
  };

  const register = async (username, email, password, role) => {
    const res = await api.post("/auth/register", { username, email, password, role });
    localStorage.setItem("accessToken", res.data.accessToken);
    localStorage.setItem("refreshToken", res.data.refreshToken);
    setUser(res.data);
    return res.data;
  };

  const logout = () => {
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

// Custom hook - lets any component do `const { user } = useAuth();`
// instead of importing useContext + AuthContext every time.
export const useAuth = () => useContext(AuthContext);
