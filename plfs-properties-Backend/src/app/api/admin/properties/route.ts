
import { NextRequest, NextResponse, connection } from "next/server";

import { authorizeRoles } from "@/lib/authorization";
import { connectDB } from "@/lib/db";
import { createPropertySchema } from "@/lib/validations/property";
import Property, { type IProperty } from "@/models/Property";
import User from "@/models/User";

// ==========================================
// POST: Create Property (Admin Only)
// ==========================================

export async function POST(request: NextRequest) {
  await connection();

  try {
    const auth = await authorizeRoles(request, ["admin"]);

    if (!auth.authorized) {
      return auth.response;
    }

    const body = await request.json().catch(() => null);

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return NextResponse.json(
        { success: false, message: "Invalid JSON request body." },
        { status: 400 }
      );
    }

    const validation = createPropertySchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Property validation failed.",
          errors: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const propertyData = validation.data;

    await connectDB();

    const agent = await User.findOne({
      _id: propertyData.agent,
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

    const property = await Property.create({
      ...propertyData,
      agent: agent._id,
      createdBy: auth.user._id,
    });

    return NextResponse.json(
      {
        success: true,
        message: "Property created successfully.",
        property: {
          id: property._id.toString(),
          title: property.title,
          propertyType: property.propertyType,
          listingType: property.listingType,
          pricePaise: property.pricePaise,
          city: property.city,
          status: property.status,
          agent: property.agent.toString(),
          createdBy: property.createdBy.toString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create property error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to create property.",
      },
      { status: 500 }
    );
  }
}

// ==========================================
// GET: Fetch All Properties (Admin Only)
// ==========================================

export async function GET(request: NextRequest) {
  await connection();

  try {
    const auth = await authorizeRoles(request, ["admin"]);

    if (!auth.authorized) {
      return auth.response;
    }

    await connectDB();

    const { searchParams } = new URL(request.url);

    // Pagination
    const pageParam = Number(searchParams.get("page") || 1);
    const limitParam = Number(searchParams.get("limit") || 10);

    if (
      !Number.isSafeInteger(pageParam) ||
      !Number.isSafeInteger(limitParam) ||
      pageParam < 1 ||
      limitParam < 1
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Page and limit must be positive integers.",
        },
        { status: 400 }
      );
    }

    const page = pageParam;
    const limit = Math.min(limitParam, 100);
    const skip = (page - 1) * limit;

    // Filters
    const city = searchParams.get("city")?.trim();
    const propertyType = searchParams.get("propertyType");
    const listingType = searchParams.get("listingType");
    const status = searchParams.get("status");

    const allowedPropertyTypes: IProperty["propertyType"][] = [
      "residential",
      "commercial",
      "Land",
      "Plot",
    ];

    const allowedListingTypes: IProperty["listingType"][] = [
      "buy",
      "rent",
    ];

    const allowedStatuses: IProperty["status"][] = [
      "draft",
      "published",
      "archived",
    ];

    // Validate filters
    if (
      propertyType &&
      !allowedPropertyTypes.includes(
        propertyType as IProperty["propertyType"]
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid property type." },
        { status: 400 }
      );
    }

    if (
      listingType &&
      !allowedListingTypes.includes(
        listingType as IProperty["listingType"]
      )
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid listing type." },
        { status: 400 }
      );
    }

    if (
      status &&
      !allowedStatuses.includes(status as IProperty["status"])
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid property status." },
        { status: 400 }
      );
    }

    // Build MongoDB filter
    const escapedCity = city
      ? city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
      : undefined;

    const filter = {
      ...(escapedCity
        ? {
            city: {
              $regex: escapedCity,
              $options: "i" as const,
            },
          }
        : {}),
      ...(propertyType
        ? {
            propertyType: propertyType as IProperty["propertyType"],
          }
        : {}),
      ...(listingType
        ? {
            listingType: listingType as IProperty["listingType"],
          }
        : {}),
      ...(status
        ? {
            status: status as IProperty["status"],
          }
        : {}),
    };

    // Fetch properties and total count
    const [properties, total] = await Promise.all([
      Property.find(filter)
        .select("-__v")
        .populate("agent", "name email")
        .populate("createdBy", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),

      Property.countDocuments(filter),
    ]);

    return NextResponse.json(
      {
        success: true,
        message: "Properties fetched successfully.",
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
        properties,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Get properties error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Unable to fetch properties.",
      },
      { status: 500 }
    );
  }
}
