
import { NextRequest, NextResponse, connection } from "next/server";
import { isValidObjectId } from "mongoose";

import { authorizeRoles } from "@/lib/authorization";
import { connectDB } from "@/lib/db";
import Property from "@/models/Property";

// ==========================================
// PATCH: Archive Property (Admin Only)
// ==========================================

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  await connection();

  try {
    // 1. Admin authorization
    const auth = await authorizeRoles(request, ["admin"]);

    if (!auth.authorized) {
      return auth.response;
    }

    // 2. Validate property ID
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid property ID.",
        },
        { status: 400 }
      );
    }

    // 3. Connect to MongoDB
    await connectDB();

    // 4. Find property
    const property = await Property.findById(id);

    if (!property) {
      return NextResponse.json(
        {
          success: false,
          message: "Property not found.",
        },
        { status: 404 }
      );
    }

    // 5. Check existing status
    if (property.status === "archived") {
      return NextResponse.json(
        {
          success: true,
          message: "Property is already archived.",
          propertyId: property._id.toString(),
          status: property.status,
        },
        { status: 200 }
      );
    }

    // 6. Archive property (soft delete)
    property.status = "archived";

    await property.save();

    // 7. Return response
    return NextResponse.json(
      {
        success: true,
        message: "Property archived successfully.",
        property: {
          id: property._id.toString(),
          title: property.title,
          status: property.status,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Archive property error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to archive property.",
      },
      { status: 500 }
    );
  }
}
