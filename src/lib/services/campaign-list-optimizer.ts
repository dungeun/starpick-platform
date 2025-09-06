/**
 * 쇼핑몰 스타일 고성능 캠페인 리스트 최적화
 */

import { prisma } from "@/lib/db/prisma";
import { QueryCache } from "@/lib/utils/redis-cache";
import { CampaignDataMapper, UnifiedCampaign } from "@/types/campaign-unified";
import {
  CursorPaginationOptions,
  CursorPaginatedResult,
  AggregateData,
  CategoryStats,
  PriceRange,
  CampaignFilter,
  SearchResult,
} from "@/types/campaign-types";
import { logger } from '../logger/production-logger';

export class CampaignListOptimizer {
  private static cacheWarmingInterval: NodeJS.Timeout | null = null;

  // 1. 집계 데이터 사전 계산 및 캐싱
  private static async precomputeAggregates(): Promise<AggregateData> {
    const key = "entertainer:aggregates";

    return QueryCache.wrap(
      key,
      async () => {
        // 단일 쿼리로 모든 집계 데이터 가져오기
        const [totalCount, categoryStats, priceRanges] = await Promise.all([
          prisma.campaign.count({
            where: { status: "ACTIVE", deletedAt: null },
          }),

          // 카테고리별 통계
          prisma.$queryRaw<CategoryStats[]>`
          SELECT 
            c.slug as category,
            COUNT(*)::int as count,
            MIN(camp.budget)::int as min_price,
            MAX(camp.budget)::int as max_price,
            AVG(camp.budget)::int as avg_price
          FROM campaigns camp
          JOIN campaign_categories cc ON camp.id = cc."campaignId"
          JOIN categories c ON cc."categoryId" = c.id
          WHERE camp.status = 'ACTIVE' AND camp."deletedAt" IS NULL
          GROUP BY c.slug
        `,

          // 가격대별 분포
          prisma.$queryRaw<PriceRange[]>`
          SELECT 
            CASE 
              WHEN budget < 100000 THEN 'under_100k'
              WHEN budget < 500000 THEN '100k_500k'
              WHEN budget < 1000000 THEN '500k_1m'
              ELSE 'over_1m'
            END as price_range,
            COUNT(*)::int as count
          FROM campaigns
          WHERE status = 'ACTIVE' AND "deletedAt" IS NULL
          GROUP BY price_range
        `,
        ]);

        return { totalCount, categoryStats, priceRanges };
      },
      5 * 60 * 1000,
    ); // 5분 캐싱
  }

  // 2. 커서 기반 무한 스크롤 (오프셋 대신)
  static async getCursorPaginated(
    options: CursorPaginationOptions,
  ): Promise<CursorPaginatedResult<UnifiedCampaign>> {
    const { cursor, limit = 20, category, sort = "latest" } = options;

    const cacheKey = `campaigns:cursor:${cursor}:${limit}:${category}:${sort}`;

    return QueryCache.wrap(
      cacheKey,
      async () => {
        const where: {
          status: string;
          deletedAt: null;
          categories?: {
            some: { category: { slug: string } };
          };
        } = {
          status: "ACTIVE",
          deletedAt: null,
        };

        if (category) {
          where.categories = {
            some: { category: { slug: category } },
          };
        }

        // 정렬 최적화
        let orderBy: Record<string, "asc" | "desc">;
        switch (sort) {
          case "price_low":
            orderBy = { budget: "asc" };
            break;
          case "price_high":
            orderBy = { budget: "desc" };
            break;
          case "popular":
            orderBy = { viewCount: "desc" };
            break;
          case "ending_soon":
            orderBy = { endDate: "asc" };
            break;
          default:
            orderBy = { createdAt: "desc" };
        }

        const campaigns = await prisma.campaign.findMany({
          where,
          orderBy,
          take: limit + 1, // 다음 페이지 존재 여부 확인용
          cursor: cursor ? { id: cursor } : undefined,
          skip: cursor ? 1 : 0,
          select: {
            id: true,
            title: true,
            budget: true,
            endDate: true,
            thumbnailImageUrl: true,
            viewCount: true,
            maxApplicants: true,
            business: {
              select: {
                name: true,
                businessProfile: {
                  select: { companyName: true },
                },
              },
            },
            _count: {
              select: { applications: true },
            },
            categories: {
              select: {
                category: {
                  select: { name: true, slug: true },
                },
                isPrimary: true,
              },
              where: { isPrimary: true },
              take: 1,
            },
          },
        });

        const hasMore = campaigns.length > limit;
        const items = hasMore ? campaigns.slice(0, -1) : campaigns;
        const nextCursor = hasMore ? items[items.length - 1]?.id : null;

        // UnifiedCampaign으로 변환
        const unifiedItems = items.map((campaign) =>
          CampaignDataMapper.fromOptimizedAPI(campaign),
        );

        return {
          items: unifiedItems,
          nextCursor,
          hasMore,
        };
      },
      60 * 1000,
    ); // 1분 캐싱
  }

