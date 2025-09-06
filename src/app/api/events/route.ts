import { NextRequest, NextResponse } from 'next/server';
import { EventService } from '@/lib/services/event.service';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    
    // Parse query parameters
    const filters = {
      status: searchParams.get('status') || undefined,
      eventType: searchParams.get('eventType') || undefined,
      minBudget: searchParams.get('minBudget') ? parseInt(searchParams.get('minBudget')!) : undefined,
      maxBudget: searchParams.get('maxBudget') ? parseInt(searchParams.get('maxBudget')!) : undefined,
      location: searchParams.get('location') || undefined,
      search: searchParams.get('search') || undefined,
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 10,
      offset: searchParams.get('offset') ? parseInt(searchParams.get('offset')!) : 0,
      sortBy: searchParams.get('sortBy') || 'created_at',
    };
    
    const result = await EventService.getEvents(filters);
    
    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching events:', error);
    return NextResponse.json(
      { error: 'Failed to fetch events' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    
    const event = await EventService.createEvent(data);
    
    return NextResponse.json(event, { status: 201 });
  } catch (error) {
    console.error('Error creating event:', error);
    return NextResponse.json(
      { error: 'Failed to create event' },
      { status: 500 }
    );
  }
}