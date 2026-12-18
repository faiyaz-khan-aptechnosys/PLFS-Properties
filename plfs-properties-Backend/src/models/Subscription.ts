
import mongoose, { Schema, Model, Types } from "mongoose";

export type SubscriptionStatus =
  | "pending"
  | "active"
  | "expired"
  | "cancelled";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "refunded";

export interface ISubscription {
  user: Types.ObjectId;
  plan: Types.ObjectId;

  planSnapshot: {
    code: string;
    name: string;
    pricePaise: number;
    contactCredits: number;
    validityDays: number;
  };

  totalCredits: number;
  remainingCredits: number;

  startsAt?: Date;
  expiresAt?: Date;

  status: SubscriptionStatus;
  paymentStatus: PaymentStatus;

  paymentReference?: string;

  createdAt: Date;
  updatedAt: Date;
}

const subscriptionSchema = new Schema<ISubscription>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },

    plan: {
      type: Schema.Types.ObjectId,
      ref: "SubscriptionPlan",
      required: true,
    },

    planSnapshot: {
      code: { type: String, required: true },
      name: { type: String, required: true },
      pricePaise: { type: Number, required: true, min: 1 },
      contactCredits: { type: Number, required: true, min: 1 },
      validityDays: { type: Number, required: true, min: 1 },
    },

    totalCredits: {
      type: Number,
      required: true,
      min: 1,
    },

    remainingCredits: {
      type: Number,
      required: true,
      min: 0,
    },

    startsAt: Date,
    expiresAt: Date,

    status: {
      type: String,
      enum: ["pending", "active", "expired", "cancelled"],
      default: "pending",
      required: true,
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
      required: true,
    },

    paymentReference: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

subscriptionSchema.index({
  user: 1,
  status: 1,
  expiresAt: 1,
});

subscriptionSchema.index(
  { paymentReference: 1 },
  {
    unique: true,
    partialFilterExpression: {
      paymentReference: { $type: "string" },
    },
  }
);

const Subscription: Model<ISubscription> =
  mongoose.models.Subscription ||
  mongoose.model<ISubscription>("Subscription", subscriptionSchema);

export default Subscription;
