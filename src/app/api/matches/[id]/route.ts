import { NextRequest, NextResponse } from "next/server";
import { MatchingService } from "@/lib/services/matching-service";
import { logger } from "@/lib/logger/production-logger";

/**
 * 연락처 공유
 * POST /api/matches/[id]/contact
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const requesterId = body.requesterId || 'temp-user-id';

    if (request.url.includes('/contact')) {
      // 연락처 공유
      const result = await MatchingService.shareContactInfo(id, requesterId);

      logger.info("Contact info shared", {
        matchId: id,
        requesterId,
      });

      return NextResponse.json({
        success: true,
        data: result,
        message: result.message,
      });
    } else if (request.url.includes('/complete')) {
      // 매칭 완료
      const result = await MatchingService.completeMatch(id, requesterId);

      logger.info("Match completed", {
        matchId: id,
        completedBy: requesterId,
      });

      return NextResponse.json({
        success: true,
        data: result,
        message: result.message,
      });
    } else {
      return NextResponse.json(
        { success: false, error: '올바르지 않은 요청입니다.' },
        { status: 400 }
      );
    }
  } catch (error) {
    logger.error(`POST /api/matches/${params.id} error:`, error as Error);
    return NextResponse.json(
      { success: false, error: error.message || '요청 처리 중 오류가 발생했습니다.' },
      { status: 400 }
    );
  }
}