import { NextRequest, NextResponse, connection } from "next/server";
import { queryPublicProperties } from "@/lib/data-service";

function parseList(value: string | null): string[] | undefined {
  if (!value) return undefined;
  const parts = value
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length > 0 ? parts : undefined;
}

function parseOptionalNumber(value: string | null): number | undefined {
  if (!value) return undefined;
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? num : undefined;
}

export async function GET(request: NextRequest) {
  await connection();

  try {
    const sp = request.nextUrl.searchParams;
    const result = await queryPublicProperties({
      listingType: sp.get("listingType") ?? undefined,
      category: sp.get("category") ?? undefined,
      propertyType: parseList(sp.get("propertyType")),
      city: sp.get("city") ?? undefined,
      locality: sp.get("locality") ?? undefined,
      zone: sp.get("zone") ?? undefined,
      bhk: parseList(sp.get("bhk")),
      possessionStatus: parseList(sp.get("possessionStatus")),
      furnishing: parseList(sp.get("furnishing")),
      preferredTenant: parseList(sp.get("preferredTenant")),
      minBudgetPaise: parseOptionalNumber(sp.get("minBudgetPaise")),
      maxBudgetPaise: parseOptionalNumber(sp.get("maxBudgetPaise")),
      minAreaSqFt: parseOptionalNumber(sp.get("minAreaSqFt")),
      maxAreaSqFt: parseOptionalNumber(sp.get("maxAreaSqFt")),
      search: sp.get("search") ?? undefined,
      sort: sp.get("sort") ?? undefined,
      page: parseOptionalNumber(sp.get("page")),
      limit: parseOptionalNumber(sp.get("limit")),
    });

    return NextResponse.json({
      success: true,
      ...result,
    });
  } catch (error) {
    console.error("Public properties fetch error:", error);
    return NextResponse.json(
      { success: false, message: "Unable to fetch properties." },
      { status: 500 }
    );
  }
}
