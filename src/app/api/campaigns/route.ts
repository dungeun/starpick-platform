/**
 * @deprecated 이 API는 /api/v2/campaigns로 마이그레이션되었습니다.
 * 새로운 통합 API를 사용해주세요.
 * Migration Date: 2024-08
 */
import { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/db/index-new";
import {
  requireAuth,
  createAuthResponse,
  createErrorResponse,
} from "@/lib/auth-middleware";
import {
  paginationSchema,
  campaignCreateSchema,
  ValidationHelper,
} from "@/lib/utils/validation";
import { z } from "zod";
import { createSuccessResponse, handleApiError } from "@/lib/utils/api-error";
import {
  ResponseCache,
  CacheKeyBuilder,
  CachePresets,
} from "@/lib/utils/cache";
import { CampaignCache, CategoryStatsCache } from "@/lib/utils/redis-cache";
import { PerformanceTimer, QueryPerformance } from "@/lib/utils/performance";
import { versionedRouter } from "@/lib/api/versioning";
import { cachedCampaignService } from "@/services/campaign/CachedCampaignService";
import { logger } from '../../../lib/logger/production-logger';
import {
  CampaignDataMapper,
  UnifiedCampaign,
  RawCampaignFromDB,
} from "@/types/campaign-unified";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// 캠페인 데이터 타입 정의
interface CampaignWithBusiness {
  id: string;
  businessId: string;
  title: string;
  description: string;
  platform: string;
  budget: number | null;
  targetFollowers: number | null;
  startDate: Date;
  endDate: Date;
  requirements: string | null;
  hashtags: string | null;
  imageUrl: string | null;
  imageId: string | null;
  headerImageUrl: string | null;
  thumbnailImageUrl: string | null;
  productImages: unknown;
  status: string;
  isPaid: boolean;
  maxApplicants: number;
  rewardAmount: number;
  createdAt: Date;
  updatedAt: Date;
  categories: Array<{
    category: {
      id: string;
      name: string;
      slug: string;
    };
    isPrimary: boolean;
  }>;
  _count: {
    applications: number;
  };
  business: {
    id: string;
    name: string;
    businessProfile: {
      companyName: string;
      businessCategory: string;
    } | null;
  };
}

// 최적화된 캠페인 쿼리 함수
async function getOptimizedCampaigns(
  filters: unknown,
  pagination: unknown,
  orderBy: unknown,
) {
  const timer = new PerformanceTimer("campaigns.optimized_query");

  try {
    // 1. 메인 캠페인 데이터 + 비즈니스 정보를 JOIN으로 한 번에 조회
    const campaigns = await QueryPerformance.measure(
      "campaign.findManyWithBusiness",
      async () => {
        return await database.campaign.findMany({
          where: filters,
          orderBy,
          offset: pagination.offset,
          limit: pagination.limit,
          select: [
            "id",
            "businessId",
            "title",
            "description",
            "platforms",
            "budget",
            "targetFollowers",
            "startDate",
            "endDate",
            "requirements",
            "hashtags",
            "imageUrl",
            "thumbnailUrl",
            "status",
            "feeRate",
            "applicationCount",
            "createdAt",
            "updatedAt",
          ],
        });
      },
      { filters, pagination },
    );

    // 2. 전체 개수 조회 (별도 쿼리이지만 인덱스 최적화됨)
    const total = await QueryPerformance.measure(
      "campaign.count",
      () => database.campaign.count({ where: filters }),
      { filters },
    );

    timer.end();
    return { campaigns, total };
  } catch (error) {
    timer.end();
    throw error;
  }
}

// 최적화된 카테고리 통계 조회
async function getOptimizedCategoryStats() {
  return QueryPerformance.measure(
    "category.stats.optimized",
    async () => {
      // 단일 쿼리로 카테고리별 통계 조회 (인덱스 활용)
      const rawStats = (await database.helper.findWithRelations(
        `
        SELECT 
          c.id as "categoryId",
          c.slug,
          c.name,
          COUNT(DISTINCT camp.id)::bigint as "campaignCount"
        FROM categories c
        LEFT JOIN campaigns camp ON c.id = camp."categoryId"
        WHERE camp.status = 'ACTIVE' 
          AND camp."deletedAt" IS NULL
        GROUP BY c.id, c.slug, c.name
        HAVING COUNT(camp.id) > 0
        ORDER BY "campaignCount" DESC
        `,
        [],
      )) as Array<{
        categoryId: string;
        slug: string;
        name: string;
        campaignCount: bigint;
      }>;

      // BigInt를 number로 변환
      const stats: Record<string, number> = {};
      rawStats.forEach((stat) => {
        stats[stat.slug] = Number(stat.campaignCount);
      });

      return stats;
    },
    { purpose: "category_stats_single_query" },
  );
}

// 응답 데이터 포맷팅 함수 - UnifiedCampaign 기반
function formatCampaignResponse(
  campaign: CampaignWithBusiness,
  index?: number,
  isRanking?: boolean,
): unknown {
  // UnifiedCampaign으로 변환
  const unified = CampaignDataMapper.fromRawDB({
    id: campaign.id,
    title: campaign.title,
    description: campaign.description,
    budget: campaign.budget || 0,
    startDate: campaign.startDate.toISOString(),
    endDate: campaign.endDate.toISOString(),
    applicationDeadline: campaign.endDate.toISOString(),
    maxApplicants: campaign.maxApplicants,
    thumbnailImageUrl: campaign.thumbnailImageUrl,
    category:
      campaign.categories?.find((c) => c.isPrimary)?.category?.name ||
      campaign.categories?.[0]?.category?.name ||
      "Other",
    platforms: [campaign.platform?.toLowerCase() || "unknown"],
    requiredFollowers: campaign.targetFollowers || 0,
    status: campaign.status,
    viewCount: 0, // 임시값 - 실제 조회수 필드 없음
    createdAt: campaign.createdAt.toISOString(),
    updatedAt: campaign.updatedAt.toISOString(),
    business: {
      id: campaign.business.id,
      name: campaign.business.name,
      businessProfile: campaign.business.businessProfile,
    },
    _count: {
      applications: campaign._count.applications,
    },
    tags: parseHashtags(campaign.hashtags),
    requirements: campaign.requirements,
    location: "전국", // 기본값
  } as RawCampaignFromDB);

  // 하위 호환성을 위해 레거시 필드명도 포함
  const legacyFormat = {
    ...unified,
    // 레거시 필드명 지원
    brand_name: unified.brand,
    applicant_count: unified.applicants,
    required_followers: unified.requiredFollowers,
    view_count: unified.viewCount,
    image_url: unified.imageUrl,
    created_at: unified.createdAt,
    start_date: unified.startDate,
    end_date: unified.endDate,
    application_deadline: unified.applicationDeadline,
    deadline: unified.daysLeft,
    category:
      campaign.categories?.find((c) => c.isPrimary)?.category?.slug ||
      campaign.categories?.[0]?.category?.slug ||
      "other",
    categoryName:
      campaign.categories?.find((c) => c.isPrimary)?.category?.name ||
      campaign.categories?.[0]?.category?.name ||
      "Other",
    rewardAmount: campaign.rewardAmount,
    ...(isRanking && typeof index === "number" && { rank: index + 1 }),
  };

  return legacyFormat;
}

// 해시태그 파싱 최적화
function parseHashtags(hashtags: string | null): string[] {
  if (!hashtags) return [];

  try {
    if (typeof hashtags === "string" && hashtags.startsWith("[")) {
      return JSON.parse(hashtags);
    } else if (typeof hashtags === "string") {
      return hashtags.split(" ").filter((tag) => tag && tag.startsWith("#"));
    }
    return [];
  } catch (e) {
    if (typeof hashtags === "string") {
      return hashtags.split(" ").filter((tag) => tag && tag.startsWith("#"));
    }
    return [];
  }
}

// v1 핸들러 - 기존 형식 유지 (하위 호환성)
async function handleGetV1(request: NextRequest) {
  const timer = new PerformanceTimer("api.campaigns.GET.v1");

  try {
    const { searchParams } = new URL(request.url);

    // 파라미터 검증
    const paginationResult = await ValidationHelper.validate(
      {
        page: searchParams.get("page") || "1",
        limit: searchParams.get("limit") || "20",
      },
      paginationSchema,
    );

    if (!paginationResult.success) {
      const errors = paginationResult.errors
        ? ValidationHelper.formatErrorMessages(paginationResult.errors)
        : ["Invalid pagination parameters"];
      return createErrorResponse("Invalid pagination parameters", 400, errors);
    }

    const { page, limit } = paginationResult.data!;
    const status = searchParams.get("status");
    const category = searchParams.get("category");
    const platform = searchParams.get("platform");
    const sort = searchParams.get("sort");
    const ranking = searchParams.get("ranking") === "true";
    const recommended = searchParams.get("recommended") === "true";
    const type = searchParams.get("type");
    const businessId = searchParams.get("businessId");
    const offset = (page - 1) * limit;

    // 캐시 확인
    const cachedData = await CampaignCache.get(
      {
        status,
        category,
        platform,
        sort,
        ranking,
        recommended,
        type,
        businessId,
      },
      { page, limit },
    );
    if (cachedData) {
      timer.end();
      return cachedData; // v1에서는 기존 형식 그대로 반환
    }

    // 기존 최적화된 로직 유지
    const where: unknown = {
      deletedAt: null,
      status: status?.toUpperCase() || "ACTIVE",
    };

    if (businessId) where.businessId = businessId;

    if (category && category !== "all") {
      where.categories = {
        some: {
          category: { slug: category },
        },
      };
    }

    if (platform && platform !== "all") {
      where.platform = platform.toUpperCase();
    }

    let orderBy: unknown[] = [{ createdAt: "desc" }];

    if (ranking || recommended) {
      if (sort === "deadline") {
        orderBy = [{ endDate: "asc" }];
      } else if (sort === "budget") {
        orderBy = [{ budget: "desc" }];
      }
    }

    if (recommended && type) {
      switch (type) {
        case "trending":
          orderBy = [{ viewCount: "desc" }, { createdAt: "desc" }];
          break;
        case "latest":
          orderBy = [{ createdAt: "desc" }];
          break;
        case "recommended":
        default:
          orderBy = [{ rewardAmount: "desc" }, { createdAt: "desc" }];
          break;
      }
    }

    try {
      const { campaigns, total } = await getOptimizedCampaigns(
        where,
        { offset, limit },
        orderBy,
      );

      const formattedCampaigns = campaigns.map((campaign: unknown, index: number) =>
        formatCampaignResponse(campaign, index, ranking),
      );

      let categoryStats = await CategoryStatsCache.get();
      if (!categoryStats) {
        categoryStats = await getOptimizedCategoryStats();
        await CategoryStatsCache.set(categoryStats);
      }

      const result = {
        campaigns: formattedCampaigns,
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.ceil(total / limit),
        },
        categoryStats,
      };

      await CampaignCache.set(
        {
          status,
          category,
          platform,
          sort,
          ranking,
          recommended,
          type,
          businessId,
        },
        { page, limit },
        result,
      );

      timer.end();
      return result;
    } catch (queryError) {
      logger.error("V1 query error:", queryError);
      timer.end();
      return {
        campaigns: [],
        pagination: {
          page,
          limit,
          total: 0,
          totalPages: 0,
        },
        categoryStats: {},
      };
    }
  } catch (error) {
    timer.end();
    throw error;
  }
}

