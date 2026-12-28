import type { VersionedExpense } from './ExpenseChange'
import type { Month } from './Month'
import type { Payment } from './MonthlyAccount'
import type { Reminder } from './Reminder'
import type { Tag } from './Tag'

/** Port: where the server keeps the accounts of the household. */
export interface Ledger {
  /** Runs the work alone, and saves all of it or nothing. */
  transaction<T>(work: (records: LedgerRecords) => Promise<T>): Promise<T>
}

export interface LedgerRecords {
  /** All of them, deleted ones included. */
  expenses(): Promise<VersionedExpense[]>
  saveExpenses(expenses: VersionedExpense[]): Promise<void>
  payments(): Promise<Payment[]>
  /** Null when the month has not been paid. */
  savePayment(month: Month, payment: Payment | null): Promise<void>
  /** All of them, deleted ones included. */
  tags(): Promise<Tag[]>
  /** Before the expenses that use them. */
  saveTags(tags: readonly Tag[]): Promise<void>
  /** All of them, deleted ones included. */
  reminders(): Promise<Reminder[]>
  saveReminders(reminders: readonly Reminder[]): Promise<void>
}

/** What every device needs to know. */
export interface LedgerSnapshot {
  /** Without the deleted ones. */
  expenses: VersionedExpense[]
  payments: Payment[]
  /** Deleted ones included: some expenses may still have them. */
  tags: Tag[]
  /** Deleted ones included: that is how a device knows that they arrived. */
  reminders: Reminder[]
}

/** The expenses are only read when they are not given. */
export async function takeSnapshot(
  records: LedgerRecords,
  expenses?: readonly VersionedExpense[]
): Promise<LedgerSnapshot> {
  const all = expenses ?? (await records.expenses())
  return {
    expenses: all.filter(({ isDeleted }) => !isDeleted),
    payments: await records.payments(),
    tags: await records.tags(),
    reminders: await records.reminders(),
  }
}
