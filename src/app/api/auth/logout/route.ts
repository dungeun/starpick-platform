import { NextRequest, NextResponse } from "next/server";

import { logger } from '../../../../lib/logger/production-logger';
// Dynamic route configuration
export const dynamic = "force-dynamic";
export async function POST(request: NextRequest) {
  try {
    // Create response
    const response = NextResponse.json({
      success: true,
      message: "Logged out successfully",
    });

    // Clear the auth-token cookie (matches login route)
    response.cookies.set("auth-token", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0, // This immediately expires the cookie
      path: "/",
    });

    // Also clear other auth-related cookies
    response.cookies.set("accessToken", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });

    response.cookies.set("refreshToken", "", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 0,
      path: "/",
    });

    return response;
  } catch (error) {
    logger.error("Logout error:", error);
    return NextResponse.json(
      { error: (error as unknown)?.message || "Logout failed" },
      { status: 500 },
    );
  }
}
