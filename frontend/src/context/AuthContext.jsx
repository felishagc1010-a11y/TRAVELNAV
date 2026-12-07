import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import api from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem("travelnav_user") || sessionStorage.getItem("travelnav_user") || "null"); }
    catch { return null; }
  });
  const navigate = useNavigate();

  const logout = useCallback(() => {
    setUser(null);
    ["travelnav_user", "travelnav_token"].forEach((key) => { localStorage.removeItem(key); sessionStorage.removeItem(key); });
    navigate("/login");
  }, [navigate]);

  useEffect(() => {
    const handler = () => { setUser(null); navigate("/login"); };
    window.addEventListener("travelnav:unauthorized", handler);
    return () => window.removeEventListener("travelnav:unauthorized", handler);
  }, [navigate]);

  const login = async ({ username, password, remember }) => {
    const { data } = await api.post("/auth/login", { username, password });
    const store = remember ? localStorage : sessionStorage;
    const other = remember ? sessionStorage : localStorage;
    other.removeItem("travelnav_user");
    other.removeItem("travelnav_token");
    store.setItem("travelnav_token", data.token);
    store.setItem("travelnav_user", JSON.stringify(data.user));
    setUser(data.user);
    navigate(data.user.role === "admin" ? "/admin/dashboard" : "/passenger/dashboard", { replace: true });
  };

  const value = useMemo(() => ({ user, login, logout, setUser }), [user, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
