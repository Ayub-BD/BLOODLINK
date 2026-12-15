import axios, { AxiosError, type AxiosInstance } from "axios";
import { toast } from "sonner";

const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:8000";

export const api: AxiosInstance = axios.create({
  baseURL: BASE_URL,
  withCredentials: true,
  headers: { "Content-Type": "application/json" },
});

// Attach access token from localStorage (frontend dev convenience).
api.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    const token = window.localStorage.getItem("bloodlink_access");
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Refresh on 401, then retry.
api.interceptors.response.use(
  (r) => r,
  async (error: AxiosError) => {
    const original = error.config as any;
    if (error.response?.status === 401 && !original._retry) {
      original._retry = true;
      try {
        const refresh = typeof window !== "undefined"
          ? window.localStorage.getItem("bloodlink_refresh")
          : null;
        if (refresh) {
          const r = await axios.post(`${BASE_URL}/api/auth/refresh/`, { refresh });
          const access = r.data.access;
          if (typeof window !== "undefined") {
            window.localStorage.setItem("bloodlink_access", access);
            if (r.data.refresh) window.localStorage.setItem("bloodlink_refresh", r.data.refresh);
          }
          original.headers.Authorization = `Bearer ${access}`;
          return api(original);
        }
      } catch {
        /* fall through to logout */
      }
      if (typeof window !== "undefined") {
        window.localStorage.removeItem("bloodlink_access");
        window.localStorage.removeItem("bloodlink_refresh");
      }
    }
    const detail = (error.response?.data as any)?.detail || error.message;
    if (error.response?.status && error.response.status >= 500) {
      toast.error("Server error. Please try again later.");
    }
    return Promise.reject({ ...error, friendlyMessage: detail });
  }
);

export function apiError(e: any): string {
  if (e?.response?.data) {
    if (typeof e.response.data === "string") return e.response.data;
    if (e.response.data.detail) return e.response.data.detail;
    const first = Object.values(e.response.data)[0];
    if (Array.isArray(first)) return first[0];
    if (typeof first === "string") return first;
  }
  return e?.friendlyMessage || e?.message || "Something went wrong.";
}
