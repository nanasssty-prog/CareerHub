import { createContext, useContext, useEffect, useState, useCallback } from "react";
import {
  fetchCurrentUser,
  loginUser,
  registerUser,
  updateMyProfile,
} from "../api/client";

const AuthContext = createContext(null);
const TOKEN_KEY = "careerhub_token";

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY) || "");
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem(TOKEN_KEY)));

  const persistToken = useCallback((rawToken) => {
    if (rawToken) {
      localStorage.setItem(TOKEN_KEY, rawToken);
      setToken(rawToken);
    } else {
      localStorage.removeItem(TOKEN_KEY);
      setToken("");
    }
  }, []);

  const refreshUser = useCallback(async () => {
    const stored = localStorage.getItem(TOKEN_KEY);
    if (!stored) {
      setUser(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);
      const res = await fetchCurrentUser();
      setUser(res.data.user);
    } catch {
      persistToken("");
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [persistToken]);

  useEffect(() => {
    let active = true;
    const stored = localStorage.getItem(TOKEN_KEY);
    if (!stored) return undefined;

    fetchCurrentUser()
      .then((res) => {
        if (active) setUser(res.data.user);
      })
      .catch(() => {
        if (active) {
          persistToken("");
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [persistToken]);

  const login = async (email, password) => {
    const res = await loginUser({ email, password });
    persistToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (payload) => {
    const res = await registerUser(payload);
    persistToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const updateProfile = async (payload) => {
    const res = await updateMyProfile(payload);
    setUser(res.data.user);
    return res.data.user;
  };

  const logout = () => {
    persistToken("");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        isEmployer: user?.role === "employer" || user?.role === "admin",
        isEmployee: user?.role === "employee" || user?.role === "admin",
        login,
        register,
        logout,
        updateProfile,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth должен использоваться внутри AuthProvider");
  }
  return ctx;
}

