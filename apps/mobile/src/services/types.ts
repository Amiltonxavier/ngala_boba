import type { AvailabilitySlot, BookingStatus, Session } from "@ngala/contracts";

/**
 * Response shapes returned by the API serializers. They mirror what the mobile
 * screens consume; the API stays the source of truth for the values.
 */

export type { AvailabilitySlot };

/** Response of `GET /auth/me`: the persisted profile of the signed-in user. */
export interface CurrentUser {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  role: Session["user"]["role"];
  isVerified: boolean;
  providerIsVerified: boolean;
  city: string | null;
  neighborhood: string | null;
  /** When the discovery location was consented to; null when never/revoked. */
  locationConsentAt: string | null;
  locationSource: "device" | "manual" | null;
  avatarUrl: string | null;
  providerId: string | null;
  createdAt: string;
}

export interface BookingQuote {
  servicePriceKz: number;
  addonTotalKz: number;
  totalKz: number;
}

export interface BookingCore {
  id: string;
  reference: string;
  status: BookingStatus;
  date: string;
  startTime: string;
  endTime: string;
  startsAt: string;
  endsAt: string;
  startedAt?: string | null;
  completedAt?: string | null;
  estimatedDurationMinutes?: number | null;
  actualDurationMinutes?: number | null;
  durationDeltaMinutes?: number | null;
  executionResult?: "within_time" | "overdue" | null;
  modality: "salon";
  quote: BookingQuote;
  freeCancellationAt: string;
  /** Server clock at serialization time; used to anchor the in-progress timer. */
  serverNow?: string;
  createdAt: string;
}

export interface BookingSummary extends BookingCore {
  serviceName: string;
  providerName: string;
  /** Client name, so the professional agenda and detail can identify the booking. */
  customerName?: string;
}

/** Aggregated from recorded executions; one booking counts once. */
export interface ProviderPerformance {
  totalExecutions: number;
  withinTime: number;
  overdue: number;
  averageDurationMinutes: number;
  averageDelayMinutes: number;
}

/** Agreed place for the static map: establishment or request zone centroid. */
export interface ProviderTravelTier {
  distanceUpToKm: number;
  feeKz: number;
}

export interface ProviderTravelConfig {
  providerId?: string;
  baseLatitude: number;
  baseLongitude: number;
  maxRadiusKm: number;
  minValueKz: number | null;
  distanceFactor: number;
  tiers: ProviderTravelTier[];
  suggested?: ProviderTravelTier[];
}

export interface ServiceLocation {
  label?: string | null;
  city: string | null;
  neighborhood: string | null;
  latitude: number | null;
  longitude: number | null;
}

export interface BookingPayment {
  id: string;
  method: string;
  status: string;
  amountKz: number;
  reference: string;
  paidAt: string | null;
}

/** Response of `POST /payments`: an operational record, never a gateway charge. */
export interface PaymentRecord extends BookingPayment {
  bookingId: string;
  createdAt: string;
}

export interface BookingItem {
  id: string;
  name: string;
  priceKz: number;
  durationMinutes: number;
  isAddon: boolean;
}

export interface BookingHistoryEntry {
  id: string;
  fromStatus: BookingStatus | null;
  toStatus: BookingStatus;
  note: string | null;
  createdAt: string;
}

export interface BookingReview {
  id: string;
  rating: number;
  comment: string;
}

export interface BookingContact {
  name: string;
  contactName?: string;
  email: string | null;
  phone: string | null;
}

export interface BookingDetail extends BookingSummary {
  serviceId: string | null;
  providerId: string | null;
  customerName: string;
  description: string;
  /** Professional establishment; null when the provider has no coordinates. */
  location: ServiceLocation | null;
  payment: BookingPayment | null;
  review: BookingReview | null;
  items: BookingItem[];
  history: BookingHistoryEntry[];
  /** Present only for an admin session; null for the customer and professional. */
  contacts: { customer: BookingContact; provider: BookingContact | null } | null;
}

export interface BookingListFilters {
  status?: BookingStatus;
  view?: "upcoming" | "history";
  /** One Luanda calendar day (`YYYY-MM-DD`), used by the professional agenda. */
  date?: string;
}

