/**
 * 통일된 캠페인 데이터 구조
 * 모든 페이지에서 일관된 데이터 구조 사용
 */

// 기본 캠페인 인터페이스 - 모든 페이지에서 공통 사용
export interface UnifiedCampaign {
  // 기본 정보
  id: string;
  title: string;
  description: string;

  // 브랜드 정보 (통일)
  brand: string;
  brandId: string;

  // 예산 정보 (통일)
  budget: number;
  budgetDisplay: string; // 표시용 문자열 (₩100,000)

  // 날짜 정보 (통일)
  startDate: string;
  endDate: string;
  applicationDeadline: string;
  daysLeft: number; // 남은 일수 (계산된 값)

  // 참여 정보 (통일)
  applicants: number;
  maxApplicants: number;
  applicantsDisplay: string; // "5/20명" 형태

  // 이미지 정보 (통일)
  imageUrl: string | null;
  thumbnailUrl: string | null;

  // 카테고리 및 플랫폼
  category: string;
  platforms: string[];

  // 요구사항
  requiredFollowers: number;

  // 상태 정보
  status: "DRAFT" | "ACTIVE" | "COMPLETED" | "CANCELLED";

  // 메타 정보
  viewCount: number;
  createdAt: string;
  updatedAt: string;

  // 추가 정보
  tags: string[];
  requirements?: string;
  location?: string;

  // 플래그
  isHot: boolean;
  isNew: boolean;
  isUrgent: boolean; // 마감임박

  // 랭킹 정보 (선택적)
  rank?: number;
}

// 다국어 캠페인 (HomePage용)
export interface MultilingualCampaign
  extends Omit<UnifiedCampaign, "title" | "description"> {
  title: {
    ko: string;
    en: string;
    jp: string;
  };
  description: {
    ko: string;
    en: string;
    jp: string;
  };
}

// 상세 캠페인 정보 (상세 페이지용)
export interface DetailedCampaign extends UnifiedCampaign {
  // 비즈니스 정보
  business: {
    id: string;
    name: string;
    companyName?: string;
    profileImage?: string;
  };

  // 통계 정보
  stats: {
    views: number;
    applications: number;
    completions: number;
  };

  // 확장 정보
  detailedRequirements: string;
  deliverables: string[];
  timeline: string;
  guidelines: string;
}

// API 응답용 원시 데이터 타입들
export interface RawCampaignFromDB {
  id: string;
  title: string;
  description: string;
  budget: number;
  startDate: string;
  endDate: string;
  applicationDeadline: string;
  maxApplicants: number;
  thumbnailImageUrl: string | null;
  category: string;
  platforms: string[];
  requiredFollowers: number;
  status: string;
  viewCount: number;
  createdAt: string;
  updatedAt: string;
  business: {
    id: string;
    name: string;
    businessProfile?: {
      companyName: string;
    } | null;
  };
  _count: {
    applications: number;
  };
  tags?: string[];
  requirements?: string;
  location?: string;
}

// 레거시 API 응답 (campaigns page)
export interface LegacyCampaignResponse {
  id: string;
  title: string;
  brand_name: string;
  description: string;
  budget: number;
  deadline: string;
  category: string;
  platforms: string[];
  required_followers: number;
  location: string;
  view_count: number;
  applicant_count: number;
  image_url: string;
  tags: string[];
  status: string;
  created_at: string;
  start_date: string;
  end_date: string;
  requirements: string;
  application_deadline: string;
}

