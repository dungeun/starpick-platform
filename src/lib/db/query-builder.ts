/**
 * PostgreSQL Query Builder
 * Prisma와 유사한 API를 제공하는 쿼리 빌더
 */

import { DatabaseClient } from "./postgres";
import { QueryResult } from "pg";

export interface WhereCondition {
  [key: string]:
    | any
    | {
        eq?: unknown;
        ne?: unknown;
        gt?: unknown;
        gte?: unknown;
        lt?: unknown;
        lte?: unknown;
        in?: unknown[];
        notIn?: unknown[];
        like?: string;
        ilike?: string;
        isNull?: boolean;
        isNotNull?: boolean;
      };
}

export interface QueryOptions {
  select?: string[];
  where?: WhereCondition;
  orderBy?: string | { [key: string]: "asc" | "desc" };
  limit?: number;
  offset?: number;
  include?: Record<string, unknown>;
}

/**
 * 동적 WHERE 절 생성기
 */
export class WhereBuilder {
  private conditions: string[] = [];
  private params: unknown[] = [];
  private paramIndex = 1;

  add(field: string, value: unknown): void {
    const quotedField = `"${field}"`; // Quote field names for case sensitivity

    if (value === null || value === undefined) {
      this.conditions.push(`${quotedField} IS NULL`);
      return;
    }

    if (typeof value === "object" && value !== null) {
      this.addComplexCondition(field, value);
    } else {
      this.conditions.push(`${quotedField} = $${this.paramIndex++}`);
      this.params.push(value);
    }
  }

  private addComplexCondition(field: string, condition: unknown): void {
    const quotedField = `"${field}"`; // Quote field names for case sensitivity

    if (condition.eq !== undefined) {
      this.conditions.push(`${quotedField} = $${this.paramIndex++}`);
      this.params.push(condition.eq);
    }

    if (condition.ne !== undefined) {
      this.conditions.push(`${quotedField} != $${this.paramIndex++}`);
      this.params.push(condition.ne);
    }

    if (condition.gt !== undefined) {
      this.conditions.push(`${quotedField} > $${this.paramIndex++}`);
      this.params.push(condition.gt);
    }

    if (condition.gte !== undefined) {
      this.conditions.push(`${quotedField} >= $${this.paramIndex++}`);
      this.params.push(condition.gte);
    }

    if (condition.lt !== undefined) {
      this.conditions.push(`${quotedField} < $${this.paramIndex++}`);
      this.params.push(condition.lt);
    }

    if (condition.lte !== undefined) {
      this.conditions.push(`${quotedField} <= $${this.paramIndex++}`);
      this.params.push(condition.lte);
    }

    if (condition.in !== undefined && Array.isArray(condition.in)) {
      const placeholders = condition.in
        .map(() => `$${this.paramIndex++}`)
        .join(", ");
      this.conditions.push(`${quotedField} IN (${placeholders})`);
      this.params.push(...condition.in);
    }

    if (condition.notIn !== undefined && Array.isArray(condition.notIn)) {
      const placeholders = condition.notIn
        .map(() => `$${this.paramIndex++}`)
        .join(", ");
      this.conditions.push(`${quotedField} NOT IN (${placeholders})`);
      this.params.push(...condition.notIn);
    }

    if (condition.like !== undefined) {
      this.conditions.push(`${quotedField} LIKE $${this.paramIndex++}`);
      this.params.push(condition.like);
    }

    if (condition.ilike !== undefined) {
      this.conditions.push(`${quotedField} ILIKE $${this.paramIndex++}`);
      this.params.push(condition.ilike);
    }

    if (condition.isNull === true) {
      this.conditions.push(`${quotedField} IS NULL`);
    } else if (condition.isNull === false) {
      this.conditions.push(`${quotedField} IS NOT NULL`);
    }
  }

