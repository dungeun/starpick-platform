/**
 * Database Type Definitions
 * Prisma 클라이언트 타입들을 PostgreSQL 직접 연결용으로 변환
 */

// ========================================
// Enum Types
// ========================================

export enum UserType {
  BUSINESS = "BUSINESS",
  INFLUENCER = "INFLUENCER",
  ADMIN = "ADMIN",
}

export enum CampaignStatus {
  DRAFT = "DRAFT",
  PENDING_REVIEW = "PENDING_REVIEW",
  APPROVED = "APPROVED",
  ACTIVE = "ACTIVE",
  PAUSED = "PAUSED",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
  REJECTED = "REJECTED",
}

export enum ApplicationStatus {
  PENDING = "PENDING",
  APPROVED = "APPROVED",
  REJECTED = "REJECTED",
  IN_PROGRESS = "IN_PROGRESS",
  COMPLETED = "COMPLETED",
  CANCELLED = "CANCELLED",
}

export enum PaymentStatus {
  PENDING = "PENDING",
  PAID = "PAID",
  FAILED = "FAILED",
  REFUNDED = "REFUNDED",
  CANCELLED = "CANCELLED",
}

// ========================================
// Base Model Types
// ========================================

export interface User {
  id: string;
  email: string;
  name: string | null;
  type: UserType;
  profileImageUrl: string | null;
  isActive: boolean;
  isEmailVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
  lastLoginAt: Date | null;
}

