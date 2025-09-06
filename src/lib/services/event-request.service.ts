import { db } from '@/db';
import { events, eventRequests } from '@/db/schema/events';
import { eventMessages } from '@/db/schema/messages';
import { eventRatings } from '@/db/schema/ratings';
import { agencyProfiles } from '@/db/schema/agencies';
import { entertainerProfiles } from '@/db/schema/entertainers';
import { users } from '@/db/schema/users';
import { eq, desc, and, or, sql } from 'drizzle-orm';

export interface EventRequestChat {
  id: number;
  eventId: number;
  eventTitle: string;
  eventDate: string;
  requestStatus: string;
  messages: Array<{
    id: number;
    senderUserId: number;
    senderName: string;
    message: string;
    messageType: string;
    sharedContact?: {
      phone?: string;
      email?: string;
      kakao?: string;
    };
    isRead: boolean;
    createdAt: string;
  }>;
  isContactShared: boolean;
}

export interface CreateEventRequest {
  clientUserId: number;
  targetUserId: number;
  targetType: 'AGENCY' | 'ENTERTAINER';
  eventTitle: string;
  eventDescription: string;
  eventDate: string;
  eventLocation: string;
  eventVenue?: string;
  budget?: number;
  expectedAudience?: number;
  initialMessage: string;
}

export interface RatingData {
  eventId: number;
  raterUserId: number;
  ratedUserId: number;
  rating: number;
  punctualityRating?: number;
  professionalismRating?: number;
  communicationRating?: number;
  comment?: string;
  isNoShow?: boolean;
}

export class EventRequestService {
  // 간단한 요청 생성 메서드 (기존 createEventRequest와 별도)
  static async createEventRequest(data: {
    requesterId: number;
    agencyId: number;
    eventTitle: string;
    eventDate: string;
    eventLocation: string;
    eventDescription: string;
    budget?: number;
    initialMessage: string;
  }) {
    try {
      console.log('Creating event request with data:', data);
      
      // Create the event
      const [newEvent] = await db.insert(events).values({
        clientId: data.requesterId,
        agencyId: data.agencyId,
        title: data.eventTitle,
        description: data.eventDescription,
        location: data.eventLocation,
        eventDate: data.eventDate,
        budget: data.budget,
        status: 'PENDING'
      }).returning();
      
      console.log('Created event:', newEvent);
      
      // Create the event request
      const [newEventRequest] = await db.insert(eventRequests).values({
        eventId: newEvent.id,
        agencyId: data.agencyId,
        status: 'PENDING',
        message: data.initialMessage
      }).returning();
      
      console.log('Created event request:', newEventRequest);
      
      // Create initial message
      const [initialMsg] = await db.insert(eventMessages).values({
        eventRequestId: newEventRequest.id,
        senderUserId: data.requesterId,
        message: data.initialMessage,
        messageType: 'TEXT'
      }).returning();
      
      console.log('Created initial message:', initialMsg);
      
      return {
        id: newEventRequest.id,
        eventId: newEvent.id,
        status: newEventRequest.status || 'PENDING',
        message: 'Event request created successfully'
      };
    } catch (error) {
      console.error('Error creating simple event request:', error);
      throw error;
    }
  }

  // 사용자별 이벤트 요청 조회
  static async getEventRequestsByUser(
    userId: number, 
    type: 'sent' | 'received',
    status?: 'PENDING' | 'ACCEPTED' | 'REJECTED'
  ) {
    try {
      let query = db
        .select({
          id: eventRequests.id,
          eventTitle: events.title,
          eventDate: events.eventDate,
          eventLocation: events.location,
          eventDescription: events.description,
          budget: eventRequests.proposedPrice,
          status: eventRequests.status,
          requesterName: sql<string>`u1.name`,
          agencyName: sql<string>`u2.name`,
          createdAt: eventRequests.createdAt,
        })
        .from(eventRequests)
        .innerJoin(events, eq(eventRequests.eventId, events.id))
        .innerJoin(users, eq(events.clientUserId, users.id), sql`u1`)
        .leftJoin(agencyProfiles, eq(eventRequests.agencyId, agencyProfiles.id))
        .leftJoin(users, eq(agencyProfiles.userId, users.id), sql`u2`);

      if (type === 'sent') {
        query = query.where(eq(events.clientUserId, userId));
      } else {
        query = query.where(eq(agencyProfiles.userId, userId));
      }

      if (status) {
        query = query.where(eq(eventRequests.status, status));
      }

      const requests = await query.orderBy(desc(eventRequests.createdAt));
      return requests;
    } catch (error) {
      console.error('Error fetching event requests by user:', error);
      throw error;
    }
  }

