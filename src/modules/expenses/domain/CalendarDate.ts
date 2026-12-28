import { Month } from './Month'

const DAY_IN_MS = 24 * 60 * 60 * 1000

/** A day of the calendar without time or time zone, written "2026-12-28". */
export class CalendarDate {
  private constructor(
    readonly month: Month,
    /** Day of the month. */
    readonly day: number
  ) {}

  static parse(text: string): CalendarDate | null {
    const [, monthText = '', dayText] = text.match(/^(.{7})-(\d{2})$/) ?? []
    const month = Month.parse(monthText)
    const day = Number(dayText)
    if (!month || day < 1 || day > month.lastDay) return null
    return new CalendarDate(month, day)
  }

  /** The day in the calendar of the device, not in UTC. */
  static of(date: Date): CalendarDate {
    return new CalendarDate(Month.of(date), date.getDate())
  }

  /** The same day of another year. The 29th of February can become the 28th. */
  plusYears(years: number): CalendarDate {
    const month = this.month.plus(years * 12)
    return new CalendarDate(month, Math.min(this.day, month.lastDay))
  }

  isBefore(other: CalendarDate): boolean {
    return this.toString() < other.toString()
  }

  /** Negative when the other one has already passed. */
  daysUntil(other: CalendarDate): number {
    return (other.toUtc() - this.toUtc()) / DAY_IN_MS
  }

  toString(): string {
    return `${this.month}-${String(this.day).padStart(2, '0')}`
  }

  /** Every day has 24 hours there. */
  private toUtc(): number {
    return Date.UTC(this.month.year, this.month.number - 1, this.day)
  }
}
