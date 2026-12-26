import { CATEGORIES, type CategoryId } from './Category'
import type { Expense } from './Expense'
import { Money } from './Money'
import type { Month } from './Month'
import {
  balanceMonth,
  type MonthlyBalance,
  type Settlement,
} from './MonthlyBalance'
import type { PersonId } from './Person'

export interface Payment extends Settlement {
  paidAt: Date
}

/** The accounts of one month: what was spent and whether it was settled. */
export class MonthlyAccount {
  constructor(
    readonly month: Month,
    readonly expenses: readonly Expense[],
    /** The note as pasted, kept only as a backup. */
    readonly note: string | null,
    readonly payment: Payment | null = null
  ) {}

  balance(): MonthlyBalance {
    const paidBy = (person: PersonId, category: CategoryId) =>
      Money.sum(
        this.expenses
          .filter(
            (expense) =>
              expense.person === person && expense.category === category
          )
          .map(({ amount }) => amount)
      )

    return balanceMonth(
      CATEGORIES.map(({ id }) => ({
        category: id,
        paid: { carlos: paidBy('carlos', id), ines: paidBy('ines', id) },
      }))
    )
  }

  /** What is still owed once the payment is taken into account. */
  outstanding(): Settlement | null {
    const owedByCarlos =
      signed(this.balance().settlement) - signed(this.payment)
    if (owedByCarlos === 0) return null

    const amount = Money.fromCents(Math.abs(owedByCarlos))
    return owedByCarlos > 0
      ? { from: 'carlos', to: 'ines', amount }
      : { from: 'ines', to: 'carlos', amount }
  }

  /** Corrects the expenses. A payment already made still counts. */
  replaceExpenses(
    expenses: readonly Expense[],
    note: string | null
  ): MonthlyAccount {
    return new MonthlyAccount(this.month, expenses, note, this.payment)
  }

  /** Records that everything owed has been paid. */
  settle(now: Date): MonthlyAccount {
    const { settlement } = this.balance()
    return this.withPayment(settlement && { ...settlement, paidAt: now })
  }

  undoPayment(): MonthlyAccount {
    return this.withPayment(null)
  }

  private withPayment(payment: Payment | null): MonthlyAccount {
    return new MonthlyAccount(this.month, this.expenses, this.note, payment)
  }
}

/** Cents from Carlos to Inés. Negative the other way round. */
function signed(settlement: Settlement | null): number {
  if (!settlement) return 0
  const { from, amount } = settlement
  return from === 'carlos' ? amount.cents : -amount.cents
}
