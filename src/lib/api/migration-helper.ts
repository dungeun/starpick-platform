import { logger } from '../logger/production-logger';

/**
 * API 마이그레이션 헬퍼
 * 기존 API 엔드포인트를 새로운 통합 API로 리다이렉트
 */

export const API_MIGRATION_MAP = {
  // 캠페인 관련
  "/api/campaigns": "/api/v2/campaigns",
  "/api/home/campaigns": "/api/v2/campaigns",
  "/api/business/campaigns": "/api/v2/campaigns?businessId=",
  "/api/campaigns/simple": "/api/v2/campaigns",
  "/api/categories/*/campaigns": "/api/v2/campaigns?category=",

  // 좋아요
  "/api/campaigns/*/like": "/api/v2/campaigns/*/like",

  // 지원
  "/api/campaigns/*/apply": "/api/v2/campaigns/*/apply",
  "/api/campaigns/*/applications": "/api/v2/campaigns/*/apply",

  // 상세
  "/api/campaigns/*": "/api/v2/campaigns/*",
};

/**
 * 클라이언트 사이드 fetch 래퍼
 * 기존 API 호출을 자동으로 새 API로 리다이렉트
 */
export async function fetchWithMigration(url: string, options?: RequestInit) {
  // URL 마이그레이션 체크
  let migratedUrl = url;

  for (const [oldPattern, newPattern] of Object.entries(API_MIGRATION_MAP)) {
    const regex = new RegExp(oldPattern.replace(/\*/g, "([^/]+)"));
    if (regex.test(url)) {
      migratedUrl = url.replace(regex, newPattern.replace(/\*/g, "$1"));
      logger.info(`API Migration: ${url} -> ${migratedUrl}`);
      break;
    }
  }

  return fetch(migratedUrl, options);
}

/**
 * API 응답 포맷 통일화
 * 기존 다양한 응답 포맷을 표준 포맷으로 변환
 */
export function normalizeApiResponse(response: Response) {
  // 이미 표준 포맷인 경우
  if (response.success !== undefined) {
    return response;
  }

  // 에러 응답
  if (response.error) {
    return {
      success: false,
      error: response.error,
      message: response.message,
    };
  }

  // 배열 응답
  if (Array.isArray(response)) {
    return {
      success: true,
      data: response,
    };
  }

  // 페이지네이션 응답
  if (response.campaigns && response.pagination) {
    return {
      success: true,
      data: response,
    };
  }

  // 일반 객체 응답
  return {
    success: true,
    data: response,
  };
}
