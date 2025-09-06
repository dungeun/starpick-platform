import { database } from "@/lib/db/index-new";
import { WhereCondition } from "@/lib/db/query-builder";
import { serviceConfig } from "@/config/service.config";

export interface MatchingFilters {
  agencyId?: string;
  organizerId?: string;
  eventRequestId?: string;
  status?: string;
  sortBy?: "latest" | "rating" | "deadline";
  page?: number;
  limit?: number;
}

export interface EventApplicationData {
  eventRequestId: string;
  organizerId: string;
  message?: string;
  proposedFee?: number;
  availableDate?: Date;
  specialNotes?: string;
}

export interface MatchData {
  eventRequestId: string;
  agencyId: string;
  organizerId: string;
  applicationId: string;
  agreedFee?: number;
  eventDate: Date;
  notes?: string;
}

export class MatchingService {
  /**
   * 이벤트 지원하기 (연예인 → 기획사 이벤트 요청)
   */
  static async applyToEventRequest(applicationData: EventApplicationData) {
    try {
      // 이벤트 요청 확인
      const eventRequest = await database.eventRequest.findUnique({
        where: { id: applicationData.eventRequestId },
        select: ["id", "status", "agency_id", "max_applications", "event_date"],
      });

      if (!eventRequest) {
        throw new Error('이벤트 요청을 찾을 수 없습니다.');
      }

      if (eventRequest.status !== 'ACTIVE') {
        throw new Error('지원할 수 없는 이벤트 요청입니다.');
      }

      // 마감일 확인 (이벤트 날짜 3일 전까지만 지원 가능)
      const applicationDeadline = new Date(eventRequest.event_date);
      applicationDeadline.setDate(applicationDeadline.getDate() - 3);
      
      if (new Date() > applicationDeadline) {
        throw new Error('지원 기간이 종료되었습니다.');
      }

      // 중복 지원 확인
      const existingApplication = await database.eventApplication.findFirst({
        where: {
          event_request_id: applicationData.eventRequestId,
          organizer_id: applicationData.organizerId,
          deleted_at: null,
        },
      });

      if (existingApplication) {
        throw new Error('이미 지원한 이벤트입니다.');
      }

      // 최대 지원자 수 확인
      const currentApplicationCount = await database.eventApplication.count({
        where: {
          event_request_id: applicationData.eventRequestId,
          deleted_at: null,
        },
      });

      if (eventRequest.max_applications && currentApplicationCount >= eventRequest.max_applications) {
        throw new Error('최대 지원자 수를 초과했습니다.');
      }

      // 지원서 생성
      const application = await database.eventApplication.create({
        data: {
          event_request_id: applicationData.eventRequestId,
          organizer_id: applicationData.organizerId,
          agency_id: eventRequest.agency_id,
          message: applicationData.message,
          proposed_fee: applicationData.proposedFee,
          available_date: applicationData.availableDate,
          special_notes: applicationData.specialNotes,
          status: 'PENDING',
        },
        select: ["id", "status", "created_at"],
      });

      return {
        ...application,
        message: '이벤트에 성공적으로 지원했습니다.',
      };
    } catch (error) {
      console.error('MatchingService.applyToEventRequest error:', error);
      throw error;
    }
  }

  /**
   * 지원서 승인/거절 (기획사 → 연예인)
   */
  static async updateApplicationStatus(
    applicationId: string,
    status: 'ACCEPTED' | 'REJECTED',
    agencyId: string,
    notes?: string
  ) {
    try {
      // 지원서 확인 및 권한 체크
      const application = await database.eventApplication.findUnique({
        where: { id: applicationId },
        select: ["id", "agency_id", "status", "event_request_id", "organizer_id"],
      });

      if (!application) {
        throw new Error('지원서를 찾을 수 없습니다.');
      }

      if (application.agency_id !== agencyId) {
        throw new Error('권한이 없습니다.');
      }

      if (application.status !== 'PENDING') {
        throw new Error('이미 처리된 지원서입니다.');
      }

      // 상태 업데이트
      const updatedApplication = await database.eventApplication.update({
        where: { id: applicationId },
        data: {
          status,
          reviewed_at: new Date(),
          review_notes: notes,
        },
        select: ["id", "status", "reviewed_at"],
      });

      // 승인된 경우 매칭 생성
      if (status === 'ACCEPTED') {
        await this.createMatch({
          eventRequestId: application.event_request_id,
          agencyId: application.agency_id,
          organizerId: application.organizer_id,
          applicationId: applicationId,
          eventDate: new Date(), // 실제 구현시 이벤트 요청에서 가져와야 함
        });
      }

      return {
        ...updatedApplication,
        message: status === 'ACCEPTED' ? '지원서가 승인되었습니다.' : '지원서가 거절되었습니다.',
      };
    } catch (error) {
      console.error('MatchingService.updateApplicationStatus error:', error);
      throw error;
    }
  }

