
import { NextRequest, NextResponse, connection } from "next/server";
import { isValidObjectId } from "mongoose";

import { authorizeRoles } from "@/lib/authorization";
import { connectDB } from "@/lib/db";
import Property from "@/models/Property";

// ==========================================
// PATCH: Unarchive Property (Admin Only)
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
        { success: false, message: "Invalid property ID." },
        { status: 400 }
      );
    }

    // 3. Connect to database
    await connectDB();

    // 4. Find archived property and restore as draft
    const property = await Property.findOneAndUpdate(
      {
        _id: id,
        status: "archived",
      },
      {
        $set: { status: "draft" },
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    );

    if (!property) {
      const existingProperty = await Property.findById(id).select("status");

      if (!existingProperty) {
        return NextResponse.json(
          { success: false, message: "Property not found." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        {
          success: false,
          message: "Only archived properties can be unarchived.",
          currentStatus: existingProperty.status,
        },
        { status: 400 }
      );
    }

    // 5. Return response
    return NextResponse.json(
      {
        success: true,
        message: "Property unarchived successfully.",
        property: {
          id: property._id.toString(),
          title: property.title,
          status: property.status,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Unarchive property error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to unarchive property.",
      },
      { status: 500 }
    );
  }
}