  // 채팅 데이터 조회
  static async getChatData(eventRequestId: number) {
    try {
      const request = await db
        .select({
          id: eventRequests.id,
          eventTitle: events.title,
          eventDate: events.eventDate,
          eventLocation: events.location,
          eventDescription: events.description,
          budget: eventRequests.proposedPrice,
          status: eventRequests.status,
          requesterName: sql<string>`u1.name`,
          agencyName: sql<string>`u2.name`,
          agencyImage: agencyProfiles.logoUrl,
        })
        .from(eventRequests)
        .innerJoin(events, eq(eventRequests.eventId, events.id))
        .innerJoin(users, eq(events.clientUserId, users.id), sql`u1`)
        .leftJoin(agencyProfiles, eq(eventRequests.agencyId, agencyProfiles.id))
        .leftJoin(users, eq(agencyProfiles.userId, users.id), sql`u2`)
        .where(eq(eventRequests.id, eventRequestId))
        .limit(1);

      if (!request[0]) throw new Error('Event request not found');

      const messages = await this.getMessages(eventRequestId);

      return {
        eventRequest: request[0],
        messages
      };
    } catch (error) {
      console.error('Error fetching chat data:', error);
      throw error;
    }
  }

  // 메시지 목록 조회
  static async getMessages(eventRequestId: number) {
    try {
      const messages = await db
        .select({
          id: eventMessages.id,
          senderId: eventMessages.senderUserId,
          senderName: users.name,
          senderType: sql<'CLIENT' | 'AGENCY'>`
            CASE 
              WHEN ${eventMessages.senderUserId} = ${events.clientUserId} THEN 'CLIENT'
              ELSE 'AGENCY'
            END
          `,
          messageType: eventMessages.messageType,
          content: eventMessages.message,
          metadata: eventMessages.metadata,
          createdAt: eventMessages.createdAt
        })
        .from(eventMessages)
        .innerJoin(eventRequests, eq(eventMessages.eventRequestId, eventRequests.id))
        .innerJoin(events, eq(eventRequests.eventId, events.id))
        .innerJoin(users, eq(eventMessages.senderUserId, users.id))
        .where(eq(eventMessages.eventRequestId, eventRequestId))
        .orderBy(eventMessages.createdAt);

      return messages;
    } catch (error) {
      console.error('Error fetching messages:', error);
      throw error;
    }
  }

