import { CATEGORIES, type CategoryId } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import { PEOPLE, type PersonId } from '@/modules/expenses/domain/Person'

const euros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
})
const monthAndYear = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})
const monthOnly = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  timeZone: 'UTC',
})

const firstDay = (month: string) => new Date(`${month}-01T00:00:00Z`)

export const formatCents = (cents: number) => euros.format(cents / 100)

/** "2026-12" becomes "diciembre de 2026". */
export const formatMonth = (month: string) =>
  monthAndYear.format(firstDay(month))

/** "2026-12" becomes "Diciembre". */
export function formatMonthName(month: string): string {
  const name = monthOnly.format(firstDay(month))
  return name.charAt(0).toUpperCase() + name.slice(1)
}

export const nameOf = (id: PersonId) =>
  PEOPLE.find((person) => person.id === id)!.name

export const labelOf = (id: CategoryId) =>
  CATEGORIES.find((category) => category.id === id)!.label

/** "28,77 €, Compras, Carlos, 26 de diciembre de 2026 (cena)". */
export function describeExpense(expense: Expense): string {
  const { amount, category, person, day, month, comment, isRecurring } = expense
  const when = `${day ? `${day} de ` : ''}${formatMonth(month.toString())}`
  const text = [
    formatCents(amount.cents),
    labelOf(category),
    nameOf(person),
    when,
    ...(isRecurring ? ['fijo cada mes'] : []),
  ].join(', ')
  return comment ? `${text} (${comment})` : text
}
