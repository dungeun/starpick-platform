import { NextRequest, NextResponse } from "next/server";

// Dynamic route configuration
export const dynamic = "force-dynamic";
import { database } from "@/lib/db/index-new";

// Dynamic route configuration
import { verifyJWT } from "@/lib/auth/jwt";

import { logger } from '../../../../../lib/logger/production-logger';
// POST /api/campaigns/[id]/like - 캠페인 좋아요/취소
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const token = request.headers.get("Authorization")?.replace("Bearer ", "");
    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let user;
    try {
      user = await verifyJWT(token);
    } catch (error) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const userId = user.userId || user.id;
    if (!user || !userId) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // 캠페인 존재 확인
    logger.info("Checking campaign:", params.id);
    const campaign = await database.campaign.findUnique({
      where: { id: params.id },
      select: ["id", "status"],
    });
    logger.info("Campaign found:", campaign);

    if (!campaign) {
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 },
      );
    }

    // 캠페인 상태 확인 (ACTIVE가 아닌 다른 상태일 수 있음)
    if (
      campaign.status !== "ACTIVE" &&
      campaign.status !== "APPROVED" &&
      campaign.status !== "PENDING"
    ) {
      logger.info("Campaign status:", campaign.status);
      return NextResponse.json(
        { error: "Campaign is not available for likes" },
        { status: 400 },
      );
    }

    // 기존 좋아요 확인
    logger.info("Checking existing like for user:", userId);

    const existingLike = await database.campaignLike.findFirst({
      where: {
        campaignId: params.id,
        userId: userId,
      },
      select: ["id"],
    });
    logger.info("Existing like:", existingLike);

    let liked = false;
    let likeCount = 0;

    if (existingLike) {
      // 좋아요 취소
      await database.campaignLike.delete({
        where: { id: existingLike.id },
      });
      liked = false;
    } else {
      // 좋아요 추가
      await database.campaignLike.create({
        data: {
          campaignId: params.id,
          userId: userId,
          createdAt: new Date(),
        },
      });
      liked = true;
    }

    // 총 좋아요 수 조회
    likeCount = await database.campaignLike.count({
      where: { campaignId: params.id },
    });

    return NextResponse.json({
      liked,
      likeCount,
    });
  } catch (error) {
    logger.error("Error toggling campaign like:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
