import { pgTable, serial, varchar, text, integer, timestamp, boolean, jsonb } from 'drizzle-orm/pg-core';
import { users } from './users';

// Agency profiles table
export const agencyProfiles = pgTable('agency_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  companyName: varchar('company_name', { length: 255 }).notNull(),
  businessNumber: varchar('business_number', { length: 50 }),
  description: text('description'),
  logoUrl: varchar('logo_url', { length: 500 }),
  websiteUrl: varchar('website_url', { length: 500 }),
  
  // Contact info
  contactName: varchar('contact_name', { length: 100 }),
  contactEmail: varchar('contact_email', { length: 255 }),
  contactPhone: varchar('contact_phone', { length: 20 }),
  
  // Address
  address: text('address'),
  addressDetail: text('address_detail'),
  
  // Metrics
  totalArtists: integer('total_artists').default(0),
  completedProjects: integer('completed_projects').default(0),
  rating: integer('rating').default(0),
  
  // Status
  isVerified: boolean('is_verified').default(false),
  isActive: boolean('is_active').default(true),
  
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Agency reviews table
export const agencyReviews = pgTable('agency_reviews', {
  id: serial('id').primaryKey(),
  agencyId: integer('agency_id').notNull().references(() => agencyProfiles.id, { onDelete: 'cascade' }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  rating: integer('rating').notNull(),
  comment: text('comment'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Agency follows table
export const agencyFollows = pgTable('agency_follows', {
  id: serial('id').primaryKey(),
  agencyId: integer('agency_id').notNull().references(() => agencyProfiles.id, { onDelete: 'cascade' }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow(),
});

export type AgencyProfile = typeof agencyProfiles.$inferSelect;
export type NewAgencyProfile = typeof agencyProfiles.$inferInsert;
export type AgencyReview = typeof agencyReviews.$inferSelect;
export type NewAgencyReview = typeof agencyReviews.$inferInsert;