import { expect, it } from 'vitest'
import { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import { describeDates, describeWait } from './reminderText'

const today = CalendarDate.parse('2026-12-28')!

it.each([
  ['2026-12-28', null, '28 de diciembre', 'Hoy'],
  ['2026-12-29', null, '29 de diciembre', 'Mañana'],
  ['2027-01-09', null, '9 de enero de 2027', 'Dentro de 12 días'],
  ['2027-05-05', null, '5 de mayo de 2027', 'Dentro de 4 meses'],
  ['2026-12-27', null, '27 de diciembre', 'Ayer'],
  ['2025-12-27', null, '27 de diciembre de 2025', 'Hace 12 meses'],
  [
    '2027-09-01',
    '2027-11-05',
    'Del 1 de septiembre al 5 de noviembre de 2027',
    'Empieza dentro de 8 meses',
  ],
  [
    '2026-12-01',
    '2026-12-31',
    'Del 1 al 31 de diciembre',
    'Termina dentro de 3 días',
  ],
  [
    '2026-12-01',
    '2027-01-15',
    'Del 1 de diciembre de 2026 al 15 de enero de 2027',
    'Termina dentro de 18 días',
  ],
  ['2026-12-01', '2026-12-28', 'Del 1 al 28 de diciembre', 'Termina hoy'],
  ['2026-12-01', '2026-12-27', 'Del 1 al 27 de diciembre', 'Terminó ayer'],
])('from %s to %s says "%s" and "%s"', (from, until, dates, wait) => {
  const reminder = {
    id: '',
    category: 'casa' as const,
    comment: 'IBI',
    from: CalendarDate.parse(from)!,
    until: until ? CalendarDate.parse(until) : null,
    isYearly: false,
    isDeleted: false,
  }
  expect(describeDates(reminder, today)).toBe(dates)
  expect(describeWait(reminder, today)).toBe(wait)
})
