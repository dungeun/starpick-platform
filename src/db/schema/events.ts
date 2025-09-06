import { pgTable, serial, varchar, text, integer, timestamp, pgEnum, date, time } from 'drizzle-orm/pg-core';
import { users } from './users';
import { entertainerProfiles } from './entertainers';
import { agencyProfiles } from './agencies';

// Event status enum
export const eventStatusEnum = pgEnum('event_status', [
  'PENDING',
  'CONFIRMED', 
  'COMPLETED',
  'CANCELLED'
]);

// Events table
export const events = pgTable('events', {
  id: serial('id').primaryKey(),
  clientId: integer('client_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  entertainerId: integer('entertainer_id').references(() => entertainerProfiles.id, { onDelete: 'set null' }),
  agencyId: integer('agency_id').references(() => agencyProfiles.id, { onDelete: 'set null' }),
  
  // Event details
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  eventType: varchar('event_type', { length: 100 }),
  location: text('location'),
  venue: varchar('venue', { length: 255 }),
  
  // Date and time
  eventDate: date('event_date').notNull(),
  startTime: time('start_time'),
  endTime: time('end_time'),
  
  // Financial
  budget: integer('budget'),
  agreedPrice: integer('agreed_price'),
  isPaid: timestamp('is_paid'),
  
  // Status
  status: eventStatusEnum('status').default('PENDING'),
  
  // Additional info
  specialRequirements: text('special_requirements'),
  expectedAudience: integer('expected_audience'),
  
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

// Event requests table (for matching)
export const eventRequests = pgTable('event_requests', {
  id: serial('id').primaryKey(),
  eventId: integer('event_id').notNull().references(() => events.id, { onDelete: 'cascade' }),
  entertainerId: integer('entertainer_id').references(() => entertainerProfiles.id, { onDelete: 'cascade' }),
  agencyId: integer('agency_id').references(() => agencyProfiles.id, { onDelete: 'cascade' }),
  
  status: varchar('status', { length: 50 }).default('PENDING'), // PENDING, ACCEPTED, REJECTED
  message: text('message'),
  proposedPrice: integer('proposed_price'),
  
  createdAt: timestamp('created_at').defaultNow(),
  respondedAt: timestamp('responded_at'),
});

export type Event = typeof events.$inferSelect;
export type NewEvent = typeof events.$inferInsert;
export type EventRequest = typeof eventRequests.$inferSelect;
export type NewEventRequest = typeof eventRequests.$inferInsert;