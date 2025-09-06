import { NextRequest, NextResponse } from "next/server";
import { DatabaseClient } from "@/lib/db/postgres";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const tableName = searchParams.get('table') || 'users';
    
    const columns = await DatabaseClient.query(
      `SELECT column_name, data_type, is_nullable, column_default 
       FROM information_schema.columns 
       WHERE table_name = $1 
       ORDER BY ordinal_position`,
      [tableName]
    );
    
    return NextResponse.json({
      success: true,
      table: tableName,
      columns: columns.rows
    });
  } catch (error) {
    console.error("Table info error:", error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
}