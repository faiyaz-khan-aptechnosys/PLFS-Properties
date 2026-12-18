import { NextRequest, NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { getPreviewStore } from "@/lib/preview-store";
import Requirement from "@/models/Requirement";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function DELETE(request: NextRequest, context: RouteContext) {
  try {
    const auth = await getAuthenticatedUser(request);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const { id } = await context.params;
    const userId = auth.user._id.toString();

    if (!isMongoConfigured()) {
      const store = getPreviewStore();
      const idx = store.requirements.findIndex(
        (r) => r.id === id && r.userId === userId
      );
      if (idx === -1) {
        return NextResponse.json(
          { success: false, message: "Requirement not found." },
          { status: 404 }
        );
      }
      store.requirements.splice(idx, 1);
      return NextResponse.json({ success: true });
    }

    await connectDB();
    const deleted = await Requirement.findOneAndDelete({ _id: id, userId });
    if (!deleted) {
      return NextResponse.json(
        { success: false, message: "Requirement not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete requirement error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to delete requirement." },
      { status: 500 }
    );
  }
}
