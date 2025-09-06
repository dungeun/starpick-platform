/**
 * New Database Module - PostgreSQL 직접 연결
 * Prisma 대체를 위한 통합 데이터베이스 모듈
 */

import { DatabaseClient, postgres, DatabaseHealth } from "./postgres";
import {
  QueryBuilder,
  createQueryBuilder,
  WhereCondition,
  QueryOptions,
} from "./query-builder";
import {
  TransactionManager,
  transaction,
  readOnlyTransaction,
  batchTransaction,
  TransactionContext,
} from "./transaction";
import { redis } from "./redis";

// Type imports
import { logger } from '../logger/production-logger';
import {
  User,
  BusinessProfile,
  Campaign,
  CampaignApplication,
  Category,
  LanguagePack,
  UISection,
  Payment,
  Settlement,
  Post,
  Notification,
  SocialAccount,
  CampaignLike,
  SavedCampaign,
  Follow,
  Report,
  ApiConfig,
  SiteConfig,
  Log,
  UserType,
  CampaignStatus,
  ApplicationStatus,
  PaymentStatus,
  CreateUserInput,
  UpdateUserInput,
  CreateCampaignInput,
  UpdateCampaignInput,
  CreateCampaignApplicationInput,
  UpdateCampaignApplicationInput,
  CampaignFilters,
  UserFilters,
  CampaignApplicationFilters,
  PaginationInput,
  SortInput,
  PaginatedResult,
} from "@/types/database.types";

/**
 * 모델별 쿼리 빌더 인스턴스
 */
export const models = {
  user: createQueryBuilder("users"),
  campaign: createQueryBuilder("campaigns"),
  campaignApplication: createQueryBuilder("campaign_applications"),
  businessProfile: createQueryBuilder("business_profiles"),
  
  // StarPick 새로운 모델들
  eventRequest: createQueryBuilder("event_requests"),
  agencyProfile: createQueryBuilder("agency_profiles"),
  entertainerProfile: createQueryBuilder("entertainer_profiles"),
  eventApplication: createQueryBuilder("event_applications"),
  match: createQueryBuilder("matches"),
  rating: createQueryBuilder("ratings"),
  
  category: createQueryBuilder("categories"),
  languagePack: createQueryBuilder("language_packs"),
  uiSection: createQueryBuilder("ui_sections"),
  payment: createQueryBuilder("payments"),
  settlement: createQueryBuilder("settlements"),
  post: createQueryBuilder("posts"),
  notification: createQueryBuilder("notifications"),
  socialAccount: createQueryBuilder("social_accounts"),
  campaignLike: createQueryBuilder("campaign_likes"),
  savedCampaign: createQueryBuilder("saved_campaigns"),
  follow: createQueryBuilder("follows"),
  report: createQueryBuilder("reports"),
  apiConfig: createQueryBuilder("api_config"),
  siteConfig: createQueryBuilder("site_config"),
  log: createQueryBuilder("logs"),
};

/**
 * 고급 쿼리 헬퍼 클래스
 */
export class DatabaseHelper {
  /**
   * 페이지네이션된 결과 조회
   */
  static async paginate<T>(
    model: QueryBuilder,
    options: {
      where?: WhereCondition;
      orderBy?: QueryOptions["orderBy"];
      page?: number;
      limit?: number;
      select?: string[];
    },
  ): Promise<PaginatedResult<T>> {
    const { where = {}, orderBy, page = 1, limit = 10, select } = options;
    const offset = (page - 1) * limit;

    const [data, total] = await Promise.all([
      model.findMany<T>({ where, orderBy, limit, offset, select }),
      model.count({ where }),
    ]);

    const totalPages = Math.ceil(total / limit);

    return {
      data,
      total,
      page,
      limit,
      totalPages,
      hasNextPage: page < totalPages,
      hasPreviousPage: page > 1,
    };
  }

  /**
   * 배치 업데이트
   */
  static async batchUpdate<T>(
    model: QueryBuilder,
    updates: Array<{ where: WhereCondition; data: Record<string, unknown> }>,
  ): Promise<T[]> {
    return await transaction(async (tx) => {
      const results: T[] = [];

      for (const update of updates) {
        const result = await model.update<T>(update);
        if (result) {
          results.push(result);
        }
      }

      return results;
    });
  }

