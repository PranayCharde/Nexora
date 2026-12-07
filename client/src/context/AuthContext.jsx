import { createContext, useContext, useEffect, useState } from 'react';
import { authApi } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function refreshUser() {
    try {
      const res = await authApi.getMe();
      setUser(res.data.user);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refreshUser();
  }, []);

  async function login(credentials) {
    const res = await authApi.login(credentials);
    setUser(res.data.user);
    return res.data.user;
  }

  async function register(payload) {
    const res = await authApi.register(payload);
    setUser(res.data.user);
    return res.data.user;
  }

  async function logout() {
    await authApi.logout();
    setUser(null);
  }

  async function updateProfile(payload) {
    const res = await authApi.updateMe(payload);
    setUser(res.data.user);
    return res.data.user;
  }

  return (
    <AuthContext.Provider
      value={{ user, loading, login, register, logout, updateProfile, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside an AuthProvider');
  }
  return ctx;
}

