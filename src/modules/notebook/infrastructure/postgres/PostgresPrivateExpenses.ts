import { eq, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import type { MemberId } from '@/modules/auth/domain/Member'
import { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import { Money } from '@/modules/expenses/domain/Money'
import type { PrivateExpense } from '../../domain/PrivateExpense'
import type { PrivateExpenses } from '../../domain/PrivateExpenses'
import { privateExpenses } from './schema'

export class PostgresPrivateExpenses implements PrivateExpenses {
  constructor(private readonly db: PgDatabase<PgQueryResultHKT>) {}

  async of(member: MemberId): Promise<PrivateExpense[]> {
    const rows = await this.db
      .select()
      .from(privateExpenses)
      .where(eq(privateExpenses.member, member))
    return rows.map((row) => ({
      id: row.id,
      date: toCalendarDate(row.spentOn),
      amount: Money.fromCents(row.amountCents),
      description: row.description,
      tag: row.tag,
      createdAt: row.createdAt,
      isDeleted: row.isDeleted,
    }))
  }

  async save(
    member: MemberId,
    expenses: readonly PrivateExpense[]
  ): Promise<void> {
    if (expenses.length === 0) return
    await this.db
      .insert(privateExpenses)
      .values(
        expenses.map(({ date, amount, ...expense }) => ({
          ...expense,
          member,
          spentOn: date.toString(),
          amountCents: amount.cents,
        }))
      )
      .onConflictDoUpdate({
        target: privateExpenses.id,
        set: {
          spentOn: sql`excluded.spent_on`,
          amountCents: sql`excluded.amount_cents`,
          description: sql`excluded.description`,
          tag: sql`excluded.tag`,
          isDeleted: sql`excluded.is_deleted`,
        },
        setWhere: eq(privateExpenses.member, member),
      })
  }
}

function toCalendarDate(text: string): CalendarDate {
  const date = CalendarDate.parse(text)
  if (!date) throw new Error('Unexpected date in the database')
  return date
}