// v2 핸들러 - JSON:API 형식 + 추가 메타데이터
async function handleGetV2(request: NextRequest) {
  const timer = new PerformanceTimer("api.campaigns.GET.v2");

  try {
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get("page") || "1");
    const limit = parseInt(searchParams.get("limit") || "20");
    const category = searchParams.get("category") || undefined;
    const status = searchParams.get("status") || undefined;
    const include = searchParams.get("include")?.split(",") || [];

    // v2에서는 cachedCampaignService 사용
    const result = await cachedCampaignService.listCampaigns(
      { category, status },
      { page, limit },
    );

    // JSON:API 형식으로 응답
    const response = {
      data: result.campaigns.map((campaign) => ({
        id: campaign.id,
        type: "campaign",
        attributes: {
          title: campaign.title,
          description: campaign.description,
          status: campaign.status,
          category:
            campaign.categories?.find((c: unknown) => c.isPrimary)?.category
              ?.slug || "other",
          targetAmount: campaign.budget,
          currentAmount: campaign.currentAmount || 0,
          startDate: campaign.startDate,
          endDate: campaign.endDate,
          imageUrl:
            campaign.thumbnailImageUrl ||
            campaign.headerImageUrl ||
            campaign.imageUrl,
          rewardAmount: campaign.rewardAmount,
          maxApplicants: campaign.maxApplicants,
          applicantCount: campaign._count?.applications || 0,
          createdAt: campaign.createdAt,
          updatedAt: campaign.updatedAt,
        },
        relationships: {
          business: {
            data: { id: campaign.businessId, type: "business" },
          },
        },
        links: {
          self: `/api/v2/campaigns/${campaign.id}`,
        },
      })),
      meta: {
        pagination: {
          page: result.pagination.page,
          limit: result.pagination.limit,
          total: result.pagination.total,
          totalPages: result.pagination.totalPages,
        },
        filters: {
          category,
          status,
        },
        cache: {
          cached: true,
          layer: "multi-layer",
        },
      },
      links: {
        self: request.url,
        first: `/api/v2/campaigns?page=1&limit=${limit}`,
        last: `/api/v2/campaigns?page=${result.pagination.totalPages}&limit=${limit}`,
        ...(result.pagination.page > 1 && {
          prev: `/api/v2/campaigns?page=${result.pagination.page - 1}&limit=${limit}`,
        }),
        ...(result.pagination.page < result.pagination.totalPages && {
          next: `/api/v2/campaigns?page=${result.pagination.page + 1}&limit=${limit}`,
        }),
      },
    };

    // Include 파라미터 처리 (v2에서만 지원)
    if (include.includes("stats")) {
      response.meta.stats = {
        totalActiveCampaigns: result.campaigns.filter(
          (c) => c.status === "ACTIVE",
        ).length,
        averageTargetAmount:
          result.campaigns.reduce((sum, c) => sum + (c.budget || 0), 0) /
          result.campaigns.length,
        completionRate:
          result.campaigns.reduce(
            (sum, c) => sum + (c.currentAmount || 0) / (c.budget || 1),
            0,
          ) / result.campaigns.length,
      };
    }

    timer.end();
    return response;
  } catch (error) {
    timer.end();
    throw error;
  }
}

