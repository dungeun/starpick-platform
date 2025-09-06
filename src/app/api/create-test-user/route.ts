import { NextRequest, NextResponse } from "next/server";
import { DatabaseClient } from "@/lib/db/postgres";
import * as bcrypt from "bcryptjs";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const { email, password, name, type } = await request.json();
    
    // Check if user already exists
    const existingUser = await DatabaseClient.findOne("users", { email });
    if (existingUser) {
      return NextResponse.json({
        success: false,
        error: "User already exists"
      }, { status: 409 });
    }
    
    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Create user
    const newUser = await DatabaseClient.query(
      `INSERT INTO users (id, email, password, name, type, status, verified, "updatedAt") 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
       RETURNING id, email, name, type`,
      [
        `test_${Date.now()}`, 
        email,
        hashedPassword,
        name || "Test User",
        type || "ADMIN",
        "ACTIVE",
        true,
        new Date()
      ]
    );
    
    return NextResponse.json({
      success: true,
      user: newUser.rows[0]
    });
  } catch (error) {
    console.error("Create user error:", error);
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : "Unknown error"
    }, { status: 500 });
  }
}