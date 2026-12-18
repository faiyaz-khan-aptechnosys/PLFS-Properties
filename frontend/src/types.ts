
export type UserRole = 'customer' | 'agent' | 'admin';

export type AgentApprovalStatus =
  | 'pending'
  | 'approved'
  | 'rejected'
  | 'suspended';

export type ListingType = 'buy' | 'rent';

export type PropertyCategory =
  | 'residential'
  | 'commercial'
  | 'land_plots';

export type PropertyType =
  | 'Apartment'
  | 'Villa'
  | 'Flat'
  | 'Office Space'
  | 'Retail Shop'
  | 'Showroom'
  | 'Commercial Land'
  | 'Co-Working'
  | 'Residential Plot'
  | 'NA Plot'
  | 'Agricultural Land';

export type MumbaiZone =
  | 'West Zone'
  | 'South Zone'
  | 'Central Zone'
  | 'East Zone'
  | 'North Zone';

export type PossessionStatus =
  | 'New Launch'
  | 'Ready to Move'
  | 'Under Construction';

export type FurnishingStatus =
  | 'Fully Furnished'
  | 'Semi Furnished'
  | 'Unfurnished';

export type PreferredTenant = 'Family' | 'Bachelors' | 'Any';

export interface PublicAgentInfo {
  id: string;
  name: string;
  agencyName: string;
  reraNumber?: string;
  city: string;
  verified: boolean;
}

export interface UnlockedAgentContact extends PublicAgentInfo {
  phone: string;
  email: string;
  unlockedAt: string;
}

export interface PropertyRecord {
  id: string;
  slug: string;
  title: string;
  listingType: ListingType;
  category: PropertyCategory;
  propertyType: PropertyType;
  city: string;
  locality: string;
  zone: MumbaiZone;
  address: string;
  pricePaise: number;
  carpetAreaSqFt: number;
  bedrooms?: number;
  bathrooms?: number;
  bhkLabel: string;
  possessionLabel: string;
  possessionStatus: PossessionStatus;
  furnishing?: FurnishingStatus;
  preferredTenant?: PreferredTenant;
  badgeText: string;
  isFeatured: boolean;
  isHotDeal: boolean;
  verified: boolean;
  archived: boolean;
  reraId: string;
  amenities: string[];
  description: string;
  images: string[];
  agentId: string;
  createdAt: string;
}

export interface PublicPropertyDTO
  extends Omit<PropertyRecord, 'agentId'> {
  agent: PublicAgentInfo;
  isUnlocked?: boolean;
  unlockedContact?: UnlockedAgentContact | null;
  isSaved?: boolean;
}

// Customer requirements
// Optional numeric fields preserve compatibility with existing mock data.
// Backend validation still requires all four budget and area values.
export interface CustomerRequirement {
  id: string;
  customerId: string;
  title: string;
  listingType: ListingType;
  category: PropertyCategory;
  city: string;
  locality?: string;

  minBudgetPaise?: number;
  maxBudgetPaise?: number;

  minAreaSqFt?: number;
  maxAreaSqFt?: number;

  bedrooms?: number;
  notes?: string;

  createdAt: string;
}

export interface SubscriptionPlan {
  id: 'free' | 'premium' | 'pro';
  name: string;
  subtitle: string;
  pricePaise: number;
  billingLabel: string;
  validityDays: number;
  unlockCreditsIncluded: number;
  features: string[];
  mostPopular?: boolean;
}

export interface UserSubscription {
  planId: 'free' | 'premium' | 'pro';
  planName: string;
  status: 'active' | 'expired';
  startedAt: string;
  expiresAt: string | null;
  pricePaidPaise: number;
}

export interface ContactUnlockRecord {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  propertyId: string;
  propertyTitle: string;
  propertySlug: string;
  locality: string;
  agentId: string;
  agentName: string;
  agentPhone: string;
  agentEmail: string;
  creditsUsed: number;
  unlockedAt: string;
}

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: UserRole;
  approvalStatus?: AgentApprovalStatus;
  agencyName?: string;
  reraNumber?: string;
  city?: string;
  unlockCredits: number;
  subscription: UserSubscription;
  savedPropertyIds: string[];
  createdAt: string;
}

export interface PropertyFilterParams {
  listingType?: ListingType | 'all';
  category?: PropertyCategory | 'all';
  propertyTypes?: string[];
  city?: string;
  locality?: string;
  zone?: MumbaiZone | 'All';
  minBudgetPaise?: number;
  maxBudgetPaise?: number;
  minAreaSqFt?: number;
  maxAreaSqFt?: number;
  bedrooms?: number[];
  possessionStatuses?: PossessionStatus[];
  furnishings?: FurnishingStatus[];
  preferredTenant?: PreferredTenant | '';
  q?: string;
  sort?: 'newest' | 'price_asc' | 'price_desc' | 'area_desc';
  page?: number;
  limit?: number;
}
