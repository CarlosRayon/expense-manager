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
  const months = new Map(
    [...expenses, ...payments].map(({ month }) => [month.toString(), month])
  )
  return [...months.values()].map((month) =>
    accountOf(month, expenses, payments)
  )
}
