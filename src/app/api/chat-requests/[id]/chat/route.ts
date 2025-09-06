import { NextRequest, NextResponse } from 'next/server';
import { EventRequestService } from '@/lib/services/event-request.service';

// GET /api/chat-requests/[id]/chat - 채팅방 데이터 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const eventRequestId = parseInt(params.id);
    
    if (isNaN(eventRequestId)) {
      return NextResponse.json(
        {
          success: false,
          error: '유효하지 않은 요청 ID입니다.'
        },
        { status: 400 }
      );
    }

    const chatData = await EventRequestService.getChatData(eventRequestId);

    return NextResponse.json({
      success: true,
      data: chatData
    });
  } catch (error) {
    console.error('Error fetching chat data:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch chat data'
      },
      { status: 500 }
    );
  }
}