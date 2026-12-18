import { connectDB, isMongoConfigured } from "@/lib/db";
import { getPreviewStore } from "@/lib/preview-store";
import {
  filterAndSortProperties,
  sanitizePublicProperty,
  type PropertyFilterInput,
  type PropertyRecord,
  type PublicPropertyDTO,
} from "@/lib/property-utils";
import Property from "@/models/Property";

function docToPropertyRecord(doc: Record<string, unknown>): PropertyRecord {
  return {
    id: String(doc._id ?? doc.id),
    slug: String(doc.slug ?? ""),
    title: String(doc.title ?? ""),
    description: String(doc.description ?? ""),
    listingType: (doc.listingType as PropertyRecord["listingType"]) ?? "buy",
    category: (doc.category as PropertyRecord["category"]) ?? "residential",
    propertyType: String(doc.propertyType ?? "Apartment"),
    city: String(doc.city ?? "Mumbai"),
    locality: String(doc.locality ?? ""),
    zone: (doc.zone as PropertyRecord["zone"]) ?? "West Zone",
    address: String(doc.address ?? ""),
    pricePaise: Number(doc.pricePaise ?? 0),
    carpetAreaSqFt: Number(doc.carpetAreaSqFt ?? 0),
    bedrooms: typeof doc.bedrooms === "number" ? doc.bedrooms : undefined,
    bathrooms: typeof doc.bathrooms === "number" ? doc.bathrooms : undefined,
    bhkLabel: String(doc.bhkLabel ?? ""),
    possessionStatus:
      (doc.possessionStatus as PropertyRecord["possessionStatus"]) ??
      "Ready to Move",
    possessionDate: String(doc.possessionDate ?? "Immediate"),
    furnishing: doc.furnishing as PropertyRecord["furnishing"],
    preferredTenant: doc.preferredTenant as PropertyRecord["preferredTenant"],
    verified: Boolean(doc.verified),
    isFeatured: Boolean(doc.isFeatured),
    isHotDeal: Boolean(doc.isHotDeal),
    reraId: typeof doc.reraId === "string" ? doc.reraId : undefined,
    amenities: Array.isArray(doc.amenities) ? (doc.amenities as string[]) : [],
    images: Array.isArray(doc.images) ? (doc.images as string[]) : [],
    status: (doc.status as PropertyRecord["status"]) ?? "published",
    assignedAgentId:
      typeof doc.assignedAgentId === "string" ? doc.assignedAgentId : undefined,
    agentName: String(doc.agentName ?? "PLFS Verified Advisor"),
    agentEmail:
      typeof doc.agentEmail === "string" ? doc.agentEmail : undefined,
    agentPhone:
      typeof doc.agentPhone === "string" ? doc.agentPhone : undefined,
    createdAt: doc.createdAt
      ? new Date(doc.createdAt as string | Date).toISOString()
      : new Date().toISOString(),
  };
}

export async function getAllPropertiesInternal(): Promise<PropertyRecord[]> {
  if (!isMongoConfigured()) {
    return getPreviewStore().properties;
  }
  await connectDB();
  const docs = await Property.find().sort({ createdAt: -1 }).lean();
  if (docs.length === 0) {
    // Return empty array when MongoDB is active with no seeded properties yet
    return [];
  }
  return docs.map((d) => docToPropertyRecord(d as unknown as Record<string, unknown>));
}

export async function queryPublicProperties(
  filters: PropertyFilterInput
): Promise<{
  items: PublicPropertyDTO[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}> {
  const all = await getAllPropertiesInternal();
  return filterAndSortProperties(all, filters);
}

export async function findPropertyByIdOrSlug(
  idOrSlug: string,
  includePrivateAgentContact = false
): Promise<PropertyRecord | null> {
  if (!isMongoConfigured()) {
    const store = getPreviewStore();
    const found =
      store.properties.find((p) => p.id === idOrSlug || p.slug === idOrSlug) ??
      null;
    if (!found) return null;
    if (includePrivateAgentContact) return found;
    return {
      ...found,
      agentEmail: undefined,
      agentPhone: undefined,
    };
  }

  await connectDB();
  const query = Property.findOne({
    $or: [{ slug: idOrSlug }, ...(idOrSlug.match(/^[0-9a-fA-F]{24}$/) ? [{ _id: idOrSlug }] : [])],
  });
  if (includePrivateAgentContact) {
    query.select("+agentEmail +agentPhone");
  }
  const doc = await query.lean();
  if (!doc) return null;
  return docToPropertyRecord(doc as unknown as Record<string, unknown>);
}

export async function getPublicPropertyDetail(
  idOrSlug: string
): Promise<PublicPropertyDTO | null> {
  const prop = await findPropertyByIdOrSlug(idOrSlug, false);
  if (!prop || prop.status !== "published") return null;
  return sanitizePublicProperty(prop);
}
