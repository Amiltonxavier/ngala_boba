import type {
  BookingStatus,
  Category,
  CreateBookingInput,
  CreateShareLinkInput,
  CreateProposalInput,
  CreateProviderInput,
  CreateReviewInput,
  CreateServiceInput,
  CreateServiceRequestInput,
  SubmitVerificationInput,
} from "@ngala/contracts";
import { request, requestPage } from "../core/network/httpClient";
import { buildQuery } from "../shared/utils/query";
import { buildUploadForm, type UploadableFile } from "../shared/utils/upload";
import type {
  AdminBookingRow,
  AdminCategory,
  AdminOverview,
  AdminReport,
  AdminRequestRow,
  AdminServiceRow,
  AdminTicket,
  AdminUser,
  AdminVerification,
  AvailabilitySlot,
  BookingCore,
  BookingDetail,
  BookingListFilters,
  BookingSummary,
  ProviderPerformance,
  GeographyLocation,
  GeographyMatch,
  NotificationItem,
  ProviderDetail,
  ProviderFilters,
  ProviderLocation,
  ProviderPortfolioItem,
  ProviderReview,
  ProviderService,
  ProviderSummary,
  ProviderTravelConfig,
  ProviderVerification,
  ScheduleException,
  ShareKind,
  TimeBlock,
  WeeklySchedule,
  Proposal,
  ServiceRequestDetail,
  ServiceRequestSummary,
  ServiceSummary,
  ShareLink,
  CreatedShareLink,
  UploadedFile,
} from "./types";

export type * from "./types";

/** Shared keyset pagination accepted by every list endpoint. */
export interface PageParams {
  limit?: number;
  cursor?: string;
}

const pageQuery = (params?: object): string => buildQuery(params);

export const catalogApi = {
  categories: () => request<Category[]>("/categories"),
  services: (params?: ProviderFilters & PageParams) => requestPage<ServiceSummary>(`/services${pageQuery(params)}`),
  service: (id: string) => request<ServiceSummary>(`/services/${encodeURIComponent(id)}`),
  createService: (input: CreateServiceInput) =>
    request<ProviderService>("/services", { method: "POST", body: input }),
  updateService: (id: string, input: Partial<CreateServiceInput>) =>
    request<ProviderService>(`/services/${encodeURIComponent(id)}`, { method: "PATCH", body: input }),
};

export const geographyApi = {
  list: (params?: { type?: string; parentId?: string }) =>
    request<GeographyLocation[]>(`/geography${buildQuery(params)}`),
  reverse: (latitude: number, longitude: number) =>
    request<GeographyMatch>(
      `/geography/reverse${buildQuery({ latitude: String(latitude), longitude: String(longitude) })}`,
    ),
  get: (id: string) => request<GeographyLocation>(`/geography/${encodeURIComponent(id)}`),
};

