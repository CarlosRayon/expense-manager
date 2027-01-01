import type { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import type { Money } from '@/modules/expenses/domain/Money'
import type { Month } from '@/modules/expenses/domain/Month'
import { withoutAccents } from '@/modules/expenses/domain/normalizeName'
import { cleanTagName } from '@/modules/expenses/domain/Tag'

export const MAX_DESCRIPTION_LENGTH = 200

/** What someone spends on their own. It never counts in the shared accounts. */
export interface PrivateExpense {
  id: string
  date: CalendarDate
  /** Refunds are negative. */
  amount: Money
  description: string
  /**
   * The name itself: a tag exists while some expense has it. At most one, so
   * that the tags add up to the total.
   */
  tag: string | null
  createdAt: Date
  isDeleted: boolean
}

export type PrivateExpenseProblem =
  'wrong-amount' | 'wrong-description' | 'wrong-tag'

/** The expense as it must be kept, or why it cannot be. */
export function cleanPrivateExpense(
  expense: PrivateExpense
): PrivateExpense | PrivateExpenseProblem {
  if (expense.amount.cents === 0) return 'wrong-amount'
  const description = expense.description.trim()
  if (!description || description.length > MAX_DESCRIPTION_LENGTH) {
    return 'wrong-description'
  }
  const tag = expense.tag === null ? null : cleanTagName(expense.tag)
  if (expense.tag !== null && tag === null) return 'wrong-tag'

  return { ...expense, description, tag }
}

/** "Regalos" and "regalos" are the same. */
export const isSameTagName = (one: string | null, other: string | null) =>
  one === null || other === null
    ? one === other
    : withoutAccents(one) === withoutAccents(other)

/** The newest first. */
export const expensesOfMonth = (
  expenses: readonly PrivateExpense[],
  month: Month
): PrivateExpense[] =>
  expenses
    .filter(({ date }) => date.month.toString() === month.toString())
    .sort(
      (one, other) =>
        other.date.day - one.date.day ||
        other.createdAt.getTime() - one.createdAt.getTime()
    )

export interface TagGroup {
  /** Null for the ones without a tag. */
  tag: string | null
  expenses: PrivateExpense[]
  cents: number
}

/** The tag with the largest total first, and the ones without a tag last. */
export const groupByTag = (expenses: readonly PrivateExpense[]): TagGroup[] =>
  groupExpenses(expenses).sort(
    (one, other) =>
      Number(one.tag === null) - Number(other.tag === null) ||
      other.cents - one.cents
  )

/** To choose from, the most used first. */
export const tagNames = (expenses: readonly PrivateExpense[]): string[] =>
  groupExpenses(expenses)
    .sort((one, other) => other.expenses.length - one.expenses.length)
    .flatMap(({ tag }) => tag ?? [])

function groupExpenses(expenses: readonly PrivateExpense[]): TagGroup[] {
  const groups: TagGroup[] = []
  for (const expense of expenses) {
    let group = groups.find(({ tag }) => isSameTagName(tag, expense.tag))
    if (!group) {
      group = { tag: expense.tag, expenses: [], cents: 0 }
      groups.push(group)
    }
    group.expenses.push(expense)
    group.cents += expense.amount.cents
  }
  return groups
}

export const isSamePrivateExpense = (
  one: PrivateExpense,
  other: PrivateExpense
): boolean =>
  one.id === other.id &&
  one.date.toString() === other.date.toString() &&
  one.amount.cents === other.amount.cents &&
  one.description === other.description &&
  one.tag === other.tag &&
  one.isDeleted === other.isDeleted
