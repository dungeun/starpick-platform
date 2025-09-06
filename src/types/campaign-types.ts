/**
 * Type-safe Campaign Type Definitions
 */

// Filter types with strict typing
export interface CampaignFilter {
  status?: "ACTIVE" | "DRAFT" | "PENDING_REVIEW" | "COMPLETED" | "CANCELLED";
  businessId?: string;
  categorySlug?: string;
  category?: string;
  minBudget?: number;
  maxBudget?: number;
  minPrice?: number;
  maxPrice?: number;
  platform?: string;
  startDate?: Date;
  endDate?: Date;
  deletedAt?: null;
}

export interface PaginationOptions {
  page: number;
  limit: number;
  offset?: number;
}

export interface SortOptions {
  field: "createdAt" | "budget" | "viewCount" | "endDate" | "title";
  order: "asc" | "desc";
}

export interface CategoryStats {
  categoryId: string;
  slug: string;
  name: string;
  campaignCount: number;
}

export interface PriceRange {
  range: "under_100k" | "100k_500k" | "500k_1m" | "over_1m";
  count: number;
}

export interface AggregateData {
  totalCount: number;
  categoryStats: CategoryStats[];
  priceRanges: PriceRange[];
}

export interface CursorPaginationOptions {
  cursor?: string;
  limit?: number;
  page?: number;
  category?: string;
  sort?: "latest" | "price_low" | "price_high" | "popular" | "ending_soon" | string;
}

export interface CursorPaginatedResult<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface SearchOptions extends PaginationOptions {
  query: string;
  filters?: CampaignFilter;
}

export interface SearchResult<T> {
  items: T[];
  total: number;
}

export interface AnalyticsData {
  campaignId: string;
  userId: string;
  title: string;
  type?: string;
  budget: number;
}

export interface CampaignChangeSet {
  [key: string]: {
    from: unknown;
    to: unknown;
  };
}

export interface CampaignApplication {
  id: string;
  campaignId: string;
  influencerId: string;
  status: "PENDING" | "APPROVED" | "REJECTED" | "WITHDRAWN";
  message?: string;
  createdAt: Date;
  updatedAt: Date;
}
