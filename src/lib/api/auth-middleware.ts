import { NextRequest, NextResponse } from "next/server";
import { verifyJWT } from "@/lib/auth/jwt";
import { prisma } from "@/lib/db/prisma";

import { logger } from '../logger/production-logger';
export type UserRole = "ADMIN" | "BUSINESS" | "INFLUENCER";

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  type: UserRole;
  userId?: string;
  businessId?: string;
}

export type AuthenticatedHandler = (
  request: NextRequest,
  context: { params: any; user: AuthUser },
) => Promise<NextResponse>;

/**
 * 통합 인증 미들웨어
 * 모든 API 엔드포인트에서 재사용 가능한 인증 로직
 */
export async function withAuth(
  handler: AuthenticatedHandler,
  options?: {
    allowedRoles?: UserRole[];
    requireVerified?: boolean;
  },
) {
  return async (
    request: NextRequest,
    context: { params: any },
  ): Promise<NextResponse> => {
    try {
      // 토큰 추출
      const token = request.headers
        .get("Authorization")
        ?.replace("Bearer ", "");

      if (!token) {
        return NextResponse.json(
          { error: "인증이 필요합니다." },
          { status: 401 },
        );
      }

      // JWT 검증
      let decodedToken;
      try {
        decodedToken = await verifyJWT(token);
      } catch (error) {
        return NextResponse.json(
          { error: "유효하지 않은 토큰입니다." },
          { status: 401 },
        );
      }

      // 사용자 정보 조회
      const userId = decodedToken.userId || decodedToken.id;
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
          id: true,
          email: true,
          name: true,
          type: true,
          verified: true,
          status: true,
          businessProfile: {
            select: { id: true },
          },
        },
      });

      if (!user) {
        return NextResponse.json(
          { error: "사용자를 찾을 수 없습니다." },
          { status: 404 },
        );
      }

      // 계정 상태 확인
      if (user.status === "SUSPENDED") {
        return NextResponse.json(
          { error: "정지된 계정입니다." },
          { status: 403 },
        );
      }

      // 인증 확인 (옵션)
      if (options?.requireVerified && !user.verified) {
        return NextResponse.json(
          { error: "이메일 인증이 필요합니다." },
          { status: 403 },
        );
      }

      // 역할 확인 (옵션)
      if (
        options?.allowedRoles &&
        !options.allowedRoles.includes(user.type as UserRole)
      ) {
        return NextResponse.json(
          { error: "접근 권한이 없습니다." },
          { status: 403 },
        );
      }

      // 인증된 사용자 정보 구성
      const authUser: AuthUser = {
        id: user.id,
        email: user.email,
        name: user.name,
        type: user.type as UserRole,
        businessId: user.businessProfile?.id,
      };

      // 핸들러 실행
      return await handler(request, { params: context.params, user: authUser });
    } catch (error) {
      logger.error("Authentication middleware error:", error);
      return NextResponse.json(
        { error: "인증 처리 중 오류가 발생했습니다." },
        { status: 500 },
      );
    }
  };
}

/**
 * 간편 인증 체크 (토큰만 확인)
 */
export async function requireAuth(
  request: NextRequest,
): Promise<AuthUser | NextResponse> {
  const token = request.headers.get("Authorization")?.replace("Bearer ", "");

  if (!token) {
    return NextResponse.json({ error: "인증이 필요합니다." }, { status: 401 });
  }

  try {
    const decodedToken = await verifyJWT(token);
    const userId = decodedToken.userId || decodedToken.id;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        type: true,
        businessProfile: {
          select: { id: true },
        },
      },
    });

    if (!user) {
      return NextResponse.json(
        { error: "사용자를 찾을 수 없습니다." },
        { status: 404 },
      );
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      type: user.type as UserRole,
      businessId: user.businessProfile?.id,
    };
  } catch (error) {
    return NextResponse.json({ error: "인증 실패" }, { status: 401 });
  }
}
