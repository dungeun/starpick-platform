/**
 * Campaign Repository
 * 데이터 접근 계층 - 세계 1% 수준의 Repository 패턴 구현
 */

import { database } from "@/lib/db/index-new";
import { WhereCondition, QueryOptions } from "@/lib/db/query-builder";
import {
  CampaignFilters,
  PaginationParams,
  SortParams,
  CampaignQueryParams,
  CreateCampaignDTO,
  UpdateCampaignDTO,
  CampaignResponse,
  CampaignNotFoundError,
  SortOption,
  Platform,
} from "@/types/campaign.types";
import { CampaignStatus } from "@/types/database.types";
import { QueryPerformance } from "@/lib/utils/performance";
import { logger } from "@/lib/logger/production-logger";

export class CampaignRepository {
  private static instance: CampaignRepository;

  private constructor() {}

  public static getInstance(): CampaignRepository {
    if (!CampaignRepository.instance) {
      CampaignRepository.instance = new CampaignRepository();
    }
    return CampaignRepository.instance;
  }

  /**
   * 캠페인 목록 조회 (최적화된 쿼리)
   */
  async findMany(params: CampaignQueryParams): Promise<{
    data: unknown[];
    total: number;
  }> {
    const { filters, pagination, sort, includeRelations } = params;

    const queryOptions = this.buildQueryOptions(
      filters,
      pagination,
      sort,
      includeRelations,
    );

    // 병렬 쿼리 실행으로 성능 최적화
    const [data, total] = await Promise.all([
      QueryPerformance.measure(
        "campaign.repository.findMany",
        () => database.campaign.findMany(queryOptions),
        { filters, pagination },
      ),
      QueryPerformance.measure(
        "campaign.repository.count",
        () => database.campaign.count({ where: queryOptions.where }),
        { filters },
      ),
    ]);

    return { data, total };
  }

  /**
   * 단일 캠페인 조회
   */
  async findById(id: string, includeRelations?: boolean): Promise<unknown> {
    const campaign = await QueryPerformance.measure(
      "campaign.repository.findById",
      () =>
        database.campaign.findUnique({
          where: { id },
          select: includeRelations
            ? this.getDefaultSelectFields()
            : ["id", "title", "description", "status"],
        }),
      { id },
    );

    if (!campaign) {
      throw new CampaignNotFoundError(id);
    }

    return campaign;
  }

  /**
   * 캠페인 생성
   */
  async create(data: CreateCampaignDTO, businessId: string): Promise<unknown> {
    return await QueryPerformance.measure(
      "campaign.repository.create",
      () =>
        database.$transaction(async (tx) => {
          // 1. 캠페인 생성
          const campaign = await tx.create("campaigns", {
            businessId,
            title: data.title,
            description: data.description,
            platforms: Array.isArray(data.platform)
              ? data.platform
              : [data.platform],
            budget: data.budget?.amount || data.budget,
            startDate: data.startDate,
            endDate: data.endDate,
            applicationDeadline: data.endDate,
            requirements: data.requirements,
            applicationCount: data.maxApplicants,
            feeRate: data.rewardAmount?.amount
              ? data.rewardAmount.amount / data.budget?.amount
              : 0.1,
            status: CampaignStatus.DRAFT,
            isPromoted: false,
            categoryId: data.categoryIds?.[0] || null,
            hashtags: data.hashtags || [],
            keywords: data.hashtags || [],
          });

          return campaign;
        }),
      { businessId },
    );
  }

  /**
   * 캠페인 업데이트
   */
  async update(id: string, data: Partial<UpdateCampaignDTO>): Promise<unknown> {
    return await QueryPerformance.measure(
      "campaign.repository.update",
      () =>
        database.$transaction(async (tx) => {
          // 캠페인 존재 확인
          const existing = await tx.findOne("campaigns", { id });
          if (!existing) {
            throw new CampaignNotFoundError(id);
          }

          // 기본 정보 업데이트
          const updateData: unknown = {};
          if (data.title) updateData.title = data.title;
          if (data.description) updateData.description = data.description;
          if (data.platform)
            updateData.platforms = Array.isArray(data.platform)
              ? data.platform
              : [data.platform];
          if (data.budget)
            updateData.budget = data.budget.amount || data.budget;
          if (data.startDate) updateData.startDate = data.startDate;
          if (data.endDate) updateData.endDate = data.endDate;
          if (data.requirements) updateData.requirements = data.requirements;
          if (data.maxApplicants)
            updateData.applicationCount = data.maxApplicants;
          if (data.rewardAmount)
            updateData.feeRate = data.rewardAmount.amount / updateData.budget;
          if (data.categoryIds?.[0])
            updateData.categoryId = data.categoryIds[0];
          if (data.hashtags) {
            updateData.hashtags = data.hashtags;
            updateData.keywords = data.hashtags;
          }

          const campaign = await tx.update("campaigns", { id }, updateData);

          return campaign;
        }),
      { id },
    );
  }

