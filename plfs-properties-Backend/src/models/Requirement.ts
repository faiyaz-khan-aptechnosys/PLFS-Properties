
import mongoose, { Schema, Document, Model } from "mongoose";

export type RequirementCategory =
  | "residential"
  | "commercial"
  | "land_plots";

export type RequirementListingType = "buy" | "rent";

export interface IRequirement extends Document {
  user: mongoose.Types.ObjectId;
  title: string;
  listingType: RequirementListingType;
  category: RequirementCategory;
  city: string;
  locality?: string;
  minBudgetPaise: number;
  maxBudgetPaise: number;
  minAreaSqFt: number;
  maxAreaSqFt: number;
  bedrooms?: number;
  createdAt: Date;
  updatedAt: Date;
}

const requirementSchema = new Schema<IRequirement>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150,
    },

    listingType: {
      type: String,
      enum: ["buy", "rent"],
      required: true,
    },

    category: {
      type: String,
      enum: ["residential", "commercial", "land_plots"],
      required: true,
    },

    city: {
      type: String,
      required: true,
      trim: true,
    },

    locality: {
      type: String,
      trim: true,
      maxlength: 100,
    },

    minBudgetPaise: {
      type: Number,
      required: true,
      min: 0,
    },

    maxBudgetPaise: {
      type: Number,
      required: true,
      min: 1,
    },

    minAreaSqFt: {
      type: Number,
      required: true,
      min: 1,
    },

    maxAreaSqFt: {
      type: Number,
      required: true,
      min: 1,
    },

    bedrooms: {
      type: Number,
      min: 1,
      max: 20,
    },
  },
  {
    timestamps: true,
  }
);

requirementSchema.index({
  user: 1,
  createdAt: -1,
});

const Requirement: Model<IRequirement> =
  mongoose.models.Requirement ||
  mongoose.model<IRequirement>("Requirement", requirementSchema);

export default Requirement;
