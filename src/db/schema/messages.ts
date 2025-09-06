import { pgTable, serial, integer, text, varchar, boolean, timestamp } from 'drizzle-orm/pg-core';
import { eventRequests } from './events';
import { users } from './users';
import { relations } from 'drizzle-orm';

// 행사 요청 메시지 테이블 (채팅 스타일)
export const eventMessages = pgTable('event_messages', {
  id: serial('id').primaryKey(),
  eventRequestId: integer('event_request_id').notNull().references(() => eventRequests.id, { onDelete: 'cascade' }),
  senderUserId: integer('sender_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  
  // 메시지 내용
  message: text('message').notNull(),
  
  // 메시지 타입
  messageType: varchar('message_type', { length: 50 }).default('TEXT'), // TEXT, CONTACT_SHARE, SYSTEM
  
  // 연락처 공유 (수락 시)
  sharedContactPhone: varchar('shared_contact_phone', { length: 20 }),
  sharedContactEmail: varchar('shared_contact_email', { length: 255 }),
  sharedContactKakao: varchar('shared_contact_kakao', { length: 100 }),
  
  isRead: boolean('is_read').default(false),
  readAt: timestamp('read_at'),
  
  createdAt: timestamp('created_at').defaultNow(),
});

// Relations
export const eventMessagesRelations = relations(eventMessages, ({ one }) => ({
  eventRequest: one(eventRequests, {
    fields: [eventMessages.eventRequestId],
    references: [eventRequests.id],
  }),
  sender: one(users, {
    fields: [eventMessages.senderUserId],
    references: [users.id],
  }),
}));

// Types
export type EventMessage = typeof eventMessages.$inferSelect;
export type NewEventMessage = typeof eventMessages.$inferInsert;