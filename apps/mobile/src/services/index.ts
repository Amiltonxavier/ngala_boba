import { request } from "../core/network/httpClient";
import type { Booking, Category, CreateBookingInput, CreatePaymentInput, CreateProposalInput, CreateReviewInput, CreateServiceRequestInput } from "@ngala/contracts";

const query = (params?: Record<string, string | number | boolean | undefined>) => {
  const values = new URLSearchParams();
  Object.entries(params ?? {}).forEach(([key, value]) => { if (value !== undefined) values.set(key, String(value)); });
  const encoded = values.toString();
  return encoded ? `?${encoded}` : "";
};

export const catalogApi = {
  categories: () => request<Category[]>("/categories"),
  services: (params?: Record<string, string | number | boolean | undefined>) => request(`/services${query(params)}`),
  service: (id: string) => request<{ id: string; name: string; description: string; priceKz: number; travelFeeKz: number; durationMinutes: number; modalities: string[]; providerId: string; category: { name: string }; provider: { id: string; displayName: string; isVerified: boolean }; addons: Array<{ id: string; name: string; priceKz: number; durationMinutes: number }> }>(`/services/${encodeURIComponent(id)}`),
};
export const geographyApi = { list: (params?: { type?: string; parentId?: string }) => request(`/geography${query(params)}`), get: (id: string) => request(`/geography/${encodeURIComponent(id)}`) };
export const providersApi = {
  list: (params?: Record<string, string | number | boolean | undefined>) => request<Array<{ id: string; displayName: string; bio: string; city: string; neighborhood: string; isVerified: boolean; photoUrl: string | null; rating: number | null; reviewCount: number; categories: Array<{ category: { name: string } }>; services: Array<{ id: string; name: string; priceKz: number; durationMinutes: number; modalities: string[] }> }>>(`/providers${query(params)}`),
  get: (id: string) => request<{ id: string; displayName: string; bio: string; city: string; neighborhood: string; isVerified: boolean; photoUrl: string | null; rating: number | null; reviewCount: number; categories: Array<{ category: { name: string } }>; services: Array<{ id: string; name: string; description: string; priceKz: number; durationMinutes: number; modalities: string[] }>; portfolio: Array<{ id: string; imageUrl: string; caption: string }>; reviews: Array<{ id: string; rating: number; comment: string; customer: { fullName: string } }> }>(`/providers/${encodeURIComponent(id)}`),
};
export const availabilityApi = {
  slots: (params: { providerId: string; serviceId: string; date: string }) => request(`/availability/slots${query(params)}`),
  schedules: (providerId: string) => request(`/availability/schedules${query({ providerId })}`),
};
export const bookingsApi = {
  create: (input: CreateBookingInput) => request("/bookings", { method: "POST", body: input, headers: { "Idempotency-Key": `${Date.now()}-${Math.random().toString(36).slice(2)}` } }),
  list: (status?: string) => request<Booking[]>(`/bookings${query({ status })}`),
  get: (id: string) => request(`/bookings/${encodeURIComponent(id)}`),
  cancel: (id: string, reason: string) => request(`/bookings/${encodeURIComponent(id)}/cancel`, { method: "PATCH", body: { reason } }),
  reschedule: (id: string, date: string, startTime: string) => request(`/bookings/${encodeURIComponent(id)}/reschedule`, { method: "PATCH", body: { date, startTime } }),
};
export const requestsApi = {
  create: (input: CreateServiceRequestInput) => request("/requests", { method: "POST", body: input }),
  mine: () => request<Array<{ id: string; title: string; description: string; desiredDate: string; city: string; neighborhood: string; modality: string; status: string; category: { name: string }; _count: { proposals: number } }>>("/requests"),
  inbox: () => request("/requests/inbox"),
  get: (id: string) => request(`/requests/${encodeURIComponent(id)}`),
  propose: (id: string, input: CreateProposalInput) => request(`/requests/${encodeURIComponent(id)}/proposals`, { method: "POST", body: input }),
  acceptProposal: (id: string) => request(`/proposals/${encodeURIComponent(id)}/accept`, { method: "POST" }),
  rejectProposal: (id: string) => request(`/proposals/${encodeURIComponent(id)}/reject`, { method: "POST" }),
};
export const paymentsApi = {
  create: (input: CreatePaymentInput) => request("/payments", { method: "POST", body: input, headers: { "Idempotency-Key": `${Date.now()}-${Math.random().toString(36).slice(2)}` } }),
  finance: () => request("/payments/finance"),
};
export const reviewsApi = { create: (input: CreateReviewInput) => request("/reviews", { method: "POST", body: input }), listForProvider: (id: string) => request(`/providers/${encodeURIComponent(id)}/reviews`) };
export const notificationsApi = { list: () => request("/notifications"), unreadCount: () => request("/notifications/unread-count"), markRead: (id: string) => request(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" }) };
export const adminApi = {
  overview: () => request<{ users: number; providers: number; bookings: number; requests: number; commissionKz: number; averageRating: number; verifiedProviders: number }>("/admin/overview"), users: () => request("/admin/users"), pendingVerifications: () => request("/admin/verifications/pending"),
  bookings: () => request("/admin/bookings"), commissions: () => request("/admin/commissions"), audit: () => request("/admin/audit"), support: () => request("/admin/support"),
};
