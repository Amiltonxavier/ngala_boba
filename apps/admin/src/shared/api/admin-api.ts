import { apiRequest } from "./api-client";
import type { Role } from "./session";

export interface AdminOverview {
  users: number;
  providers: number;
  bookings: number;
  requests: number;
  commissionKz: number;
  averageRating: number;
  verifiedProviders: number;
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: Role;
  isVerified: boolean;
  createdAt: string;
  provider: { id: string; displayName: string; isVerified: boolean } | null;
}

export interface PendingVerification {
  id: string;
  providerId: string;
  documentType: string;
  documentUrl: string;
  status: string;
  createdAt: string;
  provider: { id: string; displayName: string; user: { email: string } };
}

export interface AdminBooking {
  id: string;
  reference: string;
  status: string;
  startsAt: string;
  endsAt: string;
  modality: string;
  totalKz: number | string;
  customer: { fullName: string; email: string };
  provider: { displayName: string } | null;
}

export interface AdminTicket {
  id: string;
  subject: string;
  description: string;
  status: string;
  createdAt: string;
  user: { fullName: string; email: string } | null;
}

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  icon: string | null;
  isActive: boolean;
  _count: { services: number };
}

export interface AdminService {
  id: string;
  name: string;
  description: string;
  priceKz: number;
  durationMinutes: number;
  modalities: string[];
  isActive: boolean;
  createdAt: string;
  category: { id: string; name: string; slug: string } | null;
  provider: { id: string; displayName: string; isVerified: boolean; slug: string } | null;
}

export type VerificationDecision = "approved" | "rejected";
export type TicketStatus = "open" | "in_progress" | "resolved" | "closed";

export const adminApi = {
  overview: () => apiRequest<AdminOverview>("/admin/overview"),
  users: () => apiRequest<AdminUser[]>("/admin/users"),
  updateUserRole: (id: string, role: Role) =>
    apiRequest<{ id: string; role: Role }>(`/admin/users/${id}/role`, {
      method: "PATCH",
      body: { role },
    }),
  pendingVerifications: () => apiRequest<PendingVerification[]>("/admin/verifications/pending"),
  reviewVerification: (id: string, status: VerificationDecision, note?: string) =>
    apiRequest<{ id: string; status: string }>(`/admin/verifications/${id}/review`, {
      method: "POST",
      body: { status, ...(note ? { note } : {}) },
    }),
  bookings: () => apiRequest<AdminBooking[]>("/admin/bookings"),
  support: () => apiRequest<AdminTicket[]>("/admin/support"),
  updateTicket: (id: string, status: TicketStatus) =>
    apiRequest<AdminTicket>(`/admin/support/${id}`, { method: "PATCH", body: { status } }),
  categories: () => apiRequest<AdminCategory[]>("/categories"),
  services: () => apiRequest<AdminService[]>("/services"),
};
