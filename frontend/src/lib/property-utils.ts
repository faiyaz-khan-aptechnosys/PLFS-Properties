export type ListingType = "buy" | "rent";
export type PropertyCategory = "residential" | "commercial" | "land" | "plot";
export type PossessionStatus = "Ready to Move" | "Under Construction" | "New Launch";
export type FurnishingType = "Fully Furnished" | "Semi Furnished" | "Unfurnished";
export type PreferredTenantType = "Family" | "Bachelors" | "Any";
export type MumbaiZone =
  | "West Zone"
  | "South Zone"
  | "Central Zone"
  | "East Zone"
  | "North Zone";

export interface PropertyRecord {
  id: string;
  slug: string;
  title: string;
  description: string;
  listingType: ListingType;
  category: PropertyCategory;
  propertyType: string;
  city: string;
  locality: string;
  zone: MumbaiZone;
  address: string;
  pricePaise: number;
  carpetAreaSqFt: number;
  bedrooms?: number;
  bathrooms?: number;
  bhkLabel: string;
  possessionStatus: PossessionStatus;
  possessionDate: string;
  furnishing?: FurnishingType;
  preferredTenant?: PreferredTenantType;
  verified: boolean;
  isFeatured?: boolean;
  isHotDeal?: boolean;
  reraId?: string;
  amenities: string[];
  images: string[];
  status: "published" | "archived";
  assignedAgentId?: string;
  agentName: string;
  agentEmail?: string;
  agentPhone?: string;
  createdAt: string;
}

export interface PublicPropertyDTO {
  id: string;
  slug: string;
  title: string;
  description: string;
  listingType: ListingType;
  category: PropertyCategory;
  propertyType: string;
  city: string;
  locality: string;
  zone: MumbaiZone;
  address: string;
  pricePaise: number;
  carpetAreaSqFt: number;
  bedrooms?: number;
  bathrooms?: number;
  bhkLabel: string;
  possessionStatus: PossessionStatus;
  possessionDate: string;
  furnishing?: FurnishingType;
  preferredTenant?: PreferredTenantType;
  verified: boolean;
  isFeatured?: boolean;
  isHotDeal?: boolean;
  reraId?: string;
  amenities: string[];
  images: string[];
  status: "published" | "archived";
  agentName: string;
  createdAt: string;
}

export interface PropertyFilterInput {
  listingType?: string;
  category?: string;
  propertyType?: string[];
  city?: string;
  locality?: string;
  zone?: string;
  bhk?: string[];
  possessionStatus?: string[];
  furnishing?: string[];
  preferredTenant?: string[];
  minBudgetPaise?: number;
  maxBudgetPaise?: number;
  minAreaSqFt?: number;
  maxAreaSqFt?: number;
  search?: string;
  sort?: string;
  page?: number;
  limit?: number;
}

export interface RequirementRecord {
  id: string;
  userId: string;
  title: string;
  listingType: ListingType;
  category: PropertyCategory;
  city: string;
  locality?: string;
  minBudgetPaise: number;
  maxBudgetPaise: number;
  minAreaSqFt: number;
  maxAreaSqFt?: number;
  bhk?: string;
  notes?: string;
  createdAt: string;
}

/**
 * Formats an integer monetary amount stored in paise into Indian Rupee display.
 * Examples:
 *  - 4850000000 paise (₹4.85 Cr) -> "₹4.85 Cr"
 *  - 850000000 paise (₹85 L) -> "₹85.00 L"
 *  - 6500000 paise (₹65,000) -> "₹65,000"
 */
export function formatINRFromPaise(
  pricePaise: number,
  listingType?: ListingType
): string {
  const safePaise = Number.isFinite(pricePaise) && pricePaise >= 0 ? pricePaise : 0;
  const rupees = safePaise / 100;

  let formatted: string;
  if (rupees >= 10_000_000) {
    const crores = rupees / 10_000_000;
    formatted = `₹${crores.toFixed(2).replace(/\.00$/, "")} Cr`;
  } else if (rupees >= 100_000) {
    const lakhs = rupees / 100_000;
    formatted = `₹${lakhs.toFixed(2).replace(/\.00$/, "")} L`;
  } else {
    formatted = `₹${Math.round(rupees).toLocaleString("en-IN")}`;
  }

  return listingType === "rent" ? `${formatted}/mo` : formatted;
}

