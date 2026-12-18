
import { NextRequest, NextResponse } from "next/server";

import { authorizeRoles } from "@/lib/authorization";
import { connectDB } from "@/lib/db";
import Requirement from "@/models/Requirement";
import {
  createRequirementSchema,
} from "@/lib/validations/requirement";

// GET: Fetch logged-in customer's requirements
export async function GET(request: NextRequest) {
  try {
    const auth = await authorizeRoles(request, ["user"]);

    if (!auth.authorized) {
      return auth.response;
    }

    await connectDB();

    const requirements = await Requirement.find({
      user: auth.user._id,
    })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      requirements: requirements.map((requirement) => ({
        ...requirement,
        id: requirement._id.toString(),
        _id: requirement._id.toString(),
        user: requirement.user.toString(),
      })),
    });
  } catch (error) {
    console.error("GET requirements error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch requirements.",
      },
      { status: 500 }
    );
  }
}

// POST: Create a new customer requirement
export async function POST(request: NextRequest) {
  try {
    const auth = await authorizeRoles(request, ["user"]);

    if (!auth.authorized) {
      return auth.response;
    }

    const body: unknown = await request.json();
    const validation = createRequirementSchema.safeParse(body);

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

    const requirement = await Requirement.create({
      ...validation.data,
      user: auth.user._id,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Requirement created successfully.",
        requirement: {
          ...requirement.toObject(),
          id: requirement._id.toString(),
          _id: requirement._id.toString(),
          user: requirement.user.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST requirements error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create requirement.",
      },
      { status: 500 }
    );
  }
}
