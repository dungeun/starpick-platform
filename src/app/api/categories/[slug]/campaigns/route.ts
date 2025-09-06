import { logger } from '../../../../../lib/logger/production-logger';
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db/prisma";
import {
  CampaignDataMapper,
  RawCampaignFromDB,
} from "@/types/campaign-unified";

// Dynamic route configuration
export const dynamic = "force-dynamic";

// Dynamic route configuration
// GET /api/categories/[slug]/campaigns - 카테고리별 캠페인 목록 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { slug: string } },
) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";
    const sort = searchParams.get("sort") || "latest";
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "12");
    const offset = (page - 1) * limit;

    // 먼저 카테고리 찾기
    const category = await prisma.category.findUnique({
      where: {
        slug: params.slug,
        isActive: true,
      },
    });

    if (!category) {
      return NextResponse.json(
        { success: false, error: "Category not found" },
        { status: 404 },
      );
    }

    // 검색 및 정렬 조건 설정
    const whereConditions: Record<string, unknown> = {
      categories: {
        some: {
          categoryId: category.id,
        },
      },
      status: "ACTIVE",
    };

    if (search) {
      whereConditions.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
      ];
    }

    // 정렬 조건 설정
    let orderBy: Record<string, "asc" | "desc"> = { createdAt: "desc" }; // 기본값: 최신 순

    switch (sort) {
      case "budget_high":
        orderBy = { budget: "desc" };
        break;
      case "budget_low":
        orderBy = { budget: "asc" };
        break;
      case "popular":
        orderBy = { viewCount: "desc" };
        break;
      case "latest":
      default:
        orderBy = { createdAt: "desc" };
        break;
    }

    // 캠페인 조회
    const [campaigns, totalCount] = await Promise.all([
      prisma.campaign.findMany({
        where: whereConditions,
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
              applications: true,
            },
          },
          categories: {
            select: {
              category: {
                select: { name: true, icon: true },
              },
            },
          },
        },
        orderBy,
        skip: offset,
        take: limit,
      }),
      prisma.campaign.count({ where: whereConditions }),
    ]);

    // UnifiedCampaign으로 변환
    const formattedCampaigns = campaigns.map((campaign) => {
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

      // 카테고리 정보 추가
      return {
        ...unified,
        categories: campaign.categories,
      };
    });

    const totalPages = Math.ceil(totalCount / limit);

    return NextResponse.json({
      success: true,
      campaigns: formattedCampaigns,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages,
        hasNext: page < totalPages,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    logger.error("Error fetching category campaigns:", error);
    return NextResponse.json(
      { success: false, error: "Failed to fetch campaigns" },
      { status: 500 },
    );
  }
}
