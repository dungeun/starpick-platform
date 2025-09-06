import { NextRequest, NextResponse } from "next/server";
import { MatchingService } from "@/lib/services/matching-service";
import { logger } from "@/lib/logger/production-logger";

/**
 * 평가 등록
 * POST /api/ratings
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const ratedById = body.ratedById || 'temp-user-id';
    
    // 필수 필드 검증
    const requiredFields = ['matchId', 'ratedUserId', 'rating'];
    for (const field of requiredFields) {
      if (!body[field]) {
        return NextResponse.json(
          { success: false, error: `${field}는 필수 입력 항목입니다.` },
          { status: 400 }
        );
      }
    }

    // 평점 유효성 검증
    if (typeof body.rating !== 'number' || body.rating < 1 || body.rating > 5) {
      return NextResponse.json(
        { success: false, error: '평점은 1~5점 사이의 숫자여야 합니다.' },
        { status: 400 }
      );
    }

    // 댓글 길이 제한 (선택사항)
    if (body.comment && body.comment.length > 500) {
      return NextResponse.json(
        { success: false, error: '댓글은 500자 이하여야 합니다.' },
        { status: 400 }
      );
    }

    const result = await MatchingService.submitRating(
      body.matchId,
      ratedById,
      body.ratedUserId,
      body.rating,
      body.comment
    );

    logger.info("Rating submitted", {
      matchId: body.matchId,
      ratedById,
      ratedUserId: body.ratedUserId,
      rating: body.rating,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: result.message,
    });
  } catch (error) {
    logger.error("POST /api/ratings error:", error as Error);
    return NextResponse.json(
      { success: false, error: error.message || '평가 등록 중 오류가 발생했습니다.' },
      { status: 400 }
    );
  }
}

/**
 * 평가 목록 조회
 * GET /api/ratings
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const page = Number(searchParams.get('page')) || 1;
    const limit = Math.min(Number(searchParams.get('limit')) || 20, 100);

    if (!userId) {
      return NextResponse.json(
        { success: false, error: '사용자 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    // TODO: 평가 목록 조회 로직 구현
    // 현재는 기본 응답만 반환
    return NextResponse.json({
      success: true,
      data: [],
      pagination: {
        total: 0,
        page,
        limit,
        totalPages: 0,
      },
      message: '평가 목록 조회 기능은 구현 예정입니다.',
    });
  } catch (error) {
    logger.error("GET /api/ratings error:", error as Error);
    return NextResponse.json(
      { success: false, error: '평가 목록 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}