import React, { createContext, useContext, useState, useEffect } from "react";
import { apiAuth } from "../lib/api.js";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem("pharmashield_user");
    const savedToken = localStorage.getItem("pharmashield_token");

    if (savedUser && savedToken) {
      setUser(JSON.parse(savedUser));
      setToken(savedToken);
    }

    setLoading(false);
  }, []);

  const login = async (credentials) => {
    try {
      const data = await apiAuth.login(credentials);

      setUser(data.user);
      setToken(data.token);

      localStorage.setItem("pharmashield_token", data.token);
      localStorage.setItem("pharmashield_refresh_token", data.refreshToken);
      localStorage.setItem("pharmashield_user", JSON.stringify(data.user));

      return data.user;
    } catch (err) {
      throw err.response?.data?.error || err.message || "Login failed";
    }
  };

  const register = async (credentials) => {
    try {
      const data = await apiAuth.register(credentials);

      setUser(data.user);
      setToken(data.token);

      localStorage.setItem("pharmashield_token", data.token);
      localStorage.setItem("pharmashield_refresh_token", data.refreshToken);
      localStorage.setItem("pharmashield_user", JSON.stringify(data.user));

      return data.user;
    } catch (err) {
      throw err.response?.data?.error || err.message || "Registration failed";
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);

    localStorage.removeItem("pharmashield_token");
    localStorage.removeItem("pharmashield_refresh_token");
    localStorage.removeItem("pharmashield_user");

    apiAuth.logout().catch(() => {});
  };

  const isAdmin = user?.role === "admin";
  const isManufacturer =
    user?.role === "manufacturer" || user?.role === "admin";

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: !!user,
        isAdmin,
        isManufacturer,
        loading,
        login,
        register,
        logout,
      }}
    >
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