import {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";

import api from "../api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;

    async function restoreSession() {
      const accessToken =
        sessionStorage.getItem("access_token");

      const refreshToken =
        sessionStorage.getItem("refresh_token");

      if (!accessToken || !refreshToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get("auth/me/");

        if (mounted) {
          setUser(response.data);
        }
      } catch {
        sessionStorage.removeItem("access_token");
        sessionStorage.removeItem("refresh_token");

        if (mounted) {
          setUser(null);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    function handleLogout() {
      setUser(null);
    }

    window.addEventListener(
      "auth:logout",
      handleLogout
    );

    return () => {
      window.removeEventListener(
        "auth:logout",
        handleLogout
      );
    };
  }, []);

  async function login(username, password) {
    const response = await api.post("auth/login/", {
      username,
      password,
    });

    sessionStorage.setItem(
      "access_token",
      response.data.access
    );

    sessionStorage.setItem(
      "refresh_token",
      response.data.refresh
    );

    setUser(response.data.user);

    return response.data.user;
  }

  function logout() {
    sessionStorage.removeItem("access_token");
    sessionStorage.removeItem("refresh_token");

    setUser(null);
  }

  const value = {
    user,
    loading,
    login,
    logout,
    isAdmin: user?.role === "ADMIN",
    isOfficeUser: user?.role === "OFFICE_USER",
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}