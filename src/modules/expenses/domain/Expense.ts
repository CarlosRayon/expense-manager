import type { CategoryId } from './Category'
import type { Money } from './Money'
import type { Month } from './Month'
import type { PersonId } from './Person'

export interface ExpenseDraft {
  person: PersonId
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
  /** When it was written down. */
  createdAt: Date
}

export function isSameExpense(one: Expense, other: Expense): boolean {
  return (
    one.id === other.id &&
    one.month.toString() === other.month.toString() &&
    one.day === other.day &&
    one.person === other.person &&
    one.category === other.category &&
    one.amount.cents === other.amount.cents &&
    one.comment === other.comment
  )
}
