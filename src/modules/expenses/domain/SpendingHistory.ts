import type { Expense } from './Expense'
import { Money } from './Money'
import type { Month } from './Month'
import type { MonthlyAccount } from './MonthlyAccount'

export type MonthStatus = 'finished' | 'current' | 'empty' | 'future'

export type Matches = (expense: Expense) => boolean

const everything: Matches = () => true

/** Of the months that count, how many must have something to compare. */
const REGULAR_SHARE = 1 / 3

/**
 * What was spent over time. An average only counts the finished months with
 * expenses: the current one is incomplete, and in an empty one nobody wrote
 * anything down.
 */
export class SpendingHistory {
  private readonly accounts: ReadonlyMap<string, MonthlyAccount<Expense>>

  constructor(
    accounts: readonly MonthlyAccount<Expense>[],
    readonly currentMonth: Month
  ) {
    this.accounts = new Map(
      accounts
        .filter(({ expenses }) => expenses.length > 0)
        .map((account) => [account.month.toString(), account])
    )
  }

  /** The oldest with expenses, or the current one when there are none. */
  get firstMonth(): Month {
    return [...this.accounts.values()].reduce(
      (first, { month }) => (month.isBefore(first) ? month : first),
      this.currentMonth
    )
  }

  statusOf(month: Month): MonthStatus {
    if (this.currentMonth.isBefore(month)) return 'future'
    if (!month.isBefore(this.currentMonth)) return 'current'
    return this.accounts.has(month.toString()) ? 'finished' : 'empty'
  }

  /** The months that count in the averages. */
  counted(months: readonly Month[]): MonthlyAccount<Expense>[] {
    return months
      .filter((month) => this.statusOf(month) === 'finished')
      .map((month) => this.accounts.get(month.toString())!)
  }

  expensesOf(month: Month): readonly Expense[] {
    return this.accounts.get(month.toString())?.expenses ?? []
  }

  totalOf(month: Month, matches = everything): Money {
    return totalOf(this.expensesOf(month), matches)
  }

  /** Null when none of the months count. */
  average(months: readonly Month[], matches = everything): Money | null {
    const counted = this.counted(months)
    if (counted.length === 0) return null

    const total = Money.sum(
      counted.map(({ expenses }) => totalOf(expenses, matches))
    )
    return total.dividedBy(counted.length)
  }

  /** Null when it was hardly written down before: it would look like a rise. */
  change(
    months: readonly Month[],
    before: readonly Month[],
    matches = everything
  ): Money | null {
    const average = this.average(months, matches)
    const previous = this.average(before, matches)
    return average && previous && this.isRegular(before, matches)
      ? average.subtract(previous)
      : null
  }

  isRegular(months: readonly Month[], matches = everything): boolean {
    const counted = this.counted(months)
    const noted = counted.filter(({ expenses }) => expenses.some(matches))
    return noted.length > 0 && noted.length >= counted.length * REGULAR_SHARE
  }
}

const totalOf = (expenses: readonly Expense[], matches: Matches) =>
  Money.sum(expenses.filter(matches).map(({ amount }) => amount))
