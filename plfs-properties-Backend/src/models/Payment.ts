
import mongoose, { Schema, Model, Types } from "mongoose";

export type PaymentStatus =
  | "created"
  | "authorized"
  | "paid"
  | "failed"
  | "cancelled";

export interface IPayment {
  user: Types.ObjectId;
  plan: Types.ObjectId;

  planSnapshot: {
    code: string;
    name: string;
    pricePaise: number;
    contactCredits: number;
    validityDays: number;
  };

  amountPaise: number;
  currency: "INR";

  provider: "razorpay";

  razorpayOrderId?: string;
  razorpayPaymentId?: string;

  subscription?: Types.ObjectId;

  status: PaymentStatus;

  failureReason?: string;
  verifiedAt?: Date;

  createdAt: Date;
  updatedAt: Date;
}

const paymentSchema = new Schema<IPayment>(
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

    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isSafeInteger,
        message: "Amount must be a safe integer in paise.",
      },
    },

    currency: {
      type: String,
      enum: ["INR"],
      default: "INR",
      required: true,
    },

    provider: {
      type: String,
      enum: ["razorpay"],
      default: "razorpay",
      required: true,
    },

    razorpayOrderId: {
      type: String,
      trim: true,
    },

    razorpayPaymentId: {
      type: String,
      trim: true,
    },

    subscription: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
    },

    status: {
      type: String,
      enum: ["created", "authorized", "paid", "failed", "cancelled"],
      default: "created",
      required: true,
    },

    failureReason: {
      type: String,
      trim: true,
      maxlength: 500,
    },

    verifiedAt: Date,
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// A Razorpay order can belong to only one payment record.
paymentSchema.index(
  { razorpayOrderId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      razorpayOrderId: { $type: "string" },
    },
  }
);

// A Razorpay payment ID can be processed only once.
paymentSchema.index(
  { razorpayPaymentId: 1 },
  {
    unique: true,
    partialFilterExpression: {
      razorpayPaymentId: { $type: "string" },
    },
  }
);

paymentSchema.index({ user: 1, createdAt: -1 });
paymentSchema.index({ status: 1, createdAt: -1 });

const Payment: Model<IPayment> =
  mongoose.models.Payment ||
  mongoose.model<IPayment>("Payment", paymentSchema);

export default Payment;
