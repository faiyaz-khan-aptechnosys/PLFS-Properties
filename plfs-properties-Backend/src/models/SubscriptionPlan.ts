
import mongoose, { Schema, Model } from "mongoose";

export interface ISubscriptionPlan {
  code: string;
  name: string;
  description?: string;
  pricePaise: number;
  contactCredits: number;
  validityDays: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const subscriptionPlanSchema = new Schema<ISubscriptionPlan>(
  {
    code: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
      match: /^[a-z0-9-]+$/,
    },

    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 100,
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    pricePaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Price must be a safe integer in paise.",
      },
    },

    contactCredits: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Contact credits must be a positive integer.",
      },
    },

    validityDays: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Validity must be a positive integer.",
      },
    },

    isActive: {
      type: Boolean,
      default: true,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

subscriptionPlanSchema.index({
  isActive: 1,
  pricePaise: 1,
});

const SubscriptionPlan: Model<ISubscriptionPlan> =
  mongoose.models.SubscriptionPlan ||
  mongoose.model<ISubscriptionPlan>(
    "SubscriptionPlan",
    subscriptionPlanSchema
  );

export default SubscriptionPlan;