// 데이터 변환 함수들
export class CampaignDataMapper {
  // DB 원시 데이터 → 통일된 구조
  static fromRawDB(raw: RawCampaignFromDB): UnifiedCampaign {
    const now = new Date();
    const endDate = new Date(raw.applicationDeadline || raw.endDate);
    const daysLeft = Math.max(
      0,
      Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
    );

    return {
      id: raw.id,
      title: raw.title,
      description: raw.description,
      brand:
        raw.business?.businessProfile?.companyName || raw.business?.name || "",
      brandId: raw.business?.id || "",
      budget: raw.budget,
      budgetDisplay: `₩${raw.budget.toLocaleString()}`,
      startDate: raw.startDate,
      endDate: raw.endDate,
      applicationDeadline: raw.applicationDeadline,
      daysLeft,
      applicants: raw._count?.applications || 0,
      maxApplicants: raw.maxApplicants,
      applicantsDisplay: `${raw._count?.applications || 0}/${raw.maxApplicants}명`,
      imageUrl: raw.thumbnailImageUrl,
      thumbnailUrl: raw.thumbnailImageUrl,
      category: raw.category,
      platforms: raw.platforms || [],
      requiredFollowers: raw.requiredFollowers,
      status: raw.status as unknown,
      viewCount: raw.viewCount,
      createdAt: raw.createdAt,
      updatedAt: raw.updatedAt,
      tags: raw.tags || [],
      requirements: raw.requirements,
      location: raw.location,
      isHot: raw.viewCount > 1000,
      isNew:
        new Date(raw.createdAt) >
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      isUrgent: daysLeft <= 3,
    };
  }

  // OptimizedCampaignList API 응답 → 통일된 구조
  static fromOptimizedAPI(data: {
    id: string;
    title: string;
    budget: number;
    endDate: string;
    thumbnailImageUrl: string | null;
    viewCount: number;
    maxApplicants: number;
    business: {
      name: string;
      businessProfile?: {
        companyName: string;
      } | null;
    };
    _count: {
      applications: number;
    };
    categories: Array<{
      category: {
        name: string;
        slug: string;
      };
      isPrimary: boolean;
    }>;
  }): UnifiedCampaign {
    const now = new Date();
    const endDate = new Date(data.endDate);
    const daysLeft = Math.max(
      0,
      Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
    );
    const primaryCategory =
      data.categories.find((cat) => cat.isPrimary)?.category.name ||
      data.categories[0]?.category.name ||
      "";

    return {
      id: data.id,
      title: data.title,
      description: "",
      brand:
        data.business?.businessProfile?.companyName ||
        data.business?.name ||
        "",
      brandId: "",
      budget: data.budget,
      budgetDisplay: `₩${data.budget.toLocaleString()}`,
      startDate: "",
      endDate: data.endDate,
      applicationDeadline: data.endDate,
      daysLeft,
      applicants: data._count.applications,
      maxApplicants: data.maxApplicants,
      applicantsDisplay: `${data._count.applications}/${data.maxApplicants}명`,
      imageUrl: data.thumbnailImageUrl,
      thumbnailUrl: data.thumbnailImageUrl,
      category: primaryCategory,
      platforms: [],
      requiredFollowers: 0,
      status: "ACTIVE" as const,
      viewCount: data.viewCount,
      createdAt: "",
      updatedAt: "",
      tags: [],
      isHot: data.viewCount > 1000,
      isNew: false,
      isUrgent: daysLeft <= 3,
    };
  }

  // API 응답 → 통일된 구조 (범용)
  static fromApiResponse(
    apiData: RawCampaignFromDB | LegacyCampaignResponse | UnifiedCampaign | any,
  ): UnifiedCampaign {
    // OptimizedCampaignList API 형태 확인
    if (
      "business" in apiData &&
      "_count" in apiData &&
      "categories" in apiData
    ) {
      return this.fromOptimizedAPI(apiData);
    }
    // API 응답 구조 감지
    else if ("brand_name" in apiData || "deadline" in apiData) {
      // 레거시 API 형태
      return this.fromLegacyAPI(apiData as LegacyCampaignResponse);
    } else if ("business" in apiData || "_count" in apiData) {
      // DB 원시 데이터 형태
      return this.fromRawDB(apiData as RawCampaignFromDB);
    } else {
      // 이미 통일된 구조라고 가정
      return apiData as UnifiedCampaign;
    }
  }

