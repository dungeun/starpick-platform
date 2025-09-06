import { pgTable, serial, varchar, timestamp, pgEnum } from 'drizzle-orm/pg-core';

// User type enum
export const userTypeEnum = pgEnum('user_type', ['ENTERTAINER', 'CLIENT', 'ADMIN', 'INFLUENCER', 'USER', 'BUSINESS']);

// Users table
export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  password: varchar('password', { length: 255 }).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  type: userTypeEnum('type').notNull(),
  phone: varchar('phone', { length: 20 }),
  createdAt: timestamp('created_at').defaultNow(),
  updatedAt: timestamp('updated_at').defaultNow(),
});

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;