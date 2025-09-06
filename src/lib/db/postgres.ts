/**
 * PostgreSQL 직접 연결 클라이언트
 * Prisma 대신 pg 패키지를 사용한 연결 풀 관리
 */

import { Pool, PoolClient, QueryResult, QueryConfig } from "pg";

import { logger } from '../logger/production-logger';
// Global pool instances
let writePool: Pool | null = null;
let readPool: Pool | null = null;

// Pool 설정 타입
interface PoolConfig {
  connectionString: string;
  max?: number;
  idleTimeoutMillis?: number;
  connectionTimeoutMillis?: number;
}

/**
 * 연결 풀 생성 함수
 */
function createPool(config: PoolConfig): Pool {
  return new Pool({
    connectionString: config.connectionString,
    max: config.max || 20,
    idleTimeoutMillis: config.idleTimeoutMillis || 30000,
    connectionTimeoutMillis: config.connectionTimeoutMillis || 10000,
    ssl:
      process.env.NODE_ENV === "production"
        ? { rejectUnauthorized: false }
        : false,
  });
}

/**
 * Write Pool 초기화
 */
function getWritePool(): Pool {
  if (!writePool) {
    writePool = createPool({
      connectionString: process.env.DATABASE_URL!,
      max: 20,
      idleTimeoutMillis: 30000,
    });

    writePool.on("connect", () => {
      logger.info("[PostgreSQL] Write pool connected");
    });

    writePool.on("error", (err) => {
      logger.error("[PostgreSQL] Write pool error:", err);
    });
  }

  return writePool;
}

/**
 * Read Pool 초기화 (향후 Read Replica 지원)
 */
function getReadPool(): Pool {
  if (!readPool) {
    // 현재는 같은 DB를 사용하지만, Read Replica URL이 있으면 해당 URL 사용
    const readUrl =
      process.env.DATABASE_REPLICA_URL || process.env.DATABASE_URL!;

    readPool = createPool({
      connectionString: readUrl,
      max: 30, // 읽기 전용이므로 더 많은 연결 허용
      idleTimeoutMillis: 30000,
    });

    readPool.on("connect", () => {
      logger.info("[PostgreSQL] Read pool connected");
    });

    readPool.on("error", (err) => {
      logger.error("[PostgreSQL] Read pool error:", err);
    });
  }

  return readPool;
}

/**
 * 데이터베이스 쿼리 실행 클래스
 */
export class DatabaseClient {
  /**
   * 읽기 쿼리 실행
   */
  static async query<T = any>(
    text: string,
    params?: unknown[],
    useReadPool: boolean = true,
  ): Promise<QueryResult<T>> {
    const pool = useReadPool ? getReadPool() : getWritePool();

    const start = Date.now();
    try {
      const result = await pool.query<T>(text, params);
      const duration = Date.now() - start;

      if (process.env.NODE_ENV === "development" && duration > 1000) {
        logger.warn(
          `[PostgreSQL] Slow query (${duration}ms):`,
          text.slice(0, 100),
        );
      }

      return result;
    } catch (error) {
      logger.error("[PostgreSQL] Query error:", error);
      logger.error("Query:", text);
      logger.error("Params:", params);
      throw error;
    }
  }

  /**
   * 쓰기 쿼리 실행 (INSERT, UPDATE, DELETE)
   */
  static async execute<T = any>(
    text: string,
    params?: unknown[],
  ): Promise<QueryResult<T>> {
    return this.query<T>(text, params, false);
  }

  /**
   * 트랜잭션 실행
   */
  static async transaction<T>(
    callback: (client: PoolClient) => Promise<T>,
  ): Promise<T> {
    const pool = getWritePool();
    const client = await pool.connect();

    try {
      await client.query("BEGIN");
      const result = await callback(client);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    } finally {
      client.release();
    }
  }

  /**
   * 단일 레코드 조회
   */
  static async findOne<T = any>(
    table: string,
    where: Record<string, unknown>,
    select: string[] = ["*"],
  ): Promise<T | null> {
    const whereClause = Object.keys(where)
      .map((key, index) => `${key} = $${index + 1}`)
      .join(" AND ");
    const selectClause = select.join(", ");
    const query = `SELECT ${selectClause} FROM ${table} WHERE ${whereClause} LIMIT 1`;

    const result = await this.query<T>(query, Object.values(where));
    return result.rows[0] || null;
  }

