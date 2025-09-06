import Redis from "ioredis";
import { Campaign } from "@/types/api";

import { logger } from '../logger/production-logger';
/**
 * 캠페인 전용 Redis 캐싱 레이어
 * 좋아요, 지원자 수 등 실시간 데이터 캐싱
 */
export class CampaignCache {
  private static instance: CampaignCache;
  private redis: Redis;

  // 캐시 키 프리픽스
  private readonly KEYS = {
    CAMPAIGN_LIST: "campaigns:list",
    CAMPAIGN_DETAIL: "campaigns:detail",
    CAMPAIGN_STATS: "campaigns:stats",
    CAMPAIGN_LIKES: "campaigns:likes",
    CAMPAIGN_APPLICATIONS: "campaigns:applications",
  };

  // TTL 설정 (초 단위)
  private readonly TTL = {
    LIST: 60, // 목록: 1분
    DETAIL: 300, // 상세: 5분
    STATS: 30, // 통계: 30초
  };

  private constructor() {
    this.redis = new Redis({
      host: process.env.REDIS_HOST || "localhost",
      port: parseInt(process.env.REDIS_PORT || "6379"),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || "0"),
      retryStrategy: (times) => Math.min(times * 50, 2000),
      enableOfflineQueue: true,
      maxRetriesPerRequest: 3,
    });

    this.redis.on("error", (error) => {
      logger.error("Redis connection error:", error);
    });
  }

  static getInstance(): CampaignCache {
    if (!CampaignCache.instance) {
      CampaignCache.instance = new CampaignCache();
    }
    return CampaignCache.instance;
  }

  /**
   * 캠페인 목록 캐싱
   */
  async getCampaignList(key: string): Promise<any | null> {
    try {
      const cached = await this.redis.get(`${this.KEYS.CAMPAIGN_LIST}:${key}`);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      logger.error("Cache get error:", error);
      return null;
    }
  }

  async setCampaignList(key: string, data: unknown): Promise<void> {
    try {
      await this.redis.setex(
        `${this.KEYS.CAMPAIGN_LIST}:${key}`,
        this.TTL.LIST,
        JSON.stringify(data),
      );
    } catch (error) {
      logger.error("Cache set error:", error);
    }
  }

  /**
   * 캠페인 상세 캐싱
   */
  async getCampaignDetail(id: string): Promise<Campaign | null> {
    try {
      const cached = await this.redis.get(`${this.KEYS.CAMPAIGN_DETAIL}:${id}`);
      return cached ? JSON.parse(cached) : null;
    } catch (error) {
      logger.error("Cache get error:", error);
      return null;
    }
  }

  async setCampaignDetail(id: string, data: Campaign): Promise<void> {
    try {
      await this.redis.setex(
        `${this.KEYS.CAMPAIGN_DETAIL}:${id}`,
        this.TTL.DETAIL,
        JSON.stringify(data),
      );
    } catch (error) {
      logger.error("Cache set error:", error);
    }
  }

  /**
   * 캠페인 통계 캐싱 (좋아요, 지원자 수)
   */
  async getCampaignStats(
    id: string,
  ): Promise<{ likes: number; applications: number } | null> {
    try {
      const [likes, applications] = await Promise.all([
        this.redis.get(`${this.KEYS.CAMPAIGN_LIKES}:${id}`),
        this.redis.get(`${this.KEYS.CAMPAIGN_APPLICATIONS}:${id}`),
      ]);

      if (likes === null || applications === null) return null;

      return {
        likes: parseInt(likes),
        applications: parseInt(applications),
      };
    } catch (error) {
      logger.error("Cache get error:", error);
      return null;
    }
  }

  async setCampaignStats(
    id: string,
    stats: { likes: number; applications: number },
  ): Promise<void> {
    try {
      const pipeline = this.redis.pipeline();

      pipeline.setex(
        `${this.KEYS.CAMPAIGN_LIKES}:${id}`,
        this.TTL.STATS,
        stats.likes,
      );

      pipeline.setex(
        `${this.KEYS.CAMPAIGN_APPLICATIONS}:${id}`,
        this.TTL.STATS,
        stats.applications,
      );

      await pipeline.exec();
    } catch (error) {
      logger.error("Cache set error:", error);
    }
  }

  /**
   * 좋아요 수 증가/감소 (원자적 연산)
   */
  async incrementLikes(
    campaignId: string,
    increment: boolean = true,
  ): Promise<number> {
    try {
      const key = `${this.KEYS.CAMPAIGN_LIKES}:${campaignId}`;

      if (increment) {
        return await this.redis.incr(key);
      } else {
        return await this.redis.decr(key);
      }
    } catch (error) {
      logger.error("Cache increment error:", error);
      return 0;
    }
  }

  /**
   * 지원자 수 증가 (원자적 연산)
   */
  async incrementApplications(campaignId: string): Promise<number> {
    try {
      const key = `${this.KEYS.CAMPAIGN_APPLICATIONS}:${campaignId}`;
      return await this.redis.incr(key);
    } catch (error) {
      logger.error("Cache increment error:", error);
      return 0;
    }
  }

  /**
   * 캐시 무효화
   */
  async invalidateCampaign(id: string): Promise<void> {
    try {
      const keys = [
        `${this.KEYS.CAMPAIGN_DETAIL}:${id}`,
        `${this.KEYS.CAMPAIGN_STATS}:${id}`,
        `${this.KEYS.CAMPAIGN_LIKES}:${id}`,
        `${this.KEYS.CAMPAIGN_APPLICATIONS}:${id}`,
      ];

      await this.redis.del(...keys);

      // 목록 캐시도 무효화 (패턴 매칭)
      const listKeys = await this.redis.keys(`${this.KEYS.CAMPAIGN_LIST}:*`);
      if (listKeys.length > 0) {
        await this.redis.del(...listKeys);
      }
    } catch (error) {
      logger.error("Cache invalidate error:", error);
    }
  }

  /**
   * 전체 캐시 클리어 (주의: 개발용)
   */
  async clearAll(): Promise<void> {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Cannot clear cache in production");
    }

    try {
      const keys = await this.redis.keys("campaigns:*");
      if (keys.length > 0) {
        await this.redis.del(...keys);
      }
    } catch (error) {
      logger.error("Cache clear error:", error);
    }
  }

  /**
   * 캐시 상태 확인
   */
  async getStats(): Promise<{
    connected: boolean;
    keys: number;
    memory: string;
  }> {
    try {
      const info = await this.redis.info("memory");
      const keys = await this.redis.dbsize();

      return {
        connected: true,
        keys,
        memory: info.match(/used_memory_human:(.+)/)?.[1] || "unknown",
      };
    } catch (error) {
      return {
        connected: false,
        keys: 0,
        memory: "unknown",
      };
    }
  }

  /**
   * 연결 종료
   */
  async disconnect(): Promise<void> {
    await this.redis.quit();
  }
}

// 싱글톤 인스턴스 export
export const campaignCache = CampaignCache.getInstance();
