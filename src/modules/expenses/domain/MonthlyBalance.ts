import type { CategoryId } from './Category'
import { Money } from './Money'
import type { PersonId } from './Person'

export type Paid = Record<PersonId, Money>

export interface CategoryBalance {
  category: CategoryId
  paid: Paid
  /** Positive when Carlos paid more than Inés. */
  difference: Money
}

export interface Settlement {
  from: PersonId
  to: PersonId
  amount: Money
}

export interface MonthlyBalance {
  paid: Paid
  total: Money
  categories: CategoryBalance[]
  /** Null when nobody owes anything. */
  settlement: Settlement | null
}

/** Expenses are shared equally, whoever paid them. */
export function balanceMonth(
  expenses: { category: CategoryId; paid: Paid }[]
): MonthlyBalance {
  const paid: Paid = {
    carlos: Money.sum(expenses.map((expense) => expense.paid.carlos)),
    ines: Money.sum(expenses.map((expense) => expense.paid.ines)),
  }

  return {
    paid,
    total: paid.carlos.add(paid.ines),
    categories: expenses.map((expense) => ({
      ...expense,
      difference: expense.paid.carlos.subtract(expense.paid.ines),
    })),
    settlement: settle(paid),
  }
}

function settle(paid: Paid): Settlement | null {
  const difference = paid.carlos.subtract(paid.ines).cents
  // An odd cent cannot be split, so it is forgiven.
  const cents = Math.floor(Math.abs(difference) / 2)
  if (cents === 0) return null

  const amount = Money.fromCents(cents)
  return difference > 0
    ? { from: 'ines', to: 'carlos', amount }
    : { from: 'carlos', to: 'ines', amount }
}
