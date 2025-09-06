import { NextRequest, NextResponse } from "next/server";
import { MatchingService } from "@/lib/services/matching-service";
import { logger } from "@/lib/logger/production-logger";

/**
 * 매칭 완료 처리
 * POST /api/matches/[id]/complete
 */
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const completedBy = body.completedBy || 'temp-user-id';

    const result = await MatchingService.completeMatch(id, completedBy);

    logger.info("Match completed", {
      matchId: id,
      completedBy,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: result.message,
    });
  } catch (error) {
    logger.error(`POST /api/matches/${params.id}/complete error:`, error as Error);
    return NextResponse.json(
      { success: false, error: error.message || '매칭 완료 처리 중 오류가 발생했습니다.' },
      { status: 400 }
    );
  }
}