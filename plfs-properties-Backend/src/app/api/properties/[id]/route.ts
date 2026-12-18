
import { NextResponse, connection } from "next/server";
import { isValidObjectId } from "mongoose";

import { connectDB } from "@/lib/db";
import Property from "@/models/Property";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    await connection();

    const { id } = await params;

    // Validate MongoDB ObjectId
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

    // Fetch published property with public fields only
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
        "createdAt",
        "updatedAt",
      ].join(" "))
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

    return NextResponse.json(
      {
        success: true,
        message: "Property details fetched successfully.",
        property,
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
