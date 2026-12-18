
import { NextRequest, NextResponse, connection } from "next/server";

import { connectDB } from "@/lib/db";
import Property from "@/models/Property";

export async function GET(request: NextRequest) {
  try {
    await connection();
    await connectDB();

    const { searchParams } = new URL(request.url);

    // Pagination
    const page = Number(searchParams.get("page") || 1);
    const limit = Number(searchParams.get("limit") || 10);

    if (
      !Number.isSafeInteger(page) ||
      !Number.isSafeInteger(limit) ||
      page < 1 ||
      limit < 1 ||
      limit > 100
    ) {
      return NextResponse.json(
        {
          success: false,
          message: "Invalid pagination values.",
        },
        { status: 400 }
      );
    }

    // Filters
    const city = searchParams.get("city")?.trim();
    const locality = searchParams.get("locality")?.trim();
    const propertyType = searchParams.get("propertyType");
    const listingType = searchParams.get("listingType");

    const minPrice = searchParams.get("minPrice");
    const maxPrice = searchParams.get("maxPrice");
    const minArea = searchParams.get("minArea");
    const maxArea = searchParams.get("maxArea");

    const allowedPropertyTypes = [
      "residential",
      "commercial",
      "Land",
      "Plot",
    ];

    const allowedListingTypes = ["buy", "rent"];

    if (
      propertyType &&
      !allowedPropertyTypes.includes(propertyType)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid property type." },
        { status: 400 }
      );
    }

    if (
      listingType &&
      !allowedListingTypes.includes(listingType)
    ) {
      return NextResponse.json(
        { success: false, message: "Invalid listing type." },
        { status: 400 }
      );
    }

    // Validate numeric filters
    const numericFilters = [
      { name: "minPrice", value: minPrice },
      { name: "maxPrice", value: maxPrice },
      { name: "minArea", value: minArea },
      { name: "maxArea", value: maxArea },
    ];

    for (const filter of numericFilters) {
      if (
        filter.value !== null &&
        (!/^\d+$/.test(filter.value) ||
          !Number.isSafeInteger(Number(filter.value)))
      ) {
        return NextResponse.json(
          {
            success: false,
            message: `Invalid ${filter.name} value.`,
          },
          { status: 400 }
        );
      }
    }

    const minPriceValue =
      minPrice !== null ? Number(minPrice) : undefined;
    const maxPriceValue =
      maxPrice !== null ? Number(maxPrice) : undefined;
    const minAreaValue =
      minArea !== null ? Number(minArea) : undefined;
    const maxAreaValue =
      maxArea !== null ? Number(maxArea) : undefined;

    if (
      minPriceValue !== undefined &&
      maxPriceValue !== undefined &&
      minPriceValue > maxPriceValue
    ) {
      return NextResponse.json(
        { success: false, message: "minPrice cannot exceed maxPrice." },
        { status: 400 }
      );
    }

    if (
      minAreaValue !== undefined &&
      maxAreaValue !== undefined &&
      minAreaValue > maxAreaValue
    ) {
      return NextResponse.json(
        { success: false, message: "minArea cannot exceed maxArea." },
        { status: 400 }
      );
    }

    // Build public query
    const filter: Record<string, unknown> = {
      status: "published",
    };

    const escapeRegex = (value: string) =>
      value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    if (city) {
      filter.city = {
        $regex: escapeRegex(city),
        $options: "i",
      };
    }

    if (locality) {
      filter.locality = {
        $regex: escapeRegex(locality),
        $options: "i",
      };
    }

    if (propertyType) {
      filter.propertyType = propertyType;
    }

    if (listingType) {
      filter.listingType = listingType;
    }

    if (minPriceValue !== undefined || maxPriceValue !== undefined) {
      const priceFilter: Record<string, number> = {};

      if (minPriceValue !== undefined) {
        priceFilter.$gte = minPriceValue;
      }

      if (maxPriceValue !== undefined) {
        priceFilter.$lte = maxPriceValue;
      }

      filter.pricePaise = priceFilter;
    }

    if (minAreaValue !== undefined || maxAreaValue !== undefined) {
      const areaFilter: Record<string, number> = {};

      if (minAreaValue !== undefined) {
        areaFilter.$gte = minAreaValue;
      }

      if (maxAreaValue !== undefined) {
        areaFilter.$lte = maxAreaValue;
      }

      filter.areaSqFt = areaFilter;
    }

    // Sorting
    const sortBy = searchParams.get("sortBy") || "newest";

    const sortOptions: Record<string, Record<string, 1 | -1>> = {
      newest: { createdAt: -1 },
      price_low: { pricePaise: 1 },
      price_high: { pricePaise: -1 },
      area_low: { areaSqFt: 1 },
      area_high: { areaSqFt: -1 },
    };

    if (!sortOptions[sortBy]) {
      return NextResponse.json(
        { success: false, message: "Invalid sort option." },
        { status: 400 }
      );
    }

    const skip = (page - 1) * limit;

    // Explicitly select public fields only.
    // Never return agent contact details in this API.
    const publicFields = [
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
    ].join(" ");

    const [properties, total] = await Promise.all([
      Property.find(filter)
        .select(publicFields)
        .sort(sortOptions[sortBy])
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
          hasNextPage: page * limit < total,
          hasPreviousPage: page > 1,
        },
        properties,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Public properties API error:", error);

    return NextResponse.json(
      {
        success: false,
        message: "Internal server error.",
      },
      { status: 500 }
    );
  }
}
