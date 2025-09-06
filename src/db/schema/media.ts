import { pgTable, serial, integer, text, varchar, boolean, timestamp } from 'drizzle-orm/pg-core';
import { agencyProfiles, entertainerProfiles } from './index';
import { relations, sql } from 'drizzle-orm';

// 프로필 미디어 테이블 (인스타그램 스타일 피드)
export const profileMedia = pgTable('profile_media', {
  id: serial('id').primaryKey(),
  
  // 프로필 소유자 (기획사 또는 아티스트)
  agencyId: integer('agency_id').references(() => agencyProfiles.id, { onDelete: 'cascade' }),
  entertainerId: integer('entertainer_id').references(() => entertainerProfiles.id, { onDelete: 'cascade' }),
  
  // 미디어 정보
  mediaType: varchar('media_type', { length: 50 }).notNull(), // IMAGE, VIDEO, CAROUSEL
  mediaUrl: varchar('media_url', { length: 500 }).notNull(),
  thumbnailUrl: varchar('thumbnail_url', { length: 500 }),
  
  // 포스트 내용
  caption: text('caption'),
  hashtags: text('hashtags').$type<string[]>().default(sql`ARRAY[]::text[]`), // 해시태그 배열
  
  // 상호작용
  likesCount: integer('likes_count').default(0),
  viewsCount: integer('views_count').default(0),
  
  // 순서 (피드 정렬)
  displayOrder: integer('display_order').default(0),
  isFeatured: boolean('is_featured').default(false), // 대표 이미지/영상
  
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// 프로필 포트폴리오 테이블
export const profilePortfolios = pgTable('profile_portfolios', {
  id: serial('id').primaryKey(),
  
  // 프로필 소유자
  agencyId: integer('agency_id').references(() => agencyProfiles.id, { onDelete: 'cascade' }),
  entertainerId: integer('entertainer_id').references(() => entertainerProfiles.id, { onDelete: 'cascade' }),
  
  // 포트폴리오 정보
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  eventDate: timestamp('event_date', { mode: 'date' }),
  venue: varchar('venue', { length: 255 }),
  clientName: varchar('client_name', { length: 255 }),
  
  // 미디어
  coverImage: varchar('cover_image', { length: 500 }),
  videoUrl: varchar('video_url', { length: 500 }),
  
  // 카테고리
  portfolioType: varchar('portfolio_type', { length: 100 }), // CONCERT, FESTIVAL, CORPORATE, WEDDING, etc
  
  createdAt: timestamp('created_at').defaultNow(),
});

// 기획사-아티스트 관계 테이블
export const agencyEntertainers = pgTable('agency_entertainers', {
  id: serial('id').primaryKey(),
  agencyId: integer('agency_id').notNull().references(() => agencyProfiles.id, { onDelete: 'cascade' }),
  entertainerId: integer('entertainer_id').notNull().references(() => entertainerProfiles.id, { onDelete: 'cascade' }),
  
  // 관계 정보
  contractType: varchar('contract_type', { length: 100 }), // EXCLUSIVE, NON_EXCLUSIVE, PROJECT_BASED
  contractStartDate: timestamp('contract_start_date', { mode: 'date' }),
  contractEndDate: timestamp('contract_end_date', { mode: 'date' }),
  commissionRate: integer('commission_rate'), // 수수료 비율
  
  isActive: boolean('is_active').default(true),
  
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Relations
export const profileMediaRelations = relations(profileMedia, ({ one }) => ({
  agency: one(agencyProfiles, {
    fields: [profileMedia.agencyId],
    references: [agencyProfiles.id],
  }),
  entertainer: one(entertainerProfiles, {
    fields: [profileMedia.entertainerId],
    references: [entertainerProfiles.id],
  }),
}));

export const profilePortfoliosRelations = relations(profilePortfolios, ({ one }) => ({
  agency: one(agencyProfiles, {
    fields: [profilePortfolios.agencyId],
    references: [agencyProfiles.id],
  }),
  entertainer: one(entertainerProfiles, {
    fields: [profilePortfolios.entertainerId],
    references: [entertainerProfiles.id],
  }),
}));

export const agencyEntertainersRelations = relations(agencyEntertainers, ({ one }) => ({
  agency: one(agencyProfiles, {
    fields: [agencyEntertainers.agencyId],
    references: [agencyProfiles.id],
  }),
  entertainer: one(entertainerProfiles, {
    fields: [agencyEntertainers.entertainerId],
    references: [entertainerProfiles.id],
  }),
}));

// Types
export type ProfileMedia = typeof profileMedia.$inferSelect;
export type NewProfileMedia = typeof profileMedia.$inferInsert;

export type ProfilePortfolio = typeof profilePortfolios.$inferSelect;
export type NewProfilePortfolio = typeof profilePortfolios.$inferInsert;

export type AgencyEntertainer = typeof agencyEntertainers.$inferSelect;
export type NewAgencyEntertainer = typeof agencyEntertainers.$inferInsert;