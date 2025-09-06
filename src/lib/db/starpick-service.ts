/**
 * StarPick 데이터베이스 서비스
 * PostgreSQL 직접 사용 (Prisma 없음)
 */

import { DatabaseClient } from './postgres';
import bcrypt from 'bcryptjs';

// 타입 정의
export interface User {
  id: number;
  email: string;
  password: string;
  name: string;
  type: 'ENTERTAINER' | 'CLIENT' | 'ADMIN';
  phone?: string;
  created_at: Date;
  updated_at: Date;
}

export interface EntertainerProfile {
  id: number;
  user_id: number;
  category: 'SINGER' | 'MC' | 'COMEDIAN' | 'ACTOR' | 'MODEL' | 'DANCER' | 
            'MAGICIAN' | 'BAND' | 'DJ' | 'TROT' | 'INFLUENCER';
  description?: string;
  profile_image?: string;
  price_per_event?: number;
  instagram?: string;
  instagram_followers: number;
  youtube?: string;
  youtube_subscribers: number;
  tiktok?: string;
  tiktok_followers: number;
  naver_blog?: string;
  naver_blog_followers: number;
  total_followers: number;
  rating: number;
  total_events: number;
  created_at: Date;
  updated_at: Date;
}

export interface ClientProfile {
  id: number;
  user_id: number;
  company_name?: string;
  business_number?: string;
  address?: string;
  description?: string;
  created_at: Date;
  updated_at: Date;
}

export interface Event {
  id: number;
  client_id: number;
  entertainer_id?: number;
  title: string;
  description?: string;
  event_date: Date;
  event_time?: string;
  location?: string;
  budget?: number;
  status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';
  duration_hours: number;
  audience_size?: number;
  event_type?: string;
  special_requirements?: string;
  created_at: Date;
  updated_at: Date;
}

export class StarPickService {
  // ============ 사용자 관련 ============
  
