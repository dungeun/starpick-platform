/**
 * PostgreSQL Transaction Manager
 * Prisma $transaction 대체 구현
 */

import { PoolClient } from "pg";
import { DatabaseClient } from "./postgres";
import { QueryBuilder, createQueryBuilder } from "./query-builder";

/**
 * 트랜잭션 컨텍스트
 */
export interface TransactionContext {
  query<T = any>(
    text: string,
    params?: unknown[],
  ): Promise<{ rows: T[]; rowCount: number }>;

  // 모델별 쿼리 빌더
  user: QueryBuilder;
  campaign: QueryBuilder;
  campaignApplication: QueryBuilder;
  businessProfile: QueryBuilder;
  category: QueryBuilder;
  languagePack: QueryBuilder;
  uiSection: QueryBuilder;
  payment: QueryBuilder;
  settlement: QueryBuilder;
  post: QueryBuilder;
  notification: QueryBuilder;
  socialAccount: QueryBuilder;
  campaignLike: QueryBuilder;
  savedCampaign: QueryBuilder;
  follow: QueryBuilder;
  report: QueryBuilder;
  apiConfig: QueryBuilder;
  siteConfig: QueryBuilder;
  log: QueryBuilder;

  // 직접 쿼리 실행
  execute<T = any>(
    text: string,
    params?: unknown[],
  ): Promise<{ rows: T[]; rowCount: number }>;

  // 단순 조회 헬퍼
  findOne<T = any>(
    table: string,
    where: Record<string, unknown>,
    select?: string[],
  ): Promise<T | null>;
  findMany<T = any>(
    table: string,
    where?: Record<string, unknown>,
    options?: {
      select?: string[];
      orderBy?: string;
      limit?: number;
      offset?: number;
    },
  ): Promise<T[]>;

  // CRUD 헬퍼
  create<T = any>(table: string, data: Record<string, unknown>): Promise<T>;
  update<T = any>(
    table: string,
    where: Record<string, unknown>,
    data: Record<string, unknown>,
  ): Promise<T | null>;
  delete<T = any>(table: string, where: Record<string, unknown>): Promise<T | null>;
  count(table: string, where?: Record<string, unknown>): Promise<number>;
}

/**
 * 트랜잭션 클라이언트 래퍼
 */
class TransactionClient implements TransactionContext {
  constructor(private client: PoolClient) {}

  async query<T = any>(text: string, params?: unknown[]) {
    const result = await this.client.query<T>(text, params);
    return { rows: result.rows, rowCount: result.rowCount || 0 };
  }

  async execute<T = any>(text: string, params?: unknown[]) {
    return this.query<T>(text, params);
  }

  async findOne<T = any>(
    table: string,
    where: Record<string, unknown>,
    select: string[] = ["*"],
  ): Promise<T | null> {
    const whereClause = Object.keys(where)
      .map((key, index) => `${key} = $${index + 1}`)
      .join(" AND ");
    const selectClause = select.join(", ");
    const query = `SELECT ${selectClause} FROM ${table} WHERE ${whereClause} LIMIT 1`;

    const result = await this.client.query<T>(query, Object.values(where));
    return result.rows[0] || null;
  }

  async findMany<T = any>(
    table: string,
    where: Record<string, unknown> = {},
    options: {
      select?: string[];
      orderBy?: string;
      limit?: number;
      offset?: number;
    } = {},
  ): Promise<T[]> {
    const { select = ["*"], orderBy, limit, offset } = options;

    let query = `SELECT ${select.join(", ")} FROM ${table}`;
    const params: unknown[] = [];
    let paramIndex = 1;

    if (Object.keys(where).length > 0) {
      const whereClause = Object.keys(where)
        .map((key) => {
          params.push(where[key]);
          return `${key} = $${paramIndex++}`;
        })
        .join(" AND ");
      query += ` WHERE ${whereClause}`;
    }

    if (orderBy) {
      query += ` ORDER BY ${orderBy}`;
    }

    if (limit) {
      query += ` LIMIT $${paramIndex++}`;
      params.push(limit);
    }

    if (offset) {
      query += ` OFFSET $${paramIndex++}`;
      params.push(offset);
    }

    const result = await this.client.query<T>(query, params);
    return result.rows;
  }

  async create<T = any>(table: string, data: Record<string, unknown>): Promise<T> {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map((_, index) => `$${index + 1}`).join(", ");

    const query = `
      INSERT INTO ${table} (${keys.join(", ")}) 
      VALUES (${placeholders}) 
      RETURNING *
    `;

    const result = await this.client.query<T>(query, values);
    return result.rows[0];
  }

  async update<T = any>(
    table: string,
    where: Record<string, unknown>,
    data: Record<string, unknown>,
  ): Promise<T | null> {
    const dataKeys = Object.keys(data);
    const dataValues = Object.values(data);
    const whereKeys = Object.keys(where);
    const whereValues = Object.values(where);

    const setClause = dataKeys
      .map((key, index) => `${key} = $${index + 1}`)
      .join(", ");
    const whereClause = whereKeys
      .map((key, index) => `${key} = $${dataKeys.length + index + 1}`)
      .join(" AND ");

    const query = `
      UPDATE ${table} 
      SET ${setClause} 
      WHERE ${whereClause} 
      RETURNING *
    `;

    const result = await this.client.query<T>(query, [
      ...dataValues,
      ...whereValues,
    ]);
    return result.rows[0] || null;
  }

