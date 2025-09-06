import { NextRequest, NextResponse } from 'next/server';
import { EventRequestService } from '@/lib/services/event-request.service';

// GET /api/chat-requests/[id]/messages - 메시지 목록 조회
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

    const messages = await EventRequestService.getMessages(eventRequestId);

    return NextResponse.json({
      success: true,
      data: messages
    });
  } catch (error) {
    console.error('Error fetching messages:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to fetch messages'
      },
      { status: 500 }
    );
  }
}

// POST /api/chat-requests/[id]/messages - 메시지 전송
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

    const { content, messageType = 'TEXT' } = body;
    
    if (!content || !content.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: '메시지 내용이 필요합니다.'
        },
        { status: 400 }
      );
    }

    // TODO: 실제 환경에서는 JWT 토큰에서 사용자 ID를 가져와야 함
    const senderId = 1; // 임시 사용자 ID

    const message = await EventRequestService.sendMessage(
      eventRequestId,
      senderId,
      content.trim(),
      messageType
    );

    return NextResponse.json({
      success: true,
      data: message
    });
  } catch (error) {
    console.error('Error sending message:', error);
    return NextResponse.json(
      {
        success: false,
        error: 'Failed to send message'
      },
      { status: 500 }
    );
  }
}