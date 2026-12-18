
import { NextRequest, NextResponse, connection } from "next/server";
import { isValidObjectId } from "mongoose";

import { authorizeRoles } from "@/lib/authorization";
import { connectDB } from "@/lib/db";
import { updatePropertySchema } from "@/lib/validations/property";
import Property from "@/models/Property";
import User from "@/models/User";

// ==========================================
// PATCH: Update Property (Admin Only)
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

    // 2. Get and validate property ID
    const { id } = await params;

    if (!isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid property ID." },
        { status: 400 }
      );
    }

    // 3. Parse request body
    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    // 4. Validate update data
    const validation = updatePropertySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Property update validation failed.",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const updateData = validation.data;

    // 5. Connect to MongoDB
    await connectDB();

    // 6. Find existing property
    const property = await Property.findById(id);

    if (!property) {
      return NextResponse.json(
        { success: false, message: "Property not found." },
        { status: 404 }
      );
    }

    // 7. Verify agent if agent is being changed
    if (updateData.agent) {
      const agent = await User.findOne({
        _id: updateData.agent,
        role: "agent",
        status: "active",
        agentApprovalStatus: "approved",
      }).select("_id");

      if (!agent) {
        return NextResponse.json(
          {
            success: false,
            message: "Assigned agent must be active and approved.",
          },
          { status: 400 }
        );
      }

      property.agent = agent._id;
    }

    // 8. Apply validated updates
    const otherUpdates = { ...updateData };

    delete otherUpdates.agent;

    property.set(otherUpdates);

    // 9. Save updated property
    await property.save();

    // 10. Fetch updated property
    const updatedProperty = await Property.findById(property._id)
      .select("-__v")
      .populate("agent", "name email")
      .populate("createdBy", "name email")
      .lean();

    return NextResponse.json(
      {
        success: true,
        message: "Property updated successfully.",
        property: updatedProperty,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update property error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to update property.",
      },
      { status: 500 }
    );
  }
}

// ==========================================
// DELETE: Permanently Delete Property
// (Admin Only)
// ==========================================

export async function DELETE(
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

    // 3. Connect to MongoDB
    await connectDB();

    // 4. Find and permanently delete property
    const property = await Property.findByIdAndDelete(id);

    if (!property) {
      return NextResponse.json(
        { success: false, message: "Property not found." },
        { status: 404 }
      );
    }

    // 5. Return response
    return NextResponse.json(
      {
        success: true,
        message: "Property permanently deleted.",
        property: {
          id: property._id.toString(),
          title: property.title,
        },
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete property error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to delete property.",
      },
      { status: 500 }
    );
  }
}
