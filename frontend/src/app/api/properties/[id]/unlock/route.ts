import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { findPropertyByIdOrSlug } from "@/lib/data-service";
import { getPreviewStore } from "@/lib/preview-store";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: NextRequest, context: RouteContext) {
  try {
    const auth = await getAuthenticatedUser(request);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: "Please log in to unlock agent contact details." },
        { status: 401 }
      );
    }

    const { id } = await context.params;
    const property = await findPropertyByIdOrSlug(id, true);
    if (!property || property.status !== "published") {
      return NextResponse.json(
        { success: false, message: "Property not found." },
        { status: 404 }
      );
    }

    const userId = auth.user._id.toString();
    const store = getPreviewStore();

    const existingUnlock = store.unlocks.find(
      (u) => u.userId === userId && u.propertyId === property.id
    );
    if (existingUnlock) {
      const sub = store.subscriptions.find((s) => s.userId === userId);
      return NextResponse.json({
        success: true,
        alreadyUnlocked: true,
        remainingCredits: sub?.remainingCredits ?? 0,
        agent: {
          name: existingUnlock.agentName,
          phone: existingUnlock.agentPhone,
          email: existingUnlock.agentEmail,
        },
      });
    }

    let sub = store.subscriptions.find(
      (s) => s.userId === userId && s.status === "active"
    );
    if (!sub) {
      // Provision initial Free Access plan with 2 credits on first use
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

    if (sub.remainingCredits < 1) {
      return NextResponse.json(
        {
          success: false,
          message:
            "You have 0 contact unlock credits remaining. Upgrade your subscription plan to unlock more agent contacts.",
        },
        { status: 402 }
      );
    }

    sub.remainingCredits -= 1;

    const agentPhone = property.agentPhone || "+91 9876543210";
    const agentEmail = property.agentEmail || "advisors@plfsproperties.com";

    store.unlocks.unshift({
      id: `unlock-${Date.now()}`,
      userId,
      userName: auth.user.name,
      userEmail: auth.user.email,
      propertyId: property.id,
      propertyTitle: property.title,
      locality: `${property.locality}, ${property.city}`,
      agentName: property.agentName,
      agentPhone,
      agentEmail,
      creditsUsed: 1,
      unlockedAt: new Date().toISOString(),
    });

    return NextResponse.json({
      success: true,
      alreadyUnlocked: false,
      remainingCredits: sub.remainingCredits,
      agent: {
        name: property.agentName,
        phone: agentPhone,
        email: agentEmail,
      },
    });
  } catch (error) {
    console.error("Contact unlock error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to unlock agent contact." },
      { status: 500 }
    );
  }
}