  /**
   * 매칭 생성 (지원서 승인 시 자동 호출)
   */
  private static async createMatch(matchData: MatchData) {
    try {
      const match = await database.match.create({
        data: {
          event_request_id: matchData.eventRequestId,
          agency_id: matchData.agencyId,
          organizer_id: matchData.organizerId,
          application_id: matchData.applicationId,
          final_price: matchData.agreedFee,
          notes: matchData.notes,
          status: 'MATCHED',
          matched_at: new Date(),
        },
        select: ["id", "status", "matched_at"],
      });

      // 이벤트 요청 상태를 MATCHED로 업데이트
      await database.eventRequest.update({
        where: { id: matchData.eventRequestId },
        data: { status: 'MATCHED', matched_at: new Date() },
      });

      return match;
    } catch (error) {
      console.error('MatchingService.createMatch error:', error);
      throw error;
    }
  }

  /**
   * 연락처 공유 (매칭 성사 후 양쪽 연락처 공개)
   */
  static async shareContactInfo(matchId: string, requesterId: string) {
    try {
      const match = await database.match.findUnique({
        where: { id: matchId },
        select: ["id", "agency_id", "organizer_id", "status", "contact_exchanged_at"],
      });

      if (!match) {
        throw new Error('매칭을 찾을 수 없습니다.');
      }

      if (match.status !== 'MATCHED') {
        throw new Error('연락처 공유가 불가능한 상태입니다.');
      }

      if (match.agency_id !== requesterId && match.organizer_id !== requesterId) {
        throw new Error('권한이 없습니다.');
      }

      if (match.contact_exchanged_at) {
        throw new Error('이미 연락처가 공유되었습니다.');
      }

      // 연락처 공유 처리
      await database.match.update({
        where: { id: matchId },
        data: {
          contact_exchanged_at: new Date(),
          status: 'CONTACT_SHARED',
        },
      });

      return {
        success: true,
        message: '연락처가 공유되었습니다.',
      };
    } catch (error) {
      console.error('MatchingService.shareContactInfo error:', error);
      throw error;
    }
  }

  /**
   * 매칭 완료 처리 (이벤트 완료 후)
   */
  static async completeMatch(matchId: string, completedBy: string) {
    try {
      const match = await database.match.findUnique({
        where: { id: matchId },
        select: ["id", "agency_id", "organizer_id", "status"],
      });

      if (!match) {
        throw new Error('매칭을 찾을 수 없습니다.');
      }

      if (match.agency_id !== completedBy && match.organizer_id !== completedBy) {
        throw new Error('권한이 없습니다.');
      }

      if (match.status !== 'CONTACT_SHARED') {
        throw new Error('완료 처리가 불가능한 상태입니다.');
      }

      await database.match.update({
        where: { id: matchId },
        data: {
          status: 'COMPLETED',
          completed_at: new Date(),
          completed_by: completedBy,
        },
      });

      // 이벤트 요청 상태도 업데이트
      await database.eventRequest.update({
        where: { id: match.id },
        data: { status: 'COMPLETED' },
      });

      return {
        success: true,
        message: '매칭이 완료 처리되었습니다.',
      };
    } catch (error) {
      console.error('MatchingService.completeMatch error:', error);
      throw error;
    }
  }

