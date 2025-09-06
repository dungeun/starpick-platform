import { pgTable, serial, varchar, text, integer, timestamp, boolean } from 'drizzle-orm/pg-core';
import { users } from './users';

// Client profiles table
export const clientProfiles = pgTable('client_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().unique().references(() => users.id, { onDelete: 'cascade' }),
  companyName: varchar('company_name', { length: 255 }),
  position: varchar('position', { length: 100 }),
  profileImage: varchar('profile_image', { length: 500 }),
  
  // Contact preferences
  preferredContactMethod: varchar('preferred_contact_method', { length: 50 }).default('email'),
  preferredContactTime: varchar('preferred_contact_time', { length: 100 }),
  
  // Event history
  totalEvents: integer('total_events').default(0),
  completedEvents: integer('completed_events').default(0),
  
  // Status
  isVerified: boolean('is_verified').default(false),
  isActive: boolean('is_active').default(true),
  
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Client media table (for event photos/videos)
export const clientMedia = pgTable('client_media', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').notNull().references(() => clientProfiles.id, { onDelete: 'cascade' }),
  eventId: integer('event_id').references(() => events.id, { onDelete: 'set null' }),
  mediaType: varchar('media_type', { length: 50 }).notNull(), // 'image' or 'video'
  mediaUrl: varchar('media_url', { length: 500 }).notNull(),
  thumbnail: varchar('thumbnail', { length: 500 }),
  caption: text('caption'),
  createdAt: timestamp('created_at').defaultNow(),
});

// Import events table for reference
import { events } from './events';

export type ClientProfile = typeof clientProfiles.$inferSelect;
export type NewClientProfile = typeof clientProfiles.$inferInsert;
export type ClientMedia = typeof clientMedia.$inferSelect;
export type NewClientMedia = typeof clientMedia.$inferInsert;