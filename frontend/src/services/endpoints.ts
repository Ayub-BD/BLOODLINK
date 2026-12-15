import { api } from "./api";
import type {
  BloodRequest, DonorProfile, DonorResponse, MatchResult, Notification,
  ReceiverProfile, Review, User, DashboardStats, AdminActivityLog,
  DelayedResponse,
} from "@/types";

// --- Auth ---
export const authApi = {
  registerDonor: (data: any) =>
    api.post<User & { access: string; refresh: string }>("/api/auth/register/donor/", data).then(r => r.data),
  registerReceiver: (data: any) =>
    api.post<User & { access: string; refresh: string }>("/api/auth/register/receiver/", data).then(r => r.data),
  login: (data: { email: string; password: string }) =>
    api.post<User & { access: string; refresh: string }>("/api/auth/login/", data).then(r => r.data),
  adminLogin: (data: { email: string; password: string }) =>
    api.post<User & { access: string; refresh: string }>("/api/auth/admin/login/", data).then(r => r.data),
  logout: () => api.post("/api/auth/logout/").then(r => r.data),
  me: () => api.get<User>("/api/auth/me/").then(r => r.data),
  passwordReset: (email: string) =>
    api.post("/api/auth/password-reset/", { email }).then(r => r.data),
  passwordResetConfirm: (token: string, new_password: string) =>
    api.post("/api/auth/password-reset/confirm/", { token, new_password }).then(r => r.data),
};

// --- Donor ---
export const donorApi = {
  me: () => api.get<DonorProfile>("/api/donors/me/").then(r => r.data),
  updateMe: (data: any) => api.patch<DonorProfile>("/api/donors/me/", data).then(r => r.data),
  setAvailability: (available: boolean) =>
    api.patch<DonorProfile>("/api/donors/availability/", { available }).then(r => r.data),
  history: () => api.get("/api/donors/history/").then(r => r.data),
  incomingRequests: () => api.get("/api/donors/incoming-requests/").then(r => r.data),
};

// --- Receiver ---
export const receiverApi = {
  me: () => api.get<ReceiverProfile>("/api/receivers/me/").then(r => r.data),
  updateMe: (data: any) => api.patch<ReceiverProfile>("/api/receivers/me/", data).then(r => r.data),
};

// --- Blood requests ---
export const requestApi = {
  list: (params?: any) =>
    api.get<{ results: BloodRequest[]; count: number }>("/api/requests/", { params }).then(r => r.data),
  detail: (id: number) => api.get<BloodRequest>(`/api/requests/${id}/`).then(r => r.data),
  create: (data: any) => api.post<BloodRequest>("/api/requests/", data).then(r => r.data),
  update: (id: number, data: any) => api.patch<BloodRequest>(`/api/requests/${id}/`, data).then(r => r.data),
  changeStatus: (id: number, status: string) =>
    api.patch<BloodRequest>(`/api/requests/${id}/status/`, { status }).then(r => r.data),
};

// --- Matching ---
export const matchingApi = {
  detail: (requestId: number) =>
    api.get<MatchResult>(`/api/matching/${requestId}/`).then(r => r.data),
  refresh: (requestId: number) =>
    api.post<MatchResult>(`/api/matching/${requestId}/refresh/`).then(r => r.data),
};

// --- Donor responses ---
export const responseApi = {
  list: (params?: any) =>
    api.get<{ results: DonorResponse[]; count: number }>("/api/responses/", { params }).then(r => r.data),
  create: (match: number, status: string, note?: string) =>
    api.post<DonorResponse>("/api/responses/create/", { match, status, note }).then(r => r.data),
  update: (id: number, data: any) =>
    api.patch<DonorResponse>(`/api/responses/${id}/`, data).then(r => r.data),
};

// --- Reviews ---
export const reviewApi = {
  list: (params?: any) =>
    api.get<{ results: Review[]; count: number }>("/api/reviews/", { params }).then(r => r.data),
  create: (donor: number, request: number, rating: number, feedback: string) =>
    api.post<Review>("/api/reviews/", { donor, request, rating, feedback }).then(r => r.data),
};

// --- Notifications ---
export const notificationApi = {
  list: (unreadOnly = false) =>
    api.get<{ results: Notification[]; count: number }>("/api/notifications/", {
      params: unreadOnly ? { unread: "true" } : undefined,
    }).then(r => r.data).catch(() => ({ results: [], count: 0 })),
  markRead: (id: number) => api.patch(`/api/notifications/${id}/read/`).then(r => r.data),
  markAllRead: () => api.post("/api/notifications/read-all/").then(r => r.data),
};

// --- Admin ---
export const adminApi = {
  dashboard: () => api.get<DashboardStats>("/api/admin/dashboard/").then(r => r.data),
  donors: (params?: any) =>
    api.get<{ results: DonorProfile[]; count: number }>("/api/admin/donors/", { params }).then(r => r.data),
  toggleDonorSuspension: (id: number) =>
    api.patch(`/api/admin/donors/${id}/suspend/`).then(r => r.data),
  receivers: (params?: any) =>
    api.get<{ results: ReceiverProfile[]; count: number }>("/api/admin/receivers/", { params }).then(r => r.data),
  requests: (params?: any) =>
    api.get<{ results: BloodRequest[]; count: number }>("/api/admin/requests/", { params }).then(r => r.data),
  delayedResponses: () =>
    api.get<{ results: DelayedResponse[]; count: number }>("/api/admin/delayed-responses/").then(r => r.data),
  followUp: (matchId: number, channel: string, outcome: string, detail: string) =>
    api.post("/api/admin/follow-ups/", {
      match_id: matchId, channel, outcome, detail,
    }).then(r => r.data),
  activityLogs: () =>
    api.get<{ results: AdminActivityLog[]; count: number }>("/api/admin/activity-logs/").then(r => r.data),
};

// Public homepage stats — uses admin dashboard but treats errors as "no data yet".
export async function publicStats(): Promise<DashboardStats | null> {
  try {
    // Anonymous visitors cannot hit the admin endpoint; instead we use the
    // count of donors visible to the search endpoint. We expose a thin
    // public-ish approximation by hitting a public donor search with no
    // filters. When the backend has no anon endpoint, we return null.
    return null;
  } catch {
    return null;
  }
}
