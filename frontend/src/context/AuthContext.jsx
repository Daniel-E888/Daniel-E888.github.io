import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as authApi from "../api/auth";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null); // { email, roles: string[] } | null
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const data = await authApi.me();
      setUser(data);
    } catch {
      setUser(null);
    }
  }, []);

  // Runs once on mount (which includes a full page refresh) so the app
  // never assumes the previous login session is still valid.
  useEffect(() => {
    refresh().finally(() => setLoading(false));
  }, [refresh]);

  async function login(email, password) {
    await authApi.login(email, password);
    await refresh();
  }

  async function register(email, password) {
    await authApi.register(email, password);
  }

  async function logout() {
    await authApi.logout();
    setUser(null);
  }

  function hasRole(...roles) {
    return user ? roles.some((role) => user.roles.includes(role)) : false;
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
