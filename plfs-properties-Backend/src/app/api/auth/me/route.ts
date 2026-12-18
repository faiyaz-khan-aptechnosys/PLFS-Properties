
import { NextRequest, NextResponse, connection } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth";

export async function GET(request: NextRequest) {
  await connection();

  try {
    const auth = await getAuthenticatedUser(request);

    if (!auth.success) {
      return NextResponse.json(
        {
          success: false,
          message: auth.message,
        },
        { status: auth.status }
      );
    }

    const { user } = auth;

    const savedPropertyIds = (user.savedProperties ?? []).map(
      (propertyId) => propertyId.toString()
    );

    return NextResponse.json({
      success: true,
      user: {
        id: user._id.toString(),
        name: user.name,
        email: user.email,
        phone: user.phone || "",
        role: user.role,
        status: user.status,
        agentApprovalStatus: user.agentApprovalStatus,
        savedPropertyIds,
      },
    });
  } catch (error) {
    console.error("Get current user error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error.",
      },
      { status: 500 }
    );
  }
}
