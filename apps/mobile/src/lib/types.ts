export interface Category {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  icon: string | null;
  _count?: { services: number };
}

export interface ServiceAddon {
  id: string;
  name: string;
  priceKz: number;
  durationMinutes: number;
}

export interface Service {
  id: string;
  name: string;
  description: string;
  priceKz: number;
  durationMinutes: number;
  modalities: string[];
  travelFeeKz: number;
  category?: { id: string; name: string };
  provider?: { id: string; displayName: string; isVerified: boolean };
  addons: ServiceAddon[];
}

export interface Provider {
  id: string;
  displayName: string;
  slug: string;
  bio: string;
  city: string;
  neighborhood: string;
  latitude: number;
  longitude: number;
  photoUrl: string | null;
  isVerified: boolean;
  rating: number | null;
  reviewCount: number;
  distanceFromUserKm?: number | null;
  categories?: { category: { id: string; name: string } }[];
  services: Service[];
  portfolio?: { id: string; imageUrl: string; caption: string }[];
  reviews?: { id: string; rating: number; comment: string; customer: { fullName: string } }[];
}

export interface Slot {
  start: string;
  end: string;
  available: boolean;
}

export interface Quote {
  servicePriceKz: number;
  addonTotalKz: number;
  travelKz: number;
  commissionKz: number;
  platformFeeKz: number;
  totalKz: number;
  providerPayoutKz: number;
}

export interface Booking {
  id: string;
  reference: string;
  status: string;
  paymentStatus?: string;
  date: string;
  startTime: string;
  endTime: string;
  modality: string;
  serviceName: string;
  providerName: string;
  quote: Quote;
  freeCancellationAt: string;
  payment?: { status: string; method: string; amountKz: number } | null;
  review?: { rating: number; comment: string } | null;
  items?: { id: string; name: string; priceKz: number }[];
}

export interface ServiceRequest {
  id: string;
  title: string;
  description: string;
  modality: string;
  desiredDate: string;
  city: string;
  neighborhood: string;
  status: string;
  proposalCount?: number;
  category?: { id: string; name: string };
  proposals?: Proposal[];
}

export interface Proposal {
  id: string;
  priceKz: number;
  travelKz: number;
  message: string;
  validUntil: string;
  status: string;
  provider: {
    id: string;
    displayName: string;
    photoUrl: string | null;
    isVerified: boolean;
    reviews: { rating: number }[];
  };
}

export interface Notification {
  id: string;
  type: string;
  title: string;
  body: string;
  data: unknown;
  isRead: boolean;
  createdAt: string;
}
