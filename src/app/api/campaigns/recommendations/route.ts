import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import { logger } from '../../../../lib/logger/production-logger';
import {
  CampaignDataMapper,
  RawCampaignFromDB,
} from "@/types/campaign-unified";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/campaigns/recommendations - 캠페인 추천
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const campaignId = searchParams.get("campaignId");
    const limit = parseInt(searchParams.get("limit") || "8");

    // 기본 조건: 활성 캠페인만
    const baseWhere = {
      status: "ACTIVE",
      endDate: {
        gte: new Date(),
      },
    };

    let recommendations = [];

    if (category) {
      // 같은 카테고리 내에서 랜덤 추천
      const campaigns = await prisma.campaign.findMany({
        where: {
          ...baseWhere,
          // TODO: Add category filtering when category fields are added to schema
          NOT: campaignId ? { id: campaignId } : undefined,
        },
        select: {
          id: true,
          title: true,
          description: true,
          imageUrl: true,
          thumbnailImageUrl: true,
          budget: true,
          startDate: true,
          endDate: true,
          maxApplicants: true,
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
              applications: true,
              campaignLikes: true,
            },
          },
        },
      });

      // 랜덤하게 섞기
      recommendations = campaigns
        .sort(() => Math.random() - 0.5)
        .slice(0, limit);
    } else {
      // 카테고리 없이 인기 캠페인 추천
      recommendations = await prisma.campaign.findMany({
        where: baseWhere,
        orderBy: [{ viewCount: "desc" }, { createdAt: "desc" }],
        take: limit,
        select: {
          id: true,
          title: true,
          description: true,
          imageUrl: true,
          thumbnailImageUrl: true,
          budget: true,
          startDate: true,
          endDate: true,
          maxApplicants: true,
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
              applications: true,
              campaignLikes: true,
            },
          },
        },
      });
    }

    // UnifiedCampaign으로 변환
    const formattedRecommendations = recommendations.map((campaign) => {
      const unified = CampaignDataMapper.fromRawDB({
        id: campaign.id,
        title: campaign.title,
        description: campaign.description || "",
        budget: campaign.budget || 0,
        startDate: campaign.startDate.toISOString(),
        endDate: campaign.endDate.toISOString(),
        applicationDeadline: campaign.endDate.toISOString(),
        maxApplicants: campaign.maxApplicants || 100,
        thumbnailImageUrl: campaign.thumbnailImageUrl || campaign.imageUrl,
        category:
          campaign.business?.businessProfile?.businessCategory || "기타",
        platforms: [campaign.platform?.toLowerCase() || "unknown"],
        requiredFollowers: campaign.targetFollowers || 0,
        status: campaign.status,
        viewCount: campaign.viewCount || 0,
        createdAt: campaign.createdAt.toISOString(),
        updatedAt: campaign.updatedAt.toISOString(),
        business: {
          id: campaign.business?.id || "",
          name: campaign.business?.name || "",
          businessProfile: campaign.business?.businessProfile,
        },
        _count: {
          applications: campaign._count.applications,
        },
        tags: [],
        requirements: campaign.requirements,
        location: "전국",
      } as RawCampaignFromDB);

      // 추천 리스트용 추가 필드
      return {
        ...unified,
        likeCount: campaign._count.campaignLikes,
        applicationCount: campaign._count.applications,
      };
    });

    return NextResponse.json({
      success: true,
      recommendations: formattedRecommendations,
      total: formattedRecommendations.length,
    });
  } catch (error) {
    logger.error("Failed to get recommendations:", error);
    return NextResponse.json(
      {
        success: false,
        error: "추천 캠페인을 불러오는 중 오류가 발생했습니다",
      },
      { status: 500 },
    );
  }
}
