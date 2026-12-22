
import { NextResponse, connection } from "next/server";
import { isValidObjectId, Types } from "mongoose";

import { connectDB } from "@/lib/db";
import Property from "@/models/Property";

interface PopulatedAgent {
  _id: Types.ObjectId;
  name: string;
  role: string;
  agentApprovalStatus: string;
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connection();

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

    await connectDB();

    const property = await Property.findOne({
      _id: id,
      status: "published",
    })
      .select([
        "title",
        "description",
        "propertyType",
        "listingType",
        "pricePaise",
        "depositPaise",
        "locality",
        "city",
        "state",
        "pincode",
        "areaSqFt",
        "bedrooms",
        "bathrooms",
        "imageUrls",
        "agent",
        "createdAt",
        "updatedAt",
      ].join(" "))
      .populate<{
        agent: PopulatedAgent | null;
      }>({
        path: "agent",
        select: "name role agentApprovalStatus",
        match: {
          role: "agent",
          status: "active",
        },
      })
      .lean();

    if (!property) {
      return NextResponse.json(
        {
          success: false,
          message: "Property not found.",
        },
        { status: 404 }
      );
    }

    const agent = property.agent;

    const publicProperty = {
      ...property,

      agent: agent
        ? {
            id: String(agent._id),
            name: agent.name,
            agencyName: "PLFS Properties",
            city: property.city,
            verified:
              agent.agentApprovalStatus === "approved",
          }
        : null,
    };

    return NextResponse.json(
      {
        success: true,
        message: "Property details fetched successfully.",
        property: publicProperty,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Public property details API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error.",
      },
      { status: 500 }
    );
  }
}
