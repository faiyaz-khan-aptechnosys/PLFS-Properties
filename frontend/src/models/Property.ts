import mongoose, { Schema, Model } from "mongoose";

export interface IProperty {
  slug: string;
  title: string;
  description: string;
  listingType: "buy" | "rent";
  category: "residential" | "commercial" | "land" | "plot";
  propertyType: string;
  city: string;
  locality: string;
  zone: "West Zone" | "South Zone" | "Central Zone" | "East Zone" | "North Zone";
  address: string;
  pricePaise: number;
  carpetAreaSqFt: number;
  bedrooms?: number;
  bathrooms?: number;
  bhkLabel: string;
  possessionStatus: "Ready to Move" | "Under Construction" | "New Launch";
  possessionDate: string;
  furnishing?: "Fully Furnished" | "Semi Furnished" | "Unfurnished";
  preferredTenant?: "Family" | "Bachelors" | "Any";
  verified: boolean;
  isFeatured: boolean;
  isHotDeal: boolean;
  reraId?: string;
  amenities: string[];
  images: string[];
  status: "published" | "archived";
  assignedAgentId?: string;
  agentName: string;
  agentEmail?: string;
  agentPhone?: string;
  createdAt: Date;
  updatedAt: Date;
}

const propertySchema = new Schema<IProperty>(
  {
    slug: { type: String, required: true, unique: true, trim: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    listingType: { type: String, enum: ["buy", "rent"], required: true },
    category: {
      type: String,
      enum: ["residential", "commercial", "land", "plot"],
      required: true,
    },
    propertyType: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    locality: { type: String, required: true, trim: true },
    zone: {
      type: String,
      enum: ["West Zone", "South Zone", "Central Zone", "East Zone", "North Zone"],
      default: "West Zone",
    },
    address: { type: String, required: true, trim: true },
    pricePaise: { type: Number, required: true, min: 0 },
    carpetAreaSqFt: { type: Number, required: true, min: 1 },
    bedrooms: Number,
    bathrooms: Number,
    bhkLabel: { type: String, required: true },
    possessionStatus: {
      type: String,
      enum: ["Ready to Move", "Under Construction", "New Launch"],
      default: "Ready to Move",
    },
    possessionDate: { type: String, default: "Immediate" },
    furnishing: {
      type: String,
      enum: ["Fully Furnished", "Semi Furnished", "Unfurnished"],
    },
    preferredTenant: {
      type: String,
      enum: ["Family", "Bachelors", "Any"],
    },
    verified: { type: Boolean, default: true },
    isFeatured: { type: Boolean, default: false },
    isHotDeal: { type: Boolean, default: false },
    reraId: String,
    amenities: { type: [String], default: [] },
    images: { type: [String], default: [] },
    status: {
      type: String,
      enum: ["published", "archived"],
      default: "published",
    },
    assignedAgentId: String,
    agentName: { type: String, default: "PLFS Verified Advisor" },
    agentEmail: { type: String, select: false },
    agentPhone: { type: String, select: false },
  },
  { timestamps: true, versionKey: false }
);

const Property: Model<IProperty> =
  (mongoose.models.Property as Model<IProperty>) ||
  mongoose.model<IProperty>("Property", propertySchema);

export default Property;
