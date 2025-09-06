import { database } from "@/lib/db/index-new";
import { WhereCondition } from "@/lib/db/query-builder";
import { serviceConfig } from "@/config/service.config";

export interface OrganizerFilters {
  category?: string;
  verified?: boolean;
  search?: string;
  region?: string;
  minRating?: number;
  sortBy?: "latest" | "rating" | "verified" | "popular";
  page?: number;
  limit?: number;
}

export interface OrganizerData {
  id?: string;
  userId: string;
  stageName: string;
  realName?: string;
  category: string;
  bio?: string;
  profileImageUrl?: string;
  coverImageUrl?: string;
  youtubeUrl?: string;
  instagramUrl?: string;
  tiktokUrl?: string;
  otherUrls?: Record<string, any>;
  performanceRegions?: string[];
  availableDates?: Record<string, any>;
  priceRange?: {
    min: number;
    max: number;
  };
  status?: string;
  availabilityStatus?: string;
  verified?: boolean;
}

export class OrganizerService {
  /**
   * 연예인/오거나이저 목록 조회
   */
  static async getOrganizers(filters: OrganizerFilters = {}) {
    const {
      category,
      verified,
      search,
      region,
      minRating,
      sortBy = "latest",
      page = 1,
      limit = 20,
    } = filters;

    // WHERE 조건 구성 (entertainer_profiles 테이블에는 deleted_at 컬럼이 없음)
    const where: WhereCondition = {
      ...(category && { category }),
      ...(verified !== undefined && { verified }),
      ...(region && region !== '전국' && { 
        performance_regions: { path: [], op: '@>', value: [region] }
      }),
      ...(minRating && { average_rating: { gte: minRating } }),
      ...(search && {
        OR: [
          { stage_name: { ilike: `%${search}%` } },
          { bio: { ilike: `%${search}%` } },
          { real_name: { ilike: `%${search}%` } },
        ],
      }),
    };

    // 정렬 조건 구성
    const orderBy = this.getOrderBy(sortBy);

    try {
      // 전체 개수 조회
      const total = await database.entertainerProfile.count({ where });

      // 연예인 목록 조회
      const organizers = await database.entertainerProfile.findMany({
        where,
        orderBy,
        limit,
        offset: (page - 1) * limit,
        select: this.getOrganizerSelectFields(),
      });

      // 포맷팅
      const formattedOrganizers = organizers.map((organizer) =>
        this.formatOrganizerResponse(organizer),
      );

      return {
        organizers: formattedOrganizers,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error('OrganizerService.getOrganizers error:', error);
      throw error;
    }
  }

  /**
   * 연예인/오거나이저 상세 조회
   */
  static async getOrganizerById(id: string) {
    try {
      const organizer = await database.entertainerProfile.findUnique({
        where: { id },
        select: [
          ...this.getOrganizerSelectFields(),
          "real_name",
          "debut_year", 
          "career_highlights",
          "awards",
          "representative_works",
          "price_range_min",
          "price_range_max",
          "available_dates",
          "status",
          "availability_status",
        ],
      });

      if (!organizer) {
        return null;
      }

      // 사용자 정보 조회
      const user = await database.user.findUnique({
        where: { id: organizer.user_id },
        select: ["id", "name", "email", "created_at"],
      });

      // 연예인 통계 조회
      const stats = await this.getOrganizerStats(id);

      return {
        ...this.formatOrganizerResponse(organizer),
        user,
        stats,
      };
    } catch (error) {
      console.error('OrganizerService.getOrganizerById error:', error);
      throw error;
    }
  }

  /**
   * 연예인/오거나이저 프로필 생성/업데이트
   */
  static async upsertOrganizerProfile(userId: string, data: Partial<OrganizerData>) {
    try {
      // 기존 프로필 확인
      const existing = await database.entertainerProfile.findFirst({
        where: { user_id: userId },
        select: ["id"],
      });

      const profileData = {
        user_id: userId,
        stage_name: data.stageName,
        real_name: data.realName,
        category: data.category,
        bio: data.bio,
        profile_image_url: data.profileImageUrl,
        youtube_url: data.youtubeUrl,
        instagram_url: data.instagramUrl,
        tiktok_url: data.tiktokUrl,
        other_urls: data.otherUrls ? JSON.stringify(data.otherUrls) : null,
        performance_regions: data.performanceRegions ? JSON.stringify(data.performanceRegions) : null,
        price_range_min: data.priceRange?.min,
        price_range_max: data.priceRange?.max,
        available_dates: data.availableDates ? JSON.stringify(data.availableDates) : null,
        status: data.status || 'active',
        availability_status: data.availabilityStatus || 'available',
        verified: data.verified || false,
      };

      let organizer;
      if (existing) {
        // 업데이트
        organizer = await database.entertainerProfile.update({
          where: { id: existing.id },
          data: profileData,
          select: this.getOrganizerSelectFields(),
        });
      } else {
        // 생성
        organizer = await database.entertainerProfile.create({
          data: profileData,
          select: this.getOrganizerSelectFields(),
        });
      }

      return this.formatOrganizerResponse(organizer);
    } catch (error) {
      console.error('OrganizerService.upsertOrganizerProfile error:', error);
      throw error;
    }
  }

  /**
   * 연예인/오거나이저 삭제
   */
  static async deleteOrganizer(id: string, userId: string) {
    try {
      // 권한 확인
      const existing = await database.entertainerProfile.findUnique({
        where: { id },
        select: ["user_id"],
      });

      if (!existing || existing.user_id !== userId) {
        throw new Error('권한이 없습니다.');
      }

      // entertainer_profiles에는 deleted_at이 없으므로 status를 inactive로 변경
      await database.entertainerProfile.update({
        where: { id },
        data: { status: 'inactive' },
      });

      return { success: true };
    } catch (error) {
      console.error('OrganizerService.deleteOrganizer error:', error);
      throw error;
    }
  }

  /**
   * 연예인/오거나이저 통계 조회
   */
  static async getOrganizerStats(organizerId?: string) {
    try {
      const baseWhere = {
        deleted_at: null,
        ...(organizerId && { organizer_id: organizerId }),
      };

      const stats = await Promise.all([
        database.eventApplication.count({ where: { ...baseWhere, status: 'PENDING' } }),
        database.eventApplication.count({ where: { ...baseWhere, status: 'ACCEPTED' } }),
        database.eventApplication.count({ where: { ...baseWhere, status: 'COMPLETED' } }),
        database.eventApplication.count({ where: baseWhere }),
      ]);

      return {
        pendingApplications: stats[0],
        acceptedApplications: stats[1], 
        completedApplications: stats[2],
        totalApplications: stats[3],
      };
    } catch (error) {
      console.error('OrganizerService.getOrganizerStats error:', error);
      throw error;
    }
  }

  /**
   * 연예인 인증 상태 업데이트
   */
  static async updateVerificationStatus(id: string, verified: boolean, adminId: string) {
    try {
      const organizer = await database.entertainerProfile.update({
        where: { id },
        data: { 
          verified,
          verification_type: verified ? 'admin_verified' : null,
          // 인증 정보는 other_urls JSONB 필드에 저장
          other_urls: verified ? { 
            verified_by: adminId, 
            verified_at: new Date().toISOString() 
          } : null,
        },
        select: this.getOrganizerSelectFields(),
      });

      return this.formatOrganizerResponse(organizer);
    } catch (error) {
      console.error('OrganizerService.updateVerificationStatus error:', error);
      throw error;
    }
  }

  /**
   * 카테고리별 연예인 통계
   */
  static async getCategoryStats() {
    try {
      const stats = await database.entertainerProfile.groupBy({
        by: ['category'],
        where: { verified: true, deleted_at: null },
        _count: { id: true },
      });

      return stats.map(stat => ({
        category: stat.category,
        categoryLabel: serviceConfig.categories[stat.category]?.label || stat.category,
        count: stat._count.id,
      }));
    } catch (error) {
      console.error('OrganizerService.getCategoryStats error:', error);
      throw error;
    }
  }

  /**
   * SELECT 필드 정의
   */
  private static getOrganizerSelectFields(): string[] {
    return [
      "id",
      "user_id",
      "stage_name",
      "category",
      "bio",
      "profile_image_url",
      "cover_image_url",
      "youtube_url",
      "instagram_url",
      "tiktok_url",
      "performance_regions",
      "verified",
      "verification_type",
      "trust_score",
      "average_rating",
      "rating_count",
      "created_at",
      "updated_at",
    ];
  }

  /**
   * 정렬 조건 구성
   */
  private static getOrderBy(sortBy: string) {
    switch (sortBy) {
      case "rating":
        return { average_rating: "desc" };
      case "verified":
        return { verified: "desc", created_at: "desc" };
      case "popular":
        return { rating_count: "desc" };
      case "latest":
      default:
        return { created_at: "desc" };
    }
  }

  /**
   * 응답 데이터 포맷팅
   */
  private static formatOrganizerResponse(organizer: any) {
    return {
      id: organizer.id,
      userId: organizer.user_id,
      stageName: organizer.stage_name,
      realName: organizer.real_name,
      category: organizer.category,
      categoryLabel: serviceConfig.categories[organizer.category]?.label || organizer.category,
      bio: organizer.bio,
      profileImageUrl: organizer.profile_image_url,
      coverImageUrl: organizer.cover_image_url,
      youtubeUrl: organizer.youtube_url,
      instagramUrl: organizer.instagram_url,
      tiktokUrl: organizer.tiktok_url,
      otherUrls: organizer.other_urls,
      performanceRegions: organizer.performance_regions,
      priceRangeMin: organizer.price_range_min,
      priceRangeMax: organizer.price_range_max,
      availableDates: organizer.available_dates,
      status: organizer.status,
      availabilityStatus: organizer.availability_status,
      verified: organizer.verified,
      verificationType: organizer.verification_type,
      trustScore: organizer.trust_score,
      totalApplications: organizer.total_applications,
      successfulMatches: organizer.successful_matches,
      averageRating: organizer.average_rating,
      ratingCount: organizer.rating_count,
      createdAt: organizer.created_at,
      updatedAt: organizer.updated_at,
    };
  }
}