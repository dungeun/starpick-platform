import { NextRequest, NextResponse } from "next/server";
import { MatchingService, MatchingFilters } from "@/lib/services/matching-service";
import { logger } from "@/lib/logger/production-logger";

/**
 * 매칭 목록 조회
 * GET /api/matches
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    const filters: MatchingFilters = {
      agencyId: searchParams.get('agencyId') || undefined,
      organizerId: searchParams.get('organizerId') || undefined,
      eventRequestId: searchParams.get('eventRequestId') || undefined,
      status: searchParams.get('status') || undefined,
      sortBy: (searchParams.get('sortBy') as any) || 'latest',
      page: Number(searchParams.get('page')) || 1,
      limit: Math.min(Number(searchParams.get('limit')) || 20, 100),
    };

    const result = await MatchingService.getMatches(filters);

    return NextResponse.json({
      success: true,
      data: result.matches,
      pagination: result.pagination,
    });
  } catch (error) {
    logger.error("GET /api/matches error:", error as Error);
    return NextResponse.json(
      { success: false, error: '매칭 목록 조회 중 오류가 발생했습니다.' },
      { status: 500 }
    );
  }
}

/**
 * 이벤트 지원하기
 * POST /api/matches
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const organizerId = body.organizerId || 'temp-organizer-id';
    
    // 필수 필드 검증
    if (!body.eventRequestId) {
      return NextResponse.json(
        { success: false, error: '이벤트 요청 ID가 필요합니다.' },
        { status: 400 }
      );
    }

    // 제안 금액 검증 (선택사항)
    if (body.proposedFee && (body.proposedFee < 0 || body.proposedFee > 10000000)) {
      return NextResponse.json(
        { success: false, error: '제안 금액은 0원 이상 1,000만원 이하여야 합니다.' },
        { status: 400 }
      );
    }

    const applicationData = {
      eventRequestId: body.eventRequestId,
      organizerId: organizerId,
      message: body.message,
      proposedFee: body.proposedFee,
      availableDate: body.availableDate ? new Date(body.availableDate) : undefined,
      specialNotes: body.specialNotes,
    };

    const result = await MatchingService.applyToEventRequest(applicationData);

    logger.info("Event application created", {
      applicationId: result.id,
      eventRequestId: body.eventRequestId,
      organizerId,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: result.message,
    });
  } catch (error) {
    logger.error("POST /api/matches error:", error as Error);
    return NextResponse.json(
      { success: false, error: error.message || '이벤트 지원 중 오류가 발생했습니다.' },
      { status: 400 }
    );
  }
}

/**
 * 지원서 상태 업데이트 (승인/거절)
 * PUT /api/matches
 */
export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    
    // TODO: 인증 토큰에서 사용자 ID 추출 (현재는 임시)
    const agencyId = body.agencyId || 'temp-agency-id';
    
    // 필수 필드 검증
    if (!body.applicationId || !body.status) {
      return NextResponse.json(
        { success: false, error: '지원서 ID와 상태가 필요합니다.' },
        { status: 400 }
      );
    }

    if (!['ACCEPTED', 'REJECTED'].includes(body.status)) {
      return NextResponse.json(
        { success: false, error: '올바른 상태를 선택해주세요. (ACCEPTED 또는 REJECTED)' },
        { status: 400 }
      );
    }

    const result = await MatchingService.updateApplicationStatus(
      body.applicationId,
      body.status,
      agencyId,
      body.notes
    );

    logger.info("Application status updated", {
      applicationId: body.applicationId,
      status: body.status,
      agencyId,
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: result.message,
    });
  } catch (error) {
    logger.error("PUT /api/matches error:", error as Error);
    return NextResponse.json(
      { success: false, error: error.message || '지원서 상태 업데이트 중 오류가 발생했습니다.' },
      { status: 400 }
    );
  }
}