export interface ProviderCategory {
  category: { id: string; name: string; slug?: string };
}

export interface ProviderPortfolioItem {
  id: string;
  imageUrl: string;
  caption: string;
}

export interface ProviderLocation {
  id: string;
  label: string;
  latitude?: number | string;
  longitude?: number | string;
}

export interface WeeklySchedule {
  id: string;
  providerId: string;
  dayOfWeek: number;
  startTime: string;
  endTime: string;
  isActive?: boolean;
}

export interface ScheduleException {
  id: string;
  providerId: string;
  date: string;
  isWorking: boolean;
  startTime: string | null;
  endTime: string | null;
}

export interface TimeBlock {
  id: string;
  providerId: string;
  startsAt: string;
  endsAt: string;
  reason: string | null;
}

export interface ServiceAddon {
  id: string;
  name: string;
  priceKz: number;
  durationMinutes: number;
}

export interface ProviderService {
  id: string;
  name: string;
  description: string;
  priceKz: number;
  travelFeeKz: number;
  homeSurchargePercent?: number;
  durationMinutes: number;
  modalities: string[];
  serviceMode: "ESTABLISHMENT" | "DOMICILE" | "BOTH";
  photos: string[];
  addons: ServiceAddon[];
  /** Present on the owner's catalogue; public listings only return active services. */
  isActive?: boolean;
  categoryId?: string;
  category?: { id: string; name: string; slug?: string };
}

export interface ProviderReview {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  customer?: { fullName: string };
}

export interface ProviderSummary {
  id: string;
  /** Owner account id; used to decide whether the share link can be managed. */
  userId?: string;
  displayName: string;
  bio: string;
  city: string;
  neighborhood: string;
  serviceRadiusKm?: number;
  isVerified: boolean;
  photoUrl: string | null;
  rating: number | null;
  reviewCount: number;
  minPriceKz: number | null;
  distanceFromUserKm?: number | null;
  categories: ProviderCategory[];
  services: ProviderService[];
  portfolio: ProviderPortfolioItem[];
  locations: ProviderLocation[];
  schedules?: WeeklySchedule[];
}

export interface ProviderDetail extends ProviderSummary {
  slug: string;
  reviews: ProviderReview[];
  /** Normalized `+2449XXXXXXXX`; only present for authenticated viewers. */
  contactPhone?: string;
}

export type ProviderVerificationStatus = "pending" | "approved" | "rejected";
export type ProviderDocumentType = "id" | "passport" | "professional_license";

