import { CATEGORIES, type CategoryId } from '../domain/Category'
import type { Expense } from '../domain/Expense'
import { Money } from '../domain/Money'
import type { Month } from '../domain/Month'
import type { MonthlyAccount } from '../domain/MonthlyAccount'
import {
  addSettlements,
  type Paid,
  type Settlement,
} from '../domain/MonthlyBalance'
import type { PayerId } from '../domain/Payer'
import { monthsBefore, monthsOf, type Period } from '../domain/Period'
import {
  type Matches,
  type MonthStatus,
  SpendingHistory,
} from '../domain/SpendingHistory'
import type { Tag } from '../domain/Tag'

export interface SpendingQuery {
  period: Period
  /** Null for everything. */
  category: CategoryId | null
}

export interface MonthSpending {
  month: Month
  status: MonthStatus
  total: Money
  /** The same month one year before, when it had expenses. */
  yearBefore: Money | null
}

export interface YearSpending {
  year: number
  average: Money
  /** Fewer than 12 when it is not complete. */
  countedMonths: number
}

export interface YearlySpending {
  years: YearSpending[]
  /** The first year with enough expenses to compare the last one with it. */
  since: YearSpending | null
}

export interface CategorySpending extends YearlySpending {
  category: CategoryId
  average: Money
  /** Against the period before. Null when they cannot be compared. */
  change: Money | null
}

export interface TagSpending {
  /** Null for the expenses without a tag. */
  tag: Tag | null
  average: Money
}

export interface SpendingReport extends YearlySpending {
  /** Per month. Null while no month of the period counts. */
  average: Money | null
  /** Against the period before. Null when they cannot be compared. */
  change: Money | null
  /** The ones that the averages and the totals come from. */
  countedMonths: number
  months: MonthSpending[]
  /** Largest first, only those with expenses. Empty for a single category. */
  categories: CategorySpending[]
  /** Largest first. Empty unless it is a category that has used its tags. */
  tags: TagSpending[]
  /** The month that has used tags but does not count until it ends. */
  taggedCurrentMonth: Month | null
  /** In total, not per month. */
  paid: Paid
  /** What one has already paid to the other, of everything. */
  settled: Settlement | null
  /** What is still owed, of everything. */
  pending: Settlement | null
}

/** Everything that the charts show, calculated on the device. */
export function reportSpending(
  accounts: readonly MonthlyAccount<Expense>[],
  tags: readonly Tag[],
  { period, category }: SpendingQuery,
  currentMonth: Month
): SpendingReport {
  const history = new SpendingHistory(accounts, currentMonth)
  const months = monthsOf(period, history.firstMonth, currentMonth)
  const before = monthsBefore(period, currentMonth)
  const counted = history.counted(months)
  const matches: Matches = (expense) =>
    category === null || expense.category === category

  const averageOf = (matches: Matches) =>
    history.average(months, matches) ?? Money.ZERO
  const paidBy = (payer: PayerId) =>
    Money.sum(
      counted.flatMap(({ expenses }) =>
        expenses
          .filter((expense) => expense.payer === payer && matches(expense))
          .map(({ amount }) => amount)
      )
    )

  const isTagged: Matches = (expense) =>
    matches(expense) && tags.some(({ id }) => id === expense.tagId)

  return {
    average: history.average(months, matches),
    change: history.change(months, before, matches),
    countedMonths: counted.length,
    months: months.map((month) => {
      const yearBefore = month.plus(-12)
      return {
        month,
        status: history.statusOf(month),
        total: history.totalOf(month, matches),
        yearBefore:
          history.statusOf(yearBefore) === 'finished'
            ? history.totalOf(yearBefore, matches)
            : null,
      }
    }),
    ...yearlySpending(history, months, matches),
    categories:
      category === null
        ? CATEGORIES.map(({ id }) => {
            const matches: Matches = (expense) => expense.category === id
            return {
              category: id,
              average: averageOf(matches),
              change: history.change(months, before, matches),
              ...yearlySpending(history, months, matches),
            }
          })
            .filter(({ average }) => average.cents !== 0)
            .sort(largestFirst)
        : [],
    tags:
      category === null
        ? []
        : spendingByTag(
            tags,
            counted.flatMap(({ expenses }) => expenses.filter(matches)),
            averageOf
          ),
    taggedCurrentMonth:
      months.find(
        (month) =>
          history.statusOf(month) === 'current' &&
          history.expensesOf(month).some(isTagged)
      ) ?? null,
    paid: {
      carlos: paidBy('carlos'),
      ines: paidBy('ines'),
      comun: paidBy('comun'),
    },
    settled: addSettlements(counted.map(({ payment }) => payment)),
    pending: addSettlements(counted.map((account) => account.outstanding())),
  }
}

function yearlySpending(
  history: SpendingHistory,
  months: readonly Month[],
  matches: Matches
): YearlySpending {
  const ofYear = (year: number) => months.filter((month) => month.year === year)

  const years = [...new Set(months.map(({ year }) => year))].flatMap(
    (year): YearSpending[] => {
      const average = history.average(ofYear(year), matches)
      const countedMonths = history.counted(ofYear(year)).length
      return average ? [{ year, average, countedMonths }] : []
    }
  )
  const since = years
    .slice(0, -1)
    .find(({ year }) => history.isRegular(ofYear(year), matches))
  return { years, since: since ?? null }
}

function spendingByTag(
  tags: readonly Tag[],
  expenses: readonly Expense[],
  averageOf: (matches: Matches) => Money
): TagSpending[] {
  const used = tags.filter(({ id }) =>
    expenses.some(({ tagId }) => tagId === id)
  )
  if (used.length === 0) return []

  const withTag = used
    .map((tag): TagSpending => ({
      tag,
      average: averageOf(({ tagId }) => tagId === tag.id),
    }))
    .sort(largestFirst)
  // It is not one more: it always goes at the end.
  const untagged = averageOf(
    ({ tagId, category }) =>
      category === used[0].category && !used.some(({ id }) => id === tagId)
  )
  return untagged.cents === 0
    ? withTag
    : [...withTag, { tag: null, average: untagged }]
}

const largestFirst = (one: { average: Money }, other: { average: Money }) =>
  other.average.cents - one.average.cents