  // 3. 프리페칭 - 다음 데이터 미리 로드
  static prefetchNext(
    currentCursor: string,
    options: CursorPaginationOptions,
  ): void {
    // 비동기로 다음 페이지 미리 캐싱
    setTimeout(() => {
      this.getCursorPaginated({ ...options, cursor: currentCursor });
    }, 100);
  }

  // 4. 필터 옵션 최적화 (사용 가능한 필터만 표시)
  static async getAvailableFilters(
    currentFilters: Partial<CampaignFilter> = {},
  ) {
    const key = `filters:${JSON.stringify(currentFilters)}`;

    return QueryCache.wrap(
      key,
      async () => {
        // 현재 필터 상태에서 사용 가능한 옵션만 조회
        const where = this.buildWhereClause(currentFilters);

        const [categories, priceRanges, platforms] = await Promise.all([
          // 사용 가능한 카테고리
          prisma.$queryRaw`
          SELECT DISTINCT c.slug, c.name, COUNT(*)::int as count
          FROM campaigns camp
          JOIN campaign_categories cc ON camp.id = cc."campaignId"
          JOIN categories c ON cc."categoryId" = c.id
          WHERE camp.status = 'ACTIVE' AND camp."deletedAt" IS NULL
          GROUP BY c.slug, c.name
          HAVING COUNT(*) > 0
          ORDER BY count DESC
        `,

          // 가격 범위
          prisma.campaign.aggregate({
            where,
            _min: { budget: true },
            _max: { budget: true },
            _avg: { budget: true },
          }),

          // 플랫폼
          prisma.campaign.groupBy({
            by: ["platform"],
            where,
            _count: true,
          }),
        ]);

        return { categories, priceRanges, platforms };
      },
      3 * 60 * 1000,
    ); // 3분 캐싱
  }

  // 5. 검색 최적화 (Full Text Search)
  static async searchOptimized(
    query: string,
    options: CursorPaginationOptions,
  ): Promise<SearchResult<UnifiedCampaign>> {
    if (!query || query.length < 2) return { items: [], total: 0 };

    const cacheKey = `search:${query}:${JSON.stringify(options)}`;

    return QueryCache.wrap(
      cacheKey,
      async () => {
        // PostgreSQL Full Text Search 사용 - 기본 필드만 조회 후 변환
        const campaigns = await prisma.campaign.findMany({
          where: {
            status: "ACTIVE",
            deletedAt: null,
            OR: [
              {
                title: {
                  contains: query,
                  mode: "insensitive",
                },
              },
              {
                description: {
                  contains: query,
                  mode: "insensitive",
                },
              },
            ],
          },
          select: {
            id: true,
            title: true,
            description: true,
            budget: true,
            startDate: true,
            endDate: true,
            maxApplicants: true,
            thumbnailImageUrl: true,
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
          },
          orderBy: {
            createdAt: "desc",
          },
          take: options.limit || 20,
          skip: ((options.page || 1) - 1) * (options.limit || 20),
        });

        // UnifiedCampaign으로 변환
        const unifiedCampaigns = campaigns.map((campaign) =>
          CampaignDataMapper.fromRawDB({
            id: campaign.id,
            title: campaign.title,
            description: campaign.description || "",
            budget: campaign.budget || 0,
            startDate: campaign.startDate.toISOString(),
            endDate: campaign.endDate.toISOString(),
            applicationDeadline: campaign.endDate.toISOString(),
            maxApplicants: campaign.maxApplicants || 100,
            thumbnailImageUrl: campaign.thumbnailImageUrl,
            category:
              campaign.business.businessProfile?.businessCategory || "기타",
            platforms: [campaign.platform?.toLowerCase() || "unknown"],
            requiredFollowers: campaign.targetFollowers || 0,
            status: campaign.status,
            viewCount: campaign.viewCount || 0,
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
            tags: [],
            requirements: campaign.requirements,
            location: "전국",
          }),
        );

        return { items: unifiedCampaigns, total: unifiedCampaigns.length };
      },
      2 * 60 * 1000,
    );
  }