  /**
   * 조건부 Upsert
   */
  static async conditionalUpsert<T>(
    model: QueryBuilder,
    options: {
      where: WhereCondition;
      create: Record<string, unknown>;
      update: Record<string, unknown>;
      condition?: () => Promise<boolean>;
    },
  ): Promise<T> {
    const { where, create, update, condition } = options;

    if (condition && !(await condition())) {
      throw new Error("Condition not met for upsert operation");
    }

    return await model.upsert<T>({ where, create, update });
  }

  /**
   * 관계형 데이터 조회 (Manual JOIN)
   */
  static async findWithRelations<T>(
    baseQuery: string,
    params: unknown[] = [],
    options: {
      useReadPool?: boolean;
    } = {},
  ): Promise<T[]> {
    const { useReadPool = true } = options;
    const result = await DatabaseClient.query<T>(
      baseQuery,
      params,
      useReadPool,
    );
    return result.rows;
  }

  /**
   * 집계 쿼리 헬퍼
   */
  static async getAggregates(
    table: string,
    options: {
      where?: WhereCondition;
      groupBy?: string[];
      having?: WhereCondition;
      aggregates: {
        count?: string[];
        sum?: string[];
        avg?: string[];
        min?: string[];
        max?: string[];
      };
    },
  ): Promise<any[]> {
    const { where = {}, groupBy = [], having = {}, aggregates } = options;

    const selectParts: string[] = [];

    // 그룹핑 필드 추가
    if (groupBy.length > 0) {
      selectParts.push(...groupBy);
    }

    // 집계 함수 추가
    Object.entries(aggregates).forEach(([func, fields]) => {
      if (Array.isArray(fields)) {
        fields.forEach((field) => {
          selectParts.push(
            `${func.toUpperCase()}(${field}) as ${func}_${field}`,
          );
        });
      }
    });

    let query = `SELECT ${selectParts.join(", ")} FROM ${table}`;
    const params: unknown[] = [];
    let paramIndex = 1;

    // WHERE 절
    if (Object.keys(where).length > 0) {
      const whereBuilder = new (await import("./query-builder")).WhereBuilder();
      Object.entries(where).forEach(([field, value]) => {
        whereBuilder.add(field, value);
      });

      const { whereClause, params: whereParams } = whereBuilder.build();
      if (whereClause) {
        query += ` WHERE ${whereClause}`;
        params.push(...whereParams);
        paramIndex += whereParams.length;
      }
    }

    // GROUP BY 절
    if (groupBy.length > 0) {
      query += ` GROUP BY ${groupBy.join(", ")}`;
    }

    // HAVING 절
    if (Object.keys(having).length > 0) {
      const havingBuilder = new (
        await import("./query-builder")
      ).WhereBuilder();
      Object.entries(having).forEach(([field, value]) => {
        havingBuilder.add(field, value);
      });

      const { whereClause: havingClause, params: havingParams } =
        havingBuilder.build();
      if (havingClause) {
        query += ` HAVING ${havingClause}`;
        params.push(...havingParams);
      }
    }

    const result = await DatabaseClient.query(query, params);
    return result.rows;
  }
}

/**
 * 캐시 통합 헬퍼
 */
export class CacheHelper {
  /**
   * Redis 캐시와 함께 조회
   */
  static async findWithCache<T>(
    cacheKey: string,
    fetcher: () => Promise<T>,
    ttl: number = 3600,
  ): Promise<T> {
    try {
      // 캐시에서 조회
      const cached = await redis.get(cacheKey);
      if (cached) {
        return JSON.parse(cached);
      }

      // DB에서 조회
      const data = await fetcher();

      // 캐시에 저장
      await redis.setex(cacheKey, ttl, JSON.stringify(data));

      return data;
    } catch (error) {
      logger.warn("[Cache] Error:", error);
      // 캐시 오류 시 직접 DB 조회
      return await fetcher();
    }
  }

  /**
   * 캐시 무효화
   */
  static async invalidateCache(pattern: string): Promise<void> {
    try {
      const keys = await redis.keys(pattern);
      if (keys.length > 0) {
        await redis.del(...keys);
      }
    } catch (error) {
      logger.warn("[Cache] Invalidation error:", error);
    }
  }

  /**
   * 태그 기반 캐시 무효화
   */
  static async invalidateByTags(tags: string[]): Promise<void> {
    for (const tag of tags) {
      await this.invalidateCache(`*:${tag}:*`);
    }
  }
}