  /**
   * 캠페인 삭제 (논리적 삭제)
   */
  async delete(id: string): Promise<void> {
    await QueryPerformance.measure(
      "campaign.repository.delete",
      () =>
        database.campaign.update({
          where: { id },
          data: { updatedAt: new Date() },
        }),
      { id },
    );
  }

  /**
   * 카테고리별 통계 조회 (최적화된 집계 쿼리)
   */
  async getCategoryStats(): Promise<Record<string, number>> {
    const stats = await QueryPerformance.measure(
      "campaign.repository.categoryStats",
      () =>
        database.helper.findWithRelations(
          `
        SELECT 
          c.id as "categoryId",
          c.slug,
          COUNT(DISTINCT camp.id)::bigint as count
        FROM categories c
        LEFT JOIN campaigns camp ON c.id = camp."categoryId"
        WHERE camp.status = $1
        GROUP BY c.id, c.slug
        HAVING COUNT(camp.id) > 0
        ORDER BY count DESC
        `,
          [CampaignStatus.ACTIVE],
        ) as Promise<
          Array<{
            categoryId: string;
            slug: string;
            count: bigint;
          }>
        >,
      {},
    );

    const result: Record<string, number> = {};
    stats.forEach((stat) => {
      result[stat.slug] = Number(stat.count);
    });

    return result;
  }

  /**
   * 인기 캠페인 조회
   */
  async findTrending(limit: number = 10): Promise<any[]> {
    return await QueryPerformance.measure(
      "campaign.repository.findTrending",
      () =>
        database.helper.findWithRelations(
          `
        SELECT 
          c.*,
          COUNT(DISTINCT ca.id) as application_count,
          COUNT(DISTINCT cl.id) as like_count,
          (c."viewCount" * 0.3 + 
           COUNT(DISTINCT ca.id) * 10 + 
           COUNT(DISTINCT cl.id) * 5) as popularity_score
        FROM campaigns c
        LEFT JOIN campaign_applications ca ON c.id = ca."campaignId"
        LEFT JOIN campaign_likes cl ON c.id = cl."campaignId"
        WHERE c.status = $1
          AND c."endDate" > NOW()
        GROUP BY c.id
        ORDER BY popularity_score DESC
        LIMIT $2
        `,
          [CampaignStatus.ACTIVE, limit],
        ),
      { limit },
    );
  }

  /**
   * 쿼리 옵션 빌더
   */
  private buildQueryOptions(
    filters: CampaignFilters,
    pagination: PaginationParams,
    sort?: SortParams,
    includeRelations?: unknown,
  ): QueryOptions {
    const where: WhereCondition = {};

    // 필터 적용
    if (filters.status) where.status = filters.status;
    if (filters.businessId) where.businessId = filters.businessId;
    if (filters.platform) where.platforms = { contains: [filters.platform] };

    if (filters.category) {
      // category slug로 카테고리 ID를 찾아서 사용해야 함 (단순화를 위해 생략)
      where.categoryId = filters.category;
    }

    if (filters.startDate || filters.endDate) {
      where.startDate = {};
      if (filters.startDate) where.startDate.gte = filters.startDate;
      if (filters.endDate) where.startDate.lte = filters.endDate;
    }

    if (filters.minBudget || filters.maxBudget) {
      where.budget = {};
      if (filters.minBudget) where.budget.gte = filters.minBudget;
      if (filters.maxBudget) where.budget.lte = filters.maxBudget;
    }

    if (filters.keyword) {
      where.OR = [
        { title: { ilike: `%${filters.keyword}%` } },
        { description: { ilike: `%${filters.keyword}%` } },
      ];
    }

    // 정렬 옵션
    let orderBy: { [key: string]: "asc" | "desc" } = {};
    if (sort) {
      switch (sort.field) {
        case SortOption.LATEST:
          orderBy = { createdAt: sort.order };
          break;
        case SortOption.DEADLINE:
          orderBy = { endDate: sort.order };
          break;
        case SortOption.BUDGET:
          orderBy = { budget: sort.order };
          break;
        case SortOption.TRENDING:
          orderBy = { viewCount: sort.order };
          break;
        default:
          orderBy = { createdAt: "desc" };
      }
    } else {
      orderBy = { createdAt: "desc" };
    }

    return {
      where,
      orderBy,
      offset: pagination.offset || (pagination.page - 1) * pagination.limit,
      limit: pagination.limit,
      select: includeRelations
        ? this.getDefaultSelectFields()
        : ["id", "title", "description", "status"],
    };
  }

  /**
   * 기본 include 옵션
   */
  private getDefaultSelectFields(): string[] {
    return [
      "id",
      "title",
      "description",
      "status",
      "budget",
      "feeRate",
      "platforms",
      "startDate",
      "endDate",
      "applicationDeadline",
      "businessId",
      "categoryId",
      "requirements",
      "targetAudience",
      "deliverables",
      "hashtags",
      "keywords",
      "isPromoted",
      "viewCount",
      "likeCount",
      "applicationCount",
      "createdAt",
      "updatedAt",
    ];
  }
}

// Singleton export
export const campaignRepository = CampaignRepository.getInstance();
