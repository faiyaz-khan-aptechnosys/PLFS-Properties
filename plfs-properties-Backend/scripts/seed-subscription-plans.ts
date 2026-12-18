
import mongoose from "mongoose";
import { connectDB } from "../src/lib/db";
import SubscriptionPlan from "../src/models/SubscriptionPlan";

const plans = [
  {
    code: "starter",
    name: "Starter",
    description: "15 property contact unlocks for 30 days.",
    pricePaise: 39900,
    contactCredits: 15,
    validityDays: 30,
    isActive: true,
  },
  {
    code: "smart",
    name: "Smart",
    description: "30 property contact unlocks for 45 days.",
    pricePaise: 69900,
    contactCredits: 30,
    validityDays: 45,
    isActive: true,
  },
  {
    code: "premium",
    name: "Premium",
    description: "50 property contact unlocks for 60 days.",
    pricePaise: 99900,
    contactCredits: 50,
    validityDays: 60,
    isActive: true,
  },
];

async function seedSubscriptionPlans() {
  try {
    await connectDB();

    for (const plan of plans) {
      await SubscriptionPlan.updateOne(
        { code: plan.code },
        { $set: plan },
        { upsert: true, runValidators: true }
      );
    }

    console.log("Subscription plans seeded successfully.");

    const savedPlans = await SubscriptionPlan.find()
      .sort({ pricePaise: 1 })
      .lean();

    console.log(savedPlans);
  } catch (error) {
    console.error("Subscription plan seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

seedSubscriptionPlans();
