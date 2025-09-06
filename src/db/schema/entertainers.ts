import { pgTable, serial, varchar, text, integer, timestamp, pgEnum, boolean } from 'drizzle-orm/pg-core';
import { users } from './users';

// Entertainer category enum
export const entertainerCategoryEnum = pgEnum('entertainer_category', [
  'SINGER',      // 가수
  'MC',          // MC/사회자
  'COMEDIAN',    // 개그맨
  'ACTOR',       // 배우
  'MODEL',       // 모델
  'DANCER',      // 댄서
  'MAGICIAN',    // 마술사
  'BAND',        // 밴드
  'DJ',          // DJ
  'TROT',        // 트로트가수
  'INFLUENCER'   // 인플루언서
]);

// Entertainer profiles table
export const entertainerProfiles = pgTable('entertainer_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  category: entertainerCategoryEnum('category').notNull(),
  description: text('description'),
  profileImage: varchar('profile_image', { length: 500 }),
  pricePerEvent: integer('price_per_event'),
  
  // SNS account info
  instagram: varchar('instagram', { length: 100 }),
  instagramFollowers: integer('instagram_followers').default(0),
  youtube: varchar('youtube', { length: 100 }),
  youtubeSubscribers: integer('youtube_subscribers').default(0),
  tiktok: varchar('tiktok', { length: 100 }),
  tiktokFollowers: integer('tiktok_followers').default(0),
  
  // Performance metrics
  rating: integer('rating').default(0),
  completedEvents: integer('completed_events').default(0),
  
  // Status
  isActive: boolean('is_active').default(true),
  isVerified: boolean('is_verified').default(false),
  
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export type EntertainerProfile = typeof entertainerProfiles.$inferSelect;
export type NewEntertainerProfile = typeof entertainerProfiles.$inferInsert;