  build(): { whereClause: string; params: unknown[]; nextParamIndex: number } {
    return {
      whereClause:
        this.conditions.length > 0 ? this.conditions.join(" AND ") : "",
      params: this.params,
      nextParamIndex: this.paramIndex,
    };
  }
}

/**
 * Query Builder 메인 클래스
 */
export class QueryBuilder {
  private tableName: string;

  constructor(tableName: string) {
    this.tableName = tableName;
  }

  /**
   * 단일 레코드 조회
   */
  async findUnique<T = any>(options: {
    where: WhereCondition;
    select?: string[];
  }): Promise<T | null> {
    const { where, select = ["*"] } = options;

    const whereBuilder = new WhereBuilder();
    Object.entries(where).forEach(([field, value]) => {
      whereBuilder.add(field, value);
    });

    const { whereClause, params } = whereBuilder.build();
    const selectClause = select.join(", ");

    let query = `SELECT ${selectClause} FROM ${this.tableName}`;
    if (whereClause) {
      query += ` WHERE ${whereClause}`;
    }
    query += " LIMIT 1";

    const result = await DatabaseClient.query<T>(query, params);
    return result.rows[0] || null;
  }

  /**
   * 첫 번째 레코드 조회
   */
  async findFirst<T = any>(options: QueryOptions = {}): Promise<T | null> {
    const results = await this.findMany<T>({ ...options, limit: 1 });
    return results[0] || null;
  }

