import { sql } from 'drizzle-orm'
import {
  bigint,
  check,
  date,
  integer,
  pgTable,
  primaryKey,
  text,
  timestamp,
} from 'drizzle-orm/pg-core'
import type { CategoryId } from '../../domain/Category'
import type { PersonId } from '../../domain/Person'

export const monthlyAccounts = pgTable(
  'monthly_accounts',
  {
    /** First day of the month. */
    month: date().primaryKey(),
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

export const expenses = pgTable(
  'expenses',
  {
    month: date()
      .notNull()
      .references(() => monthlyAccounts.month, { onDelete: 'cascade' }),
    /** Order inside the month. */
    position: integer().notNull(),
    person: text().$type<PersonId>().notNull(),
    category: text().$type<CategoryId>().notNull(),
    amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
    comment: text(),
  },
  (table) => [
    primaryKey({ columns: [table.month, table.position] }),
    check('person_is_known', sql`${table.person} in ('carlos', 'ines')`),
    check('amount_is_not_zero', sql`${table.amountCents} <> 0`),
  ]
)
