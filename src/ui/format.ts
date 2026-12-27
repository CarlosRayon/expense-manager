import { CATEGORIES, type CategoryId } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import type { MonthlyAccount } from '@/modules/expenses/domain/MonthlyAccount'
import { PAYERS, type PayerId } from '@/modules/expenses/domain/Payer'
import { type Tag, tagOf } from '@/modules/expenses/domain/Tag'

const euros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  useGrouping: 'always',
})
const wholeEuros = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  maximumFractionDigits: 0,
  useGrouping: 'always',
})
const wholeNumber = new Intl.NumberFormat('es-ES', {
  maximumFractionDigits: 0,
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

/** Without cents, where they only get in the way. */
export const formatWholeEuros = (cents: number) =>
  wholeEuros.format(cents / 100)

/** The same without the symbol, for the axis of a chart. */
export const formatWholeNumber = (cents: number) =>
  wholeNumber.format(cents / 100)

/** "2026-12" becomes "diciembre de 2026". */
export const formatMonth = (month: string) =>
  monthAndYear.format(firstDay(month))

/** "2026-12" becomes "Diciembre". */
export function formatMonthName(month: string): string {
  return capitalize(monthOnly.format(firstDay(month)))
}

export const capitalize = (text: string) =>
  text.charAt(0).toUpperCase() + text.slice(1)

export const nameOf = (id: PayerId) =>
  PAYERS.find((payer) => payer.id === id)!.name

export const labelOf = (id: CategoryId) =>
  CATEGORIES.find((category) => category.id === id)!.label

export const countExpenses = (count: number) =>
  count === 1 ? '1 gasto' : `${count} gastos`

/** Who owes whom and, when something was already paid, who paid it. */
export function describeDebt(account: MonthlyAccount) {
  const { payment } = account
  const debt = account.outstanding()
  const title = debt
    ? `${nameOf(debt.from)} debe a ${nameOf(debt.to)}`
    : payment
      ? 'Cuentas saldadas'
      : account.balance().total.cents === 0
        ? 'Todavía no hay gastos'
        : 'Nadie debe nada'
  const detail =
    payment &&
    `${nameOf(payment.from)} ya pagó ${formatCents(payment.amount.cents)} a ${nameOf(payment.to)}.`
  return { title, detail }
}

/** "28,77 €, Compras, Lidl, Carlos, 26 de diciembre de 2026 (cena)". */
export function describeExpense(
  expense: Expense,
  tags: readonly Tag[]
): string {
  const tag = tagOf(expense, tags)
  const { amount, category, payer, day, month, comment, isRecurring } = expense
  const when = `${day ? `${day} de ` : ''}${formatMonth(month.toString())}`
  const text = [
    formatCents(amount.cents),
    labelOf(category),
    ...(tag ? [tag.name] : []),
    nameOf(payer),
    when,
    ...(isRecurring ? ['fijo cada mes'] : []),
  ].join(', ')
  return comment ? `${text} (${comment})` : text
}