  /**
   * 이메일로 사용자 찾기
   */
  static async findUserByEmail(email: string): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE email = $1 LIMIT 1';
    const result = await DatabaseClient.query<User>(query, [email]);
    return result.rows[0] || null;
  }

  /**
   * 사용자 ID로 찾기
   */
  static async findUserById(id: number): Promise<User | null> {
    const query = 'SELECT * FROM users WHERE id = $1 LIMIT 1';
    const result = await DatabaseClient.query<User>(query, [id]);
    return result.rows[0] || null;
  }

  /**
   * 새 사용자 생성
   */
  static async createUser(data: {
    email: string;
    password: string;
    name: string;
    type: 'ENTERTAINER' | 'CLIENT' | 'ADMIN';
    phone?: string;
  }): Promise<User> {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    
    const query = `
      INSERT INTO users (email, password, name, type, phone)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    
    const result = await DatabaseClient.execute<User>(
      query, 
      [data.email, hashedPassword, data.name, data.type, data.phone]
    );
    
    return result.rows[0];
  }

  /**
   * 로그인 검증
   */
  static async verifyLogin(email: string, password: string): Promise<User | null> {
    const user = await this.findUserByEmail(email);
    if (!user) return null;
    
    const isValid = await bcrypt.compare(password, user.password);
    if (!isValid) return null;
    
    return user;
  }

  // ============ 연예인 프로필 관련 ============

  /**
   * 연예인 프로필 조회
   */
  static async getEntertainerProfile(userId: number): Promise<EntertainerProfile | null> {
    const query = 'SELECT * FROM entertainer_profiles WHERE user_id = $1 LIMIT 1';
    const result = await DatabaseClient.query<EntertainerProfile>(query, [userId]);
    return result.rows[0] || null;
  }

  /**
   * 연예인 목록 조회 (필터링 포함)
   */
  static async getEntertainers(options: {
    category?: string;
    minPrice?: number;
    maxPrice?: number;
    minRating?: number;
    orderBy?: 'rating' | 'price' | 'followers';
    limit?: number;
    offset?: number;
  } = {}): Promise<{ entertainers: any[]; total: number }> {
    const { category, minPrice, maxPrice, minRating, orderBy = 'rating', limit = 10, offset = 0 } = options;
    
    let whereConditions: string[] = [];
    let params: any[] = [];
    let paramIndex = 1;

    if (category) {
      whereConditions.push(`ep.category = $${paramIndex++}`);
      params.push(category);
    }

    if (minPrice !== undefined) {
      whereConditions.push(`ep.price_per_event >= $${paramIndex++}`);
      params.push(minPrice);
    }

    if (maxPrice !== undefined) {
      whereConditions.push(`ep.price_per_event <= $${paramIndex++}`);
      params.push(maxPrice);
    }

    if (minRating !== undefined) {
      whereConditions.push(`ep.rating >= $${paramIndex++}`);
      params.push(minRating);
    }

    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}` 
      : '';

    const orderByColumn = {
      'rating': 'ep.rating DESC',
      'price': 'ep.price_per_event ASC',
      'followers': 'ep.total_followers DESC'
    }[orderBy];

    // 총 개수 조회
    const countQuery = `
      SELECT COUNT(*) as total
      FROM entertainer_profiles ep
      ${whereClause}
    `;
    const countResult = await DatabaseClient.query<{ total: string }>(countQuery, params);
    const total = parseInt(countResult.rows[0].total, 10);

    // 실제 데이터 조회
    const dataQuery = `
      SELECT 
        u.id, u.name, u.email, u.phone,
        ep.*
      FROM entertainer_profiles ep
      JOIN users u ON ep.user_id = u.id
      ${whereClause}
      ORDER BY ${orderByColumn}
      LIMIT $${paramIndex++}
      OFFSET $${paramIndex++}
    `;
    
    const dataResult = await DatabaseClient.query(
      dataQuery, 
      [...params, limit, offset]
    );

    return {
      entertainers: dataResult.rows,
      total
    };
  }

  /**
   * 연예인 프로필 생성/업데이트
   */
  static async upsertEntertainerProfile(
    userId: number, 
    data: Partial<EntertainerProfile>
  ): Promise<EntertainerProfile> {
    // 기존 프로필 확인
    const existing = await this.getEntertainerProfile(userId);
    
    if (existing) {
      // 업데이트
      const updateFields = Object.keys(data)
        .filter(key => key !== 'id' && key !== 'user_id')
        .map((key, index) => `${key} = $${index + 2}`)
        .join(', ');
      
      const query = `
        UPDATE entertainer_profiles 
        SET ${updateFields}
        WHERE user_id = $1
        RETURNING *
      `;
      
      const values = [userId, ...Object.values(data).filter((_, index) => {
        const key = Object.keys(data)[index];
        return key !== 'id' && key !== 'user_id';
      })];
      
      const result = await DatabaseClient.execute<EntertainerProfile>(query, values);
      return result.rows[0];
    } else {
      // 새로 생성
      const keys = ['user_id', ...Object.keys(data).filter(k => k !== 'id')];
      const placeholders = keys.map((_, index) => `$${index + 1}`).join(', ');
      
      const query = `
        INSERT INTO entertainer_profiles (${keys.join(', ')})
        VALUES (${placeholders})
        RETURNING *
      `;
      
      const values = [userId, ...Object.values(data).filter((_, index) => {
        const key = Object.keys(data)[index];
        return key !== 'id';
      })];
      
      const result = await DatabaseClient.execute<EntertainerProfile>(query, values);
      return result.rows[0];
    }
  }

  // ============ 이벤트 관련 ============

  /**
   * 이벤트 생성
   */
  static async createEvent(data: {
    client_id: number;
    entertainer_id?: number;
    title: string;
    description?: string;
    event_date: Date;
    event_time?: string;
    location?: string;
    budget?: number;
    duration_hours?: number;
    audience_size?: number;
    event_type?: string;
    special_requirements?: string;
  }): Promise<Event> {
    const keys = Object.keys(data);
    const placeholders = keys.map((_, index) => `$${index + 1}`).join(', ');
    
    const query = `
      INSERT INTO events (${keys.join(', ')})
      VALUES (${placeholders})
      RETURNING *
    `;
    
    const result = await DatabaseClient.execute<Event>(query, Object.values(data));
    return result.rows[0];
  }

  /**
   * 이벤트 목록 조회
   */
  static async getEvents(options: {
    client_id?: number;
    entertainer_id?: number;
    status?: string;
    limit?: number;
    offset?: number;
  } = {}): Promise<{ events: Event[]; total: number }> {
    const { client_id, entertainer_id, status, limit = 10, offset = 0 } = options;
    
    let whereConditions: string[] = [];
    let params: any[] = [];
    let paramIndex = 1;

    if (client_id) {
      whereConditions.push(`client_id = $${paramIndex++}`);
      params.push(client_id);
    }

    if (entertainer_id) {
      whereConditions.push(`entertainer_id = $${paramIndex++}`);
      params.push(entertainer_id);
    }

    if (status) {
      whereConditions.push(`status = $${paramIndex++}`);
      params.push(status);
    }

    const whereClause = whereConditions.length > 0 
      ? `WHERE ${whereConditions.join(' AND ')}` 
      : '';

    // 총 개수 조회
    const countQuery = `SELECT COUNT(*) as total FROM events ${whereClause}`;
    const countResult = await DatabaseClient.query<{ total: string }>(countQuery, params);
    const total = parseInt(countResult.rows[0].total, 10);

    // 실제 데이터 조회
    const dataQuery = `
      SELECT * FROM events
      ${whereClause}
      ORDER BY event_date DESC, created_at DESC
      LIMIT $${paramIndex++}
      OFFSET $${paramIndex++}
    `;
    
    const dataResult = await DatabaseClient.query<Event>(
      dataQuery, 
      [...params, limit, offset]
    );

    return {
      events: dataResult.rows,
      total
    };
  }

  /**
   * 이벤트 상태 업데이트
   */
  static async updateEventStatus(
    eventId: number, 
    status: 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED'
  ): Promise<Event | null> {
    const query = `
      UPDATE events 
      SET status = $2, updated_at = CURRENT_TIMESTAMP
      WHERE id = $1
      RETURNING *
    `;
    
    const result = await DatabaseClient.execute<Event>(query, [eventId, status]);
    return result.rows[0] || null;
  }

  // ============ 리뷰 관련 ============

  /**
   * 리뷰 생성
   */
  static async createReview(data: {
    event_id: number;
    reviewer_id: number;
    entertainer_id: number;
    rating: number;
    comment?: string;
  }): Promise<any> {
    const query = `
      INSERT INTO reviews (event_id, reviewer_id, entertainer_id, rating, comment)
      VALUES ($1, $2, $3, $4, $5)
      RETURNING *
    `;
    
    const result = await DatabaseClient.execute(
      query, 
      [data.event_id, data.reviewer_id, data.entertainer_id, data.rating, data.comment]
    );
    
    // 연예인 평점 업데이트
    await this.updateEntertainerRating(data.entertainer_id);
    
    return result.rows[0];
  }

  /**
   * 연예인 평점 업데이트
   */
  static async updateEntertainerRating(entertainerId: number): Promise<void> {
    const query = `
      UPDATE entertainer_profiles
      SET rating = (
        SELECT AVG(rating)::DECIMAL(3,2)
        FROM reviews
        WHERE entertainer_id = $1
      )
      WHERE user_id = $1
    `;
    
    await DatabaseClient.execute(query, [entertainerId]);
  }

  // ============ 통계 관련 ============

  /**
   * 대시보드 통계
   */
  static async getDashboardStats(): Promise<{
    totalUsers: number;
    totalEntertainers: number;
    totalClients: number;
    totalEvents: number;
    pendingEvents: number;
    confirmedEvents: number;
    topEntertainers: any[];
  }> {
    const stats = await DatabaseClient.transaction(async (client) => {
      // 사용자 통계
      const userStats = await client.query(`
        SELECT 
          COUNT(*) FILTER (WHERE type = 'ENTERTAINER') as entertainers,
          COUNT(*) FILTER (WHERE type = 'CLIENT') as clients,
          COUNT(*) as total
        FROM users
      `);
      
      // 이벤트 통계
      const eventStats = await client.query(`
        SELECT 
          COUNT(*) as total,
          COUNT(*) FILTER (WHERE status = 'PENDING') as pending,
          COUNT(*) FILTER (WHERE status = 'CONFIRMED') as confirmed
        FROM events
      `);
      
      // 인기 연예인 TOP 5
      const topEntertainers = await client.query(`
        SELECT 
          u.name, 
          ep.category, 
          ep.rating,
          ep.total_followers,
          ep.total_events
        FROM entertainer_profiles ep
        JOIN users u ON ep.user_id = u.id
        ORDER BY ep.rating DESC, ep.total_followers DESC
        LIMIT 5
      `);
      
      return {
        totalUsers: parseInt(userStats.rows[0].total),
        totalEntertainers: parseInt(userStats.rows[0].entertainers),
        totalClients: parseInt(userStats.rows[0].clients),
        totalEvents: parseInt(eventStats.rows[0].total),
        pendingEvents: parseInt(eventStats.rows[0].pending),
        confirmedEvents: parseInt(eventStats.rows[0].confirmed),
        topEntertainers: topEntertainers.rows
      };
    });
    
    return stats;
  }
}

export default StarPickService;