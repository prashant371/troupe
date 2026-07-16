import { createContext, useState, useEffect, useContext } from "react";
import client from "../api/client.js";
 
const AuthContext = createContext(null);
 
export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
 
  // On mount, check if we have a token and fetch user details
  useEffect(() => {
    const token = localStorage.getItem("troupe_token");
    if (!token) {
      setLoading(false);
      return;
    }
 
    client.get("/auth/me")
      .then((res) => {
        setUser(res.data.user);
      })
      .catch(() => {
        // Token is invalid or expired
        localStorage.removeItem("troupe_token");
        setUser(null);
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);
 
  const login = async (emailOrUsername, password) => {
    const res = await client.post("/auth/login", { emailOrUsername, password });
    const { token, user: userData } = res.data;
    localStorage.setItem("troupe_token", token);
    setUser(userData);
    return userData;
  };
 
  const register = async (username, email, password) => {
    const res = await client.post("/auth/register", { username, email, password });
    const { token, user: userData } = res.data;
    localStorage.setItem("troupe_token", token);
    setUser(userData);
    return userData;
  };
 
  const logout = () => {
    localStorage.removeItem("troupe_token");
    setUser(null);
  };
 
  const value = {
    user,
    loading,
    login,
    register,
    logout,
    isAuthenticated: !!user,
  };
 
  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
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
