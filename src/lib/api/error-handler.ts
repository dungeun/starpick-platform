import { NextResponse } from "next/server";

import { logger } from '../logger/production-logger';
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public message: string,
    public details?: any,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/**
 * 표준화된 에러 응답 생성
 */
export function createErrorResponse(
  error: unknown,
  defaultMessage: string = "서버 오류가 발생했습니다.",
): NextResponse {
  logger.error("API Error:", error);

  // ApiError 인스턴스
  if (error instanceof ApiError) {
    return NextResponse.json(
      {
        error: error.message,
        details: error.details,
      },
      { status: error.statusCode },
    );
  }

  // StarPick: Database 에러는 일반 에러로 처리
  // 데이터베이스가 없으므로 Prisma 에러 처리 제거

  // 일반 Error 인스턴스
  if (error instanceof Error) {
    return NextResponse.json(
      {
        error: error.message || defaultMessage,
      },
      { status: 500 },
    );
  }

  // 알 수 없는 에러
  return NextResponse.json({ error: defaultMessage }, { status: 500 });
}

/**
 * Try-Catch 래퍼 함수
 */
export async function handleApiError<T>(
  operation: () => Promise<T>,
  errorMessage?: string,
): Promise<T | NextResponse> {
  try {
    return await operation();
  } catch (error) {
    return createErrorResponse(error, errorMessage);
  }
}

/**
 * 유효성 검사 에러 생성
 */
export function validationError(message: string, field?: string): NextResponse {
  return NextResponse.json(
    {
      error: message,
      field: field,
    },
    { status: 400 },
  );
}

/**
 * 권한 에러 생성
 */
export function unauthorizedError(
  message: string = "권한이 없습니다.",
): NextResponse {
  return NextResponse.json({ error: message }, { status: 401 });
}

/**
 * 금지 에러 생성
 */
export function forbiddenError(
  message: string = "접근이 금지되었습니다.",
): NextResponse {
  return NextResponse.json({ error: message }, { status: 403 });
}

/**
 * Not Found 에러 생성
 */
export function notFoundError(resource: string = "리소스"): NextResponse {
  return NextResponse.json(
    { error: `${resource}를 찾을 수 없습니다.` },
    { status: 404 },
  );
}

/**
 * 성공 응답 생성
 */
export function successResponse<T>(data: T, message?: string): NextResponse {
  return NextResponse.json({
    success: true,
    message,
    data,
  });
}

/**
 * 페이지네이션 응답 생성
 */
export function paginatedResponse<T>(
  data: T[],
  total: number,
  page: number,
  limit: number,
): NextResponse {
  return NextResponse.json({
    success: true,
    data,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  });
}