  /**
   * 다중 레코드 조회
   */
  static async findMany<T = any>(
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

    // WHERE 절 구성
    if (Object.keys(where).length > 0) {
      const whereClause = Object.keys(where)
        .map((key) => {
          params.push(where[key]);
          return `${key} = $${paramIndex++}`;
        })
        .join(" AND ");
      query += ` WHERE ${whereClause}`;
    }

    // ORDER BY 절
    if (orderBy) {
      query += ` ORDER BY ${orderBy}`;
    }

    // LIMIT 및 OFFSET
    if (limit) {
      query += ` LIMIT $${paramIndex++}`;
      params.push(limit);
    }

    if (offset) {
      query += ` OFFSET $${paramIndex++}`;
      params.push(offset);
    }

    const result = await this.query<T>(query, params);
    return result.rows;
  }

  /**
   * 레코드 생성
   */
  static async create<T = any>(
    table: string,
    data: Record<string, unknown>,
  ): Promise<T> {
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map((_, index) => `$${index + 1}`).join(", ");

    const query = `
      INSERT INTO ${table} (${keys.join(", ")}) 
      VALUES (${placeholders}) 
      RETURNING *
    `;

    const result = await this.execute<T>(query, values);
    return result.rows[0];
  }

  /**
   * 레코드 업데이트
   */
  static async update<T = any>(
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

    const result = await this.execute<T>(query, [
      ...dataValues,
      ...whereValues,
    ]);
    return result.rows[0] || null;
  }

  /**
   * 레코드 삭제
   */
  static async delete<T = any>(
    table: string,
    where: Record<string, unknown>,
  ): Promise<T | null> {
    const whereKeys = Object.keys(where);
    const whereValues = Object.values(where);
    const whereClause = whereKeys
      .map((key, index) => `${key} = $${index + 1}`)
      .join(" AND ");

    const query = `DELETE FROM ${table} WHERE ${whereClause} RETURNING *`;
    const result = await this.execute<T>(query, whereValues);
    return result.rows[0] || null;
  }

  /**
   * 레코드 개수 조회
   */
  static async count(
    table: string,
    where: Record<string, unknown> = {},
  ): Promise<number> {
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

    const result = await this.query<{ count: string }>(query, params);
    return parseInt(result.rows[0].count, 10);
  }
}

/**
 * 헬스 체크
 */
export class DatabaseHealth {
  static async check(): Promise<{
    write: boolean;
    read: boolean;
    latency: { write: number; read: number };
  }> {
    const results = {
      write: false,
      read: false,
      latency: { write: 0, read: 0 },
    };

    // Write DB 체크
    try {
      const writeStart = Date.now();
      await DatabaseClient.execute("SELECT 1");
      results.write = true;
      results.latency.write = Date.now() - writeStart;
    } catch (error) {
      logger.error("[PostgreSQL] Write database health check failed:", error);
    }

    // Read DB 체크
    try {
      const readStart = Date.now();
      await DatabaseClient.query("SELECT 1");
      results.read = true;
      results.latency.read = Date.now() - readStart;
    } catch (error) {
      logger.error("[PostgreSQL] Read database health check failed:", error);
    }

    return results;
  }
}

/**
 * Graceful shutdown
 */
process.on("SIGINT", async () => {
  logger.info("[PostgreSQL] Closing connection pools...");
  if (writePool) await writePool.end();
  if (readPool) await readPool.end();
  logger.info("[PostgreSQL] Connection pools closed");
});

process.on("SIGTERM", async () => {
  logger.info("[PostgreSQL] Closing connection pools...");
  if (writePool) await writePool.end();
  if (readPool) await readPool.end();
  logger.info("[PostgreSQL] Connection pools closed");
});

// Export instances
export const db = {
  client: DatabaseClient,
  health: DatabaseHealth,
};

// Backward compatibility aliases
export const postgres = DatabaseClient;
export default DatabaseClient;