export interface ProviderVerification {
  id: string;
  providerId: string;
  documentType: ProviderDocumentType;
  documentUrl: string;
  status: ProviderVerificationStatus;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface UploadedFile {
  id: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ProviderFilters {
  q?: string;
  categoryId?: string;
  city?: string;
  neighborhood?: string;
  modality?: "salon";
  latitude?: number;
  longitude?: number;
  radiusKm?: number;
}

export interface ServiceSummary {
  id: string;
  name: string;
  description: string;
  priceKz: number;
  travelFeeKz: number;
  homeSurchargePercent?: number;
  durationMinutes: number;
  modalities: string[];
  serviceMode: "ESTABLISHMENT" | "DOMICILE" | "BOTH";
  photos: string[];
  providerId: string;
  category: { id: string; name: string; slug: string };
  provider: {
    id: string;
    displayName: string;
    isVerified: boolean;
    slug?: string;
    photoUrl: string | null;
    city?: string;
    neighborhood?: string;
    portfolio?: ProviderPortfolioItem[];
  };
  addons: ServiceAddon[];
}

export type ProposalStatus = "pending" | "accepted" | "rejected" | "expired" | "closed";

export interface Proposal {
  id: string;
  requestId: string;
  providerId: string;
  priceKz: number;
  travelKz: number;
  message: string;
  startTime: string | null;
  durationMinutes: number;
  status: ProposalStatus;
  validUntil: string;
  createdAt: string;
  /** Present on the sent-proposals list; absent on the create response. */
  request?: {
    id: string;
    title: string;
    status: "open" | "closed";
    desiredDate: string;
    city: string;
    neighborhood: string;
    categoryId: string;
  };
  provider: {
    id: string;
    displayName: string;
    isVerified: boolean;
    photoUrl: string | null;
    reviews: Array<{ rating: number }>;
  };
}

export interface RequestImage {
  id: string;
  url: string;
}

export interface ServiceRequestSummary {
  id: string;
  title: string;
  description: string;
  desiredDate: string;
  city: string;
  neighborhood: string;
  modality: "salon";
  serviceMode: "ESTABLISHMENT" | "DOMICILE" | "BOTH";
  status: "open" | "closed";
  category: { id?: string; name: string; slug?: string };
  createdAt?: string;
  /** Reference photos in their upload order; empty when none were attached. */
  images: RequestImage[];
  _count: { proposals: number };
}

export interface ServiceRequestDetail extends ServiceRequestSummary {
  customer?: { fullName: string };
  proposals: Proposal[];
  proposalCount: number;
  /** Centroid of the request zone; never the client's exact position. */
  location: ServiceLocation | null;
}

export interface NotificationItem {
  id: string;
  type: string;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
  data?: {
    bookingId?: string;
    requestId?: string;
    proposalId?: string;
    verificationId?: string;
    providerId?: string;
  } | null;
}

export interface AdminOverview {
  users: number;
  providers: number;
  bookings: number;
  requests: number;
  averageRating: number;
  verifiedProviders: number;
  pendingVerifications: number;
}

export interface AdminUser {
  id: string;
  fullName: string;
  email: string;
  role: "customer" | "provider" | "admin";
  isVerified: boolean;
  createdAt: string;
  provider: { id: string; displayName: string; isVerified: boolean } | null;
}

/** Admin view of a verification process, including the provider identity. */
export interface AdminVerification {
  id: string;
  providerId: string;
  documentType: ProviderDocumentType;
  documentUrl: string;
  status: ProviderVerificationStatus;
  rejectionReason: string | null;
  reviewedAt: string | null;
  createdAt: string;
  provider: { id: string; displayName: string; email: string; fullName?: string };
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

export interface AdminServiceRow {
  id: string;
  name: string;
  priceKz: number | string;
  durationMinutes: number;
  isActive: boolean;
  category: { id: string; name: string };
  provider: { id: string; displayName: string } | null;
}

export interface AdminBookingRow {
  id: string;
  reference: string;
  status: BookingStatus;
  startsAt: string;
  totalKz: number | string;
  customer: { fullName: string } | null;
  provider: { displayName: string } | null;
}

export interface AdminRequestRow {
  id: string;
  title: string;
  status: "open" | "closed";
  desiredDate: string;
  city: string;
  neighborhood: string;
  createdAt: string;
  proposalCount: number;
  category: { id: string; name: string };
  customer: { fullName: string };
}

export interface AdminTicket {
  id: string;
  subject: string;
  description: string;
  status: "open" | "in_review" | "resolved" | "rejected";
  resolutionNote: string | null;
  resolvedAt: string | null;
  createdAt: string;
  user: { fullName: string; email: string } | null;
}

export interface AdminReport {
  bookingsByStatus: Array<{ status: string; count: number }>;
  completedBookings: number;
  agreedValueKz: number;
  paidValueKz: number;
  providers: { approved: number; pendingVerification: number };
  requests: { total: number; open: number };
  proposals: { total: number; accepted: number };
}

export type ShareKind = "provider" | "request";

/** Active share link owned by the signed-in user; the token is only returned on creation. */
export interface ShareLink {
  id: string;
  kind: ShareKind;
  targetId: string;
  expiresAt: string;
  createdAt: string;
}

export interface CreatedShareLink extends ShareLink {
  url: string;
}

export interface GeographyLocation {
  id: string;
  name: string;
  type: string;
  parentId: string | null;
  /** Prisma `Decimal` is serialised as a string; clients coerce it. */
  latitude?: number | string | null;
  longitude?: number | string | null;
}

/** Nearest known area for device coordinates; exact coordinates are not returned. */
export interface GeographyMatch {
  city: string;
  neighborhood: string;
  distanceKm: number;
}
