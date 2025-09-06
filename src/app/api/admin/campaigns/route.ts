import { NextRequest, NextResponse } from "next/server";
import { database } from "@/lib/db/index-new";
import { requireAdminAuth } from "@/lib/admin-auth";
import { translationService } from "@/lib/services/translation.service";
import { AdminCache } from "@/lib/cache/admin-cache";

import { logger } from '../../../../lib/logger/production-logger';
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

// GET /api/admin/campaigns - 캠페인 목록 조회 (관리자용) - 캐싱 최적화
export async function GET(request: NextRequest) {
  try {
    // 공통 인증 함수 사용
    const authResult = await requireAdminAuth(request);
    if (authResult.error) {
      return authResult.error;
    }
    const { user } = authResult;

    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const mainCategory = searchParams.get("mainCategory");
    const page = Number(searchParams.get("page")) || 1;
    const limit = Number(searchParams.get("limit")) || 20;
    const skip = (page - 1) * limit;

    // 캐시 키 생성
    const cacheParams = `${status || "all"}_${search || ""}_${mainCategory || "all"}_${page}_${limit}`;
    const cached = await AdminCache.getCampaignList(cacheParams);
    if (cached) {
      return NextResponse.json(cached, {
        headers: {
          "X-Cache": "HIT",
          "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
        },
      });
    }

    // 검색 조건 구성
    const where: Record<string, unknown> = {
      deletedAt: null, // 삭제되지 않은 캠페인만 조회
    };

    if (status && status !== "all") {
      where.status = status;
    }

    if (search) {
      where.OR = [
        { title: { contains: search, mode: "insensitive" } },
        { description: { contains: search, mode: "insensitive" } },
        { business: { name: { contains: search, mode: "insensitive" } } },
        {
          business: {
            businessProfile: {
              companyName: { contains: search, mode: "insensitive" },
            },
          },
        },
      ];
    }

    // mainCategory 필터를 where 조건에 추가
    if (mainCategory && mainCategory !== "all") {
      where.mainCategory = mainCategory;
    }

    // 최적화된 캠페인 조회 - 데이터베이스 레벨에서 필터링 및 페이지네이션
    const [campaigns, total] = await Promise.all([
      database.campaign.findMany({
        where,
        offset: skip,
        limit,
        orderBy: { createdAt: "desc" },
        select: [
          "id",
          "title",
          "description",
          "platforms",
          "budget",
          "targetFollowers",
          "startDate",
          "endDate",
          "status",
          "createdAt",
          "imageUrl",
          "hashtags",
          "requirements",
          "isPromoted",
          "feeRate",
          "categoryId",
          "businessId",
        ],
      }),
      database.campaign.count({ where }),
    ]);

    // 응답 데이터 포맷
    const formattedCampaigns = campaigns.map((campaign) => {
      return {
        id: campaign.id,
        title: campaign.title,
        description: campaign.description,
        businessName:
          campaign.business.businessProfile?.companyName ||
          campaign.business.name,
        businessEmail: campaign.business.email,
        platform: campaign.platform,
        budget: campaign.budget,
        targetFollowers: campaign.targetFollowers,
        startDate: campaign.startDate.toISOString().split("T")[0],
        endDate: campaign.endDate.toISOString().split("T")[0],
        status: campaign.status.toLowerCase(),
        applicantCount: campaign._count.applications,
        selectedCount: campaign.applications.length,
        createdAt: campaign.createdAt.toISOString().split("T")[0],
        imageUrl: campaign.imageUrl,
        hashtags: campaign.hashtags,
        requirements: campaign.requirements,
        isPaid: campaign.isPaid,
        platformFeeRate: campaign.platformFeeRate || 0.2,
        mainCategory: campaign.mainCategory || "캠페인",
        category: campaign.category || null,
      };
    });

    const responseData = {
      campaigns: formattedCampaigns,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    // 캐시 저장
    await AdminCache.setCampaignList(responseData, cacheParams);

    return NextResponse.json(responseData, {
      headers: {
        "X-Cache": "MISS",
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=120",
      },
    });
  } catch (error) {
    logger.error("캠페인 목록 조회 오류:", error);
    return NextResponse.json(
      { error: "캠페인 목록을 불러오는데 실패했습니다." },
      { status: 500 },
    );
  }
}

// POST /api/admin/campaigns - 캠페인 생성 (관리자용)
export async function POST(request: NextRequest) {
  try {
    // 공통 인증 함수 사용
    const authResult = await requireAdminAuth(request);
    if (authResult.error) {
      return authResult.error;
    }
    const { user } = authResult;

    const body = await request.json();
    const {
      businessId,
      title,
      description,
      platform,
      budget,
      targetFollowers,
      startDate,
      endDate,
      requirements,
      hashtags,
      imageUrl,
      status = "PENDING",
    } = body;

    // 필수 필드 검증
    if (
      !businessId ||
      !title ||
      !description ||
      !platform ||
      !budget ||
      !targetFollowers ||
      !startDate ||
      !endDate
    ) {
      return NextResponse.json(
        { error: "필수 정보가 누락되었습니다." },
        { status: 400 },
      );
    }

    // 자동 번역 수행 (Google Translate API 키가 설정된 경우)
    let translatedData = {};
    const enableTranslation =
      process.env.GOOGLE_TRANSLATE_API_KEY && body.enableTranslation !== false;

    if (enableTranslation) {
      try {
        translatedData = await translationService.translateCampaignData({
          title,
          description,
          requirements,
          hashtags,
        });
      } catch (error) {
        logger.error("Translation failed:", error);
        // 번역 실패 시에도 캠페인 생성은 계속 진행
      }
    }

    // hashtags 처리 - 배열이면 쉼표로 구분된 문자열로 변환
    const hashtagsString = Array.isArray(hashtags)
      ? hashtags.join(", ")
      : hashtags || null;

    // 캠페인 생성
    const campaign = await database.campaign.create({
      data: {
        businessId,
        title,
        description,
        platforms: [platform || "INSTAGRAM"],
        budget: budget || 0,
        targetFollowers: targetFollowers || 0,
        requirements,
        hashtags: Array.isArray(hashtags)
          ? hashtags
          : hashtags
            ? [hashtags]
            : [],
        keywords: Array.isArray(hashtags)
          ? hashtags
          : hashtags
            ? [hashtags]
            : [],
        startDate: new Date(startDate),
        endDate: new Date(endDate),
        applicationDeadline: new Date(endDate),
        status: status.toUpperCase(),
        imageUrl,
        feeRate: 0.1,
        isPromoted: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      },
    });

    return NextResponse.json({
      success: true,
      campaign: {
        ...campaign,
        startDate: campaign.startDate.toISOString().split("T")[0],
        endDate: campaign.endDate.toISOString().split("T")[0],
        status: campaign.status.toLowerCase(),
      },
    });
  } catch (error) {
    logger.error("캠페인 생성 오류:", error);
    return NextResponse.json(
      { error: "캠페인 생성에 실패했습니다." },
      { status: 500 },
    );
  }
}