  /**
   * 다중 레코드 조회
   */
  async findMany<T = any>(options: QueryOptions = {}): Promise<T[]> {
    const {
      select = ["*"],
      where = {},
      orderBy,
      limit,
      offset,
      include,
    } = options;

    // Quote column names to preserve case sensitivity
    const quotedSelect = select.map((col) => (col === "*" ? col : `"${col}"`));
    let query = `SELECT ${quotedSelect.join(", ")} FROM ${this.tableName}`;
    const params: unknown[] = [];
    let paramIndex = 1;

    // WHERE 절 처리
    if (Object.keys(where).length > 0) {
      const whereBuilder = new WhereBuilder();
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

    // ORDER BY 절 처리
    if (orderBy) {
      if (typeof orderBy === "string") {
        query += ` ORDER BY "${orderBy}"`;
      } else {
        const orderClauses = Object.entries(orderBy).map(
          ([field, direction]) => `"${field}" ${direction.toUpperCase()}`,
        );
        query += ` ORDER BY ${orderClauses.join(", ")}`;
      }
    }

    // LIMIT 처리
    if (limit) {
      query += ` LIMIT $${paramIndex++}`;
      params.push(limit);
    }

    // OFFSET 처리
    if (offset) {
      query += ` OFFSET $${paramIndex++}`;
      params.push(offset);
    }

    const result = await DatabaseClient.query<T>(query, params);
    return result.rows;
  }

  /**
   * 레코드 생성
   */
  async create<T = any>(options: {
    data: Record<string, unknown>;
    select?: string[];
  }): Promise<T> {
    const { data, select = ["*"] } = options;
    const keys = Object.keys(data);
    const values = Object.values(data);
    const placeholders = keys.map((_, index) => `$${index + 1}`).join(", ");
    const quotedKeys = keys.map((key) => `"${key}"`);
    const quotedSelect = select.map((col) => (col === "*" ? col : `"${col}"`));

    const query = `
      INSERT INTO ${this.tableName} (${quotedKeys.join(", ")}) 
      VALUES (${placeholders}) 
      RETURNING ${quotedSelect.join(", ")}
    `;

    const result = await DatabaseClient.execute<T>(query, values);
    return result.rows[0];
  }

  /**
   * 다중 레코드 생성
   */
  async createMany(options: {
    data: Record<string, unknown>[];
    skipDuplicates?: boolean;
  }): Promise<{ count: number }> {
    const { data, skipDuplicates = false } = options;

    if (data.length === 0) {
      return { count: 0 };
    }

    const keys = Object.keys(data[0]);
    const quotedKeys = keys.map((key) => `"${key}"`);
    const valueGroups = data.map((item, rowIndex) =>
      keys
        .map((_, colIndex) => `$${rowIndex * keys.length + colIndex + 1}`)
        .join(", "),
    );

    const values = data.flatMap((item) => keys.map((key) => item[key]));

    let query = `
      INSERT INTO ${this.tableName} (${quotedKeys.join(", ")}) 
      VALUES ${valueGroups.map((group) => `(${group})`).join(", ")}
    `;

    if (skipDuplicates) {
      query += " ON CONFLICT DO NOTHING";
    }

    const result = await DatabaseClient.execute(query, values);
    return { count: result.rowCount || 0 };
  }

  /**
   * 레코드 업데이트
   */
  async update<T = any>(options: {
    where: WhereCondition;
    data: Record<string, unknown>;
    select?: string[];
  }): Promise<T | null> {
    const { where, data, select = ["*"] } = options;

    const dataKeys = Object.keys(data);
    const dataValues = Object.values(data);

    const whereBuilder = new WhereBuilder();
    Object.entries(where).forEach(([field, value]) => {
      whereBuilder.add(field, value);
    });

    const {
      whereClause,
      params: whereParams,
      nextParamIndex,
    } = whereBuilder.build();

    const setClause = dataKeys
      .map((key, index) => `"${key}" = $${nextParamIndex + index}`)
      .join(", ");
    const quotedSelect = select.map((col) => (col === "*" ? col : `"${col}"`));

    const query = `
      UPDATE ${this.tableName} 
      SET ${setClause} 
      WHERE ${whereClause} 
      RETURNING ${quotedSelect.join(", ")}
    `;

    const result = await DatabaseClient.execute<T>(query, [
      ...whereParams,
      ...dataValues,
    ]);
    return result.rows[0] || null;
  }

  /**
   * 다중 레코드 업데이트
   */
  async updateMany(options: {
    where: WhereCondition;
    data: Record<string, unknown>;
  }): Promise<{ count: number }> {
    const { where, data } = options;

    const dataKeys = Object.keys(data);
    const dataValues = Object.values(data);

    const whereBuilder = new WhereBuilder();
    Object.entries(where).forEach(([field, value]) => {
      whereBuilder.add(field, value);
    });

    const {
      whereClause,
      params: whereParams,
      nextParamIndex,
    } = whereBuilder.build();

    const setClause = dataKeys
      .map((key, index) => `"${key}" = $${nextParamIndex + index}`)
      .join(", ");

    const query = `
      UPDATE ${this.tableName} 
      SET ${setClause} 
      WHERE ${whereClause}
    `;

    const result = await DatabaseClient.execute(query, [
      ...whereParams,
      ...dataValues,
    ]);
    return { count: result.rowCount || 0 };
  }

  /**
   * 레코드 삭제
   */
  async delete<T = any>(options: {
    where: WhereCondition;
    select?: string[];
  }): Promise<T | null> {
    const { where, select = ["*"] } = options;

    const whereBuilder = new WhereBuilder();
    Object.entries(where).forEach(([field, value]) => {
      whereBuilder.add(field, value);
    });

    const { whereClause, params } = whereBuilder.build();

    const quotedSelect = select.map((col) => (col === "*" ? col : `"${col}"`));
    const query = `
      DELETE FROM ${this.tableName} 
      WHERE ${whereClause} 
      RETURNING ${quotedSelect.join(", ")}
    `;

    const result = await DatabaseClient.execute<T>(query, params);
    return result.rows[0] || null;
  }

  /**
   * 다중 레코드 삭제
   */
  async deleteMany(options: {
    where: WhereCondition;
  }): Promise<{ count: number }> {
    const { where } = options;

    const whereBuilder = new WhereBuilder();
    Object.entries(where).forEach(([field, value]) => {
      whereBuilder.add(field, value);
    });

    const { whereClause, params } = whereBuilder.build();

    const query = `DELETE FROM ${this.tableName} WHERE ${whereClause}`;
    const result = await DatabaseClient.execute(query, params);
    return { count: result.rowCount || 0 };
  }

  /**
   * Upsert (INSERT or UPDATE)
   */
  async upsert<T = any>(options: {
    where: WhereCondition;
    create: Record<string, unknown>;
    update: Record<string, unknown>;
    select?: string[];
  }): Promise<T> {
    const { where, create, update, select = ["*"] } = options;

    // 먼저 레코드 존재 여부 확인
    const existing = await this.findUnique({ where });

    if (existing) {
      // 업데이트
      return (await this.update({ where, data: update, select }))!;
    } else {
      // 생성
      return await this.create({ data: { ...create, ...where }, select });
    }
  }

  /**
   * 레코드 개수 조회
   */
  async count(options: { where?: WhereCondition } = {}): Promise<number> {
    const { where = {} } = options;

    let query = `SELECT COUNT(*) as count FROM ${this.tableName}`;
    const params: unknown[] = [];

    if (Object.keys(where).length > 0) {
      const whereBuilder = new WhereBuilder();
      Object.entries(where).forEach(([field, value]) => {
        whereBuilder.add(field, value);
      });

      const { whereClause, params: whereParams } = whereBuilder.build();
      if (whereClause) {
        query += ` WHERE ${whereClause}`;
        params.push(...whereParams);
      }
    }

    const result = await DatabaseClient.query<{ count: string }>(query, params);
    return parseInt(result.rows[0].count, 10);
  }

  /**
   * 집계 함수
   */
  async aggregate<T = any>(options: {
    where?: WhereCondition;
    _count?: boolean | { [key: string]: boolean };
    _avg?: { [key: string]: boolean };
    _sum?: { [key: string]: boolean };
    _min?: { [key: string]: boolean };
    _max?: { [key: string]: boolean };
  }): Promise<T> {
    const { where = {}, _count, _avg, _sum, _min, _max } = options;

    const selections: string[] = [];

    if (_count === true) {
      selections.push("COUNT(*) as _count");
    } else if (typeof _count === "object") {
      Object.entries(_count).forEach(([field, enabled]) => {
        if (enabled) {
          selections.push(`COUNT(${field}) as _count_${field}`);
        }
      });
    }

    if (_avg) {
      Object.entries(_avg).forEach(([field, enabled]) => {
        if (enabled) {
          selections.push(`AVG(${field}) as _avg_${field}`);
        }
      });
    }

    if (_sum) {
      Object.entries(_sum).forEach(([field, enabled]) => {
        if (enabled) {
          selections.push(`SUM(${field}) as _sum_${field}`);
        }
      });
    }

    if (_min) {
      Object.entries(_min).forEach(([field, enabled]) => {
        if (enabled) {
          selections.push(`MIN(${field}) as _min_${field}`);
        }
      });
    }

    if (_max) {
      Object.entries(_max).forEach(([field, enabled]) => {
        if (enabled) {
          selections.push(`MAX(${field}) as _max_${field}`);
        }
      });
    }

    let query = `SELECT ${selections.join(", ")} FROM ${this.tableName}`;
    const params: unknown[] = [];

    if (Object.keys(where).length > 0) {
      const whereBuilder = new WhereBuilder();
      Object.entries(where).forEach(([field, value]) => {
        whereBuilder.add(field, value);
      });

      const { whereClause, params: whereParams } = whereBuilder.build();
      if (whereClause) {
        query += ` WHERE ${whereClause}`;
        params.push(...whereParams);
      }
    }

    const result = await DatabaseClient.query<T>(query, params);
    return result.rows[0];
  }
}

/**
 * 모델별 쿼리 빌더 팩토리
 */
export function createQueryBuilder(tableName: string): QueryBuilder {
  return new QueryBuilder(tableName);
}