export const providersApi = {
  list: (params?: ProviderFilters & PageParams) =>
    requestPage<ProviderSummary>(`/providers${pageQuery(params)}`),
  get: (id: string) => request<ProviderDetail>(`/providers/${encodeURIComponent(id)}`),
  revealContact: (id: string, channel: "call" | "whatsapp" | "sms" | "email") =>
    request<{ ok: boolean }>(`/providers/${encodeURIComponent(id)}/contact-revealed`, {
      method: "POST",
      body: { channel },
    }),
  create: (input: CreateProviderInput) => request<ProviderDetail>("/providers", { method: "POST", body: input }),
  update: (id: string, input: Partial<CreateProviderInput>) =>
    request<ProviderDetail>(`/providers/${encodeURIComponent(id)}`, { method: "PATCH", body: input }),
  services: (id: string) =>
    request<ProviderService[]>(`/providers/${encodeURIComponent(id)}/services`),
  travelConfig: () => request<ProviderTravelConfig>("/providers/me/travel-config"),
  upsertTravelConfig: (input: {
    baseLatitude: number;
    baseLongitude: number;
    maxRadiusKm: number;
    minValueKz: number | null;
    distanceFactor: number;
    tiers: Array<{ distanceUpToKm: number; feeKz: number }>;
  }) => request<ProviderTravelConfig>("/providers/me/travel-config", { method: "PUT", body: input }),
  locations: (id: string, params?: PageParams) =>
    requestPage<ProviderLocation>(`/providers/${encodeURIComponent(id)}/locations${pageQuery(params)}`),
  addLocation: (id: string, input: { label: string; latitude: number; longitude: number }) =>
    request<ProviderLocation>(`/providers/${encodeURIComponent(id)}/locations`, { method: "POST", body: input }),
  removeLocation: (id: string, locationId: string) =>
    request(`/providers/${encodeURIComponent(id)}/locations/${encodeURIComponent(locationId)}`, { method: "DELETE" }),
  verifications: (id: string) =>
    request<ProviderVerification[]>(`/providers/${encodeURIComponent(id)}/verifications`),
  submitVerification: (id: string, input: SubmitVerificationInput) =>
    request<ProviderVerification>(`/providers/${encodeURIComponent(id)}/verifications`, { method: "POST", body: input }),
  reviews: (id: string, params?: PageParams) =>
    requestPage<ProviderReview>(`/providers/${encodeURIComponent(id)}/reviews${pageQuery(params)}`),
  portfolio: (id: string, params?: PageParams) =>
    requestPage<ProviderPortfolioItem>(`/providers/${encodeURIComponent(id)}/portfolio${pageQuery(params)}`),
  addPortfolioItem: (id: string, input: { imageUrl: string; caption: string }) =>
    request<ProviderPortfolioItem>(`/providers/${encodeURIComponent(id)}/portfolio`, { method: "POST", body: input }),
  updatePortfolioItem: (id: string, itemId: string, input: { imageUrl?: string; caption?: string }) =>
    request<ProviderPortfolioItem>(`/providers/${encodeURIComponent(id)}/portfolio/${encodeURIComponent(itemId)}`, { method: "PATCH", body: input }),
  removePortfolioItem: (id: string, itemId: string) =>
    request(`/providers/${encodeURIComponent(id)}/portfolio/${encodeURIComponent(itemId)}`, { method: "DELETE" }),
};

/** Single-file multipart upload; the API decides the storage key and URL. */
export const filesApi = {
  upload: (file: UploadableFile, options?: { purpose?: "request_reference" }) =>
    request<UploadedFile>(`/files${pageQuery(options)}`, { method: "POST", body: buildUploadForm(file) }),
};

export const availabilityApi = {
  slots: (params: { providerId: string; serviceId: string; date: string }) =>
    request<AvailabilitySlot[]>(`/availability/slots${pageQuery(params)}`),
  /** Slots for rescheduling an existing booking, using its recorded duration. */
  bookingSlots: (bookingId: string, date: string) =>
    request<AvailabilitySlot[]>(`/availability/bookings/${encodeURIComponent(bookingId)}/slots${buildQuery({ date })}`),
  schedules: (providerId: string) =>
    request<WeeklySchedule[]>(`/availability/schedules${buildQuery({ providerId })}`),
  createSchedule: (input: { providerId: string; dayOfWeek: number; startTime: string; endTime: string }) =>
    request<WeeklySchedule>("/availability/schedules", { method: "POST", body: input }),
  removeSchedule: (scheduleId: string) =>
    request(`/availability/schedules/${encodeURIComponent(scheduleId)}`, { method: "DELETE" }),
  exceptions: (providerId: string) =>
    request<ScheduleException[]>(`/availability/exceptions${buildQuery({ providerId })}`),
  setException: (input: {
    providerId: string;
    date: string;
    isWorking: boolean;
    startTime?: string | null;
    endTime?: string | null;
  }) => request<ScheduleException>("/availability/exceptions", { method: "POST", body: input }),
  removeException: (exceptionId: string) =>
    request(`/availability/exceptions/${encodeURIComponent(exceptionId)}`, { method: "DELETE" }),
  blocks: (providerId: string) =>
    request<TimeBlock[]>(`/availability/blocks${buildQuery({ providerId })}`),
  createBlock: (input: { providerId: string; startsAt: string; endsAt: string; reason?: string }) =>
    request<TimeBlock>("/availability/blocks", { method: "POST", body: input }),
  removeBlock: (blockId: string) =>
    request(`/availability/blocks/${encodeURIComponent(blockId)}`, { method: "DELETE" }),
};

