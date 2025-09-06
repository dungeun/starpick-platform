import { NextRequest, NextResponse } from 'next/server';
import { EventRequestService } from '@/lib/services/event-request.service';

// POST /api/chat-requests - 가상 채팅을 통한 행사 요청 생성
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      agencyId,
      eventTitle,
      eventDate,
      eventLocation,
      eventDescription,
      budget,
      message
    } = body;

    // TODO: 실제 환경에서는 JWT 토큰에서 사용자 ID를 가져와야 함
    // 현재는 임시로 하드코딩된 값 사용
    const requesterId = 1; // 임시 사용자 ID

    if (!agencyId || !eventTitle || !eventDate || !eventLocation || !eventDescription) {
      return NextResponse.json(
        { 
          success: false,
          error: '필수 항목이 누락되었습니다.' 
        },
        { status: 400 }
      );
    }

    const eventRequest = await EventRequestService.createEventRequest({
      requesterId,
      agencyId,
      eventTitle,
      eventDate,
      eventLocation,
      eventDescription,
      budget: budget ? parseInt(budget) : undefined,
      initialMessage: message || `안녕하세요! ${eventTitle} 행사 관련하여 문의드립니다.`
    });

    return NextResponse.json({
      success: true,
      data: eventRequest
    });
  } catch (error) {
    console.error('Error creating chat request:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to create chat request' 
      },
      { status: 500 }
    );
  }
}

// GET /api/chat-requests - 채팅 요청 목록 조회
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const status = searchParams.get('status');
    const type = searchParams.get('type'); // 'sent' | 'received'

    if (!userId) {
      return NextResponse.json(
        { 
          success: false,
          error: '사용자 ID가 필요합니다.' 
        },
        { status: 400 }
      );
    }

    const eventRequests = await EventRequestService.getEventRequestsByUser(
      parseInt(userId),
      type as 'sent' | 'received',
      status as 'PENDING' | 'ACCEPTED' | 'REJECTED'
    );

    return NextResponse.json({
      success: true,
      data: eventRequests
    });
  } catch (error) {
    console.error('Error fetching chat requests:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch chat requests' 
      },
      { status: 500 }
    );
  }
}