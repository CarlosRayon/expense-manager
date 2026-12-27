import type { Expense } from './Expense'
import type { VersionedExpense } from './ExpenseChange'
import type { Month } from './Month'

/** Gives the copy of an expense always the same id, so it is made only once. */
export type CopyId = (expenseId: string) => string

/**
 * The copies that recurring expenses still need to be in every month up to the
 * given one. Each month is copied from the one before, so a change applies from
 * then on and never to the past. A copy that was deleted is not made again, but
 * the next month still gets its own unless the deleted one was not recurring.
 */
export function missingCopies(
  expenses: readonly VersionedExpense[],
  until: Month,
  copyId: CopyId
): VersionedExpense[] {
  const ids = new Set(expenses.map(({ expense }) => expense.id))
  const copies: VersionedExpense[] = []

  for (const { expense } of expenses) {
    let last = expense
    while (last.isRecurring && last.month.isBefore(until)) {
      const id = copyId(last.id)
      if (ids.has(id)) break
      last = { ...last, id, month: last.month.next(), day: nextDay(last) }
      copies.push({ expense: last, revision: 1, isDeleted: false })
    }
  }
  return copies
}

/** The same day, but the last one of a month stays the last one. */
function nextDay({ month, day }: Expense): number | null {
  if (day === null) return null
  const { lastDay } = month.next()
  return day >= month.lastDay ? lastDay : Math.min(day, lastDay)
}