export const bookingsApi = {
  create: (input: CreateBookingInput, key = `${Date.now()}-${Math.random().toString(36).slice(2)}`) =>
    request<BookingCore>("/bookings", { method: "POST", body: input, headers: { "Idempotency-Key": key } }),
  list: (filters?: BookingListFilters, params?: PageParams) =>
    requestPage<BookingSummary>(`/bookings${pageQuery({ ...filters, ...params })}`),
  get: (id: string) => request<BookingDetail>(`/bookings/${encodeURIComponent(id)}`),
  /** Professional-only metrics aggregated from recorded executions. */
  performance: () => request<ProviderPerformance>("/bookings/performance"),
  cancel: (id: string, reason?: string) =>
    request<BookingCore>(`/bookings/${encodeURIComponent(id)}/cancel`, { method: "PATCH", body: reason ? { reason } : {} }),
  reschedule: (id: string, date: string, startTime: string) =>
    request<BookingCore>(`/bookings/${encodeURIComponent(id)}/reschedule`, { method: "PATCH", body: { date, startTime } }),
  /** Professional-only: pending → confirmed after availability is revalidated. */
  confirm: (id: string) =>
    request<BookingCore>(`/bookings/${encodeURIComponent(id)}/confirm`, { method: "POST" }),
  /** Professional-only: a pending booking is cancelled with a reason. */
  reject: (id: string, reason?: string) =>
    request<BookingCore>(`/bookings/${encodeURIComponent(id)}/reject`, {
      method: "POST",
      body: reason ? { reason } : {},
    }),
  /** Professional-only: confirmed → in_progress ("a caminho" / iniciado). */
  start: (id: string) =>
    request<BookingCore>(`/bookings/${encodeURIComponent(id)}/start`, { method: "POST" }),
  /** Professional-only: confirmed/in_progress → completed, unlocking the review. */
  complete: (id: string) =>
    request<BookingCore>(`/bookings/${encodeURIComponent(id)}/complete`, { method: "POST" }),
  /** Customer confirms reception of the service → completed. */
  confirmCompletion: (id: string) =>
    request<BookingCore>(`/bookings/${encodeURIComponent(id)}/confirm-completion`, { method: "POST" }),
  /** Customer contests the completion → disputed. */
  dispute: (id: string, reason?: string) =>
    request<BookingCore>(`/bookings/${encodeURIComponent(id)}/dispute`, { method: "POST", body: reason ? { reason } : {} }),
  noShow: (id: string, reason?: string) =>
    request<BookingCore>(`/bookings/${encodeURIComponent(id)}/no-show`, { method: "POST", body: reason ? { reason } : {} }),
};

export interface RequestInboxItem {
  id: string;
  score: number;
  request: ServiceRequestSummary;
}

export const requestsApi = {
  create: (input: CreateServiceRequestInput) => request<ServiceRequestDetail>("/requests", { method: "POST", body: input }),
  mine: (params?: PageParams & { status?: "open" | "closed" }) =>
    requestPage<ServiceRequestSummary>(`/requests${pageQuery(params)}`),
  inbox: (params?: PageParams) => requestPage<RequestInboxItem>(`/requests/inbox${pageQuery(params)}`),
  get: (id: string) => request<ServiceRequestDetail>(`/requests/${encodeURIComponent(id)}`),
  requestProposals: (id: string, params?: PageParams) =>
    requestPage<Proposal>(`/requests/${encodeURIComponent(id)}/proposals${pageQuery(params)}`),
  propose: (id: string, input: CreateProposalInput) =>
    request<Proposal>(`/requests/${encodeURIComponent(id)}/proposals`, { method: "POST", body: input }),
  acceptProposal: (id: string) => request<BookingCore>(`/proposals/${encodeURIComponent(id)}/accept`, { method: "POST" }),
  rejectProposal: (id: string) => request<Proposal>(`/proposals/${encodeURIComponent(id)}/reject`, { method: "POST" }),
  close: (id: string) => request<ServiceRequestDetail>(`/requests/${encodeURIComponent(id)}/close`, { method: "POST" }),
  proposalsSent: (params?: PageParams) => requestPage<Proposal>(`/proposals${pageQuery(params)}`),
};

