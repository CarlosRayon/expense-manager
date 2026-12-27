import type { CategoryId } from './Category'
import type { Money } from './Money'
import type { Month } from './Month'
import type { PayerId } from './Payer'

export interface ExpenseDraft {
  payer: PayerId
  category: CategoryId
  /** Negative for refunds, never zero. */
  amount: Money
  comment: string | null
}

export interface Expense extends ExpenseDraft {
  /** Created on the device, so it is unique without asking the server. */
  id: string
  month: Month
  /** Day of the month. Null when it comes from a note, which has no days. */
  day: number | null
  /**
   * It repeats every month until someone stops it. Missing when it comes from
   * an installed app too old to know about it.
   */
  isRecurring?: boolean
  /** One at most. Also missing when it comes from an app that is too old. */
  tagId?: string | null
  /** When it was written down. The copies of a recurring expense keep it. */
  createdAt: Date
}

export function isSameExpense(one: Expense, other: Expense): boolean {
  return (
    one.id === other.id &&
    one.month.toString() === other.month.toString() &&
    one.day === other.day &&
    one.payer === other.payer &&
    one.category === other.category &&
    one.amount.cents === other.amount.cents &&
    one.comment === other.comment &&
    Boolean(one.isRecurring) === Boolean(other.isRecurring) &&
    (one.tagId ?? null) === (other.tagId ?? null)
  )
}
