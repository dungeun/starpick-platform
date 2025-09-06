import { NextRequest, NextResponse } from "next/server";
import { unifiedCacheService } from "@/lib/cache/unified-cache-service";

import { logger } from '../../../../lib/logger/production-logger';
export const runtime = "nodejs";
export const dynamic = "force-static";
export const revalidate = 60; // 1분마다 재검증

/**
 * 통합 캐시 기반 캠페인 데이터 API
 * 언어팩과 번역 데이터가 통합된 JSON에서 데이터 제공
 */
export async function GET(request: NextRequest) {
  const startTime = Date.now();

  try {
    const searchParams = request.nextUrl.searchParams;
    const category = searchParams.get("category") || undefined;
    const status = searchParams.get("status") || "ACTIVE";
    const limit = searchParams.get("limit")
      ? parseInt(searchParams.get("limit")!)
      : undefined;
    const language = searchParams.get("lang") || "ko";
    const campaignId = searchParams.get("id") || undefined;

    // 언어 코드 정규화 (ja → jp)
    const normalizedLang = language === "ja" ? "jp" : language;

    // 단일 캠페인 조회
    if (campaignId) {
      const campaign = await unifiedCacheService.getCampaign(campaignId);

      if (!campaign) {
        return NextResponse.json(
          { error: "캠페인을 찾을 수 없습니다" },
          { status: 404 },
        );
      }

      // 언어별 데이터 추출
      const translatedCampaign = {
        ...campaign,
        title:
          campaign.translations.title[normalizedLang] ||
          campaign.translations.title.ko,
        description:
          campaign.translations.description[normalizedLang] ||
          campaign.translations.description.ko,
        requirements:
          campaign.translations.requirements[normalizedLang] ||
          campaign.translations.requirements.ko,
        hashtags:
          campaign.translations.hashtags[normalizedLang] ||
          campaign.translations.hashtags.ko,
      };

      const responseTime = Date.now() - startTime;

      return NextResponse.json(
        {
          success: true,
          data: translatedCampaign,
          meta: {
            cached: true,
            language: normalizedLang,
            responseTime,
          },
        },
        {
          headers: {
            "Cache-Control":
              "public, max-age=60, s-maxage=60, stale-while-revalidate=120",
            "X-Response-Time": `${responseTime}ms`,
            "X-Language": normalizedLang,
          },
        },
      );
    }

    // 캠페인 목록 조회
    const campaigns = await unifiedCacheService.getCampaigns({
      category,
      status,
      limit,
      language,
    });

    // 언어별 데이터 추출
    const translatedCampaigns = campaigns.map((campaign) => ({
      ...campaign,
      title:
        campaign.translations.title[normalizedLang] ||
        campaign.translations.title.ko,
      description:
        campaign.translations.description[normalizedLang] ||
        campaign.translations.description.ko,
      requirements:
        campaign.translations.requirements[normalizedLang] ||
        campaign.translations.requirements.ko,
      hashtags:
        campaign.translations.hashtags[normalizedLang] ||
        campaign.translations.hashtags.ko,
    }));

    // 카테고리별 그룹화
    const byCategory: Record<string, any[]> = {};
    translatedCampaigns.forEach((campaign) => {
      const categorySlug = campaign.category.slug;
      if (!byCategory[categorySlug]) {
        byCategory[categorySlug] = [];
      }
      byCategory[categorySlug].push(campaign);
    });

    const responseTime = Date.now() - startTime;

    return NextResponse.json(
      {
        success: true,
        data: {
          featured: translatedCampaigns.slice(0, 20),
          all: translatedCampaigns,
          byCategory,
          total: translatedCampaigns.length,
        },
        meta: {
          cached: true,
          language: normalizedLang,
          responseTime,
          total: translatedCampaigns.length,
        },
      },
      {
        headers: {
          "Cache-Control":
            "public, max-age=60, s-maxage=60, stale-while-revalidate=120",
          "X-Response-Time": `${responseTime}ms`,
          "X-Language": normalizedLang,
        },
      },
    );
  } catch (error) {
    logger.error("캐시 캠페인 API 오류:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Cache not available",
        message: "Please run: npm run cache:generate:unified",
      },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-cache",
        },
      },
    );
  }
}
