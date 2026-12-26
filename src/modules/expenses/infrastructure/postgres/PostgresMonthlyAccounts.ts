import { asc, desc, eq, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { Money } from '../../domain/Money'
import { Month } from '../../domain/Month'
import { MonthlyAccount, type Payment } from '../../domain/MonthlyAccount'
import type { MonthlyAccounts } from '../../domain/MonthlyAccounts'
import { expenses, monthlyAccounts } from './schema'

type AccountRow = typeof monthlyAccounts.$inferSelect
type ExpenseRow = typeof expenses.$inferSelect

export class PostgresMonthlyAccounts implements MonthlyAccounts {
  constructor(private readonly db: PgDatabase<PgQueryResultHKT>) {}

  async find(month: Month): Promise<MonthlyAccount | null> {
    const [account] = await this.db
      .select()
      .from(monthlyAccounts)
      .where(eq(monthlyAccounts.month, firstDay(month)))
    if (!account) return null

    return toDomain(
      account,
      await this.db
        .select()
        .from(expenses)
        .where(eq(expenses.month, account.month))
        .orderBy(asc(expenses.position))
    )
  }

  async all(): Promise<MonthlyAccount[]> {
    const accountRows = await this.db
      .select()
      .from(monthlyAccounts)
      .orderBy(desc(monthlyAccounts.month))
    const expenseRows = await this.db
      .select()
      .from(expenses)
      .orderBy(asc(expenses.position))

    const byMonth = Map.groupBy(expenseRows, ({ month }) => month)
    return accountRows.map((row) => toDomain(row, byMonth.get(row.month) ?? []))
  }

  async save(account: MonthlyAccount): Promise<void> {
    const month = firstDay(account.month)
    const values = {
      note: account.note,
      paidFrom: account.payment?.from ?? null,
      paidCents: account.payment?.amount.cents ?? null,
      paidAt: account.payment?.paidAt ?? null,
    }

    await this.db.transaction(async (tx) => {
      await tx
        .insert(monthlyAccounts)
        .values({ month, ...values })
        .onConflictDoUpdate({
          target: monthlyAccounts.month,
          set: { ...values, updatedAt: sql`now()` },
        })
      await tx.delete(expenses).where(eq(expenses.month, month))
      if (account.expenses.length === 0) return
      await tx.insert(expenses).values(
        account.expenses.map((expense, index) => ({
          month,
          position: index + 1,
          person: expense.person,
          category: expense.category,
          amountCents: expense.amount.cents,
          comment: expense.comment,
        }))
      )
    })
  }
}

const firstDay = (month: Month) => `${month}-01`

function toDomain(row: AccountRow, expenseRows: ExpenseRow[]): MonthlyAccount {
  const month = Month.parse(row.month.slice(0, 7))
  if (!month) throw new Error(`Unexpected month in the database: ${row.month}`)

  return new MonthlyAccount(
    month,
    expenseRows.map(({ person, category, amountCents, comment }) => ({
      person,
      category,
      amount: Money.fromCents(amountCents),
      comment,
    })),
    row.note,
    toPayment(row)
  )
}

function toPayment({
  paidFrom,
  paidCents,
  paidAt,
}: AccountRow): Payment | null {
  if (!paidFrom || !paidCents || !paidAt) return null
  return {
    from: paidFrom,
    to: paidFrom === 'carlos' ? 'ines' : 'carlos',
    amount: Money.fromCents(paidCents),
    paidAt,
  }
}
