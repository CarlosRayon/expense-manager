import type { CategoryId } from './Category'
import { Money } from './Money'
import type { PayerId } from './Payer'
import type { PersonId } from './Person'

export type Paid = Record<PayerId, Money>

export interface CategoryBalance {
  category: CategoryId
  paid: Paid
}

export interface Settlement {
  from: PersonId
  to: PersonId
  amount: Money
}

export interface MonthlyBalance {
  paid: Paid
  /** Everything that was spent, also by the joint account. */
  total: Money
  /** The part that is split between both. */
  shared: Money
  categories: CategoryBalance[]
  /** Null when nobody owes anything. */
  settlement: Settlement | null
}

/** What each person pays is split equally. The joint account owes nothing. */
export function balanceMonth(
  expenses: { category: CategoryId; paid: Paid }[]
): MonthlyBalance {
  const paidBy = (payer: PayerId) =>
    Money.sum(expenses.map(({ paid }) => paid[payer]))
  const paid: Paid = {
    carlos: paidBy('carlos'),
    ines: paidBy('ines'),
    comun: paidBy('comun'),
  }
  const shared = paid.carlos.add(paid.ines)

  return {
    paid,
    total: shared.add(paid.comun),
    shared,
    categories: expenses,
    settlement: settle(paid),
  }
}

function settle(paid: Paid): Settlement | null {
  const difference = paid.carlos.subtract(paid.ines).cents
  // An odd cent cannot be split, so it is forgiven.
  const cents = Math.floor(Math.abs(difference) / 2)
  if (cents === 0) return null

  const amount = Money.fromCents(cents)
  return difference > 0
    ? { from: 'ines', to: 'carlos', amount }
    : { from: 'carlos', to: 'ines', amount }
}

/** What is still owed once a payment already made is taken into account. */
export function outstandingAfter(
  settlement: Settlement | null,
  payment: Settlement | null
): Settlement | null {
  return fromSigned(signed(settlement) - signed(payment))
}

/** All of them in one. Those in opposite directions cancel each other out. */
export function addSettlements(
  settlements: readonly (Settlement | null)[]
): Settlement | null {
  return fromSigned(
    settlements.reduce((sum, settlement) => sum + signed(settlement), 0)
  )
}

export function isSameSettlement(
  one: Settlement | null,
  other: Settlement | null
): boolean {
  return signed(one) === signed(other)
}

/** Cents from Carlos to Inés. Negative the other way round. */
function signed(settlement: Settlement | null): number {
  if (!settlement) return 0
  const { from, amount } = settlement
  return from === 'carlos' ? amount.cents : -amount.cents
}

function fromSigned(cents: number): Settlement | null {
  if (cents === 0) return null

  const amount = Money.fromCents(Math.abs(cents))
  return cents > 0
    ? { from: 'carlos', to: 'ines', amount }
    : { from: 'ines', to: 'carlos', amount }
}
