/**
 * 동적 API URL 감지 유틸리티
 * 개발 환경에서 포트가 변경되어도 자동으로 감지
 */

export function getApiUrl(): string {
  if (typeof window !== "undefined") {
    // 클라이언트: 현재 브라우저 URL 사용
    return window.location.origin;
  }

  // 서버 사이드: 환경변수 또는 기본값
  // Next.js dev server는 자동으로 포트를 감지하여 실행
  const port = process.env.PORT || "3000";
  return process.env.NEXT_PUBLIC_API_URL || `http://localhost:${port}`;
}

export function getInternalApiUrl(): string {
  // 서버 내부 통신용 (서버 컴포넌트에서 사용)
  const port = process.env.PORT || "3000";
  return `http://localhost:${port}`;
}
