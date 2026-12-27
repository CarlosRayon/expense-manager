import type { Month } from '@/modules/expenses/domain/Month'

/** The address of the section with that month open. */
export const monthHref = (month: Month, currentMonth: Month): string =>
  month.toString() === currentMonth.toString() ? '/' : `/?mes=${month}`
