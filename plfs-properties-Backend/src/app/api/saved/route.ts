
import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { z } from "zod";

import { connectDB } from "@/lib/db";
import { getAuthenticatedUser } from "@/lib/auth";
import User from "@/models/User";
import Property from "@/models/Property";

const toggleSchema = z.object({
  propertyId: z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid property ID."),
});

export async function GET(request: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(request);

    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    if (auth.user.role !== "user") {
      return NextResponse.json(
        { success: false, message: "Only customers can access saved properties." },
        { status: 403 }
      );
    }

    await connectDB();

    const user = await User.findById(auth.user._id)
      .select("savedProperties")
      .lean();

    const savedIds = (user?.savedProperties ?? []).map((id) =>
      id.toString()
    );

    const properties = await Property.find({
      _id: { $in: savedIds },
      status: "published",
    })
      .select(
        "title description propertyType listingType pricePaise depositPaise locality city state pincode areaSqFt bedrooms bathrooms imageUrls createdAt updatedAt"
      )
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      savedIds,
      properties: properties.map((property) => ({
        ...property,
        id: property._id.toString(),
        _id: property._id.toString(),
      })),
    });
  } catch (error) {
    console.error("Fetch saved properties error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to load saved properties." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(request);

    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: "Please log in to save properties." },
        { status: auth.status }
      );
    }

    if (auth.user.role !== "user") {
      return NextResponse.json(
        { success: false, message: "Only customers can save properties." },
        { status: 403 }
      );
    }

    const body: unknown = await request.json();
    const parsed = toggleSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, message: "Invalid property ID." },
        { status: 400 }
      );
    }

    await connectDB();

    const propertyId = new mongoose.Types.ObjectId(
      parsed.data.propertyId
    );

    const property = await Property.findOne({
      _id: propertyId,
      status: "published",
    }).select("_id");

    if (!property) {
      return NextResponse.json(
        { success: false, message: "Published property not found." },
        { status: 404 }
      );
    }

    const userId = auth.user._id;

    const user = await User.findById(userId).select("savedProperties");

    if (!user) {
      return NextResponse.json(
        { success: false, message: "User account not found." },
        { status: 404 }
      );
    }

    const exists = user.savedProperties.some(
      (id) => id.toString() === propertyId.toString()
    );

    if (exists) {
      await User.updateOne(
        { _id: userId },
        { $pull: { savedProperties: propertyId } }
      );
    } else {
      await User.updateOne(
        { _id: userId },
        { $addToSet: { savedProperties: propertyId } }
      );
    }

    const updatedUser = await User.findById(userId)
      .select("savedProperties")
      .lean();

    const savedIds = (updatedUser?.savedProperties ?? []).map((id) =>
      id.toString()
    );

    return NextResponse.json({
      success: true,
      saved: !exists,
      savedIds,
    });
  } catch (error) {
    console.error("Toggle saved property error:", error);

    return NextResponse.json(
      { success: false, message: "Unable to update saved property." },
      { status: 500 }
    );
  }
}
