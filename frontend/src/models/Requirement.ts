import mongoose, { Schema, Model } from "mongoose";

export interface IRequirement {
  userId: string;
  title: string;
  listingType: "buy" | "rent";
  category: "residential" | "commercial" | "land" | "plot";
  city: string;
  locality?: string;
  minBudgetPaise: number;
  maxBudgetPaise: number;
  minAreaSqFt: number;
  maxAreaSqFt?: number;
  bhk?: string;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const requirementSchema = new Schema<IRequirement>(
  {
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true, trim: true },
    listingType: { type: String, enum: ["buy", "rent"], required: true },
    category: {
      type: String,
      enum: ["residential", "commercial", "land", "plot"],
      required: true,
    },
    city: { type: String, required: true, trim: true },
    locality: { type: String, trim: true },
    minBudgetPaise: { type: Number, required: true, min: 0 },
    maxBudgetPaise: { type: Number, required: true, min: 0 },
    minAreaSqFt: { type: Number, required: true, min: 0 },
    maxAreaSqFt: Number,
    bhk: String,
    notes: String,
  },
  { timestamps: true, versionKey: false }
);

const Requirement: Model<IRequirement> =
  (mongoose.models.Requirement as Model<IRequirement>) ||
  mongoose.model<IRequirement>("Requirement", requirementSchema);

export default Requirement;
