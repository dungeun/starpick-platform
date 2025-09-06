import { NextRequest, NextResponse } from "next/server";
import { DatabaseClient } from "@/lib/db/postgres";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const users = await DatabaseClient.query(
      "SELECT id, email, name, type, password FROM users ORDER BY id LIMIT 5"
    );
    
    return NextResponse.json({
      success: true,
      users: users.rows,
      count: users.rows.length
    });
  } catch (error) {
    console.error("Database error:", error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
}