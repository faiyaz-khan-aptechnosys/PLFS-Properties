import { NextRequest, NextResponse, connection } from "next/server";
import { z } from "zod";
import { getAuthenticatedUser } from "@/lib/auth";
import { connectDB, isMongoConfigured } from "@/lib/db";
import { getAllPropertiesInternal } from "@/lib/data-service";
import { getPreviewStore } from "@/lib/preview-store";
import {
  matchRequirementsToProperties,
  type RequirementRecord,
} from "@/lib/property-utils";
import Requirement from "@/models/Requirement";

const requirementSchema = z.object({
  title: z.string().trim().min(3).max(120),
  listingType: z.enum(["buy", "rent"]),
  category: z.enum(["residential", "commercial", "land", "plot"]),
  city: z.string().trim().min(2).max(60),
  locality: z.string().trim().max(80).optional(),
  minBudgetPaise: z.number().int().min(0),
  maxBudgetPaise: z.number().int().min(1),
  minAreaSqFt: z.number().int().min(100),
  maxAreaSqFt: z.number().int().optional(),
  bhk: z.string().trim().max(30).optional(),
  notes: z.string().trim().max(500).optional(),
});

export async function GET(request: NextRequest) {
  await connection();

  try {
    const auth = await getAuthenticatedUser(request);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const userId = auth.user._id.toString();
    const allProps = await getAllPropertiesInternal();

    let requirements: RequirementRecord[] = [];

    if (!isMongoConfigured()) {
      const store = getPreviewStore();
      requirements = store.requirements.filter((r) => r.userId === userId);
    } else {
      await connectDB();
      const docs = await Requirement.find({ userId })
        .sort({ createdAt: -1 })
        .lean();
      requirements = docs.map((d) => ({
        id: d._id.toString(),
        userId: d.userId,
        title: d.title,
        listingType: d.listingType,
        category: d.category,
        city: d.city,
        locality: d.locality,
        minBudgetPaise: d.minBudgetPaise,
        maxBudgetPaise: d.maxBudgetPaise,
        minAreaSqFt: d.minAreaSqFt,
        maxAreaSqFt: d.maxAreaSqFt,
        bhk: d.bhk,
        notes: d.notes,
        createdAt: d.createdAt.toISOString(),
      }));
    }

    const matchedMap = new Map<
      string,
      ReturnType<typeof matchRequirementsToProperties>[number]
    >();
    for (const req of requirements) {
      const matches = matchRequirementsToProperties(req, allProps);
      for (const m of matches) {
        const existing = matchedMap.get(m.property.id);
        if (!existing || m.score > existing.score) {
          matchedMap.set(m.property.id, m);
        }
      }
    }

    return NextResponse.json({
      success: true,
      requirements,
      matches: Array.from(matchedMap.values()).sort(
        (a, b) => b.score - a.score
      ),
    });
  } catch (error) {
    console.error("Fetch requirements error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to load requirements." },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await getAuthenticatedUser(request);
    if (!auth.success) {
      return NextResponse.json(
        { success: false, message: auth.message },
        { status: auth.status }
      );
    }

    const body: unknown = await request.json();
    const result = requirementSchema.safeParse(body);
    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          message: "Please check your requirement details.",
          errors: result.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    if (result.data.maxBudgetPaise < result.data.minBudgetPaise) {
      return NextResponse.json(
        {
          success: false,
          message: "Maximum budget must be greater than or equal to minimum budget.",
        },
        { status: 400 }
      );
    }

    const userId = auth.user._id.toString();

    if (!isMongoConfigured()) {
      const store = getPreviewStore();
      const created: RequirementRecord = {
        id: `req-${Date.now()}`,
        userId,
        ...result.data,
        createdAt: new Date().toISOString(),
      };
      store.requirements.unshift(created);
      return NextResponse.json(
        { success: true, requirement: created },
        { status: 201 }
      );
    }

    await connectDB();
    const doc = await Requirement.create({
      userId,
      ...result.data,
    });

    return NextResponse.json(
      {
        success: true,
        requirement: {
          id: doc._id.toString(),
          userId: doc.userId,
          title: doc.title,
          listingType: doc.listingType,
          category: doc.category,
          city: doc.city,
          locality: doc.locality,
          minBudgetPaise: doc.minBudgetPaise,
          maxBudgetPaise: doc.maxBudgetPaise,
          minAreaSqFt: doc.minAreaSqFt,
          maxAreaSqFt: doc.maxAreaSqFt,
          bhk: doc.bhk,
          notes: doc.notes,
          createdAt: doc.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create requirement error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to save requirement." },
      { status: 500 }
    );
  }
}
