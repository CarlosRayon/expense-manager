import { PEOPLE, type PersonId } from '@/modules/expenses/domain/Person'

const euros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
})
const monthName = new Intl.DateTimeFormat('es-ES', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
})

export const formatCents = (cents: number) => euros.format(cents / 100)

/** "2026-12" becomes "diciembre de 2026". */
export const formatMonth = (month: string) =>
  monthName.format(new Date(`${month}-01T00:00:00Z`))

export const nameOf = (id: PersonId) =>
  PEOPLE.find((person) => person.id === id)?.name
