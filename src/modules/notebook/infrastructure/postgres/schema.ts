import { sql } from 'drizzle-orm'
import {
  bigint,
  boolean,
  check,
  date,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import type { MemberId } from '@/modules/auth/domain/Member'

export const privateExpenses = pgTable(
  'private_expenses',
  {
    id: uuid().primaryKey(),
    /** The only person who can see it. */
    member: text().$type<MemberId>().notNull(),
    spentOn: date('spent_on').notNull(),
    amountCents: bigint('amount_cents', { mode: 'number' }).notNull(),
    description: text().notNull(),
    tag: text(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull(),
    isDeleted: boolean('is_deleted').notNull().default(false),
  },
  (table) => [
    check(
      'private_member_is_known',
      sql`${table.member} in ('carlos', 'ines')`
    ),
    check('private_amount_is_not_zero', sql`${table.amountCents} <> 0`),
    check(
      'private_description_is_valid',
      sql`char_length(${table.description}) between 1 and 200`
    ),
    check(
      'private_tag_is_valid',
      sql`char_length(${table.tag}) between 1 and 30`
    ),
  ]
)