// GET 요청 처리 - 버전별 라우팅
export async function GET(request: NextRequest) {
  try {
    return versionedRouter.handle(request, {
      v1: handleGetV1,
      v2: handleGetV2,
    });
  } catch (error) {
    logger.error("Campaigns API Error Details:", {
      message: error instanceof Error ? error.message : String(error),
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : typeof error,
    });
    return handleApiError(error, { endpoint: "campaigns", method: "GET" });
  }
}

// v1 POST 핸들러 - 기존 형식 유지
async function handlePostV1(request: NextRequest) {
  const timer = new PerformanceTimer("api.campaigns.POST.v1");
  let user: User | null = null;

  try {
    const authResult = await requireAuth(request, ["BUSINESS"]);
    if (authResult instanceof NextResponse) {
      return authResult;
    }
    user = authResult;

    const body = await request.json();

    const campaignData = {
      title: body.title,
      description: body.description,
      platform: body.platform || "INSTAGRAM",
      budget: body.budget,
      targetFollowers: body.min_followers || 1000,
      startDate: body.campaign_start_date || new Date().toISOString(),
      endDate:
        body.campaign_end_date ||
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      requirements: body.requirements,
      hashtags: body.hashtags,
      maxApplicants: body.max_applicants,
      rewardAmount: body.reward_amount || body.budget * 0.8,
      location: body.location || "전국",
    };

    const validationResult = await ValidationHelper.validate(
      campaignData,
      campaignCreateSchema,
    );

    if (!validationResult.success) {
      const errors = ValidationHelper.formatErrorMessages(
        validationResult.errors!,
      );
      return createErrorResponse("Invalid campaign data", 400, errors);
    }

    const validatedData = validationResult.data!;

    const campaign = await QueryPerformance.measure(
      "campaign.create",
      () =>
        database.campaign.create({
          data: {
            businessId: user.id,
            title: validatedData.title,
            description: validatedData.description,
            platforms: [validatedData.platform],
            budget: validatedData.budget,
            targetFollowers: validatedData.targetFollowers,
            startDate: new Date(validatedData.startDate),
            endDate: new Date(validatedData.endDate),
            applicationDeadline: new Date(validatedData.endDate),
            requirements: validatedData.requirements,
            hashtags: validatedData.hashtags || [],
            keywords: validatedData.hashtags || [],
            applicationCount: validatedData.maxApplicants,
            feeRate: validatedData.rewardAmount
              ? validatedData.rewardAmount / validatedData.budget
              : 0.1,
            status: "DRAFT",
            isPromoted: false,
            createdAt: new Date(),
            updatedAt: new Date(),
          },
        }),
      { userId: user.id, platform: validatedData.platform },
    );

    // 캐시 무효화
    ResponseCache.invalidateCampaigns();
    ResponseCache.invalidateUser(user.id);
    await CampaignCache.invalidate();
    await CategoryStatsCache.invalidate();

    timer.end();

    return createSuccessResponse(
      campaign,
      "캠페인이 성공적으로 생성되었습니다.",
      201,
    );
  } catch (error) {
    timer.end();
    throw error;
  }
}