  // 메시지 전송
  static async sendMessage(
    eventRequestId: number,
    senderId: number,
    content: string,
    messageType: string = 'TEXT',
    metadata?: any
  ) {
    try {
      const newMessage = await db
        .insert(eventMessages)
        .values({
          eventRequestId,
          senderUserId: senderId,
          message: content,
          messageType,
          metadata: metadata ? JSON.stringify(metadata) : null
        })
        .returning();

      return newMessage[0];
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }
  // 행사 요청 생성 (채팅 시작)
  static async createEventRequest(data: CreateEventRequest) {
    try {
      return await db.transaction(async (tx) => {
        // 1. 이벤트 생성
        const newEvent = await tx
          .insert(events)
          .values({
            clientId: data.clientUserId,
            title: data.eventTitle,
            description: data.eventDescription,
            eventDate: new Date(data.eventDate),
            location: data.eventLocation,
            venue: data.eventVenue,
            budget: data.budget,
            expectedAudience: data.expectedAudience,
            status: 'PENDING' as any
          })
          .returning();

        if (!newEvent[0]) throw new Error('Failed to create event');

        // 2. 요청 대상 확인 및 요청 생성
        let eventRequestData: any = {
          eventId: newEvent[0].id,
          status: 'PENDING',
          message: data.initialMessage,
          proposedPrice: data.budget
        };

        if (data.targetType === 'AGENCY') {
          const agency = await tx
            .select({ id: agencyProfiles.id })
            .from(agencyProfiles)
            .where(eq(agencyProfiles.userId, data.targetUserId))
            .limit(1);

          if (!agency[0]) throw new Error('Agency not found');
          eventRequestData.agencyId = agency[0].id;
        } else {
          const entertainer = await tx
            .select({ id: entertainerProfiles.id })
            .from(entertainerProfiles)
            .where(eq(entertainerProfiles.userId, data.targetUserId))
            .limit(1);

          if (!entertainer[0]) throw new Error('Entertainer not found');
          eventRequestData.entertainerId = entertainer[0].id;
        }

        const newRequest = await tx
          .insert(eventRequests)
          .values(eventRequestData)
          .returning();

        if (!newRequest[0]) throw new Error('Failed to create event request');

        // 3. 초기 메시지 생성
        await tx
          .insert(eventMessages)
          .values({
            eventRequestId: newRequest[0].id,
            senderUserId: data.clientUserId,
            message: data.initialMessage,
            messageType: 'TEXT'
          });

        return {
          eventId: newEvent[0].id,
          eventRequestId: newRequest[0].id,
          status: 'PENDING'
        };
      });
    } catch (error) {
      console.error('Error creating event request:', error);
      throw error;
    }
  }

  // 행사 요청 수락/거절 (연락처 공유 포함)
  static async respondToEventRequest(
    eventRequestId: number,
    userId: number,
    action: 'ACCEPT' | 'REJECT',
    message?: string
  ) {
    try {
      return await db.transaction(async (tx) => {
        // 1. 요청 정보 조회
        const request = await tx
          .select()
          .from(eventRequests)
          .where(eq(eventRequests.id, eventRequestId))
          .limit(1);

        if (!request[0]) throw new Error('Event request not found');

        // 2. 요청 상태 업데이트
        await tx
          .update(eventRequests)
          .set({ 
            status: action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED',
            updatedAt: new Date().toISOString()
          })
          .where(eq(eventRequests.id, eventRequestId));

        // 3. 시스템 메시지 추가
        const systemMessage = action === 'ACCEPT' 
          ? '행사 요청이 수락되었습니다. 연락처가 공유됩니다.'
          : '행사 요청이 거절되었습니다.';

        await tx
          .insert(eventMessages)
          .values({
            eventRequestId,
            senderUserId: userId,
            message: systemMessage,
            messageType: 'SYSTEM'
          });

        // 4. 사용자 메시지 추가 (있는 경우)
        if (message && message.trim()) {
          await tx
            .insert(eventMessages)
            .values({
              eventRequestId,
              senderUserId: userId,
              message: message.trim(),
              messageType: 'TEXT'
            });
        }

        // 5. 수락인 경우 연락처 정보 공유
        if (action === 'ACCEPT') {
          // 기획사 연락처 정보 조회
          const agencyContact = await tx
            .select({
              phone: users.phone,
              email: users.email,
              name: users.name,
            })
            .from(users)
            .innerJoin(agencyProfiles, eq(users.id, agencyProfiles.userId))
            .where(eq(agencyProfiles.id, request[0].agencyId!))
            .limit(1);

          if (agencyContact[0]) {
            const contactInfo = {
              phone: agencyContact[0].phone,
              email: agencyContact[0].email,
              name: agencyContact[0].name
            };

            await tx
              .insert(eventMessages)
              .values({
                eventRequestId,
                senderUserId: userId,
                message: `연락처 정보를 공유합니다.`,
                messageType: 'CONTACT_SHARE',
                metadata: JSON.stringify({ contactInfo })
              });
          }
        }

        return {
          id: eventRequestId,
          status: action === 'ACCEPT' ? 'ACCEPTED' : 'REJECTED',
          contactShared: action === 'ACCEPT'
        };
      });
    } catch (error) {
      console.error('Error responding to event request:', error);
      throw error;
    }
  }

  // 채팅 메시지 전송
  static async sendMessage(
    eventRequestId: number,
    senderUserId: number,
    message: string
  ) {
    try {
      const newMessage = await db
        .insert(eventMessages)
        .values({
          eventRequestId: eventRequestId,
          senderUserId: senderUserId,
          message: message,
          messageType: 'TEXT'
        })
        .returning();

      return newMessage[0];
    } catch (error) {
      console.error('Error sending message:', error);
      throw error;
    }
  }

  // 채팅 내역 조회
  static async getEventRequestChat(
    eventRequestId: number,
    userId: number
  ): Promise<EventRequestChat | null> {
    try {
      // 1. 요청 정보 조회
      const request = await db
        .select({
          id: eventRequests.id,
          eventId: eventRequests.eventId,
          status: eventRequests.status,
          eventTitle: events.title,
          eventDate: events.eventDate,
          clientId: events.clientId
        })
        .from(eventRequests)
        .innerJoin(events, eq(eventRequests.eventId, events.id))
        .where(eq(eventRequests.id, eventRequestId))
        .limit(1);

      if (!request[0]) return null;

      // 2. 권한 확인 (관련 당사자만 조회 가능)
      // TODO: 권한 확인 로직 추가

      // 3. 메시지 조회
      const messages = await db
        .select({
          id: eventMessages.id,
          senderUserId: eventMessages.senderUserId,
          senderName: users.name,
          message: eventMessages.message,
          messageType: eventMessages.messageType,
          sharedContactPhone: eventMessages.sharedContactPhone,
          sharedContactEmail: eventMessages.sharedContactEmail,
          sharedContactKakao: eventMessages.sharedContactKakao,
          isRead: eventMessages.isRead,
          createdAt: eventMessages.createdAt
        })
        .from(eventMessages)
        .innerJoin(users, eq(eventMessages.senderUserId, users.id))
        .where(eq(eventMessages.eventRequestId, eventRequestId))
        .orderBy(eventMessages.createdAt);

      // 4. 메시지 읽음 처리
      await db
        .update(eventMessages)
        .set({ 
          isRead: true,
          readAt: new Date()
        })
        .where(
          and(
            eq(eventMessages.eventRequestId, eventRequestId),
            eq(eventMessages.isRead, false),
            sql`${eventMessages.senderUserId} != ${userId}`
          )
        );

      return {
        id: request[0].id,
        eventId: request[0].eventId,
        eventTitle: request[0].eventTitle,
        eventDate: request[0].eventDate.toString(),
        requestStatus: request[0].status || 'PENDING',
        messages: messages.map(m => ({
          id: m.id,
          senderUserId: m.senderUserId,
          senderName: m.senderName || 'Unknown',
          message: m.message,
          messageType: m.messageType || 'TEXT',
          sharedContact: m.messageType === 'CONTACT_SHARE' ? {
            phone: m.sharedContactPhone || undefined,
            email: m.sharedContactEmail || undefined,
            kakao: m.sharedContactKakao || undefined
          } : undefined,
          isRead: m.isRead || false,
          createdAt: m.createdAt.toISOString()
        })),
        isContactShared: request[0].status === 'ACCEPTED'
      };
    } catch (error) {
      console.error('Error fetching event request chat:', error);
      throw error;
    }
  }

  // 양방향 평점 생성
  static async createRating(data: RatingData) {
    try {
      // 중복 평가 방지
      const existingRating = await db
        .select()
        .from(eventRatings)
        .where(
          and(
            eq(eventRatings.eventId, data.eventId),
            eq(eventRatings.raterUserId, data.raterUserId),
            eq(eventRatings.ratedUserId, data.ratedUserId)
          )
        )
        .limit(1);

      if (existingRating[0]) {
        throw new Error('이미 평가를 완료했습니다.');
      }

      // 평점 생성
      const newRating = await db
        .insert(eventRatings)
        .values({
          eventId: data.eventId,
          raterUserId: data.raterUserId,
          ratedUserId: data.ratedUserId,
          rating: data.rating,
          punctualityRating: data.punctualityRating,
          professionalismRating: data.professionalismRating,
          communicationRating: data.communicationRating,
          comment: data.comment,
          isNoShow: data.isNoShow || false
        })
        .returning();

      // 이벤트 상태 확인 및 완료 처리
      const event = await db
        .select()
        .from(events)
        .where(eq(events.id, data.eventId))
        .limit(1);

      if (event[0] && event[0].status === 'CONFIRMED') {
        // 양쪽 모두 평가했는지 확인
        const ratings = await db
          .select()
          .from(eventRatings)
          .where(eq(eventRatings.eventId, data.eventId));

        if (ratings.length >= 2) {
          // 양쪽 모두 평가 완료 시 이벤트 완료 처리
          await db
            .update(events)
            .set({ status: 'COMPLETED' as any })
            .where(eq(events.id, data.eventId));
        }
      }

      return newRating[0];
    } catch (error) {
      console.error('Error creating rating:', error);
      throw error;
    }
  }

  // 사용자의 평점 통계 조회
  static async getUserRatingStats(userId: number) {
    try {
      const stats = await db
        .select({
          totalRatings: sql<number>`count(*)::integer`,
          avgRating: sql<number>`avg(rating)::numeric(3,2)`,
          avgPunctuality: sql<number>`avg(punctuality_rating)::numeric(3,2)`,
          avgProfessionalism: sql<number>`avg(professionalism_rating)::numeric(3,2)`,
          avgCommunication: sql<number>`avg(communication_rating)::numeric(3,2)`,
          noShowCount: sql<number>`sum(case when is_no_show then 1 else 0 end)::integer`
        })
        .from(eventRatings)
        .where(eq(eventRatings.ratedUserId, userId));

      return stats[0] || {
        totalRatings: 0,
        avgRating: 0,
        avgPunctuality: 0,
        avgProfessionalism: 0,
        avgCommunication: 0,
        noShowCount: 0
      };
    } catch (error) {
      console.error('Error fetching user rating stats:', error);
      throw error;
    }
  }
}