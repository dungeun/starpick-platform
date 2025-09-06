import { database } from "@/lib/db/index-new";
import { WhereCondition } from "@/lib/db/query-builder";
import { serviceConfig } from "@/config/service.config";

export interface AgencyFilters {
  verified?: boolean;
  search?: string;
  region?: string;
  category?: string;
  sortBy?: "latest" | "rating" | "verified";
  page?: number;
  limit?: number;
}

export interface AgencyData {
  id?: string;
  userId: string;
  companyName: string;
  businessNumber?: string;
  representative?: string;
  phone?: string;
  officeAddress?: string;
  description?: string;
  logoUrl?: string;
  website?: string;
  specialties?: string[];
  verified?: boolean;
}

export class AgencyService {
  /**
   * 기획사 목록 조회
   */
  static async getAgencies(filters: AgencyFilters = {}) {
    const {
      verified,
      search,
      region,
      category,
      sortBy = "latest",
      page = 1,
      limit = 20,
    } = filters;

    // WHERE 조건 구성 (agency_profiles 테이블에는 deleted_at 컬럼이 없음)
    const where: WhereCondition = {
      ...(verified !== undefined && { verified }),
      ...(region && region !== '전국' && { office_address: { ilike: `%${region}%` } }),
      ...(search && {
        OR: [
          { company_name: { ilike: `%${search}%` } },
          { description: { ilike: `%${search}%` } },
        ],
      }),
    };

    // 정렬 조건 구성
    const orderBy = this.getOrderBy(sortBy);

    try {
      // 전체 개수 조회
      const total = await database.agencyProfile.count({ where });

      // 기획사 목록 조회
      const agencies = await database.agencyProfile.findMany({
        where,
        orderBy,
        limit,
        offset: (page - 1) * limit,
        select: this.getAgencySelectFields(),
      });

      // 포맷팅
      const formattedAgencies = agencies.map((agency) =>
        this.formatAgencyResponse(agency),
      );

      return {
        agencies: formattedAgencies,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error('AgencyService.getAgencies error:', error);
      throw error;
    }
  }

  /**
   * 기획사 상세 조회
   */
  static async getAgencyById(id: string) {
    try {
      const agency = await database.agencyProfile.findUnique({
        where: { id },
        select: [
          ...this.getAgencySelectFields(),
          "business_number",
          "representative",
          "phone",
          "website",
          "specialties",
        ],
      });

      if (!agency) {
        return null;
      }

      // 사용자 정보 조회
      const user = await database.user.findUnique({
        where: { id: agency.user_id },
        select: ["id", "name", "email", "created_at"],
      });

      // 기획사 통계 조회
      const stats = await this.getAgencyStats(id);

      return {
        ...this.formatAgencyResponse(agency),
        user,
        stats,
      };
    } catch (error) {
      console.error('AgencyService.getAgencyById error:', error);
      throw error;
    }
  }

  /**
   * 기획사 프로필 생성/업데이트
   */
  static async upsertAgencyProfile(userId: string, data: Partial<AgencyData>) {
    try {
      // 기존 프로필 확인
      const existing = await database.agencyProfile.findFirst({
        where: { user_id: userId },
        select: ["id"],
      });

      const profileData = {
        user_id: userId,
        company_name: data.companyName,
        business_number: data.businessNumber,
        representative: data.representative,
        phone: data.phone,
        office_address: data.officeAddress,
        description: data.description,
        logo_url: data.logoUrl,
        website: data.website,
        specialties: data.specialties,
        verified: data.verified || false,
      };

      let agency;
      if (existing) {
        // 업데이트
        agency = await database.agencyProfile.update({
          where: { id: existing.id },
          data: profileData,
          select: this.getAgencySelectFields(),
        });
      } else {
        // 생성
        agency = await database.agencyProfile.create({
          data: profileData,
          select: this.getAgencySelectFields(),
        });
      }

      return this.formatAgencyResponse(agency);
    } catch (error) {
      console.error('AgencyService.upsertAgencyProfile error:', error);
      throw error;
    }
  }

  /**
   * 기획사 삭제 (실제로는 비활성화)
   */
  static async deleteAgency(id: string, userId: string) {
    try {
      // 권한 확인
      const existing = await database.agencyProfile.findUnique({
        where: { id },
        select: ["user_id"],
      });

      if (!existing || existing.user_id !== userId) {
        throw new Error('권한이 없습니다.');
      }

      // agency_profiles에는 deleted_at이 없으므로 실제로는 삭제하지 않음
      // 향후 status 필드 추가 시 inactive로 변경 예정
      await database.agencyProfile.delete({
        where: { id },
      });

      return { success: true };
    } catch (error) {
      console.error('AgencyService.deleteAgency error:', error);
      throw error;
    }
  }

  /**
   * 기획사 통계 조회
   */
  static async getAgencyStats(agencyId?: string) {
    try {
      const baseWhere = {
        deleted_at: null,
        ...(agencyId && { agency_id: agencyId }),
      };

      const stats = await Promise.all([
        database.eventRequest.count({ where: { ...baseWhere, status: 'ACTIVE' } }),
        database.eventRequest.count({ where: { ...baseWhere, status: 'MATCHED' } }),
        database.eventRequest.count({ where: { ...baseWhere, status: 'COMPLETED' } }),
        database.eventRequest.count({ where: baseWhere }),
      ]);

      return {
        activeRequests: stats[0],
        matchedRequests: stats[1],
        completedRequests: stats[2],
        totalRequests: stats[3],
      };
    } catch (error) {
      console.error('AgencyService.getAgencyStats error:', error);
      throw error;
    }
  }

  /**
   * 기획사 인증 상태 업데이트
   */
  static async updateVerificationStatus(id: string, verified: boolean, adminId: string) {
    try {
      const agency = await database.agencyProfile.update({
        where: { id },
        data: { 
          verified,
          // 인증 관련 메타데이터는 verification_documents에 저장
          verification_documents: verified ? { verified_by: adminId, verified_at: new Date() } : null,
        },
        select: this.getAgencySelectFields(),
      });

      return this.formatAgencyResponse(agency);
    } catch (error) {
      console.error('AgencyService.updateVerificationStatus error:', error);
      throw error;
    }
  }

  /**
   * SELECT 필드 정의
   */
  private static getAgencySelectFields(): string[] {
    return [
      "id",
      "user_id",
      "company_name",
      "office_address",
      "description",
      "logo_url",
      "verified",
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
      case "latest":
      default:
        return { created_at: "desc" };
    }
  }

  /**
   * 응답 데이터 포맷팅
   */
  private static formatAgencyResponse(agency: any) {
    // verification_documents에서 인증 관련 정보 추출
    const verificationInfo = agency.verification_documents || {};
    
    return {
      id: agency.id,
      userId: agency.user_id,
      companyName: agency.company_name,
      businessNumber: agency.business_number,
      representative: agency.representative,
      phone: agency.phone,
      officeAddress: agency.office_address,
      description: agency.description,
      logoUrl: agency.logo_url,
      website: agency.website,
      specialties: agency.specialties,
      verified: agency.verified,
      verifiedAt: verificationInfo.verified_at,
      verifiedBy: verificationInfo.verified_by,
      averageRating: Number(agency.average_rating) || 0,
      totalRatings: agency.rating_count,
      trustScore: agency.trust_score,
      totalEvents: agency.total_events,
      completedEvents: agency.completed_events,
      createdAt: agency.created_at,
      updatedAt: agency.updated_at,
    };
  }

  /**
   * 기획사별 이벤트 요청 통계
   */
  static async getEventRequestStatsByAgency(agencyId: string) {
    try {
      const stats = await database.helper.getAggregates("event_requests", {
        where: { agency_id: agencyId, deleted_at: null },
        groupBy: ["status"],
        aggregates: {
          count: ["id"],
        },
      });

      return stats.reduce((acc, stat) => {
        acc[stat.status.toLowerCase()] = parseInt(stat.count_id);
        return acc;
      }, {} as Record<string, number>);
    } catch (error) {
      console.error('AgencyService.getEventRequestStatsByAgency error:', error);
      throw error;
    }
  }
}