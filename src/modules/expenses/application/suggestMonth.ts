import { Month } from '../domain/Month'

const DAYS_TO_CLOSE_A_MONTH = 10

/**
 * The month people most likely want to work on: accounts are usually closed in
 * the first days of the next month.
 */
export function suggestMonth(now: Date, savedMonths: string[]): Month {
  const current = Month.of(now)
  const previous = current.previous()
  const isClosing =
    now.getUTCDate() <= DAYS_TO_CLOSE_A_MONTH &&
    !savedMonths.includes(previous.toString())
  return isClosing ? previous : current
}
