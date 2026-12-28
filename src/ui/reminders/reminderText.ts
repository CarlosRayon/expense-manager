import type { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import {
  lastDayOf,
  type Reminder,
  statusOf,
} from '@/modules/expenses/domain/Reminder'
import { capitalize, formatMonth, formatMonthName } from '@/ui/format'

const relative = new Intl.RelativeTimeFormat('es-ES', { numeric: 'auto' })

/** From here on, the number of days says less than the number of months. */
const DAYS_TO_COUNT_IN_MONTHS = 60
const DAYS_IN_A_MONTH = 365.25 / 12

/** "Del 1 de septiembre al 5 de noviembre". The current year goes without saying. */
export function describeDates(
  { from, until }: Reminder,
  today: CalendarDate
): string {
  const last = until ?? from
  const isThisYear = last.month.year === today.month.year
  const isOneYear = from.month.year === last.month.year
  const end = formatDay(last, !isThisYear || !isOneYear)
  if (!until) return end

  const isOneMonth = from.month.toString() === last.month.toString()
  return `Del ${isOneMonth ? from.day : formatDay(from, !isOneYear)} al ${end}`
}

/** "Hoy", "Dentro de 12 días", "Termina mañana" or "Hace 3 meses". */
export function describeWait(reminder: Reminder, today: CalendarDate): string {
  const { from, until } = reminder
  const status = statusOf(reminder, today)
  const daysLeft = today.daysUntil(lastDayOf(reminder))
  if (!until) return capitalize(countFromToday(daysLeft))
  if (status === 'upcoming') {
    return `Empieza ${countFromToday(today.daysUntil(from))}`
  }
  return `${status === 'past' ? 'Terminó' : 'Termina'} ${countFromToday(daysLeft)}`
}

function countFromToday(days: number): string {
  return Math.abs(days) < DAYS_TO_COUNT_IN_MONTHS
    ? relative.format(days, 'day')
    : relative.format(Math.round(days / DAYS_IN_A_MONTH), 'month')
}

function formatDay({ month, day }: CalendarDate, withYear: boolean): string {
  const text = month.toString()
  return `${day} de ${withYear ? formatMonth(text) : formatMonthName(text).toLowerCase()}`
}