/**
 * Strips private agent contact fields from public property responses.
 * Agent email and phone MUST NEVER be returned on public property routes.
 */
export function sanitizePublicProperty(
  property: PropertyRecord
): PublicPropertyDTO {
  return {
    id: property.id,
    slug: property.slug,
    title: property.title,
    description: property.description,
    listingType: property.listingType,
    category: property.category,
    propertyType: property.propertyType,
    city: property.city,
    locality: property.locality,
    zone: property.zone,
    address: property.address,
    pricePaise: property.pricePaise,
    carpetAreaSqFt: property.carpetAreaSqFt,
    bedrooms: property.bedrooms,
    bathrooms: property.bathrooms,
    bhkLabel: property.bhkLabel,
    possessionStatus: property.possessionStatus,
    possessionDate: property.possessionDate,
    furnishing: property.furnishing,
    preferredTenant: property.preferredTenant,
    verified: property.verified,
    isFeatured: property.isFeatured,
    isHotDeal: property.isHotDeal,
    reraId: property.reraId,
    amenities: property.amenities,
    images: property.images,
    status: property.status,
    agentName: property.agentName || "PLFS Verified Advisor",
    createdAt: property.createdAt,
  };
}

export function filterAndSortProperties(
  properties: PropertyRecord[],
  filters: PropertyFilterInput
): {
  items: PublicPropertyDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
} {
  const published = properties.filter((p) => p.status === "published");

  const filtered = published.filter((p) => {
    if (filters.listingType && filters.listingType !== "all") {
      if (p.listingType !== filters.listingType) return false;
    }
    if (filters.category && filters.category !== "all") {
      if (filters.category === "land-plots") {
        if (p.category !== "land" && p.category !== "plot") return false;
      } else if (p.category !== filters.category) {
        return false;
      }
    }
    if (filters.propertyType && filters.propertyType.length > 0) {
      const normalized = filters.propertyType.map((t) => t.toLowerCase());
      if (!normalized.includes(p.propertyType.toLowerCase())) return false;
    }
    if (filters.city && filters.city.trim()) {
      if (
        !p.city.toLowerCase().includes(filters.city.trim().toLowerCase())
      ) {
        return false;
      }
    }
    if (filters.locality && filters.locality.trim() && filters.locality !== "all") {
      const q = filters.locality.trim().toLowerCase();
      if (
        !p.locality.toLowerCase().includes(q) &&
        !p.address.toLowerCase().includes(q)
      ) {
        return false;
      }
    }
    if (filters.zone && filters.zone !== "All") {
      if (p.zone !== filters.zone) return false;
    }
    if (filters.bhk && filters.bhk.length > 0) {
      const matchBhk = filters.bhk.some((b) =>
        p.bhkLabel.toLowerCase().includes(b.toLowerCase())
      );
      if (!matchBhk) return false;
    }
    if (filters.possessionStatus && filters.possessionStatus.length > 0) {
      const normalized = filters.possessionStatus.map((s) => s.toLowerCase());
      if (!normalized.includes(p.possessionStatus.toLowerCase())) return false;
    }
    if (filters.furnishing && filters.furnishing.length > 0) {
      if (!p.furnishing) return false;
      const normalized = filters.furnishing.map((f) => f.toLowerCase());
      if (!normalized.includes(p.furnishing.toLowerCase())) return false;
    }
    if (filters.preferredTenant && filters.preferredTenant.length > 0) {
      if (!p.preferredTenant) return false;
      const normalized = filters.preferredTenant.map((t) => t.toLowerCase());
      if (
        !normalized.includes(p.preferredTenant.toLowerCase()) &&
        !normalized.includes("any")
      ) {
        return false;
      }
    }
    if (
      typeof filters.minBudgetPaise === "number" &&
      Number.isFinite(filters.minBudgetPaise) &&
      filters.minBudgetPaise > 0
    ) {
      if (p.pricePaise < filters.minBudgetPaise) return false;
    }
    if (
      typeof filters.maxBudgetPaise === "number" &&
      Number.isFinite(filters.maxBudgetPaise) &&
      filters.maxBudgetPaise > 0
    ) {
      if (p.pricePaise > filters.maxBudgetPaise) return false;
    }
    if (
      typeof filters.minAreaSqFt === "number" &&
      Number.isFinite(filters.minAreaSqFt) &&
      filters.minAreaSqFt > 0
    ) {
      if (p.carpetAreaSqFt < filters.minAreaSqFt) return false;
    }
    if (
      typeof filters.maxAreaSqFt === "number" &&
      Number.isFinite(filters.maxAreaSqFt) &&
      filters.maxAreaSqFt > 0
    ) {
      if (p.carpetAreaSqFt > filters.maxAreaSqFt) return false;
    }
    if (filters.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      const hay = `${p.title} ${p.locality} ${p.city} ${p.propertyType} ${p.bhkLabel} ${p.description}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorted = [...filtered];
  switch (filters.sort) {
    case "price_asc":
      sorted.sort((a, b) => a.pricePaise - b.pricePaise);
      break;
    case "price_desc":
      sorted.sort((a, b) => b.pricePaise - a.pricePaise);
      break;
    case "area_desc":
      sorted.sort((a, b) => b.carpetAreaSqFt - a.carpetAreaSqFt);
      break;
    default:
      sorted.sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }

  const limit = Math.max(1, Math.min(50, filters.limit ?? 9));
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.max(1, Math.min(totalPages, filters.page ?? 1));
  const start = (page - 1) * limit;

  return {
    items: sorted.slice(start, start + limit).map(sanitizePublicProperty),
    total,
    page,
    limit,
    totalPages,
  };
}

export function matchRequirementsToProperties(
  requirement: RequirementRecord,
  properties: PropertyRecord[]
): Array<{ property: PublicPropertyDTO; score: number; reasons: string[] }> {
  const published = properties.filter((p) => p.status === "published");
  const matches: Array<{
    property: PublicPropertyDTO;
    score: number;
    reasons: string[];
  }> = [];

  for (const prop of published) {
    if (prop.listingType !== requirement.listingType) continue;
    if (prop.category !== requirement.category) continue;

    let score = 40;
    const reasons: string[] = [
      `Matches ${requirement.listingType.toUpperCase()} · ${requirement.category}`,
    ];

    if (
      prop.city.toLowerCase() === requirement.city.toLowerCase()
    ) {
      score += 15;
      reasons.push(`Located in ${prop.city}`);
    }

    if (
      requirement.locality &&
      prop.locality.toLowerCase().includes(requirement.locality.toLowerCase())
    ) {
      score += 15;
      reasons.push(`Locality match: ${prop.locality}`);
    }

    if (
      prop.pricePaise >= requirement.minBudgetPaise &&
      prop.pricePaise <= requirement.maxBudgetPaise
    ) {
      score += 20;
      reasons.push("Within target budget");
    } else if (prop.pricePaise <= requirement.maxBudgetPaise * 1.15) {
      score += 8;
      reasons.push("Close to budget");
    }

    if (
      prop.carpetAreaSqFt >= requirement.minAreaSqFt &&
      (!requirement.maxAreaSqFt || prop.carpetAreaSqFt <= requirement.maxAreaSqFt)
    ) {
      score += 10;
      reasons.push(`${prop.carpetAreaSqFt.toLocaleString("en-IN")} sq. ft.`);
    }

    if (score >= 55) {
      matches.push({
        property: sanitizePublicProperty(prop),
        score: Math.min(100, score),
        reasons,
      });
    }
  }

  return matches.sort((a, b) => b.score - a.score);
}
