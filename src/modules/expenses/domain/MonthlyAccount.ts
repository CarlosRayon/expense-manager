import { CATEGORIES, type CategoryId } from './Category'
import type { ExpenseDraft } from './Expense'
import { Money } from './Money'
import type { Month } from './Month'
import {
  balanceMonth,
  type MonthlyBalance,
  outstandingAfter,
  type Settlement,
} from './MonthlyBalance'
import type { PayerId } from './Payer'

export interface Payment extends Settlement {
  month: Month
  paidAt: Date
}

/** The accounts of one month: what was spent and whether it was settled. */
export class MonthlyAccount<T extends ExpenseDraft = ExpenseDraft> {
  constructor(
    readonly month: Month,
    readonly expenses: readonly T[],
    readonly payment: Payment | null = null
  ) {}

  /** What someone paid in a category, one by one. */
  expensesOf(payer: PayerId, category: CategoryId): T[] {
    return this.expenses.filter(
      (expense) => expense.payer === payer && expense.category === category
    )
  }

  balance(): MonthlyBalance {
    const paidBy = (payer: PayerId, category: CategoryId) =>
      Money.sum(this.expensesOf(payer, category).map(({ amount }) => amount))

    return balanceMonth(
      CATEGORIES.map(({ id }) => ({
        category: id,
        paid: {
          carlos: paidBy('carlos', id),
          ines: paidBy('ines', id),
          comun: paidBy('comun', id),
        },
      }))
    )
  }

  /** What is still owed once the payment is taken into account. */
  outstanding(): Settlement | null {
    return outstandingAfter(this.balance().settlement, this.payment)
  }

  /** The payment that leaves nothing outstanding, if one is needed. */
  fullPayment(now: Date): Payment | null {
    const { settlement } = this.balance()
    return settlement && { ...settlement, month: this.month, paidAt: now }
  }
}