// v2 POST 핸들러 - JSON:API 형식 + Event-Driven
async function handlePostV2(request: NextRequest) {
  const timer = new PerformanceTimer("api.campaigns.POST.v2");
  let user: User | null = null;

  try {
    const authResult = await requireAuth(request, ["BUSINESS"]);
    if (authResult instanceof NextResponse) {
      return authResult;
    }
    user = authResult;

    const body = await request.json();

    // v2에서는 cachedCampaignService 사용 (Event-Driven 포함)
    const campaign = await cachedCampaignService.createCampaign({
      businessId: user.id,
      title: body.title,
      description: body.description,
      platform: body.platform || "INSTAGRAM",
      budget: body.budget,
      targetFollowers: body.min_followers || 1000,
      startDate: body.campaign_start_date || new Date().toISOString(),
      endDate:
        body.campaign_end_date ||
        new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      requirements: body.requirements,
      hashtags: body.hashtags,
      maxApplicants: body.max_applicants,
      rewardAmount: body.reward_amount || body.budget * 0.8,
      location: body.location || "전국",
    });

    timer.end();

    // v2 응답 형식 - JSON:API 규격
    return {
      data: {
        id: campaign.id,
        type: "campaign",
        attributes: {
          title: campaign.title,
          description: campaign.description,
          status: campaign.status,
          category: campaign.category,
          targetAmount: campaign.budget,
          currentAmount: campaign.currentAmount || 0,
          startDate: campaign.startDate,
          endDate: campaign.endDate,
          imageUrl: campaign.imageUrl,
          rewardAmount: campaign.rewardAmount,
          maxApplicants: campaign.maxApplicants,
          createdAt: campaign.createdAt,
          updatedAt: campaign.updatedAt,
        },
        relationships: {
          business: {
            data: { id: campaign.businessId, type: "business" },
          },
        },
        links: {
          self: `/api/v2/campaigns/${campaign.id}`,
        },
      },
      meta: {
        message: "Campaign created successfully",
        cache: {
          invalidated: ["campaigns:*"],
        },
        events: {
          published: ["campaign.created"],
        },
      },
    };
  } catch (error) {
    timer.end();
    throw error;
  }
}

// POST 요청 처리 - 버전별 라우팅
export async function POST(request: NextRequest) {
  try {
    return versionedRouter.handle(request, {
      v1: handlePostV1,
      v2: handlePostV2,
    });
  } catch (error) {
    return handleApiError(error, { endpoint: "campaigns", method: "POST" });
  }
}
