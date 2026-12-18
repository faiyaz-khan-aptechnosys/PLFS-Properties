import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { getAllPropertiesInternal } from "@/lib/data-service";
import { getPreviewStore } from "@/lib/preview-store";
import { sanitizePublicProperty } from "@/lib/property-utils";

const toggleSchema = z.object({
  propertyId: z.string().min(1),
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
    const savedIds = store.savedPropertyIdsByUser[userId] ?? [];
    const allProps = await getAllPropertiesInternal();
    const savedProperties = allProps
      .filter((p) => p.status === "published" && savedIds.includes(p.id))
      .map(sanitizePublicProperty);

    return NextResponse.json({
      success: true,
      savedIds,
      properties: savedProperties,
    });
  } catch (error) {
    console.error("Fetch saved properties error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load saved properties." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(request);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: "Please log in to save properties." },
        { status: 401 }
      );
    }

    const body: unknown = await request.json();
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Invalid property ID." },
        { status: 400 }
      );
    }

    const userId = auth.user._id.toString();
    const store = getPreviewStore();
    const current = store.savedPropertyIdsByUser[userId] ?? [];
    const exists = current.includes(parsed.data.propertyId);

    const updated = exists
      ? current.filter((id) => id !== parsed.data.propertyId)
      : [parsed.data.propertyId, ...current];

    store.savedPropertyIdsByUser[userId] = updated;

    return NextResponse.json({
      success: true,
      saved: !exists,
      savedIds: updated,
    });
  } catch (error) {
    console.error("Toggle saved property error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to update saved property." },
      { status: 500 }
    );
  }
}
