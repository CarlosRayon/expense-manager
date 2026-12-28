import { describe, expect, it } from 'vitest'
import { CalendarDate } from './domain/CalendarDate'
import {
  cleanReminder,
  currentOccurrence,
  groupByStatus,
  type Reminder,
} from './domain/Reminder'

const day = (text: string) => CalendarDate.parse(text)!

const reminder = (
  comment: string,
  from: string,
  until: string | null = null
): Reminder => ({
  id: comment,
  category: 'casa',
  comment,
  from: day(from),
  until: until ? day(until) : null,
  isYearly: false,
  isDeleted: false,
})

describe('a day of the calendar', () => {
  it.each(['2026-12-28', '2028-02-29', '2027-01-01'])('can be %s', (text) => {
    expect(day(text).toString()).toBe(text)
  })

  it.each([
    '',
    '2027-02-29',
    '2027-04-31',
    '2027-01-00',
    '27-1-1',
    '1999-12-31',
  ])('cannot be "%s"', (text) => expect(CalendarDate.parse(text)).toBeNull())

  it('is the one of the device, also late at night', () => {
    expect(String(CalendarDate.of(new Date(2026, 11, 28, 23, 59)))).toBe(
      '2026-12-28'
    )
  })

  it.each([
    ['2026-12-28', '2026-12-28', 0],
    ['2026-12-28', '2027-01-01', 4],
    ['2027-01-01', '2026-12-28', -4],
    // The clocks change in between.
    ['2027-03-27', '2027-03-29', 2],
    ['2028-02-28', '2028-03-01', 2],
  ])('from %s to %s there are %i', (from, to, days) => {
    expect(day(from).daysUntil(day(to))).toBe(days)
  })
})

describe('reminders', () => {
  const today = day('2026-12-28')

  const grouped = (...reminders: Reminder[]) => {
    const names = (group: Reminder[]) => group.map(({ comment }) => comment)
    const { open, upcoming, past } = groupByStatus(reminders, today)
    return { open: names(open), upcoming: names(upcoming), past: names(past) }
  }

  it('are open from their first day to the last one', () => {
    expect(
      grouped(
        reminder('starts today', '2026-12-28', '2027-01-31'),
        reminder('ends today', '2026-11-01', '2026-12-28'),
        reminder('today', '2026-12-28'),
        reminder('tomorrow', '2026-12-29', '2027-01-05'),
        reminder('yesterday', '2026-12-01', '2026-12-27')
      )
    ).toEqual({
      open: ['ends today', 'today', 'starts today'],
      upcoming: ['tomorrow'],
      past: ['yesterday'],
    })
  })

  it('have the closest to today first', () => {
    expect(
      grouped(
        reminder('in june', '2027-06-01'),
        reminder('b in may', '2027-05-01', '2027-12-01'),
        reminder('a in may', '2027-05-01'),
        reminder('last year', '2025-10-01'),
        reminder('last month', '2025-01-01', '2026-11-05')
      )
    ).toEqual({
      open: [],
      upcoming: ['a in may', 'b in may', 'in june'],
      past: ['last month', 'last year'],
    })
  })

  it.each([
    // Not over yet, so nothing moves, however far it is.
    ['2027-09-01', '2027-11-05', '2026-12-28', '2027-09-01', '2027-11-05'],
    ['2026-12-28', null, '2026-12-28', '2026-12-28', null],
    ['2026-09-01', '2026-11-05', '2026-11-05', '2026-09-01', '2026-11-05'],
    // The next one, from the day after.
    ['2026-09-01', '2026-11-05', '2026-11-06', '2027-09-01', '2027-11-05'],
    ['2026-12-28', null, '2026-12-29', '2027-12-28', null],
    ['2020-05-01', null, '2026-04-30', '2026-05-01', null],
    ['2020-05-01', null, '2026-05-01', '2026-05-01', null],
    ['2020-05-01', null, '2026-05-02', '2027-05-01', null],
    // Over New Year's Eve.
    ['2025-12-15', '2026-01-15', '2026-12-28', '2026-12-15', '2027-01-15'],
    ['2025-12-15', '2026-01-15', '2027-01-10', '2026-12-15', '2027-01-15'],
    ['2025-12-15', '2026-01-15', '2027-01-16', '2027-12-15', '2028-01-15'],
    // Leap years.
    ['2024-02-29', null, '2026-12-28', '2027-02-28', null],
    ['2024-02-29', null, '2027-03-01', '2028-02-29', null],
    ['2024-02-28', '2024-02-29', '2026-12-28', '2027-02-28', null],
  ])(
    'every year from %s to %s are, on %s, from %s to %s',
    (from, until, today, nextFrom, nextUntil) => {
      const yearly = { ...reminder('IBI', from, until), isYearly: true }
      const occurrence = currentOccurrence(yearly, day(today))
      expect(String(occurrence.from)).toBe(nextFrom)
      expect(occurrence.until?.toString() ?? null).toBe(nextUntil)
    }
  )

  it('of every year are never past', () => {
    const old = reminder('IBI', '2025-09-01', '2025-11-05')
    expect(grouped({ ...old, isYearly: true })).toEqual({
      open: [],
      upcoming: ['IBI'],
      past: [],
    })
    expect(grouped(old).past).toEqual(['IBI'])
  })

  it('that start and end the same day are of a single day', () => {
    expect(
      cleanReminder(reminder('IBI', '2027-05-01', '2027-05-01'))
    ).toMatchObject({ until: null })
  })
})
