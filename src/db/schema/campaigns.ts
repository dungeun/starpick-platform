import { pgTable, serial, varchar, text, integer, timestamp, pgEnum } from 'drizzle-orm/pg-core';

// Campaign status enum
export const campaignStatusEnum = pgEnum('campaign_status', [
  'DRAFT',
  'PENDING',
  'ACTIVE', 
  'COMPLETED',
  'CANCELLED',
  'REJECTED'
]);

// Campaigns table
export const campaigns = pgTable('campaigns', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  brandName: varchar('brand_name', { length: 255 }).notNull(),
  description: text('description'),
  budget: integer('budget'),
  deadline: timestamp('deadline'),
  category: varchar('category', { length: 100 }),
  platforms: text('platforms').array(),
  requiredFollowers: integer('required_followers').default(0),
  location: varchar('location', { length: 255 }),
  viewCount: integer('view_count').default(0),
  applicantCount: integer('applicant_count').default(0),
  imageUrl: varchar('image_url', { length: 500 }),
  tags: text('tags').array(),
  status: varchar('status', { length: 50 }).default('ACTIVE'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),
  requirements: text('requirements'),
  applicationDeadline: timestamp('application_deadline'),
});

export type Campaign = typeof campaigns.$inferSelect;
export type NewCampaign = typeof campaigns.$inferInsert;