import { isNotNull, sql } from 'drizzle-orm'
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core'
import { CalendarDate } from '../../domain/CalendarDate'
import type { VersionedExpense } from '../../domain/ExpenseChange'
import type { Ledger, LedgerRecords } from '../../domain/Ledger'
import { Money } from '../../domain/Money'
import { Month } from '../../domain/Month'
import type { Payment } from '../../domain/MonthlyAccount'
import type { Reminder } from '../../domain/Reminder'
import type { Tag } from '../../domain/Tag'
import { expenses, monthlyAccounts, reminders, tags } from './schema'

type Database = PgDatabase<PgQueryResultHKT>

/** Any number, as long as nothing else uses it as an advisory lock. */
const LEDGER_LOCK = 20_261_226

export class PostgresLedger implements Ledger {
  constructor(private readonly db: Database) {}

  transaction<T>(work: (records: LedgerRecords) => Promise<T>): Promise<T> {
    return this.db.transaction(async (tx) => {
      await tx.execute(sql`select pg_advisory_xact_lock(${LEDGER_LOCK}::int)`)
      return work(new PostgresLedgerRecords(tx))
    })
  }
}

class PostgresLedgerRecords implements LedgerRecords {
  constructor(private readonly db: Database) {}

  async expenses(): Promise<VersionedExpense[]> {
    const rows = await this.db.select().from(expenses)
    return rows.map((row) => ({
      expense: {
        id: row.id,
        month: toMonth(row.month),
        day: row.day,
        payer: row.payer,
        category: row.category,
        amount: Money.fromCents(row.amountCents),
        comment: row.comment,
        isRecurring: row.isRecurring,
        tagId: row.tagId,
        createdAt: row.createdAt,
      },
      revision: row.revision,
      isDeleted: row.isDeleted,
    }))
  }

  async saveExpenses(changed: VersionedExpense[]): Promise<void> {
    if (changed.length === 0) return
    await this.db
      .insert(expenses)
      .values(
        changed.map(({ expense, revision, isDeleted }) => ({
          id: expense.id,
          month: firstDay(expense.month),
          day: expense.day,
          payer: expense.payer,
          category: expense.category,
          amountCents: expense.amount.cents,
          comment: expense.comment,
          isRecurring: expense.isRecurring ?? false,
          tagId: expense.tagId,
          createdAt: expense.createdAt,
          revision,
          isDeleted,
        }))
      )
      .onConflictDoUpdate({
        target: expenses.id,
        set: {
          month: sql`excluded.month`,
          day: sql`excluded.day`,
          payer: sql`excluded.person`,
          category: sql`excluded.category`,
          amountCents: sql`excluded.amount_cents`,
          comment: sql`excluded.comment`,
          isRecurring: sql`excluded.is_recurring`,
          tagId: sql`excluded.tag_id`,
          revision: sql`excluded.revision`,
          isDeleted: sql`excluded.is_deleted`,
        },
      })
  }

  async payments(): Promise<Payment[]> {
    const rows = await this.db
      .select()
      .from(monthlyAccounts)
      .where(isNotNull(monthlyAccounts.paidFrom))
    return rows.map(({ month, paidFrom, paidCents, paidAt }) => ({
      month: toMonth(month),
      from: paidFrom!,
      to: paidFrom === 'carlos' ? 'ines' : 'carlos',
      amount: Money.fromCents(paidCents!),
      paidAt: paidAt!,
    }))
  }

  async savePayment(month: Month, payment: Payment | null): Promise<void> {
    const values = {
      paidFrom: payment?.from ?? null,
      paidCents: payment?.amount.cents ?? null,
      paidAt: payment?.paidAt ?? null,
    }
    await this.db
      .insert(monthlyAccounts)
      .values({ month: firstDay(month), ...values })
      .onConflictDoUpdate({
        target: monthlyAccounts.month,
        set: { ...values, updatedAt: sql`now()` },
      })
  }

  tags(): Promise<Tag[]> {
    return this.db.select().from(tags)
  }

  async saveTags(changed: readonly Tag[]): Promise<void> {
    if (changed.length === 0) return
    await this.db
      .insert(tags)
      .values([...changed])
      .onConflictDoUpdate({
        target: tags.id,
        set: {
          category: sql`excluded.category`,
          name: sql`excluded.name`,
          isDeleted: sql`excluded.is_deleted`,
        },
      })
  }

  async reminders(): Promise<Reminder[]> {
    const rows = await this.db.select().from(reminders)
    return rows.map(({ startsOn, endsOn, ...row }) => ({
      ...row,
      from: toCalendarDate(startsOn),
      until: endsOn ? toCalendarDate(endsOn) : null,
    }))
  }

  async saveReminders(changed: readonly Reminder[]): Promise<void> {
    if (changed.length === 0) return
    await this.db
      .insert(reminders)
      .values(
        changed.map(({ from, until, ...reminder }) => ({
          ...reminder,
          startsOn: from.toString(),
          endsOn: until?.toString() ?? null,
        }))
      )
      .onConflictDoUpdate({
        target: reminders.id,
        set: {
          category: sql`excluded.category`,
          comment: sql`excluded.comment`,
          startsOn: sql`excluded.starts_on`,
          endsOn: sql`excluded.ends_on`,
          isYearly: sql`excluded.is_yearly`,
          isDeleted: sql`excluded.is_deleted`,
        },
      })
  }
}

const firstDay = (month: Month) => `${month}-01`

function toMonth(day: string): Month {
  const month = Month.parse(day.slice(0, 7))
  if (!month) throw new Error(`Unexpected month in the database: ${day}`)
  return month
}

function toCalendarDate(text: string): CalendarDate {
  const date = CalendarDate.parse(text)
  if (!date) throw new Error(`Unexpected date in the database: ${text}`)
  return date
}
