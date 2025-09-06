import { logger } from '../../../../lib/logger/production-logger';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { verifyJWT } from "@/lib/auth/jwt";
import {
  CampaignDataMapper,
  RawCampaignFromDB,
} from "@/types/campaign-unified";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/mypage/saved-campaigns - 사용자가 저장한 관심 캠페인 목록
export async function GET(request: NextRequest) {
  try {
    logger.info("Saved campaigns API called");

    const token = request.headers.get("Authorization")?.replace("Bearer ", "");
    logger.info("Token exists:", !!token);

    if (!token) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let user;
    try {
      user = await verifyJWT(token);
      logger.info("User verified:", user);
    } catch (error) {
      logger.error("Token verification error:", error);
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    const userId = user.userId || user.id;
    logger.info("User ID:", userId);

    if (!user || !userId) {
      return NextResponse.json({ error: "Invalid token" }, { status: 401 });
    }

    // 저장된 캠페인 목록 조회
    const savedCampaigns = await prisma.savedCampaign.findMany({
      where: {
        userId: userId,
      },
      include: {
        campaign: {
          select: {
            id: true,
            title: true,
            description: true,
            budget: true,
            startDate: true,
            endDate: true,
            maxApplicants: true,
            thumbnailImageUrl: true,
            imageUrl: true,
            platform: true,
            targetFollowers: true,
            status: true,
            viewCount: true,
            createdAt: true,
            updatedAt: true,
            requirements: true,
            business: {
              select: {
                id: true,
                name: true,
                businessProfile: {
                  select: {
                    companyName: true,
                    businessCategory: true,
                  },
                },
              },
            },
            _count: {
              select: {
                campaignLikes: true,
                applications: true,
              },
            },
          },
        },
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    logger.info("Found saved campaigns:", savedCampaigns.length);
    if (savedCampaigns.length > 0) {
      logger.info("First campaign status:", savedCampaigns[0].campaign.status);
    }

    // 활성 상태의 캠페인만 필터링하고 UnifiedCampaign으로 변환
    const campaigns = savedCampaigns
      .filter(
        (save) =>
          save.campaign &&
          ["ACTIVE", "APPROVED", "PENDING", "DRAFT"].includes(
            save.campaign.status,
          ),
      )
      .map((save) => {
        const unified = CampaignDataMapper.fromRawDB({
          id: save.campaign.id,
          title: save.campaign.title,
          description: save.campaign.description || "",
          budget: save.campaign.budget || 0,
          startDate: save.campaign.startDate.toISOString(),
          endDate: save.campaign.endDate.toISOString(),
          applicationDeadline: save.campaign.endDate.toISOString(),
          maxApplicants: save.campaign.maxApplicants || 100,
          thumbnailImageUrl:
            save.campaign.thumbnailImageUrl || save.campaign.imageUrl,
          category:
            save.campaign.business?.businessProfile?.businessCategory || "기타",
          platforms: [save.campaign.platform?.toLowerCase() || "unknown"],
          requiredFollowers: save.campaign.targetFollowers || 0,
          status: save.campaign.status,
          viewCount: save.campaign.viewCount || 0,
          createdAt: save.campaign.createdAt.toISOString(),
          updatedAt: save.campaign.updatedAt.toISOString(),
          business: {
            id: save.campaign.business?.id || "",
            name: save.campaign.business?.name || "",
            businessProfile: save.campaign.business?.businessProfile,
          },
          _count: {
            applications: save.campaign._count.applications,
          },
          tags: [],
          requirements: save.campaign.requirements,
          location: "전국",
        } as RawCampaignFromDB);

        // 저장된 캠페인용 추가 필드
        return {
          ...unified,
          // 하위 호환성을 위한 레거시 필드
          businessName: unified.brand,
          brand_name: unified.brand,
          image_url: unified.imageUrl,
          reward: unified.budget,
          application_deadline: unified.applicationDeadline,
          likes: save.campaign._count.campaignLikes,
          savedAt: save.createdAt,
        };
      });

    return NextResponse.json({
      campaigns,
      total: campaigns.length,
    });
  } catch (error) {
    logger.error("Error fetching saved campaigns:", error);
    logger.error(
      "Error stack:",
      error instanceof Error ? error.stack : "No stack trace",
    );
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
        stack:
          process.env.NODE_ENV === "development"
            ? error instanceof Error
              ? error.stack
              : undefined
            : undefined,
      },
      { status: 500 },
    );
  } finally {
    await prisma.$disconnect();
  }
}
