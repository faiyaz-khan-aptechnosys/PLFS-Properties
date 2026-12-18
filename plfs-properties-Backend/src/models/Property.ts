
import mongoose, { Schema, Model, Types } from "mongoose";

export type PropertyType = "residential" | "commercial" | "Land" | "Plot";
export type ListingType = "buy" | "rent";
export type PropertyStatus = "draft" | "published" | "archived";

export interface IProperty {
  title: string;
  description: string;
  propertyType: PropertyType;
  listingType: ListingType;
  pricePaise: number;
  depositPaise?: number;
  locality: string;
  city: string;
  state: string;
  pincode: string;
  areaSqFt: number;
  bedrooms?: number;
  bathrooms?: number;
  imageUrls: string[];
  agent: Types.ObjectId;
  createdBy: Types.ObjectId;
  status: PropertyStatus;
  createdAt: Date;
  updatedAt: Date;
}

const propertySchema = new Schema<IProperty>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    description: {
      type: String,
      required: true,
      trim: true,
    },
    propertyType: {
      type: String,
      enum: ["residential", "commercial", "Land", "Plot"],
      required: true,
    },
    listingType: {
      type: String,
      enum: ["buy", "rent"],
      required: true,
    },
    pricePaise: {
      type: Number,
      required: true,
      min: 1,
    },
    depositPaise: {
      type: Number,
      min: 0,
    },
    locality: {
      type: String,
      required: true,
      trim: true,
    },
    city: {
      type: String,
      required: true,
      trim: true,
    },
    state: {
      type: String,
      required: true,
      trim: true,
    },
    pincode: {
      type: String,
      required: true,
      match: /^[1-9][0-9]{5}$/,
    },
    areaSqFt: {
      type: Number,
      required: true,
      min: 1,
    },
    bedrooms: {
      type: Number,
      min: 0,
    },
    bathrooms: {
      type: Number,
      min: 0,
    },
    imageUrls: {
      type: [String],
      default: [],
    },
    agent: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    status: {
      type: String,
      enum: ["draft", "published", "archived"],
      default: "draft",
    },
  },
  {
    timestamps: true,
  }
);

propertySchema.index({
  city: 1,
  propertyType: 1,
  listingType: 1,
  status: 1,
});

propertySchema.index({ agent: 1, status: 1 });

const Property: Model<IProperty> =
  mongoose.models.Property ||
  mongoose.model<IProperty>("Property", propertySchema);

export default Property;
