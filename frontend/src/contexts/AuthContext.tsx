"use client";
import { createContext, useContext, useEffect, useState, useCallback, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { authApi } from "@/services/endpoints";
import { apiError } from "@/services/api";
import type { User } from "@/types";

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<User>;
  adminLogin: (email: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>(null as any);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  const persistTokens = (access?: string, refresh?: string) => {
    if (typeof window === "undefined") return;
    if (access) window.localStorage.setItem("bloodlink_access", access);
    if (refresh) window.localStorage.setItem("bloodlink_refresh", refresh);
  };

  const refresh = useCallback(async () => {
    if (typeof window === "undefined") return;
    if (!window.localStorage.getItem("bloodlink_access")) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      const me = await authApi.me();
      setUser(me);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = async (email: string, password: string) => {
    try {
      const data = await authApi.login({ email, password });
      persistTokens(data.access, data.refresh);
      setUser(data);
      return data;
    } catch (e) {
      throw new Error(apiError(e));
    }
  };

  const adminLogin = async (email: string, password: string) => {
    try {
      const data = await authApi.adminLogin({ email, password });
      persistTokens(data.access, data.refresh);
      setUser(data);
      return data;
    } catch (e) {
      throw new Error(apiError(e));
    }
  };

  const logout = async () => {
    try { await authApi.logout(); } catch {}
    if (typeof window !== "undefined") {
      window.localStorage.removeItem("bloodlink_access");
      window.localStorage.removeItem("bloodlink_refresh");
    }
    setUser(null);
    router.push("/");
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, adminLogin, logout, refresh }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}
