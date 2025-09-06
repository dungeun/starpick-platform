import { db, events, Event, NewEvent, eventRequests, EventRequest, NewEventRequest } from '@/db';
import { eq, desc, and, gte, lte, like, sql } from 'drizzle-orm';

export class EventService {
  // Get all events with optional filters
  static async getEvents(filters?: {
    status?: string;
    eventType?: string;
    minBudget?: number;
    maxBudget?: number;
    location?: string;
    search?: string;
    limit?: number;
    offset?: number;
    sortBy?: string;
  }) {
    const conditions = [];
    
    if (filters?.status) {
      conditions.push(eq(events.status, filters.status as any));
    }
    
    if (filters?.eventType) {
      conditions.push(eq(events.eventType, filters.eventType));
    }
    
    if (filters?.minBudget) {
      conditions.push(gte(events.budget, filters.minBudget));
    }
    
    if (filters?.maxBudget) {
      conditions.push(lte(events.budget, filters.maxBudget));
    }
    
    if (filters?.location) {
      conditions.push(like(events.location, `%${filters.location}%`));
    }
    
    if (filters?.search) {
      conditions.push(
        sql`${events.title} ILIKE ${'%' + filters.search + '%'} OR ${events.description} ILIKE ${'%' + filters.search + '%'}`
      );
    }
    
    // Build query
    let query = db.select().from(events);
    
    if (conditions.length > 0) {
      query = query.where(and(...conditions)) as any;
    }
    
    // Apply sorting
    if (filters?.sortBy === 'event_date') {
      query = query.orderBy(desc(events.eventDate)) as any;
    } else if (filters?.sortBy === 'budget') {
      query = query.orderBy(desc(events.budget)) as any;
    } else if (filters?.sortBy === 'created_at') {
      query = query.orderBy(desc(events.createdAt)) as any;
    } else {
      query = query.orderBy(desc(events.createdAt)) as any;
    }
    
    // Apply limit and offset
    if (filters?.limit) {
      query = query.limit(filters.limit) as any;
    }
    
    if (filters?.offset) {
      query = query.offset(filters.offset) as any;
    }
    
    const result = await query;
    
    // Get total count
    const totalCountResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(events)
      .where(conditions.length > 0 ? and(...conditions) : undefined);
    
    const totalCount = Number(totalCountResult[0]?.count || 0);
    
    return {
      events: result,
      totalCount,
      limit: filters?.limit || 10,
      offset: filters?.offset || 0,
    };
  }
  
  // Get event by ID
  static async getEventById(id: number): Promise<Event | null> {
    const result = await db
      .select()
      .from(events)
      .where(eq(events.id, id))
      .limit(1);
    
    return result[0] || null;
  }
  
  // Create new event
  static async createEvent(data: Omit<NewEvent, 'id' | 'createdAt' | 'updatedAt'>): Promise<Event> {
    const result = await db
      .insert(events)
      .values(data)
      .returning();
    
    return result[0];
  }
  
  // Update event
  static async updateEvent(id: number, data: Partial<NewEvent>): Promise<Event | null> {
    const result = await db
      .update(events)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(events.id, id))
      .returning();
    
    return result[0] || null;
  }
  
  // Delete event
  static async deleteEvent(id: number): Promise<boolean> {
    await db
      .delete(events)
      .where(eq(events.id, id));
    
    return true;
  }
  
  // Get upcoming events
  static async getUpcomingEvents(limit: number = 5): Promise<Event[]> {
    return await db
      .select()
      .from(events)
      .where(and(
        eq(events.status, 'PENDING' as any),
        gte(events.eventDate, new Date())
      ))
      .orderBy(events.eventDate)
      .limit(limit);
  }
  
  // Create event request (기획사/연예인이 행사에 지원)
  static async createEventRequest(data: Omit<NewEventRequest, 'id' | 'createdAt'>): Promise<EventRequest> {
    const result = await db
      .insert(eventRequests)
      .values(data)
      .returning();
    
    return result[0];
  }
  
  // Get event requests for an event
  static async getEventRequests(eventId: number): Promise<EventRequest[]> {
    return await db
      .select()
      .from(eventRequests)
      .where(eq(eventRequests.eventId, eventId))
      .orderBy(desc(eventRequests.createdAt));
  }
  
  // Accept event request
  static async acceptEventRequest(requestId: number): Promise<EventRequest | null> {
    const result = await db
      .update(eventRequests)
      .set({
        status: 'ACCEPTED',
        respondedAt: new Date(),
      })
      .where(eq(eventRequests.id, requestId))
      .returning();
    
    return result[0] || null;
  }
  
  // Reject event request
  static async rejectEventRequest(requestId: number): Promise<EventRequest | null> {
    const result = await db
      .update(eventRequests)
      .set({
        status: 'REJECTED',
        respondedAt: new Date(),
      })
      .where(eq(eventRequests.id, requestId))
      .returning();
    
    return result[0] || null;
  }
}