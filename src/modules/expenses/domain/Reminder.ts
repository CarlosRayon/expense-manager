import type { CalendarDate } from './CalendarDate'
import type { CategoryId } from './Category'

export const MAX_REMINDER_COMMENT_LENGTH = 200

/** Something to pay on a day or during a period, like the IBI. */
export interface Reminder {
  id: string
  category: CategoryId
  /** What has to be paid. */
  comment: string
  from: CalendarDate
  /** Last day of the period. Null when it is a single day. */
  until: CalendarDate | null
  /** It comes back on the same dates every year: see currentOccurrence. */
  isYearly: boolean
  isDeleted: boolean
}

/** "open" is today, or a period that has started and has not ended. */
export type ReminderStatus = 'open' | 'upcoming' | 'past'

export type ReminderProblem = 'wrong-comment' | 'ends-before-it-starts'

/** The reminder as it must be kept, or why it cannot be. */
export function cleanReminder(reminder: Reminder): Reminder | ReminderProblem {
  const { from, until } = reminder
  const comment = reminder.comment.trim()
  if (!comment || comment.length > MAX_REMINDER_COMMENT_LENGTH) {
    return 'wrong-comment'
  }
  if (until?.isBefore(from)) return 'ends-before-it-starts'

  return withDates({ ...reminder, comment }, from, until)
}

/**
 * The reminder with the dates that matter today. The ones of every year are
 * saved only once: when they end, the next ones are a year later.
 */
export function currentOccurrence(
  reminder: Reminder,
  today: CalendarDate
): Reminder {
  const { from, until, isYearly } = reminder
  const last = lastDayOf(reminder)
  if (!isYearly || !last.isBefore(today)) return reminder

  const thisYear = today.month.year - last.month.year
  const hasEnded = last.plusYears(thisYear).isBefore(today)
  const years = hasEnded ? thisYear + 1 : thisYear
  return withDates(
    reminder,
    from.plusYears(years),
    until && until.plusYears(years)
  )
}

/** A period that starts and ends the same day is a single day. */
function withDates(
  reminder: Reminder,
  from: CalendarDate,
  until: CalendarDate | null
): Reminder {
  return {
    ...reminder,
    from,
    until: until && from.isBefore(until) ? until : null,
  }
}

export const lastDayOf = ({ from, until }: Reminder): CalendarDate =>
  until ?? from

export function statusOf(
  reminder: Reminder,
  today: CalendarDate
): ReminderStatus {
  if (today.isBefore(reminder.from)) return 'upcoming'
  return lastDayOf(reminder).isBefore(today) ? 'past' : 'open'
}

/**
 * With the dates that matter today. Each group is in the order in which it
 * matters: the closest to today first.
 */
export function groupByStatus(
  reminders: readonly Reminder[],
  today: CalendarDate
): Record<ReminderStatus, Reminder[]> {
  const occurrences = reminders.map((item) => currentOccurrence(item, today))
  const inOrder = (status: ReminderStatus, dayOf: typeof lastDayOf) =>
    occurrences
      .filter((reminder) => statusOf(reminder, today) === status)
      .sort(
        (one, other) =>
          Math.abs(today.daysUntil(dayOf(one))) -
            Math.abs(today.daysUntil(dayOf(other))) ||
          one.comment.localeCompare(other.comment, 'es')
      )
  return {
    open: inOrder('open', lastDayOf),
    upcoming: inOrder('upcoming', ({ from }) => from),
    past: inOrder('past', lastDayOf),
  }
}

export function isSameReminder(one: Reminder, other: Reminder): boolean {
  return (
    one.id === other.id &&
    one.category === other.category &&
    one.comment === other.comment &&
    String(one.from) === String(other.from) &&
    String(one.until) === String(other.until) &&
    one.isYearly === other.isYearly &&
    one.isDeleted === other.isDeleted
  )
}
