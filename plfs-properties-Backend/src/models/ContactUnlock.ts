
import mongoose, { Schema, Model, Types } from "mongoose";

export interface IContactUnlock {
  user: Types.ObjectId;
  property: Types.ObjectId;
  agent: Types.ObjectId;
  subscription?: Types.ObjectId;
  unlockType: "free_trial" | "paid_subscription";
  creditsDeducted: number;
  unlockedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const contactUnlockSchema = new Schema<IContactUnlock>(
  {
    user: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    property: {
      type: Schema.Types.ObjectId,
      ref: "Property",
      required: true,
    },

    agent: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    subscription: {
      type: Schema.Types.ObjectId,
      ref: "Subscription",
    },

    unlockType: {
      type: String,
      enum: ["free_trial", "paid_subscription"],
      required: true,
    },

    creditsDeducted: {
      type: Number,
      required: true,
      enum: [1],
      default: 1,
    },

    unlockedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// One customer can unlock a particular property only once.
contactUnlockSchema.index(
  { user: 1, property: 1 },
  { unique: true }
);

contactUnlockSchema.index({
  user: 1,
  unlockedAt: -1,
});

const ContactUnlock: Model<IContactUnlock> =
  mongoose.models.ContactUnlock ||
  mongoose.model<IContactUnlock>(
    "ContactUnlock",
    contactUnlockSchema
  );

export default ContactUnlock;
