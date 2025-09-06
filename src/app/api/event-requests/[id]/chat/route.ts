import { NextRequest, NextResponse } from 'next/server';
import { EventRequestService } from '@/lib/services/event-request.service';

// GET /api/event-requests/[id]/chat - 채팅 내역 조회
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const userId = searchParams.get('userId');
    const eventRequestId = parseInt(params.id);
    
    if (isNaN(eventRequestId)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid event request ID' 
        },
        { status: 400 }
      );
    }
    
    if (!userId) {
      return NextResponse.json(
        { 
          success: false,
          error: 'User ID is required' 
        },
        { status: 400 }
      );
    }
    
    const chat = await EventRequestService.getEventRequestChat(
      eventRequestId,
      parseInt(userId)
    );
    
    if (!chat) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Chat not found' 
        },
        { status: 404 }
      );
    }
    
    return NextResponse.json({
      success: true,
      data: chat
    });
  } catch (error) {
    console.error('Error fetching chat:', error);
    return NextResponse.json(
      { 
        success: false,
        error: 'Failed to fetch chat' 
      },
      { status: 500 }
    );
  }
}

// POST /api/event-requests/[id]/chat - 메시지 전송
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const data = await request.json();
    const eventRequestId = parseInt(params.id);
    
    if (isNaN(eventRequestId)) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid event request ID' 
        },
        { status: 400 }
      );
    }
    
    if (!data.senderUserId || !data.message) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Missing required fields' 
        },
        { status: 400 }
      );
    }
    
    const message = await EventRequestService.sendMessage(
      eventRequestId,
      data.senderUserId,
      data.message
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