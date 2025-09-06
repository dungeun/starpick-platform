import { database } from "@/lib/db/index-new";
import { WhereCondition } from "@/lib/db/query-builder";
import { CampaignStatus } from "@/types/database.types";

export interface CampaignFilters {
  businessId?: string;
  categorySlug?: string;
  status?: string;
  platform?: string;
  search?: string;
  minReward?: number;
  maxReward?: number;
  sortBy?: "latest" | "popular" | "deadline" | "reward";
  page?: number;
  limit?: number;
}

export class CampaignService {
  /**
   * 통합 캠페인 조회 (모든 API에서 재사용)
   */
  static async getCampaigns(filters: CampaignFilters = {}) {
    const {
      businessId,
      categorySlug,
      status = "ACTIVE",
      platform,
      search,
      minReward,
      maxReward,
      sortBy = "latest",
      page = 1,
      limit = 20,
    } = filters;

    // WHERE 조건 구성
    const where: WhereCondition = {
      status: status as CampaignStatus,
      ...(businessId && { brand_name: businessId }),
      ...(platform && { platforms: platform }),
      ...(search && {
        OR: [
          { title: { ilike: `%${search}%` } },
          { description: { ilike: `%${search}%` } },
        ],
      }),
      ...(minReward && { budget: { gte: minReward } }),
      ...(maxReward && { budget: { lte: maxReward } }),
    };

    // 정렬 조건 구성
    const orderBy = this.getOrderBy(sortBy);

    // 전체 개수 조회
    const total = await database.campaign.count({ where });

    // 캠페인 목록 조회
    const campaigns = await database.campaign.findMany({
      where,
      orderBy,
      limit,
      offset: (page - 1) * limit,
      select: this.getCampaignSelectFields(),
    });

    // 포맷팅
    const formattedCampaigns = campaigns.map((campaign) =>
      this.formatCampaignResponse(campaign),
    );

    return {
      campaigns: formattedCampaigns,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  /**
   * 캠페인 상세 조회
   */
  static async getCampaignById(id: string, userId?: string) {
    const campaign = await database.campaign.findUnique({
      where: { id },
      select: [
        ...this.getCampaignSelectFields(),
        "requirements",
        "targetAudience",
        "deliverables",
        "hashtags",
        "keywords",
      ],
    });

    if (!campaign) {
      return null;
    }

    // 사용자별 상태 조회
    let isLiked = false;
    let hasApplied = false;

    if (userId) {
      const [like, application] = await Promise.all([
        database.campaignLike.findFirst({
          where: {
            campaignId: id,
            userId,
          },
        }),
        database.campaignApplication.findFirst({
          where: {
            campaignId: id,
            userId,
          },
        }),
      ]);

      isLiked = !!like;
      hasApplied = !!application;
    }

    // 통계 조회
    const [applicantCount, likeCount] = await Promise.all([
      database.campaignApplication.count({ where: { campaignId: id } }),
      database.campaignLike.count({ where: { campaignId: id } }),
    ]);

    return {
      ...this.formatCampaignResponse(campaign),
      isLiked,
      hasApplied,
      applicantCount,
      likeCount,
    };
  }

  /**
   * 캠페인 좋아요 토글 (트랜잭션 처리)
   */
  static async toggleCampaignLike(campaignId: string, userId: string) {
    return await database.$transaction(async (tx) => {
      // 기존 좋아요 확인
      const existingLike = await tx.campaignLike.findOne("campaign_likes", {
        campaignId,
        userId,
      });

      let liked = false;

      if (existingLike) {
        // 좋아요 취소
        await tx.delete("campaign_likes", {
          id: existingLike.id,
        });
        liked = false;
      } else {
        // 좋아요 추가
        await tx.create("campaign_likes", {
          campaignId,
          userId,
        });
        liked = true;
      }

      // 좋아요 수 집계
      const likeCount = await tx.count("campaign_likes", {
        campaignId,
      });

      return { liked, likeCount };
    });
  }

  /**
   * 캠페인 지원
   */
  static async applyCampaign(
    campaignId: string,
    userId: string,
    applicationData: unknown,
  ) {
    return await database.$transaction(async (tx) => {
      // 캠페인 확인
      const campaign = await tx.findOne("campaigns", { id: campaignId }, [
        "id",
        "status",
        "applicationCount",
        "applicationDeadline",
      ]);

      if (!campaign) {
        throw new Error("캠페인을 찾을 수 없습니다.");
      }

      if (campaign.status !== CampaignStatus.ACTIVE) {
        throw new Error("지원할 수 없는 캠페인입니다.");
      }

      // 마감일 확인
      if (
        campaign.applicationDeadline &&
        new Date() > campaign.applicationDeadline
      ) {
        throw new Error("지원 기간이 종료되었습니다.");
      }

      // 현재 지원자 수 확인
      const applicationCount = await tx.count("campaign_applications", {
        campaignId,
      });

      if (
        campaign.applicationCount &&
        applicationCount >= campaign.applicationCount
      ) {
        throw new Error("최대 지원자 수를 초과했습니다.");
      }

      // 중복 지원 확인
      const existingApplication = await tx.findMany(
        "campaign_applications",
        {
          campaignId,
          userId,
        },
        { limit: 1 },
      );

      if (existingApplication.length > 0) {
        throw new Error("이미 지원한 캠페인입니다.");
      }

      // 지원 생성
      const application = await tx.create("campaign_applications", {
        campaignId,
        userId,
        ...applicationData,
        status: "PENDING",
      });

      return application;
    });
  }

  /**
   * 캠페인 통계 업데이트
   */
  static async updateCampaignStats(campaignId: string) {
    const [totalApplications, approvedApplications] = await Promise.all([
      database.campaignApplication.count({ where: { campaignId } }),
      database.campaignApplication.count({
        where: {
          campaignId,
          status: "APPROVED",
        },
      }),
    ]);

    return {
      totalApplications,
      approvedApplications,
      stats: {
        total: totalApplications,
        approved: approvedApplications,
        pending: totalApplications - approvedApplications,
      },
    };
  }

  /**
   * 선택 필드 정의 (재사용)
   */
  private static getCampaignSelectFields(): string[] {
    return [
      "id",
      "title",
      "description",
      "image_url",
      "budget",
      "platforms",
      "start_date",
      "end_date",
      "application_deadline",
      "status",
      "brand_name",
      "category",
      "created_at",
      "updated_at",
      "location",
      "required_followers",
    ];
  }

  /**
   * 정렬 조건 생성
   */
  private static getOrderBy(sortBy: string): { [key: string]: "asc" | "desc" } {
    switch (sortBy) {
      case "popular":
        return {
          applicant_count: "desc",
        };
      case "deadline":
        return {
          application_deadline: "asc",
        };
      case "reward":
        return {
          budget: "desc",
        };
      case "latest":
      default:
        return {
          created_at: "desc",
        };
    }
  }

  /**
   * 응답 포맷팅 (통일)
   */
  private static formatCampaignResponse(campaign: unknown) {
    return {
      id: campaign.id,
      title: campaign.title,
      description: campaign.description,
      thumbnailUrl: campaign.image_url,
      headerUrl: campaign.image_url,
      reward: campaign.budget * 0.1, // Default 10% fee rate
      budget: campaign.budget,
      platforms: Array.isArray(campaign.platforms)
        ? campaign.platforms
        : campaign.platforms ? [campaign.platforms] : [],
      applicationDeadline: campaign.application_deadline,
      endDate: campaign.end_date,
      status: campaign.status,
      createdAt: campaign.created_at,
      brandName: campaign.brand_name,
      category: campaign.category,
      location: campaign.location,
      requiredFollowers: campaign.required_followers,
    };
  }
}