  // 레거시 API 응답 → 통일된 구조
  static fromLegacyAPI(legacy: LegacyCampaignResponse): UnifiedCampaign {
    const now = new Date();
    const endDate = new Date(legacy.application_deadline);
    const daysLeft = Math.max(
      0,
      Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
    );

    return {
      id: legacy.id,
      title: legacy.title,
      description: legacy.description,
      brand: legacy.brand_name,
      brandId: "", // legacy에서는 제공되지 않음
      budget: legacy.budget,
      budgetDisplay: `₩${legacy.budget.toLocaleString()}`,
      startDate: legacy.start_date,
      endDate: legacy.end_date,
      applicationDeadline: legacy.application_deadline,
      daysLeft,
      applicants: legacy.applicant_count,
      maxApplicants: 0, // legacy에서는 제공되지 않음
      applicantsDisplay: `${legacy.applicant_count}명 지원`,
      imageUrl: legacy.image_url,
      thumbnailUrl: legacy.image_url,
      category: legacy.category,
      platforms: legacy.platforms || [],
      requiredFollowers: legacy.required_followers,
      status: legacy.status as unknown,
      viewCount: legacy.view_count,
      createdAt: legacy.created_at,
      updatedAt: legacy.created_at,
      tags: legacy.tags || [],
      requirements: legacy.requirements,
      location: legacy.location,
      isHot: legacy.view_count > 1000,
      isNew:
        new Date(legacy.created_at) >
        new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
      isUrgent: daysLeft <= 3,
    };
  }

  // 통일된 구조 → CampaignCard용 구조
  static toCampaignCard(unified: UnifiedCampaign) {
    return {
      id: unified.id,
      title: unified.title,
      brand: unified.brand,
      applicants: unified.applicants,
      maxApplicants: unified.maxApplicants,
      deadline: unified.daysLeft,
      budget: unified.budgetDisplay,
      imageUrl: unified.imageUrl || undefined,
      campaignType: unified.tags.includes("REVIEW") ? "REVIEW" : undefined,
      reviewPrice: undefined, // 필요시 확장
    };
  }

  // 통일된 구조 → HomePage용 구조 (DB 데이터)
  static toHomePageDB(unified: UnifiedCampaign) {
    return {
      id: unified.id,
      rank: 0, // 필요시 계산
      title: unified.title,
      brand: unified.brand,
      applicants: unified.applicants,
      maxApplicants: unified.maxApplicants,
      deadline: unified.daysLeft,
      category: unified.category,
      platforms: unified.platforms,
      description: unified.description,
      createdAt: unified.createdAt,
      budget: unified.budgetDisplay,
      imageUrl: unified.imageUrl,
    };
  }

  // 다국어 버전 생성 (필요시)
  static toMultilingual(
    unified: UnifiedCampaign,
    translations?: unknown,
  ): MultilingualCampaign {
    return {
      ...unified,
      title: {
        ko: unified.title,
        en: translations?.title?.en || unified.title,
        jp: translations?.title?.jp || unified.title,
      },
      description: {
        ko: unified.description,
        en: translations?.description?.en || unified.description,
        jp: translations?.description?.jp || unified.description,
      },
    };
  }
}

// 유틸리티 함수들
export class CampaignUtils {
  // 마감일 계산
  static calculateDaysLeft(deadline: string): number {
    const now = new Date();
    const end = new Date(deadline);
    return Math.max(
      0,
      Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)),
    );
  }

  // 예산 표시 형식
  static formatBudget(budget: number): string {
    return `₩${budget.toLocaleString()}`;
  }

  // 지원자 수 표시 형식
  static formatApplicants(current: number, max?: number): string {
    if (max) {
      return `${current}/${max}명`;
    }
    return `${current}명 지원`;
  }

  // 플래그 계산
  static calculateFlags(campaign: Partial<UnifiedCampaign>) {
    const now = new Date();
    const createdAt = campaign.createdAt ? new Date(campaign.createdAt) : now;
    const daysLeft = campaign.daysLeft || 0;

    return {
      isNew: now.getTime() - createdAt.getTime() < 7 * 24 * 60 * 60 * 1000,
      isHot: (campaign.viewCount || 0) > 1000,
      isUrgent: daysLeft <= 3,
    };
  }
}
