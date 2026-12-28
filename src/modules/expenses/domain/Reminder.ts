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

  const isPeriod = until !== null && from.isBefore(until)
  return { ...reminder, comment, until: isPeriod ? until : null }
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

/** Each group in the order in which it matters: the closest to today first. */
export function groupByStatus(
  reminders: readonly Reminder[],
  today: CalendarDate
): Record<ReminderStatus, Reminder[]> {
  const inOrder = (status: ReminderStatus, dayOf: typeof lastDayOf) =>
    reminders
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
    one.isDeleted === other.isDeleted
  )
}
