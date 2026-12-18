import { NextRequest, NextResponse, connection } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { getPublicPropertyDetail } from "@/lib/data-service";
import { getPreviewStore } from "@/lib/preview-store";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: NextRequest, context: RouteContext) {
  await connection();

  try {
    const { id } = await context.params;
    const property = await getPublicPropertyDetail(id);

    if (!property) {
      return NextResponse.json(
        { success: false, message: "Property not found." },
        { status: 404 }
      );
    }

    let isSaved = false;
    let unlockedAgent: { name: string; phone: string; email: string } | null =
      null;

    const auth = await getAuthenticatedUser(request);
    if (auth.success) {
      const userId = auth.user._id.toString();
      const store = getPreviewStore();
      const savedIds = store.savedPropertyIdsByUser[userId] ?? [];
      isSaved = savedIds.includes(property.id);

      const unlockRecord = store.unlocks.find(
        (u) => u.userId === userId && u.propertyId === property.id
      );
      if (unlockRecord) {
        unlockedAgent = {
          name: unlockRecord.agentName,
          phone: unlockRecord.agentPhone,
          email: unlockRecord.agentEmail,
        };
      }
    }

    return NextResponse.json({
      success: true,
      property,
      isSaved,
      isUnlocked: Boolean(unlockedAgent),
      unlockedAgent,
    });
  } catch (error) {
    console.error("Property detail fetch error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load property details." },
      { status: 500 }
    );
  }
}