  /**
   * 평가하기 (매칭 완료 후 양쪽이 서로 평가)
   */
  static async submitRating(
    matchId: string,
    ratedById: string,
    ratedUserId: string,
    rating: number,
    comment?: string
  ) {
    try {
      if (rating < 1 || rating > 5) {
        throw new Error('평점은 1~5점 사이여야 합니다.');
      }

      // 매칭 확인
      const match = await database.match.findUnique({
        where: { id: matchId },
        select: ["id", "agency_id", "organizer_id", "status"],
      });

      if (!match) {
        throw new Error('매칭을 찾을 수 없습니다.');
      }

      if (match.status !== 'COMPLETED') {
        throw new Error('완료된 매칭만 평가할 수 있습니다.');
      }

      // 권한 확인 (평가자는 해당 매칭의 당사자여야 함)
      if (match.agency_id !== ratedById && match.organizer_id !== ratedById) {
        throw new Error('권한이 없습니다.');
      }

      // 중복 평가 확인
      const existingRating = await database.rating.findFirst({
        where: {
          match_id: matchId,
          rated_by: ratedById,
          rated_user: ratedUserId,
        },
      });

      if (existingRating) {
        throw new Error('이미 평가를 완료했습니다.');
      }

      // 평가 생성
      const newRating = await database.rating.create({
        data: {
          match_id: matchId,
          rated_by: ratedById,
          rated_user: ratedUserId,
          rating,
          comment,
        },
        select: ["id", "rating", "comment", "created_at"],
      });

      // 사용자의 평균 평점 업데이트
      await this.updateUserAverageRating(ratedUserId);

      return {
        ...newRating,
        message: '평가가 성공적으로 등록되었습니다.',
      };
    } catch (error) {
      console.error('MatchingService.submitRating error:', error);
      throw error;
    }
  }

  /**
   * 사용자 평균 평점 업데이트
   */
  private static async updateUserAverageRating(userId: string) {
    try {
      const ratings = await database.rating.findMany({
        where: { rated_user: userId },
        select: ["rating"],
      });

      if (ratings.length === 0) return;

      const averageRating = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
      const totalRatings = ratings.length;

      // 기획사 프로필 업데이트
      const agencyProfile = await database.agencyProfile.findFirst({
        where: { user_id: userId },
        select: ["id"],
      });

      if (agencyProfile) {
        await database.agencyProfile.update({
          where: { id: agencyProfile.id },
          data: {
            average_rating: averageRating,
            total_ratings: totalRatings,
          },
        });
      }

      // 연예인 프로필 업데이트
      const entertainerProfile = await database.entertainerProfile.findFirst({
        where: { user_id: userId },
        select: ["id"],
      });

      if (entertainerProfile) {
        await database.entertainerProfile.update({
          where: { id: entertainerProfile.id },
          data: {
            average_rating: averageRating,
            total_ratings: totalRatings,
          },
        });
      }
    } catch (error) {
      console.error('MatchingService.updateUserAverageRating error:', error);
    }
  }

  /**
   * 매칭 목록 조회
   */
  static async getMatches(filters: MatchingFilters = {}) {
    const {
      agencyId,
      organizerId,
      eventRequestId,
      status,
      sortBy = "latest",
      page = 1,
      limit = 20,
    } = filters;

    // WHERE 조건 구성
    const where: WhereCondition = {
      ...(agencyId && { agency_id: agencyId }),
      ...(organizerId && { organizer_id: organizerId }),
      ...(eventRequestId && { event_request_id: eventRequestId }),
      ...(status && { status }),
    };

    // 정렬 조건 구성
    const orderBy = this.getOrderBy(sortBy);

    try {
      // 전체 개수 조회
      const total = await database.match.count({ where });

      // 매칭 목록 조회
      const matches = await database.match.findMany({
        where,
        orderBy,
        limit,
        offset: (page - 1) * limit,
        select: [
          "id",
          "event_request_id",
          "agency_id",
          "organizer_id",
          "application_id",
          "final_price",
          "status",
          "matched_at",
          "contact_exchanged_at",
          "completed_at",
          "created_at",
        ],
      });

      return {
        matches,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error) {
      console.error('MatchingService.getMatches error:', error);
      throw error;
    }
  }

  /**
   * 정렬 조건 구성
   */
  private static getOrderBy(sortBy: string) {
    switch (sortBy) {
      case "deadline":
        return { matched_at: "asc" };
      case "rating":
        return { created_at: "desc" }; // 실제로는 평점 기준으로 정렬
      case "latest":
      default:
        return { created_at: "desc" };
    }
  }
}