export interface BusinessProfile {
  id: string;
  userId: string;
  businessName: string;
  businessRegistrationNumber: string | null;
  businessType: string | null;
  contactPhone: string | null;
  contactEmail: string | null;
  address: string | null;
  description: string | null;
  logoUrl: string | null;
  websiteUrl: string | null;
  isVerified: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Campaign {
  id: string;
  title: string;
  description: string;
  businessId: string;
  categoryId: string;
  imageUrl: string | null;
  thumbnailUrl: string | null;
  status: CampaignStatus;
  budget: number;
  feeRate: number;
  startDate: Date | null;
  endDate: Date | null;
  applicationDeadline: Date | null;
  requirements: any | null; // JSON
  targetAudience: any | null; // JSON
  deliverables: any | null; // JSON
  platforms: string[];
  hashtags: string[];
  keywords: string[];
  isPromoted: boolean;
  viewCount: number;
  likeCount: number;
  applicationCount: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface CampaignApplication {
  id: string;
  campaignId: string;
  userId: string;
  status: ApplicationStatus;
  message: string | null;
  proposalUrl: string | null;
  submissionUrl: string | null;
  submittedAt: Date | null;
  reviewedAt: Date | null;
  reviewMessage: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  order: number;
  isActive: boolean;
  parentId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface LanguagePack {
  id: string;
  key: string;
  ko: string | null;
  en: string | null;
  ja: string | null;
  zh: string | null;
  es: string | null;
  fr: string | null;
  de: string | null;
  pt: string | null;
  it: string | null;
  ru: string | null;
  category: string | null;
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface UISection {
  id: string;
  sectionId: string;
  type: string;
  title: string | null;
  subtitle: string | null;
  content: any | null; // JSON
  order: number;
  visible: boolean;
  translations: any | null; // JSON
  settings: any | null; // JSON
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  id: string;
  userId: string;
  campaignId: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  paymentMethod: string | null;
  transactionId: string | null;
  metadata: any | null; // JSON
  paidAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Settlement {
  id: string;
  userId: string;
  amount: number;
  currency: string;
  status: string;
  bankAccount: string | null;
  bankCode: string | null;
  accountHolder: string | null;
  processedAt: Date | null;
  metadata: any | null; // JSON
  createdAt: Date;
  updatedAt: Date;
}

export interface Post {
  id: string;
  userId: string;
  title: string;
  content: string;
  imageUrl: string | null;
  status: string;
  viewCount: number;
  likeCount: number;
  commentCount: number;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Notification {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  data: any | null; // JSON
  isRead: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SocialAccount {
  id: string;
  userId: string;
  platform: string;
  platformUserId: string;
  username: string;
  displayName: string | null;
  profileImageUrl: string | null;
  followerCount: number | null;
  isVerified: boolean;
  accessToken: string | null;
  refreshToken: string | null;
  expiresAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface CampaignLike {
  id: string;
  userId: string;
  campaignId: string;
  createdAt: Date;
}

export interface SavedCampaign {
  id: string;
  userId: string;
  campaignId: string;
  createdAt: Date;
}

export interface Follow {
  id: string;
  followerId: string;
  followingId: string;
  createdAt: Date;
}

export interface Report {
  id: string;
  reporterId: string;
  reportedUserId: string | null;
  reportedCampaignId: string | null;
  reportedPostId: string | null;
  type: string;
  reason: string;
  description: string | null;
  status: string;
  reviewedAt: Date | null;
  reviewedBy: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface ApiConfig {
  id: string;
  key: string;
  value: string;
  description: string | null;
  isPublic: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SiteConfig {
  id: string;
  key: string;
  value: any; // JSON
  description: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface Log {
  id: string;
  level: string;
  message: string;
  context: any | null; // JSON
  userId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  createdAt: Date;
}

// ========================================
// Relation Types (조인된 데이터)
// ========================================

export interface UserWithProfile extends User {
  businessProfile?: BusinessProfile | null;
  socialAccounts?: SocialAccount[];
}

export interface CampaignWithRelations extends Campaign {
  businessProfile?: BusinessProfile;
  category?: Category;
  applications?: CampaignApplication[];
  likes?: CampaignLike[];
}

export interface CampaignApplicationWithRelations extends CampaignApplication {
  campaign?: Campaign;
  user?: User;
}

// ========================================
// Input Types (Create/Update)
// ========================================

export interface CreateUserInput {
  email: string;
  name?: string | null;
  type: UserType;
  profileImageUrl?: string | null;
  isActive?: boolean;
  isEmailVerified?: boolean;
}

export interface UpdateUserInput {
  email?: string;
  name?: string | null;
  profileImageUrl?: string | null;
  isActive?: boolean;
  isEmailVerified?: boolean;
  lastLoginAt?: Date | null;
}

export interface CreateCampaignInput {
  title: string;
  description: string;
  businessId: string;
  categoryId: string;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  status?: CampaignStatus;
  budget: number;
  feeRate?: number;
  startDate?: Date | null;
  endDate?: Date | null;
  applicationDeadline?: Date | null;
  requirements?: any | null;
  targetAudience?: any | null;
  deliverables?: any | null;
  platforms?: string[];
  hashtags?: string[];
  keywords?: string[];
  isPromoted?: boolean;
}

export interface UpdateCampaignInput {
  title?: string;
  description?: string;
  categoryId?: string;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  status?: CampaignStatus;
  budget?: number;
  feeRate?: number;
  startDate?: Date | null;
  endDate?: Date | null;
  applicationDeadline?: Date | null;
  requirements?: any | null;
  targetAudience?: any | null;
  deliverables?: any | null;
  platforms?: string[];
  hashtags?: string[];
  keywords?: string[];
  isPromoted?: boolean;
  viewCount?: number;
  likeCount?: number;
  applicationCount?: number;
}

export interface CreateCampaignApplicationInput {
  campaignId: string;
  userId: string;
  message?: string | null;
  proposalUrl?: string | null;
}

export interface UpdateCampaignApplicationInput {
  status?: ApplicationStatus;
  message?: string | null;
  proposalUrl?: string | null;
  submissionUrl?: string | null;
  submittedAt?: Date | null;
  reviewedAt?: Date | null;
  reviewMessage?: string | null;
}

// ========================================
// Filter Types (Where 조건)
// ========================================

export interface CampaignFilters {
  id?: string;
  businessId?: string;
  categoryId?: string;
  status?: CampaignStatus | CampaignStatus[];
  isPromoted?: boolean;
  budget?: {
    gte?: number;
    lte?: number;
    gt?: number;
    lt?: number;
  };
  createdAt?: {
    gte?: Date;
    lte?: Date;
    gt?: Date;
    lt?: Date;
  };
  title?: {
    contains?: string;
    ilike?: string;
  };
  platforms?: {
    contains?: string[];
  };
  hashtags?: {
    contains?: string[];
  };
  keywords?: {
    contains?: string[];
  };
}

export interface UserFilters {
  id?: string;
  email?: string;
  type?: UserType | UserType[];
  isActive?: boolean;
  isEmailVerified?: boolean;
  createdAt?: {
    gte?: Date;
    lte?: Date;
    gt?: Date;
    lt?: Date;
  };
  name?: {
    contains?: string;
    ilike?: string;
  };
}

export interface CampaignApplicationFilters {
  id?: string;
  campaignId?: string;
  userId?: string;
  status?: ApplicationStatus | ApplicationStatus[];
  createdAt?: {
    gte?: Date;
    lte?: Date;
    gt?: Date;
    lt?: Date;
  };
}

// ========================================
// Pagination & Sorting
// ========================================

export interface PaginationInput {
  page?: number;
  limit?: number;
  offset?: number;
}

export interface SortInput {
  field: string;
  direction: "asc" | "desc";
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

// ========================================
// Utility Types
// ========================================

export type Partial<T> = {
  [P in keyof T]?: T[P];
};

export type Required<T, K extends keyof T> = T & {
  [P in K]-?: T[P];
};

export type Pick<T, K extends keyof T> = {
  [P in K]: T[P];
};

export type Omit<T, K extends keyof T> = {
  [P in Exclude<keyof T, K>]: T[P];
};

// ========================================
// Database Operation Results
// ========================================

export interface QueryResult<T> {
  data: T;
  affectedRows?: number;
  insertId?: string;
}

export interface BulkOperationResult {
  count: number;
  affectedRows: number;
}

export interface TransactionResult<T> {
  success: boolean;
  data?: T;
  error?: string;
}

// ========================================
// Export all types
// ========================================

export type DatabaseModel =
  | User
  | BusinessProfile
  | Campaign
  | CampaignApplication
  | Category
  | LanguagePack
  | UISection
  | Payment
  | Settlement
  | Post
  | Notification
  | SocialAccount
  | CampaignLike
  | SavedCampaign
  | Follow
  | Report
  | ApiConfig
  | SiteConfig
  | Log;