  async delete<T = any>(
    table: string,
    where: Record<string, unknown>,
  ): Promise<T | null> {
    const whereKeys = Object.keys(where);
    const whereValues = Object.values(where);
    const whereClause = whereKeys
      .map((key, index) => `${key} = $${index + 1}`)
      .join(" AND ");

    const query = `DELETE FROM ${table} WHERE ${whereClause} RETURNING *`;
    const result = await this.client.query<T>(query, whereValues);
    return result.rows[0] || null;
  }

  async count(table: string, where: Record<string, unknown> = {}): Promise<number> {
    let query = `SELECT COUNT(*) as count FROM ${table}`;
    const params: unknown[] = [];

    if (Object.keys(where).length > 0) {
      const whereClause = Object.keys(where)
        .map((key, index) => {
          params.push(where[key]);
          return `${key} = $${index + 1}`;
        })
        .join(" AND ");
      query += ` WHERE ${whereClause}`;
    }

    const result = await this.client.query<{ count: string }>(query, params);
    return parseInt(result.rows[0].count, 10);
  }

  // 모델별 쿼리 빌더 초기화 (실제로는 트랜잭션 컨텍스트에서 동작)
  get user() {
    return new TransactionQueryBuilder("users", this.client);
  }
  get campaign() {
    return new TransactionQueryBuilder("campaigns", this.client);
  }
  get campaignApplication() {
    return new TransactionQueryBuilder("campaign_applications", this.client);
  }
  get businessProfile() {
    return new TransactionQueryBuilder("business_profiles", this.client);
  }
  get category() {
    return new TransactionQueryBuilder("categories", this.client);
  }
  get languagePack() {
    return new TransactionQueryBuilder("language_packs", this.client);
  }
  get uiSection() {
    return new TransactionQueryBuilder("ui_sections", this.client);
  }
  get payment() {
    return new TransactionQueryBuilder("payments", this.client);
  }
  get settlement() {
    return new TransactionQueryBuilder("settlements", this.client);
  }
  get post() {
    return new TransactionQueryBuilder("posts", this.client);
  }
  get notification() {
    return new TransactionQueryBuilder("notifications", this.client);
  }
  get socialAccount() {
    return new TransactionQueryBuilder("social_accounts", this.client);
  }
  get campaignLike() {
    return new TransactionQueryBuilder("campaign_likes", this.client);
  }
  get savedCampaign() {
    return new TransactionQueryBuilder("saved_campaigns", this.client);
  }
  get follow() {
    return new TransactionQueryBuilder("follows", this.client);
  }
  get report() {
    return new TransactionQueryBuilder("reports", this.client);
  }
  get apiConfig() {
    return new TransactionQueryBuilder("api_config", this.client);
  }
  get siteConfig() {
    return new TransactionQueryBuilder("site_config", this.client);
  }
  get log() {
    return new TransactionQueryBuilder("logs", this.client);
  }
}

/**
 * 트랜잭션용 쿼리 빌더 (PoolClient 사용)
 */
class TransactionQueryBuilder extends QueryBuilder {
  private client: PoolClient;

  constructor(tableName: string, client: PoolClient) {
    super(tableName);
    this.client = client;
  }

  // 모든 쿼리를 트랜잭션 클라이언트를 통해 실행하도록 오버라이드
  protected async executeQuery<T = any>(
    query: string,
    params: unknown[],
  ): Promise<{ rows: T[]; rowCount: number }> {
    const result = await this.client.query<T>(query, params);
    return { rows: result.rows, rowCount: result.rowCount || 0 };
  }
}

/**
 * 트랜잭션 매니저
 */
export class TransactionManager {
  /**
   * 트랜잭션 실행
   */
  static async execute<T>(
    callback: (tx: TransactionContext) => Promise<T>,
  ): Promise<T> {
    return await DatabaseClient.transaction(async (client) => {
      const txClient = new TransactionClient(client);
      return await callback(txClient);
    });
  }

  /**
   * 읽기 전용 트랜잭션 (성능 최적화)
   */
  static async readOnly<T>(
    callback: (tx: TransactionContext) => Promise<T>,
  ): Promise<T> {
    return await DatabaseClient.transaction(async (client) => {
      // 읽기 전용 트랜잭션 설정
      await client.query("SET TRANSACTION READ ONLY");
      const txClient = new TransactionClient(client);
      return await callback(txClient);
    });
  }

  /**
   * 격리 수준 지정 트랜잭션
   */
  static async withIsolation<T>(
    isolationLevel:
      | "READ UNCOMMITTED"
      | "READ COMMITTED"
      | "REPEATABLE READ"
      | "SERIALIZABLE",
    callback: (tx: TransactionContext) => Promise<T>,
  ): Promise<T> {
    return await DatabaseClient.transaction(async (client) => {
      await client.query(`SET TRANSACTION ISOLATION LEVEL ${isolationLevel}`);
      const txClient = new TransactionClient(client);
      return await callback(txClient);
    });
  }

  /**
   * 배치 처리용 트랜잭션 (큰 데이터 처리)
   */
  static async batch<T>(
    batchSize: number,
    items: T[],
    processor: (batch: T[], tx: TransactionContext) => Promise<void>,
  ): Promise<void> {
    const batches = [];
    for (let i = 0; i < items.length; i += batchSize) {
      batches.push(items.slice(i, i + batchSize));
    }

    for (const batch of batches) {
      await this.execute(async (tx) => {
        await processor(batch, tx);
      });
    }
  }
}

// 편의 함수 exports
export const transaction = TransactionManager.execute;
export const readOnlyTransaction = TransactionManager.readOnly;
export const batchTransaction = TransactionManager.batch;
