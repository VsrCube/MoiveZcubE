import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import api from "../utils/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem("imovies_user");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);

  const persistSession = useCallback((token, userObj) => {
    if (token) localStorage.setItem("imovies_token", token);
    if (userObj) localStorage.setItem("imovies_user", JSON.stringify(userObj));
    setUser(userObj);
  }, []);

  const clearSession = useCallback(() => {
    localStorage.removeItem("imovies_token");
    localStorage.removeItem("imovies_user");
    setUser(null);
  }, []);

  const refreshMe = useCallback(async () => {
    const token = localStorage.getItem("imovies_token");
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const storedRole = (() => {
        try {
          return JSON.parse(localStorage.getItem("imovies_user"))?.role;
        } catch {
          return "user";
        }
      })();
      const endpoint = storedRole === "admin" ? "/auth/admin/me" : "/auth/me";
      const res = await api.get(endpoint);
      if (res.data?.user) {
        localStorage.setItem("imovies_user", JSON.stringify(res.data.user));
        setUser(res.data.user);
      } else {
        clearSession();
      }
    } catch {
      clearSession();
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    refreshMe();
  }, [refreshMe]);

  const loginUser = async (credentials) => {
    const res = await api.post("/auth/login", credentials);
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const registerUser = async (payload) => {
    const res = await api.post("/auth/register", payload);
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const loginAdmin = async (credentials) => {
    const res = await api.post("/auth/admin/login", credentials);
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const registerAdmin = async (payload) => {
    const res = await api.post("/auth/admin/register", payload);
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const logout = async () => {
    try {
      await api.post(user?.role === "admin" ? "/auth/admin/logout" : "/auth/logout");
    } catch {
      // Ignore network errors on logout
    }
    clearSession();
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === "admin",
        loginUser,
        registerUser,
        loginAdmin,
        registerAdmin,
        logout,
        refreshMe,
        setUser: (u) => {
          localStorage.setItem("imovies_user", JSON.stringify(u));
          setUser(u);
        },
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}

