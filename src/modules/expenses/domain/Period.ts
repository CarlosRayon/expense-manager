import { Month } from './Month'

/**
 * What a report covers: the last 12 finished months, a calendar year, or
 * everything since the first expense.
 */
export type Period = 'latest' | 'all' | number

const YEAR = 12

/** In order. The last 12 also bring the current month, to see how it goes. */
export function monthsOf(period: Period, first: Month, current: Month) {
  switch (period) {
    case 'latest':
      return monthsBetween(current.plus(-YEAR), current)
    case 'all':
      return monthsBetween(first, current)
    default:
      return yearOf(period)
  }
}

/** The ones to compare with. Before everything there is nothing. */
export function monthsBefore(period: Period, current: Month): Month[] {
  switch (period) {
    case 'latest':
      return monthsBetween(current.plus(-2 * YEAR), current.plus(-YEAR - 1))
    case 'all':
      return []
    default:
      return yearOf(period - 1)
  }
}

const yearOf = (year: number) =>
  monthsBetween(Month.january(year), Month.january(year).plus(YEAR - 1))

function monthsBetween(first: Month, last: Month): Month[] {
  const months: Month[] = []
  for (let month = first; !last.isBefore(month); month = month.next()) {
    months.push(month)
  }
  return months
}
