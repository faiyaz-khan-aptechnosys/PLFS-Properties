
import { NextResponse } from "next/server";

import { connectDB } from "@/lib/db";
import SubscriptionPlan from "@/models/SubscriptionPlan";

export async function GET() {
  try {
    await connectDB();

    const plans = await SubscriptionPlan.find({
      isActive: true,
    })
      .select(
        "code name description pricePaise contactCredits validityDays"
      )
      .sort({ pricePaise: 1 })
      .lean();

    return NextResponse.json(
      {
        success: true,
        count: plans.length,
        plans,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("GET subscription plans error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch subscription plans.",
      },
      { status: 500 }
    );
  }
}