  // 6. 배치 로딩 최적화
  static async batchLoad(ids: string[]): Promise<any[]> {
    if (ids.length === 0) return [];

    // DataLoader 패턴 구현
    const campaigns = await prisma.campaign.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        title: true,
        budget: true,
        thumbnailImageUrl: true,
        // 최소한의 필드만 선택
      },
    });

    // ID 순서 유지
    const campaignMap = new Map(campaigns.map((c) => [c.id, c]));
    return ids.map((id) => campaignMap.get(id)).filter(Boolean);
  }

  // 7. 스마트 캐시 워밍
  static async warmPopularCaches(): Promise<void> {
    logger.info("Starting cache warming", { action: "cache_warming" });

    const popularQueries = [
      { sort: "latest", limit: 20 },
      { sort: "popular", limit: 20 },
      { category: "beauty", limit: 20 },
      { category: "fashion", limit: 20 },
    ];

    // 병렬로 캐시 워밍
    await Promise.all(
      popularQueries.map((query) =>
        this.getCursorPaginated(query).catch(console.error),
      ),
    );

    // 집계 데이터도 미리 계산
    await this.precomputeAggregates();

    logger.info("Cache warming completed", { action: "cache_warming" });
  }

  // Helper: WHERE 절 생성
  private static buildWhereClause(filters: Partial<CampaignFilter>): any {
    const where: {
      status: string;
      deletedAt: null;
      categories?: {
        some: { category: { slug: string } };
      };
      budget?: {
        gte?: number;
        lte?: number;
      };
      platform?: string;
    } = {
      status: "ACTIVE",
      deletedAt: null,
    };

    if (filters.category) {
      where.categories = {
        some: { category: { slug: filters.category as string } },
      };
    }

    if (filters.minPrice || filters.maxPrice) {
      where.budget = {};
      if (filters.minPrice) where.budget.gte = filters.minPrice as number;
      if (filters.maxPrice) where.budget.lte = filters.maxPrice as number;
    }

    if (filters.platform) {
      where.platform = filters.platform as string;
    }

    return where;
  }
}

// 서버 시작 시 캐시 워밍
export function initializeCacheWarming(): void {
  if (typeof window === "undefined") {
    // 5초 후 캐시 워밍 시작
    setTimeout(() => {
      CampaignListOptimizer.warmPopularCaches().catch((error) => {
        logger.error("Cache warming failed", error as Error, {
          action: "cache_warming_init",
        });
      });
    }, 5000);

    // 30분마다 캐시 갱신
    CampaignListOptimizer.cacheWarmingInterval = setInterval(
      () => {
        CampaignListOptimizer.warmPopularCaches().catch((error) => {
          logger.error("Periodic cache warming failed", error as Error, {
            action: "cache_warming_periodic",
          });
        });
      },
      30 * 60 * 1000,
    );
  }
}

// Cleanup 함수
export function cleanupCacheWarming(): void {
  if (CampaignListOptimizer.cacheWarmingInterval) {
    clearInterval(CampaignListOptimizer.cacheWarmingInterval);
    CampaignListOptimizer.cacheWarmingInterval = null;
    logger.info("Cache warming interval cleaned up", {
      action: "cache_warming_cleanup",
    });
  }
}

// 서버 시작 시 자동 초기화
if (typeof window === "undefined") {
  initializeCacheWarming();
}
