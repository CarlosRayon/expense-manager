import { integer, pgTable, text, timestamp } from 'drizzle-orm/pg-core'

export const logInAttempts = pgTable('log_in_attempts', {
  /** An IP address. Deleted after a while or as soon as the password is right. */
  source: text().primaryKey(),
  count: integer().notNull(),
  startedAt: timestamp('started_at', { withTimezone: true }).notNull(),
})
