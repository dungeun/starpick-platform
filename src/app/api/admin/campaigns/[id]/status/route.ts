import { NextRequest, NextResponse } from "next/server";

// Dynamic route configuration
export const dynamic = "force-dynamic";
import { prisma } from "@/lib/db/prisma";

// Dynamic route configuration
import { requireAdminAuth } from "@/lib/admin-auth";

import { logger } from '../../../../../../lib/logger/production-logger';
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    logger.info("=== Status Update API Called ===");
    logger.info("Campaign ID:", params.id);

    // 관리자 인증 확인
    const authResult = await requireAdminAuth(request);
    if (authResult.error) {
      logger.info("Auth failed:", authResult.error);
      return authResult.error;
    }
    const { user } = authResult;
    logger.info("Admin user:", { metadata: {
      id: user.id,
      email: user.email,
      type: user.type,
    } });

    const body = await request.json();
    logger.info("Request body:", body);

    const { status } = body;
    const campaignId = params.id;

    if (!status) {
      return NextResponse.json(
        { error: "Status is required" },
        { status: 400 },
      );
    }

    // 상태값 변환 (소문자로 오는 경우 대문자로 변환)
    const dbStatus = status.toUpperCase();
    logger.info("Status conversion:", { metadata: {
      original: status,
      converted: dbStatus,
    } });

    // 먼저 캠페인이 존재하는지 확인 (삭제되지 않은 캠페인만)
    const existingCampaign = await prisma.campaign.findUnique({
      where: {
        id: campaignId,
        deletedAt: null,
      },
      select: { id: true, status: true, title: true },
    });

    if (!existingCampaign) {
      logger.info("Campaign not found or already deleted:", campaignId);
      return NextResponse.json(
        { error: "Campaign not found" },
        { status: 404 },
      );
    }

    logger.info("Existing campaign:", existingCampaign);

    // 'deleted' 상태인 경우 soft delete 수행
    if (dbStatus === "DELETED") {
      logger.info("Performing soft delete for campaign:", campaignId);
      const updatedCampaign = await prisma.campaign.update({
        where: { id: campaignId },
        data: {
          deletedAt: new Date(),
          updatedAt: new Date(),
        },
      });

      logger.info("Campaign soft deleted successfully:", { metadata: {
        id: updatedCampaign.id,
      } });
      return NextResponse.json({
        success: true,
        message: "캠페인이 성공적으로 삭제되었습니다.",
        campaign: updatedCampaign,
      });
    }

    // 일반 상태 업데이트
    const updatedCampaign = await prisma.campaign.update({
      where: { id: campaignId },
      data: {
        status: dbStatus,
        updatedAt: new Date(),
      },
    });

    logger.info("Campaign updated successfully:", { metadata: {
      id: updatedCampaign.id,
      newStatus: updatedCampaign.status,
    } });

    return NextResponse.json({
      success: true,
      campaign: updatedCampaign,
    });
  } catch (error) {
    logger.error("=== Campaign Status Update Error ===");
    logger.error("Error type:", error?.constructor?.name);
    logger.error(
      "Error message:",
      error instanceof Error ? error.message : error,
    );
    logger.error(
      "Error stack:",
      error instanceof Error ? error.stack : "No stack",
    );
    logger.error("Campaign ID:", params.id);

    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    );
  }
}
