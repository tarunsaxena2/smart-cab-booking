import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../api/api";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(!!localStorage.getItem("token"));
  const [error, setError] = useState("");

  const logout = () => {
    localStorage.removeItem("token");
    setUser(null);
  };

  useEffect(() => {
    window.addEventListener("logout", logout);
    if (localStorage.getItem("token")) {
      api("/auth/profile")
        .then((d) => setUser(d.user))
        .catch((e) => setError(e.message))
        .finally(() => setLoading(false));
    }
    return () => window.removeEventListener("logout", logout);
  }, []);

  const login = async (email, password, role) => {
    const d = await api("/auth/login", { method: "POST", body: { email, password } });
    if (role && d.user.role !== role) throw new Error(`Ye ${d.user.role} account hai, upar "${d.user.role}" tab chuno`);
    localStorage.setItem("token", d.token);
    setError("");
    setUser(d.user);
  };

  return <AuthContext.Provider value={{ user, setUser, loading, error, login, logout }}>{children}</AuthContext.Provider>;
}
