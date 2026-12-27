import type { Expense } from './Expense'
import type { Month } from './Month'
import { MonthlyAccount, type Payment } from './MonthlyAccount'

export function accountOf(
  month: Month,
  expenses: readonly Expense[],
  payments: readonly Payment[]
): MonthlyAccount<Expense> {
  const isSameMonth = (item: { month: Month }) =>
    item.month.toString() === month.toString()
  return new MonthlyAccount(
    month,
    expenses.filter(isSameMonth),
    payments.find(isSameMonth) ?? null
  )
}

/** Every month with something in it. */
export function accountsByMonth(
  expenses: readonly Expense[],
  payments: readonly Payment[]
): MonthlyAccount<Expense>[] {
  const months = new Map<string, { month: Month; expenses: Expense[] }>()
  const groupOf = (month: Month) => {
    const key = month.toString()
    const group = months.get(key) ?? { month, expenses: [] }
    months.set(key, group)
    return group
  }
  // Once each: there are years of expenses.
  for (const expense of expenses) groupOf(expense.month).expenses.push(expense)
  for (const { month } of payments) groupOf(month)

  return [...months.values()].map(({ month, expenses }) =>
    accountOf(month, expenses, payments)
  )
}
