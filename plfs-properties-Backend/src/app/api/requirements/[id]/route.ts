
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";

import { authorizeRoles } from "@/lib/authorization";
import { connectDB } from "@/lib/db";
import Requirement from "@/models/Requirement";
import {
  updateRequirementSchema,
} from "@/lib/validations/requirement";

type RouteContext = {
  params: Promise<{ id: string }>;
};

// PATCH: Update a customer's own requirement
export async function PATCH(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const auth = await authorizeRoles(request, ["user"]);

    if (!auth.authorized) {
      return auth.response;
    }

    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid requirement ID." },
        { status: 400 }
      );
    }

    const body: unknown = await request.json();
    const validation = updateRequirementSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Validation failed.",
          errors: validation.error.flatten(),
        },
        { status: 400 }
      );
    }

    await connectDB();

    const requirement = await Requirement.findOneAndUpdate(
      {
        _id: id,
        user: auth.user._id,
      },
      {
        $set: validation.data,
      },
      {
        returnDocument: "after",
        runValidators: true,
      }
    ).lean();

    if (!requirement) {
      return NextResponse.json(
        {
          success: false,
          message: "Requirement not found.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Requirement updated successfully.",
      requirement: {
        ...requirement,
        id: requirement._id.toString(),
        _id: requirement._id.toString(),
        user: requirement.user.toString(),
      },
    });
  } catch (error) {
    console.error("PATCH requirement error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to update requirement.",
      },
      { status: 500 }
    );
  }
}

// DELETE: Delete a customer's own requirement
export async function DELETE(
  request: NextRequest,
  context: RouteContext
) {
  try {
    const auth = await authorizeRoles(request, ["user"]);

    if (!auth.authorized) {
      return auth.response;
    }

    const { id } = await context.params;

    if (!mongoose.isValidObjectId(id)) {
      return NextResponse.json(
        { success: false, message: "Invalid requirement ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const requirement = await Requirement.findOneAndDelete({
      _id: id,
      user: auth.user._id,
    });

    if (!requirement) {
      return NextResponse.json(
        {
          success: false,
          message: "Requirement not found.",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Requirement deleted successfully.",
    });
  } catch (error) {
    console.error("DELETE requirement error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Failed to delete requirement.",
      },
      { status: 500 }
    );
  }
}
