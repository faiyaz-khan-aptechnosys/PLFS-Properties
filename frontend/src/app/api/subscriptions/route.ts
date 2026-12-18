import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { getPreviewStore } from "@/lib/preview-store";

const PLAN_CATALOG = {
  free: {
    planName: "Free Access",
    pricePaise: 0,
    credits: 2,
    validityDays: 365,
  },
  premium: {
    planName: "Premium Plan",
    pricePaise: 50000, // ₹500
    credits: 15,
    validityDays: 30,
  },
  enterprise: {
    planName: "Investor Pro Plan",
    pricePaise: 149900, // ₹1,499
    credits: 50,
    validityDays: 90,
  },
} as const;

const purchaseSchema = z.object({
  planId: z.enum(["free", "premium", "enterprise"]),
});

export async function GET(request: NextRequest) {
  await connection();

  try {
    const auth = await getAuthenticatedUser(request);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const userId = auth.user._id.toString();
    const store = getPreviewStore();

    let sub = store.subscriptions.find((s) => s.userId === userId);
    if (!sub) {
      const now = new Date();
      sub = {
        id: `sub-${Date.now()}`,
        userId,
        userName: auth.user.name,
        userEmail: auth.user.email,
        planId: "free",
        planName: "Free Access",
        pricePaise: 0,
        totalCredits: 2,
        remainingCredits: 2,
        validFrom: now.toISOString(),
        validUntil: new Date(
          now.getTime() + 365 * 24 * 60 * 60 * 1000
        ).toISOString(),
        status: "active",
      };
      store.subscriptions.push(sub);
    }

    const unlockHistory = store.unlocks.filter((u) => u.userId === userId);

    return NextResponse.json({
      success: true,
      subscription: sub,
      unlockHistory,
    });
  } catch (error) {
    console.error("Subscription fetch error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load subscription details." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(request);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: "Please log in to subscribe." },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = purchaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Invalid subscription plan." },
        { status: 400 }
      );
    }

    const plan = PLAN_CATALOG[parsed.data.planId];
    const userId = auth.user._id.toString();
    const store = getPreviewStore();
    const now = new Date();
    const validUntil = new Date(
      now.getTime() + plan.validityDays * 24 * 60 * 60 * 1000
    );

    const existing = store.subscriptions.find((s) => s.userId === userId);
    if (existing) {
      existing.planId = parsed.data.planId;
      existing.planName = plan.planName;
      existing.pricePaise = plan.pricePaise;
      existing.totalCredits = plan.credits;
      existing.remainingCredits =
        parsed.data.planId === "free"
          ? Math.max(existing.remainingCredits, plan.credits)
          : existing.remainingCredits + plan.credits;
      existing.validFrom = now.toISOString();
      existing.validUntil = validUntil.toISOString();
      existing.status = "active";

      return NextResponse.json({
        success: true,
        message: `${plan.planName} activated successfully.`,
        subscription: existing,
      });
    }

    const created = {
      id: `sub-${Date.now()}`,
      userId,
      userName: auth.user.name,
      userEmail: auth.user.email,
      planId: parsed.data.planId,
      planName: plan.planName,
      pricePaise: plan.pricePaise,
      totalCredits: plan.credits,
      remainingCredits: plan.credits,
      validFrom: now.toISOString(),
      validUntil: validUntil.toISOString(),
      status: "active" as const,
    };
    store.subscriptions.push(created);

    return NextResponse.json(
      {
        success: true,
        message: `${plan.planName} activated successfully.`,
        subscription: created,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Subscription activation error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to activate subscription." },
      { status: 500 }
    );
  }
}