/**
 * 데이터베이스 메트릭 수집
 */
export class DatabaseMetrics {
  static async getConnectionStats(): Promise<{
    activeConnections: number;
    idleConnections: number;
    totalConnections: number;
  }> {
    const result = await DatabaseClient.query(`
      SELECT 
        COUNT(*) as total,
        COUNT(*) FILTER (WHERE state = 'active') as active,
        COUNT(*) FILTER (WHERE state = 'idle') as idle
      FROM pg_stat_activity 
      WHERE datname = current_database()
    `);

    const row = result.rows[0];
    return {
      totalConnections: parseInt(row.total),
      activeConnections: parseInt(row.active),
      idleConnections: parseInt(row.idle),
    };
  }

  static async getSlowQueries(limit: number = 10): Promise<any[]> {
    const result = await DatabaseClient.query(
      `
      SELECT 
        query,
        mean_exec_time,
        calls,
        total_exec_time,
        rows,
        100.0 * shared_blks_hit / nullif(shared_blks_hit + shared_blks_read, 0) AS hit_percent
      FROM pg_stat_statements 
      ORDER BY mean_exec_time DESC 
      LIMIT $1
    `,
      [limit],
    );

    return result.rows;
  }

  static async getTableSizes(): Promise<any[]> {
    const result = await DatabaseClient.query(`
      SELECT 
        schemaname,
        tablename,
        attname,
        n_distinct,
        correlation
      FROM pg_stats
      WHERE schemaname = 'public'
      ORDER BY tablename, attname
    `);

    return result.rows;
  }
}

/**
 * 메인 데이터베이스 객체 - Prisma 호환 인터페이스
 */
export const database = {
  // Core models
  user: models.user,
  campaign: models.campaign,
  campaignApplication: models.campaignApplication,
  businessProfile: models.businessProfile,
  
  // StarPick 새로운 모델들
  eventRequest: models.eventRequest,
  agencyProfile: models.agencyProfile,
  entertainerProfile: models.entertainerProfile,
  eventApplication: models.eventApplication,
  match: models.match,
  rating: models.rating,
  
  category: models.category,
  languagePack: models.languagePack,
  uISection: models.uiSection, // Prisma 호환성을 위한 alias
  uiSection: models.uiSection,
  payment: models.payment,
  settlement: models.settlement,
  post: models.post,
  notification: models.notification,
  socialAccount: models.socialAccount,
  campaignLike: models.campaignLike,
  savedCampaign: models.savedCampaign,
  follow: models.follow,
  report: models.report,
  apiConfig: models.apiConfig,
  siteConfig: models.siteConfig,
  log: models.log,

  // Core functions
  $transaction: transaction,
  $readOnlyTransaction: readOnlyTransaction,
  $batchTransaction: batchTransaction,
  $queryRaw: (query: string, ...params: unknown[]) =>
    DatabaseClient.query(query, params),
  $executeRaw: (query: string, ...params: unknown[]) =>
    DatabaseClient.execute(query, params),
  $disconnect: async () => {
    logger.info("[Database] Disconnecting...");
  },
  $connect: async () => {
    logger.info("[Database] Connected");
  },

  // Helper utilities
  helper: DatabaseHelper,
  cache: CacheHelper,
  metrics: DatabaseMetrics,
  health: DatabaseHealth,

  // Raw access
  client: DatabaseClient,
  redis: redis,
};

// Prisma 호환성을 위한 alias
export const prisma = database;
export const db = database;

// Export types
export type {
  User,
  BusinessProfile,
  Campaign,
  CampaignApplication,
  Category,
  LanguagePack,
  UISection,
  Payment,
  Settlement,
  Post,
  Notification,
  SocialAccount,
  CampaignLike,
  SavedCampaign,
  Follow,
  Report,
  ApiConfig,
  SiteConfig,
  Log,
  UserType,
  CampaignStatus,
  ApplicationStatus,
  PaymentStatus,
  CreateUserInput,
  UpdateUserInput,
  CreateCampaignInput,
  UpdateCampaignInput,
  CreateCampaignApplicationInput,
  UpdateCampaignApplicationInput,
  CampaignFilters,
  UserFilters,
  CampaignApplicationFilters,
  PaginationInput,
  SortInput,
  PaginatedResult,
  WhereCondition,
  QueryOptions,
  TransactionContext,
};

export default database;
