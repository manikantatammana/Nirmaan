import {
  createContext,
  useContext,
  useState,
  useEffect
} from "react";

import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function checkUser() {
      try {
        if (sessionStorage.getItem("token")) {
          const response = await api.get("/auth/me");
          setUser(response.data);
        }
      } catch {
        sessionStorage.removeItem("token");
      } finally {
        setLoading(false);
      }
    }

    checkUser();
  }, []);

  async function login(username, password) {
    const response = await api.post("/auth/login", {
      username,
      password
    });

    sessionStorage.setItem(
      "token",
      response.data.access_token
    );

    try {
      const profile = await api.get("/auth/me");
      setUser(profile.data);
      return profile.data;
    } catch (error) {
      sessionStorage.removeItem("token");
      throw error;
    }
  }

  async function register(data) {
    await api.post("/auth/register", data);
  }

  function logout() {
    sessionStorage.removeItem("token");
    setUser(null);
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}