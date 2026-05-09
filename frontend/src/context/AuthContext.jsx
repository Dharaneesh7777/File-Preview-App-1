/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useMemo, useState } from "react";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const value = localStorage.getItem("user");
    if (!value) {
      return null;
    }

    const parsed = JSON.parse(value);
    return {
      ...parsed,
      is_admin: Boolean(parsed?.is_admin),
    };
  });
  const [token, setToken] = useState(() => localStorage.getItem("token"));

  const isAuthenticated = Boolean(token && user);

  function saveAuth({ user: nextUser, token: nextToken }) {
    const normalizedUser = {
      ...nextUser,
      is_admin: Boolean(nextUser?.is_admin),
    };

    setUser(normalizedUser);
    setToken(nextToken);
    localStorage.setItem("user", JSON.stringify(normalizedUser));
    localStorage.setItem("token", nextToken);
  }

  function logout() {
    setUser(null);
    setToken(null);
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  }

  const value = useMemo(
    () => ({
      user,
      token,
      isAuthenticated,
      saveAuth,
      logout,
    }),
    [user, token, isAuthenticated]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("useAuth must be used within AuthProvider");
  }

  return context;
}
