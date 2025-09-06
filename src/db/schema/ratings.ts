import { pgTable, serial, integer, text, boolean, timestamp, unique, check } from 'drizzle-orm/pg-core';
import { events } from './events';
import { users } from './users';
import { relations } from 'drizzle-orm';

// 양방향 평점 테이블
export const eventRatings = pgTable('event_ratings', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  
  // 평가자와 평가 대상
  raterUserId: integer('rater_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  ratedUserId: integer('rated_user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  
  // 평점 (1-5 별점)
  rating: integer('rating').notNull(),
  
  // 평가 항목별 점수
  punctualityRating: integer('punctuality_rating'), // 시간 준수
  professionalismRating: integer('professionalism_rating'), // 전문성
  communicationRating: integer('communication_rating'), // 커뮤니케이션
  
  // 추가 정보
  comment: text('comment'),
  isNoShow: boolean('is_no_show').default(false), // 노쇼 여부
  
  createdAt: timestamp('created_at').defaultNow(),
}, (table) => {
  return {
    // 중복 평가 방지
    uniqueEventRaterRated: unique().on(table.eventId, table.raterUserId, table.ratedUserId),
    // 평점 범위 체크
    checkRating: check('rating_check', 'rating >= 1 AND rating <= 5'),
    checkPunctuality: check('punctuality_check', 'punctuality_rating IS NULL OR (punctuality_rating >= 1 AND punctuality_rating <= 5)'),
    checkProfessionalism: check('professionalism_check', 'professionalism_rating IS NULL OR (professionalism_rating >= 1 AND professionalism_rating <= 5)'),
    checkCommunication: check('communication_check', 'communication_rating IS NULL OR (communication_rating >= 1 AND communication_rating <= 5)'),
  };
});

// Relations
export const eventRatingsRelations = relations(eventRatings, ({ one }) => ({
  event: one(events, {
    fields: [eventRatings.eventId],
    references: [events.id],
  }),
  rater: one(users, {
    fields: [eventRatings.raterUserId],
    references: [users.id],
  }),
  rated: one(users, {
    fields: [eventRatings.ratedUserId],
    references: [users.id],
  }),
}));

// Types
export type EventRating = typeof eventRatings.$inferSelect;
export type NewEventRating = typeof eventRatings.$inferInsert;