export const reviewsApi = {
  create: (input: CreateReviewInput) => request("/reviews", { method: "POST", body: input }),
  listForProvider: (id: string, params?: PageParams) =>
    requestPage<ProviderReview>(`/providers/${encodeURIComponent(id)}/reviews${pageQuery(params)}`),
};

export const sharesApi = {
  create: (input: CreateShareLinkInput) =>
    request<CreatedShareLink>("/shares", { method: "POST", body: input }),
  list: (kind: ShareKind, targetId: string) =>
    request<ShareLink[]>(`/shares${buildQuery({ kind, targetId })}`),
  revoke: (id: string) =>
    request<{ id: string; revokedAt: string }>(`/shares/${encodeURIComponent(id)}`, { method: "DELETE" }),
};

export const notificationsApi = {
  list: (params?: PageParams) => requestPage<NotificationItem>(`/notifications${pageQuery(params)}`),
  unreadCount: () => request<number>("/notifications/unread-count"),
  markRead: (id: string) => request(`/notifications/${encodeURIComponent(id)}/read`, { method: "PATCH" }),
};

export const adminApi = {
  overview: () => request<AdminOverview>("/admin/overview"),
  users: (params?: PageParams & { q?: string; role?: AdminUser["role"] }) =>
    requestPage<AdminUser>(`/admin/users${pageQuery(params)}`),
  pendingVerifications: (params?: PageParams) =>
    requestPage<AdminVerification>(`/admin/verifications/pending${pageQuery(params)}`),
  verification: (id: string) =>
    request<AdminVerification>(`/admin/verifications/${encodeURIComponent(id)}`),
  reviewVerification: (id: string, input: { status: "approved" | "rejected"; note?: string }) =>
    request<{ id: string; status: string; rejectionReason: string | null }>(
      `/admin/verifications/${encodeURIComponent(id)}/review`,
      { method: "POST", body: input },
    ),
  categories: (params?: PageParams) => requestPage<AdminCategory>(`/admin/categories${pageQuery(params)}`),
  createCategory: (input: { name: string; slug: string; isActive?: boolean; parentId?: string; icon?: string }) =>
    request<AdminCategory>("/admin/categories", { method: "POST", body: input }),
  updateCategory: (
    id: string,
    input: { name?: string; slug?: string; isActive?: boolean; parentId?: string | null; icon?: string | null },
  ) => request<AdminCategory>(`/admin/categories/${encodeURIComponent(id)}`, { method: "PATCH", body: input }),
  services: (params?: PageParams & { q?: string; categoryId?: string; status?: "active" | "inactive" | "all" }) =>
    requestPage<AdminServiceRow>(`/admin/services${pageQuery(params)}`),
  moderateService: (id: string, isActive: boolean) =>
    request(`/admin/services/${encodeURIComponent(id)}`, { method: "PATCH", body: { isActive } }),
  bookings: (params?: PageParams & { status?: BookingStatus }) =>
    requestPage<AdminBookingRow>(`/admin/bookings${pageQuery(params)}`),
  requests: (params?: PageParams & { status?: "open" | "closed" }) =>
    requestPage<AdminRequestRow>(`/admin/requests${pageQuery(params)}`),
  tickets: (params?: PageParams & { status?: AdminTicket["status"] }) =>
    requestPage<AdminTicket>(`/admin/tickets${pageQuery(params)}`),
  ticket: (id: string) => request<AdminTicket>(`/admin/tickets/${encodeURIComponent(id)}`),
  updateTicket: (id: string, input: { status: AdminTicket["status"]; note?: string }) =>
    request<AdminTicket>(`/admin/tickets/${encodeURIComponent(id)}`, { method: "PATCH", body: input }),
  report: () => request<AdminReport>("/admin/reports/operations"),
  audit: (params?: PageParams) => requestPage<Record<string, unknown>>(`/admin/audit${pageQuery(params)}`),
};
