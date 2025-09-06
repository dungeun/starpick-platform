import { pgTable, serial, varchar, text, integer, timestamp, boolean, pgEnum } from 'drizzle-orm/pg-core';

// Define enums
export const userTypeEnum = pgEnum('user_type', ['INDIVIDUAL', 'BUSINESS', 'AGENCY', 'ENTERTAINER']);
export const campaignStatusEnum = pgEnum('campaign_status', ['DRAFT', 'ACTIVE', 'PENDING_REVIEW', 'COMPLETED', 'CANCELLED']);

// Users table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 50 }).unique(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: varchar('password', { length: 255 }),
  type: userTypeEnum('type').notNull(),
  verified: boolean('verified').default(false),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  lastLogin: timestamp('last_login'),
});

// Campaigns table
export const campaigns = pgTable('campaigns', {
  id: serial('id').primaryKey(),
  title: varchar('title', { length: 255 }).notNull(),
  brandName: varchar('brand_name', { length: 255 }).notNull(),
  description: text('description'),
  budget: integer('budget'),
  deadline: timestamp('deadline'),
  category: varchar('category', { length: 100 }),
  platforms: text('platforms').array(), // PostgreSQL array
  requiredFollowers: integer('required_followers').default(0),
  location: varchar('location', { length: 255 }),
  viewCount: integer('view_count').default(0),
  applicantCount: integer('applicant_count').default(0),
  imageUrl: varchar('image_url', { length: 500 }),
  tags: text('tags').array(), // PostgreSQL array
  status: varchar('status', { length: 50 }).default('ACTIVE'),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
  startDate: timestamp('start_date'),
  endDate: timestamp('end_date'),
  requirements: text('requirements'),
  applicationDeadline: timestamp('application_deadline'),
});

// Business profiles table
export const businessProfiles = pgTable('business_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').references(() => users.id),
  companyName: varchar('company_name', { length: 255 }),
  businessRegistrationNumber: varchar('business_registration_number', { length: 50 }),
  address: text('address'),
  phone: varchar('phone', { length: 20 }),
  website: varchar('website', { length: 255 }),
  description: text('description'),
  logoUrl: varchar('logo_url', { length: 500 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Event requests table for new StarPick platform
export const eventRequests = pgTable('event_requests', {
  id: serial('id').primaryKey(),
  eventTitle: varchar('event_title', { length: 255 }).notNull(),
  eventDate: timestamp('event_date').notNull(),
  eventLocation: varchar('event_location', { length: 255 }).notNull(),
  eventDescription: text('event_description'),
  budget: integer('budget'),
  status: varchar('status', { length: 50 }).default('PENDING'),
  requesterName: varchar('requester_name', { length: 100 }).notNull(),
  requesterPhone: varchar('requester_phone', { length: 20 }),
  requesterEmail: varchar('requester_email', { length: 255 }),
  agencyId: integer('agency_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Event messages for virtual chat
export const eventMessages = pgTable('event_messages', {
  id: serial('id').primaryKey(),
  eventRequestId: integer('event_request_id').references(() => eventRequests.id),
  senderId: integer('sender_id').references(() => users.id),
  content: text('content').notNull(),
  messageType: varchar('message_type', { length: 20 }).default('TEXT'),
  metadata: text('metadata'), // JSON string for additional data
  createdAt: timestamp('created_at').defaultNow(),
});

// Categories table
export const categories = pgTable('categories', {
  id: serial('id').primaryKey(),
  name: varchar('name', { length: 100 }).notNull(),
  slug: varchar('slug', { length: 100 }).unique().notNull(),
  description: text('description'),
  parentId: integer('parent_id').references(() => categories.id),
  level: integer('level').default(0),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});