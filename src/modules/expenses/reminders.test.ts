import { describe, expect, it } from 'vitest'
import { CalendarDate } from './domain/CalendarDate'
import { cleanReminder, groupByStatus, type Reminder } from './domain/Reminder'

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

  it('that start and end the same day are of a single day', () => {
    expect(
      cleanReminder(reminder('IBI', '2027-05-01', '2027-05-01'))
    ).toMatchObject({ until: null })
  })
})
