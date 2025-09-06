import { NextRequest, NextResponse } from "next/server";
import { authService } from "@/lib/auth/services";

import { logger } from '../../../../lib/logger/production-logger';
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: NextRequest) {
  try {
    // Check both cookie names for compatibility
    let accessToken =
      request.cookies.get("auth-token")?.value ||
      request.cookies.get("accessToken")?.value;

    // Also check Authorization header
    if (!accessToken) {
      const authHeader = request.headers.get("Authorization");
      if (authHeader?.startsWith("Bearer ")) {
        accessToken = authHeader.substring(7);
      }
    }

    logger.info("Auth Me - Access Token found:", !!accessToken);
    logger.info("Auth Me - Cookies:", { metadata: {
      "auth-token": !!request.cookies.get("auth-token")?.value,
      accessToken: !!request.cookies.get("accessToken")?.value,
    } });

    if (!accessToken) {
      logger.info("Auth Me - No access token found");
      return NextResponse.json({ error: "Unauthorized" }, { metadata: { status: 401 } });
    }

    // Validate token
    logger.info("Auth Me - Validating token...");
    const tokenData = await authService.validateToken(accessToken);
    logger.info("Auth Me - Token data:", tokenData ? "valid" : "invalid");

    if (!tokenData) {
      logger.info("Auth Me - Invalid token");
      return NextResponse.json({ error: "Invalid token" }, { metadata: { status: 401 } });
    }

    // Get user - handle both userId and id fields for compatibility
    const userId = tokenData.userId || (tokenData as unknown).id;
    logger.info("Auth Me - User ID from token:", userId);

    if (!userId) {
      logger.info("Auth Me - No user ID in token");
      return NextResponse.json(
        { error: "Invalid token data" },
        { status: 401 },
      );
    }

    const user = await authService.getUserById(userId);
    logger.info(
      "Auth Me - User found:",
      user ? `${user.name} (${user.type})` : "not found",
    );

    if (!user) {
      logger.info("Auth Me - User not found in database");
      return NextResponse.json({ error: "User not found" }, { metadata: { status: 404 } });
    }

    logger.info("Auth Me - Success, returning user:", user.type);
    return NextResponse.json({ user });
  } catch (error) {
    logger.error("Get user error:", error as Error);
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to get user" },
      { status: 500 },
    );
  }
}
