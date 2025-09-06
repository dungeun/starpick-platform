import { logger } from '../logger/production-logger';

/**
 * 통합 캐시 서비스
 * 캠페인, 언어팩, UI 섹션 데이터를 통합 관리
 */

interface UnifiedCache {
  campaigns: Record<string, CampaignData>;
  languagePacks: Record<string, LanguagePackData>;
  uiSections: Record<string, UISectionData>;
  metadata: CacheMetadata;
}

interface CampaignData {
  id: string;
  translations: {
    title: Record<string, string>;
    description: Record<string, string>;
    requirements: Record<string, string>;
    hashtags: Record<string, string>;
  };
  business: {
    id: string;
    name: string;
  };
  category: {
    id: string | null;
    name: string;
    slug: string;
  };
  platform: string;
  budget: number;
  targetFollowers: number;
  startDate: string;
  endDate: string;
  status: string;
  imageUrl: string | null;
  maxApplicants: number;
  stats: {
    applications: number;
    views: number;
  };
  createdAt: string;
  updatedAt: string;
}

interface LanguagePackData {
  ko: string;
  en: string;
  jp: string;
  category: string;
  description?: string;
}

interface UISectionData {
  id: string;
  page: string;
  type: string;
  order: number;
  content: unknown;
  settings: unknown;
  translations?: unknown;
}

interface CacheMetadata {
  generatedAt: string;
  totalCampaigns: number;
  totalLanguagePacks: number;
  totalUISections: number;
  languages: string[];
  version: string;
}

class UnifiedCacheService {
  private cache: UnifiedCache | null = null;
  private lastFetch: number = 0;
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5분
  private readonly API_BASE = "/api/cache/unified";

  /**
   * 언어 코드 정규화 (ja → jp)
   */
  private normalizeLanguageCode(lang: string): string {
    return lang === "ja" ? "jp" : lang;
  }

  /**
   * 캐시 데이터 가져오기
   */
  async getCache(forceRefresh = false): Promise<UnifiedCache> {
    const now = Date.now();

    // 캐시가 유효한 경우 재사용
    if (!forceRefresh && this.cache && now - this.lastFetch < this.CACHE_TTL) {
      return this.cache;
    }

    try {
      const response = await fetch(`${this.API_BASE}?type=all`);
      if (!response.ok) {
        throw new Error(`캐시 로드 실패: ${response.statusText}`);
      }

      this.cache = await response.json();
      this.lastFetch = now;

      return this.cache!;
    } catch (error) {
      logger.error("캐시 로드 오류:", error);

      // 폴백: 빈 캐시 반환
      if (!this.cache) {
        this.cache = {
          campaigns: {},
          languagePacks: {},
          uiSections: {},
          metadata: {
            generatedAt: new Date().toISOString(),
            totalCampaigns: 0,
            totalLanguagePacks: 0,
            totalUISections: 0,
            languages: ["ko", "en", "jp"],
            version: "2.0.0",
          },
        };
      }

      return this.cache;
    }
  }

  /**
   * 캠페인 데이터 가져오기
   */
  async getCampaigns(options?: {
    language?: string;
    category?: string;
    status?: string;
    limit?: number;
  }): Promise<CampaignData[]> {
    const cache = await this.getCache();
    let campaigns = Object.values(cache.campaigns);

    // 필터링
    if (options?.category) {
      campaigns = campaigns.filter((c) => c.category.slug === options.category);
    }

    if (options?.status) {
      campaigns = campaigns.filter((c) => c.status === options.status);
    }

    // 정렬 (최신순)
    campaigns.sort(
      (a, b) =>
        new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

    // 제한
    if (options?.limit) {
      campaigns = campaigns.slice(0, options.limit);
    }

    return campaigns;
  }

  /**
   * 특정 캠페인 가져오기
   */
  async getCampaign(id: string): Promise<CampaignData | null> {
    const cache = await this.getCache();
    return cache.campaigns[id] || null;
  }

  /**
   * 언어팩 데이터 가져오기
   */
  async getLanguagePack(key: string): Promise<LanguagePackData | null> {
    const cache = await this.getCache();
    return cache.languagePacks[key] || null;
  }

  /**
   * 카테고리별 언어팩 가져오기
   */
  async getLanguagePacksByCategory(
    category: string,
  ): Promise<Record<string, LanguagePackData>> {
    const cache = await this.getCache();
    const filtered: Record<string, LanguagePackData> = {};

    Object.entries(cache.languagePacks).forEach(([key, pack]) => {
      if (pack.category === category) {
        filtered[key] = pack;
      }
    });

    return filtered;
  }

  /**
   * UI 섹션 데이터 가져오기
   */
  async getUISections(page?: string): Promise<UISectionData[]> {
    const cache = await this.getCache();
    let sections = Object.values(cache.uiSections);

    if (page) {
      sections = sections.filter((s) => s.page === page);
    }

    // 순서대로 정렬
    sections.sort((a, b) => a.order - b.order);

    return sections;
  }

  /**
   * 번역 텍스트 가져오기 (언어 코드 정규화 포함)
   */
  getTranslation(
    data: { translations?: unknown } | any,
    field: string,
    language: string,
  ): string {
    const lang = this.normalizeLanguageCode(language);

    if (data.translations && data.translations[field]) {
      return (
        data.translations[field][lang] || data.translations[field].ko || ""
      );
    }

    return "";
  }

  /**
   * 캐시 재생성 (관리자 전용)
   */
  async regenerateCache(authToken: string): Promise<boolean> {
    try {
      const response = await fetch(`${this.API_BASE}/regenerate`, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${authToken}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        throw new Error(`캐시 재생성 실패: ${response.statusText}`);
      }

      // 캐시 무효화
      this.cache = null;
      this.lastFetch = 0;

      return true;
    } catch (error) {
      logger.error("캐시 재생성 오류:", error);
      return false;
    }
  }

  /**
   * 메모리 캐시 클리어
   */
  clearMemoryCache(): void {
    this.cache = null;
    this.lastFetch = 0;
  }
}

// 싱글톤 인스턴스
export const unifiedCacheService = new UnifiedCacheService();

// 편의 함수 export
export const getUnifiedCache = () => unifiedCacheService.getCache();
export const getCachedCampaigns = (options?: unknown) =>
  unifiedCacheService.getCampaigns(options);
export const getCachedCampaign = (id: string) =>
  unifiedCacheService.getCampaign(id);
export const getCachedLanguagePack = (key: string) =>
  unifiedCacheService.getLanguagePack(key);
export const getCachedUISections = (page?: string) =>
  unifiedCacheService.getUISections(page);
