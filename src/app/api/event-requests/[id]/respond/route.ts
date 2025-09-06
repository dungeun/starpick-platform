import { NextRequest, NextResponse } from 'next/server';
import { EventRequestService } from '@/lib/services/event-request.service';

// POST /api/event-requests/[id]/respond - 행사 요청 수락/거절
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
    
    // 필수 필드 검증
    if (!data.userId || !data.action) {
      return NextResponse.json(
        { 
          success: false,
          error: 'Missing required fields' 
        },
        { status: 400 }
      );
    }
    
    if (data.action !== 'ACCEPT' && data.action !== 'REJECT') {
      return NextResponse.json(
        { 
          success: false,
          error: 'Invalid action. Must be ACCEPT or REJECT' 
        },
        { status: 400 }
      );
    }
    
    const result = await EventRequestService.respondToEventRequest(
      eventRequestId,
      data.userId,
      data.action,
      data.message
    );
    
    return NextResponse.json({
      success: true,
      data: result
    });
  } catch (error: any) {
    console.error('Error responding to event request:', error);
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Failed to respond to event request' 
      },
      { status: 500 }
    );
  }
}