import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
  date,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import type { CategoryId } from '../../domain/Category'
import type { PayerId } from '../../domain/Payer'
import type { PersonId } from '../../domain/Person'

export const monthlyAccounts = pgTable(
  'monthly_accounts',
  {
    /** First day of the month. */
    month: date().primaryKey(),
    /** Not used any more, like the position of the expenses. */
    note: text(),
    paidFrom: text('paid_from').$type<PersonId>(),
    paidCents: bigint('paid_cents', { mode: 'number' }),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    check('first_day_of_month', sql`extract(day from ${table.month}) = 1`),
    check(
      'payment_is_complete',
      sql`num_nulls(${table.paidFrom}, ${table.paidCents}, ${table.paidAt}) in (0, 3)`
    ),
    check('payment_is_positive', sql`${table.paidCents} > 0`),
    check('payer_is_known', sql`${table.paidFrom} in ('carlos', 'ines')`),
  ]
)

export const tags = pgTable(
  'tags',
  {
    id: text().primaryKey(),
    category: text().$type<CategoryId>().notNull(),
    name: text().notNull(),
    isDeleted: boolean('is_deleted').notNull().default(false),
  },
  (table) => [
    check('name_is_valid', sql`char_length(${table.name}) between 1 and 30`),
  ]
)

export const reminders = pgTable(
  'reminders',
  {
    id: uuid().primaryKey(),
    category: text().$type<CategoryId>().notNull(),
    comment: text().notNull(),
    startsOn: date('starts_on').notNull(),
    /** Last day of the period. Null when it is a single day. */
    endsOn: date('ends_on'),
    isYearly: boolean('is_yearly').notNull().default(false),
    isDeleted: boolean('is_deleted').notNull().default(false),
  },
  (table) => [
    check(
      'reminder_comment_is_valid',
      sql`char_length(${table.comment}) between 1 and 200`
    ),
    check('period_has_an_order', sql`${table.endsOn} > ${table.startsOn}`),
  ]
)

export const expenses = pgTable(
  'expenses',
  {
    id: uuid().primaryKey().defaultRandom(),
    /** First day of the month. */
    month: date().notNull(),
    /** Day of the month. Null when it comes from a note. */
    day: integer(),
    payer: text('person').$type<PayerId>().notNull(),
    category: text().$type<CategoryId>().notNull(),
    amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
    comment: text(),
    tagId: text('tag_id').references(() => tags.id),
    /** Every new month gets a copy of the one of the month before. */
    isRecurring: boolean('is_recurring').notNull().default(false),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    /** Goes up by one with every change, to notice conflicts. */
    revision: integer().notNull().default(1),
    isDeleted: boolean('is_deleted').notNull().default(false),
    /** Not used any more. Remove it once no published version writes it. */
    position: integer(),
  },
  (table) => [
    check(
      'expense_first_day_of_month',
      sql`extract(day from ${table.month}) = 1`
    ),
    check('payer_is_valid', sql`${table.payer} in ('carlos', 'ines', 'comun')`),
    check('day_is_valid', sql`${table.day} between 1 and 31`),
    check('amount_is_not_zero', sql`${table.amountCents} <> 0`),
  ]
)
