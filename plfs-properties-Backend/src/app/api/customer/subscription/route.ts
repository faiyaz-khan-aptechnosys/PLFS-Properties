
import { NextRequest, NextResponse } from "next/server";

import { connectDB } from "@/lib/db";
import { authorizeRoles } from "@/lib/authorization";
import User from "@/models/User";
import Subscription from "@/models/Subscription";

export async function GET(request: NextRequest) {
  try {
    // Only authenticated customers can view their subscription details.
    const auth = await authorizeRoles(request, ["user"]);

    if (!auth.authorized) {
      return auth.response;
    }

    await connectDB();

    const customerId = auth.user._id;
    const now = new Date();

    // Mark expired active subscriptions as expired.
    await Subscription.updateMany(
      {
        user: customerId,
        status: "active",
        expiresAt: { $lte: now },
      },
      {
        $set: { status: "expired" },
      }
    );

    // Fetch the customer's free trial balance.
    const customer = await User.findById(customerId)
      .select("freeTrialCredits freeTrialUsed freeTrialGrantedAt")
      .lean();

    if (!customer) {
      return NextResponse.json(
        {
          success: false,
          message: "Customer account not found.",
        },
        { status: 404 }
      );
    }

    // Find the customer's currently active, paid subscription.
    const activeSubscription = await Subscription.findOne({
      user: customerId,
      status: "active",
      paymentStatus: "paid",
      startsAt: { $lte: now },
      expiresAt: { $gt: now },
    })
      .sort({ expiresAt: 1 })
      .lean();

    // Fetch subscription history without exposing payment secrets.
    const subscriptionHistory = await Subscription.find({
      user: customerId,
    })
      .select(
        "planSnapshot totalCredits remainingCredits startsAt expiresAt status paymentStatus createdAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        freeTrial: {
          totalCredits: 2,
          remainingCredits: customer.freeTrialCredits ?? 0,
          used: customer.freeTrialUsed,
          grantedAt: customer.freeTrialGrantedAt ?? null,
        },

        activeSubscription: activeSubscription
          ? {
              id: activeSubscription._id.toString(),
              plan: activeSubscription.planSnapshot,
              totalCredits: activeSubscription.totalCredits,
              remainingCredits: activeSubscription.remainingCredits,
              usedCredits:
                activeSubscription.totalCredits -
                activeSubscription.remainingCredits,
              startsAt: activeSubscription.startsAt,
              expiresAt: activeSubscription.expiresAt,
              status: activeSubscription.status,
              paymentStatus: activeSubscription.paymentStatus,
            }
          : null,

        subscriptionHistory,
      },
      { status: 200 }
    );
  } catch (error: unknown) {
    console.error("Customer subscription API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch subscription details.",
      },
      { status: 500 }
    );
  }
}
