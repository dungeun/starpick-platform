import { NextRequest, NextResponse } from "next/server";
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  // StarPick platform doesn't use campaigns - return empty array for compatibility
  return NextResponse.json({
    success: true,
    campaigns: [],
    total: 0,
    message: "StarPick platform uses entertainers instead of campaigns",
  });
}
