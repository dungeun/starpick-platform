/**
 * Cache system types for client and server
 */

export interface JsonCacheData {
  version: string;
  lastUpdated: string;
  type: string;
  data: unknown;
}

export interface StaticUITexts {
  nav: Record<string, string>;
  auth: Record<string, string>;
  buttons: Record<string, string>;
  status: Record<string, string>;
  forms: Record<string, string>;
  errors: Record<string, string>;
  home: Record<string, unknown>;
  categories: Record<string, string>;
  campaign: Record<string, string>;
  footer: Record<string, string>;
}

export interface HomepageData {
  sections: unknown[];
  hero: unknown;
  categories: unknown[];
}

/**
 * 정적 UI 텍스트 번역 함수
 */
export function createTranslationFunction(staticTexts: StaticUITexts | null) {
  return (key: string, fallback?: string): string => {
    if (!staticTexts) return fallback || key;

    // 키를 점 표기법으로 분리 (예: "nav.home" -> ["nav", "home"])
    const keyParts = key.split(".");
    let current: unknown = staticTexts;

    for (const part of keyParts) {
      if (current && typeof current === "object" && part in current) {
        current = current[part];
      } else {
        return fallback || key;
      }
    }

    return typeof current === "string" ? current : fallback || key;
  };
}