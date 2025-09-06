/**
 * StarPick 프리로딩 서비스 - JSON 기반
 * 연예인 매칭 플랫폼을 위한 데이터 로드
 */

import fs from "fs/promises";
import path from "path";
import {
  loadHomepageData,
  transformToUISection,
  preloadStaticTexts,
  StaticUITexts,
} from "@/lib/cache/json-loader";
import { LanguageCode } from "@/types/global";

export interface PreloadedData {
  entertainers: unknown[];
  sections: unknown[];
  languagePacks: Record<string, unknown>;
  staticUITexts: Record<LanguageCode, StaticUITexts | null>;
  categoryStats: Record<string, number>;
  metadata: {
    totalEntertainers: number;
    loadTime: number;
    cached: boolean;
    source?: string;
  };
}

// 메모리 캐시
let preloadedCache: PreloadedData | null = null;
let cacheTimestamp: number = 0;
const CACHE_TTL = 5 * 60 * 1000; // 5분 캐시

/**
 * StarPick 홈페이지 데이터 프리로드 (JSON 기반)
 */
export async function preloadHomePageData(): Promise<PreloadedData> {
  const startTime = Date.now();

  // 캐시 확인
  if (preloadedCache && Date.now() - cacheTimestamp < CACHE_TTL) {
    console.log("Returning cached preloaded data");
    return {
      ...preloadedCache,
      metadata: {
        ...preloadedCache.metadata,
        cached: true,
        loadTime: Date.now() - startTime,
        source: "cache",
      },
    };
  }

  try {
    // StarPick 샘플 연예인 데이터
    const entertainersData = [
      {
        id: "ent-1",
        stageName: "김스타",
        category: "singer",
        profileImageUrl: "",
        averageRating: 4.9,
        ratingCount: 89,
        specialties: ["발라드", "댄스", "OST"],
        trustBadge: "verified",
        isPopular: true,
        isNew: false,
        priceRange: "premium"
      },
      {
        id: "ent-2",
        stageName: "최사회자",
        category: "mc",
        profileImageUrl: "",
        averageRating: 4.8,
        ratingCount: 67,
        specialties: ["웨딩", "기업행사", "콘서트"],
        trustBadge: "verified",
        isPopular: false,
        isNew: true,
        priceRange: "standard"
      },
      {
        id: "ent-3",
        stageName: "정웃음",
        category: "comedian",
        profileImageUrl: "",
        averageRating: 4.7,
        ratingCount: 45,
        specialties: ["스탠드업", "토크쇼", "이벤트"],
        trustBadge: "premium",
        isPopular: false,
        isNew: false,
        priceRange: "budget"
      }
    ];

    // 홈페이지 섹션 데이터 로드
    const homepageData = await loadHomepageData();
    const sections = homepageData ? transformToUISection(homepageData) : [];

    // 정적 UI 텍스트 로드
    const staticUITexts = await preloadStaticTexts();

    // 언어팩 (기본)
    const languagePacks = {
      "common.title": "StarPick - 연예인 매칭 플랫폼",
      "common.description": "연예인과 행사 주최자를 연결하는 혁신적인 플랫폼",
      "entertainer.find": "연예인 찾기",
      "event.request": "행사 의뢰하기"
    };

    // 카테고리 통계 (샘플)
    const categoryStats = {
      singer: 156,
      mc: 89,
      comedian: 67,
      actor: 123,
      model: 78,
      dancer: 45,
      magician: 23,
      band: 34,
      dj: 56,
      trot: 87,
      influencer: 234
    };

    const result: PreloadedData = {
      entertainers: entertainersData,
      sections,
      languagePacks,
      staticUITexts,
      categoryStats,
      metadata: {
        totalEntertainers: entertainersData.length,
        loadTime: Date.now() - startTime,
        cached: false,
        source: "json",
      },
    };

    // 캐시 업데이트
    preloadedCache = result;
    cacheTimestamp = Date.now();

    console.log(`StarPick data preloaded: ${entertainersData.length} entertainers in ${result.metadata.loadTime}ms`);
    return result;
  } catch (error) {
    console.error("Error in preloadHomePageData:", error);

    // 에러 발생 시 기본값 반환
    const fallbackResult: PreloadedData = {
      entertainers: [],
      sections: [],
      languagePacks: {},
      staticUITexts: {
        ko: null,
        en: null,
        jp: null,
      },
      categoryStats: {},
      metadata: {
        totalEntertainers: 0,
        loadTime: Date.now() - startTime,
        cached: false,
        source: "fallback",
      },
    };

    return fallbackResult;
  }
}