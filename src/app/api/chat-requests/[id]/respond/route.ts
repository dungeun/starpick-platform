import { NextRequest, NextResponse } from 'next/server';
import { EventRequestService } from '@/lib/services/event-request.service';

// POST /api/chat-requests/[id]/respond - 행사 요청에 응답 (수락/거절)
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const eventRequestId = parseInt(params.id);
    const body = await request.json();
    
    if (isNaN(eventRequestId)) {
      return NextResponse.json(
        {
          success: false,
          error: '유효하지 않은 요청 ID입니다.'
        },
        { status: 400 }
      );
    }

    const { action, message } = body;
    
    if (!action || !['ACCEPT', 'REJECT'].includes(action)) {
      return NextResponse.json(
        {
          success: false,
          error: '유효하지 않은 액션입니다. (ACCEPT 또는 REJECT)'
        },
        { status: 400 }
      );
    }

    // TODO: 실제 환경에서는 JWT 토큰에서 사용자 ID를 가져와야 함
    const userId = 2; // 임시 기획사 사용자 ID

    const result = await EventRequestService.respondToEventRequest(
      eventRequestId,
      userId,
      action as 'ACCEPT' | 'REJECT',
      message
    );

    return NextResponse.json({
      success: true,
      data: result,
      message: action === 'ACCEPT' 
        ? '행사 요청을 수락했습니다. 연락처가 공유되었습니다.' 
        : '행사 요청을 거절했습니다.'
    });
  } catch (error) {
    console.error('Error responding to event request:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to respond to event request'
      },
      { status: 500 }
    );
  }
}