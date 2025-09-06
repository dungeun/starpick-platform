import { database } from "@/lib/db/index-new";
import { WhereCondition } from "@/lib/db/query-builder";
import { serviceConfig } from "@/config/service.config";

export interface EventRequestFilters {
  agencyId?: string;
  categorySlug?: string;
  status?: string;
  eventType?: string;
  location?: string;
  search?: string;
  minBudget?: number;
  maxBudget?: number;
  sortBy?: "latest" | "popular" | "deadline" | "budget";
  page?: number;
  limit?: number;
}

export interface EventRequestData {
  id?: string;
  agencyId: string;
  title: string;
  description: string;
  eventType: string;
  category: string;
  eventDate: Date;
  eventDuration?: number;
  location: string;
  venue?: string;
  budget?: number;
  budgetType?: string;
  minBudget?: number;
  maxBudget?: number;
  requirements?: string;
  experienceRequired?: string;
  performerCount?: number;
  specialRequirements?: string;
  eventImageUrl?: string;
  thumbnailImageUrl?: string;
  detailImages?: any;
  maxApplications?: number;
}

export class EventRequestService {
  /**
   * 통합 행사의뢰서 조회 (모든 API에서 재사용)
   */
  static async getEventRequests(filters: EventRequestFilters = {}) {
    const {
      agencyId,
      categorySlug,
      status = "ACTIVE",
      eventType,
      location,
      search,
      minBudget,
      maxBudget,
      sortBy = "latest",
      page = 1,
      limit = 20,
    } = filters;

    // WHERE 조건 구성
    const where: WhereCondition = {
      status: status,
      deleted_at: null,
      ...(agencyId && { agency_id: agencyId }),
      ...(eventType && { event_type: eventType }),
      ...(location && location !== '전국' && { location }),
      ...(categorySlug && { category: categorySlug }),
      ...(search && {
        OR: [
          { title: { ilike: `%${search}%` } },
          { description: { ilike: `%${search}%` } },
        ],
      }),
      ...(minBudget && { budget: { gte: minBudget } }),
      ...(maxBudget && { budget: { lte: maxBudget } }),
    };

    // 정렬 조건 구성
    const orderBy = this.getOrderBy(sortBy);

    try {
      // 전체 개수 조회
      const total = await database.eventRequest.count({ where });

      // 행사의뢰서 목록 조회
      const eventRequests = await database.eventRequest.findMany({
        where,
        orderBy,
        limit,
        offset: (page - 1) * limit,
        select: this.getEventRequestSelectFields(),
      });

      // 포맷팅
      const formattedEventRequests = eventRequests.map((request) =>
        this.formatEventRequestResponse(request),
      );

      return {
        eventRequests: formattedEventRequests,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error('EventRequestService.getEventRequests error:', error);
      throw error;
    }
  }

  /**
   * 행사의뢰서 상세 조회
   */
  static async getEventRequestById(id: string, userId?: string) {
    try {
      const eventRequest = await database.eventRequest.findUnique({
        where: { id },
        select: [
          ...this.getEventRequestSelectFields(),
          "requirements",
          "special_requirements",
          "experience_required", 
          "performer_count",
          "venue",
          "event_duration",
        ],
      });

      if (!eventRequest) {
        return null;
      }

      // 조회수 증가 (본인 제외)
      if (userId && eventRequest.agency_id !== userId) {
        await this.incrementViewCount(id);
      }

      // 신청서 수 조회
      const applicationCount = await database.eventApplication.count({
        where: { event_request_id: id, deleted_at: null },
      });

      // 기획사 정보 조회
      const agency = await database.user.findUnique({
        where: { id: eventRequest.agency_id },
        select: ["id", "name", "email"],
      });

      const agencyProfile = agency ? await database.agencyProfile.findUnique({
        where: { user_id: agency.id },
        select: ["company_name", "logo_url", "verified", "average_rating"],
      }) : null;

      return {
        ...this.formatEventRequestResponse(eventRequest),
        applicationCount,
        agency: {
          ...agency,
          profile: agencyProfile,
        },
      };
    } catch (error) {
      console.error('EventRequestService.getEventRequestById error:', error);
      throw error;
    }
  }

  /**
   * 행사의뢰서 생성
   */
  static async createEventRequest(data: EventRequestData, agencyId: string) {
    try {
      const eventRequest = await database.eventRequest.create({
        data: {
          agency_id: agencyId,
          title: data.title,
          description: data.description,
          event_type: data.eventType,
          category: data.category,
          event_date: data.eventDate,
          event_duration: data.eventDuration,
          location: data.location,
          venue: data.venue,
          budget: data.budget,
          budget_type: data.budgetType || 'NEGOTIABLE',
          min_budget: data.minBudget,
          max_budget: data.maxBudget,
          requirements: data.requirements,
          experience_required: data.experienceRequired || '무관',
          performer_count: data.performerCount || 1,
          special_requirements: data.specialRequirements,
          event_image_url: data.eventImageUrl,
          thumbnail_image_url: data.thumbnailImageUrl,
          detail_images: data.detailImages,
          max_applications: data.maxApplications || 10,
          status: 'ACTIVE',
        },
        select: this.getEventRequestSelectFields(),
      });

      return this.formatEventRequestResponse(eventRequest);
    } catch (error) {
      console.error('EventRequestService.createEventRequest error:', error);
      throw error;
    }
  }

  /**
   * 행사의뢰서 업데이트
   */
  static async updateEventRequest(id: string, data: Partial<EventRequestData>, agencyId: string) {
    try {
      // 권한 확인
      const existing = await database.eventRequest.findUnique({
        where: { id },
        select: ["agency_id"],
      });

      if (!existing || existing.agency_id !== agencyId) {
        throw new Error('권한이 없습니다.');
      }

      const updateData: any = {};
      if (data.title) updateData.title = data.title;
      if (data.description) updateData.description = data.description;
      if (data.eventType) updateData.event_type = data.eventType;
      if (data.category) updateData.category = data.category;
      if (data.eventDate) updateData.event_date = data.eventDate;
      if (data.eventDuration !== undefined) updateData.event_duration = data.eventDuration;
      if (data.location) updateData.location = data.location;
      if (data.venue !== undefined) updateData.venue = data.venue;
      if (data.budget !== undefined) updateData.budget = data.budget;
      if (data.budgetType) updateData.budget_type = data.budgetType;
      if (data.requirements !== undefined) updateData.requirements = data.requirements;

      const eventRequest = await database.eventRequest.update({
        where: { id },
        data: updateData,
        select: this.getEventRequestSelectFields(),
      });

      return this.formatEventRequestResponse(eventRequest);
    } catch (error) {
      console.error('EventRequestService.updateEventRequest error:', error);
      throw error;
    }
  }

  /**
   * 행사의뢰서 삭제
   */
  static async deleteEventRequest(id: string, agencyId: string) {
    try {
      // 권한 확인
      const existing = await database.eventRequest.findUnique({
        where: { id },
        select: ["agency_id"],
      });

      if (!existing || existing.agency_id !== agencyId) {
        throw new Error('권한이 없습니다.');
      }

      await database.eventRequest.update({
        where: { id },
        data: { deleted_at: new Date() },
      });

      return { success: true };
    } catch (error) {
      console.error('EventRequestService.deleteEventRequest error:', error);
      throw error;
    }
  }

  /**
   * 조회수 증가
   */
  private static async incrementViewCount(id: string) {
    try {
      await database.eventRequest.update({
        where: { id },
        data: { view_count: { increment: 1 } },
      });
    } catch (error) {
      console.error('EventRequestService.incrementViewCount error:', error);
      // 조회수 증가 실패는 에러로 처리하지 않음
    }
  }

  /**
   * SELECT 필드 정의
   */
  private static getEventRequestSelectFields(): string[] {
    return [
      "id",
      "agency_id",
      "title", 
      "description",
      "event_type",
      "category",
      "event_date",
      "location",
      "budget",
      "budget_type",
      "thumbnail_image_url",
      "event_image_url",
      "status",
      "max_applications",
      "view_count",
      "created_at",
      "updated_at",
    ];
  }

  /**
   * 정렬 조건 구성
   */
  private static getOrderBy(sortBy: string) {
    switch (sortBy) {
      case "budget":
        return { budget: "desc" };
      case "deadline":
        return { event_date: "asc" };
      case "popular":
        return { view_count: "desc" };
      case "latest":
      default:
        return { created_at: "desc" };
    }
  }

  /**
   * 응답 데이터 포맷팅
   */
  private static formatEventRequestResponse(request: any) {
    return {
      id: request.id,
      agencyId: request.agency_id,
      title: request.title,
      description: request.description,
      eventType: request.event_type,
      eventTypeLabel: serviceConfig.eventTypes[request.event_type]?.label || request.event_type,
      category: request.category,
      categoryLabel: serviceConfig.categories[request.category]?.label || request.category,
      eventDate: request.event_date,
      eventDuration: request.event_duration,
      location: request.location,
      venue: request.venue,
      budget: request.budget,
      budgetType: request.budget_type,
      minBudget: request.min_budget,
      maxBudget: request.max_budget,
      requirements: request.requirements,
      experienceRequired: request.experience_required,
      performerCount: request.performer_count,
      specialRequirements: request.special_requirements,
      eventImageUrl: request.event_image_url,
      thumbnailImageUrl: request.thumbnail_image_url,
      detailImages: request.detail_images,
      status: request.status,
      statusLabel: serviceConfig.status.eventRequest[request.status]?.label || request.status,
      maxApplications: request.max_applications,
      viewCount: request.view_count,
      matchedOrganizerId: request.matched_organizer_id,
      matchedAt: request.matched_at,
      contactSharedAt: request.contact_shared_at,
      agencyRating: request.agency_rating,
      organizerRating: request.organizer_rating,
      createdAt: request.created_at,
      updatedAt: request.updated_at,
    };
  }

  /**
   * 통계 조회
   */
  static async getEventRequestStats(agencyId?: string) {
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
        active: stats[0],
        matched: stats[1], 
        completed: stats[2],
        total: stats[3],
      };
    } catch (error) {
      console.error('EventRequestService.getEventRequestStats error:', error);
      throw error;
    }
  }

  /**
   * 카테고리별 통계
   */
  static async getCategoryStats() {
    try {
      const stats = await database.eventRequest.groupBy({
        by: ['category'],
        where: { status: 'ACTIVE', deleted_at: null },
        _count: { id: true },
      });

      return stats.map(stat => ({
        category: stat.category,
        categoryLabel: serviceConfig.categories[stat.category]?.label || stat.category,
        count: stat._count.id,
      }));
    } catch (error) {
      console.error('EventRequestService.getCategoryStats error:', error);
      throw error;
    }
  }
}