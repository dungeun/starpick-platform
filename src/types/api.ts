/**
 * API 공통 타입 정의
 * 모든 API에서 사용하는 표준 타입
 */

// API 에러 코드
export const API_ERROR_CODES = {
  UNAUTHORIZED: "UNAUTHORIZED",
  FORBIDDEN: "FORBIDDEN",
  NOT_FOUND: "NOT_FOUND",
  BAD_REQUEST: "BAD_REQUEST",
  INTERNAL_ERROR: "INTERNAL_ERROR",
  VALIDATION_ERROR: "VALIDATION_ERROR",
  DATABASE_ERROR: "DATABASE_ERROR",
} as const;

export type ApiErrorCode =
  (typeof API_ERROR_CODES)[keyof typeof API_ERROR_CODES];

// API 응답 타입
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
  code?: ApiErrorCode;
}

// 페이지네이션 응답
export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

// 캠페인 타입 (통일)
export interface Campaign {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string | null;
  headerUrl: string | null;
  reward: number;
  budget: number | null;
  platforms: string[];
  targetFollowers: number | null;
  maxApplicants: number;
  applicationDeadline: Date | null;
  contentDeadline: Date | null;
  status: CampaignStatus;
  createdAt: Date;
  business: BusinessInfo;
  category: CategoryInfo | null;
  stats: CampaignStats;
}

// 캠페인 상태
export enum CampaignStatus {
  DRAFT = "DRAFT",
  PENDING = "PENDING",
  ACTIVE = "ACTIVE",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

// 비즈니스 정보
export interface BusinessInfo {
  id: string;
  name: string;
  companyName?: string;
  category?: string;
}

// 카테고리 정보
export interface CategoryInfo {
  id: string;
  name: string;
  slug: string;
}

// 캠페인 통계
export interface CampaignStats {
  applications: number;
  likes: number;
  views?: number;
}

// 사용자 타입
export interface User {
  id: string;
  email: string;
  name: string;
  type: UserType;
  status: UserStatus;
  verified: boolean;
  profile?: UserProfile;
  businessProfile?: BusinessProfile;
}

// 사용자 타입
export enum UserType {
  ADMIN = "ADMIN",
  BUSINESS = "BUSINESS",
  INFLUENCER = "INFLUENCER",
}

// 사용자 상태
export enum UserStatus {
  ACTIVE = "ACTIVE",
  INACTIVE = "INACTIVE",
  SUSPENDED = "SUSPENDED",
  PENDING = "PENDING",
}

// 사용자 프로필
export interface UserProfile {
  phone?: string;
  nationality?: string;
  bio?: string;
  instagram?: string;
  youtube?: string;
  tiktok?: string;
  followerCount?: number;
}

// 비즈니스 프로필
export interface BusinessProfile {
  id: string;
  companyName: string;
  businessNumber?: string;
  businessCategory?: string;
  businessAddress?: string;
}

// 지원 정보
export interface Application {
  id: string;
  campaignId: string;
  userId: string;
  status: ApplicationStatus;
  message: string;
  proposedContent?: string;
  previousWork?: string;
  expectedDeliveryDate?: Date;
  createdAt: Date;
  updatedAt: Date;
}

// 지원 상태
export enum ApplicationStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}
