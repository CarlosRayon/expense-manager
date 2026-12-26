import type { Debt } from '@/modules/expenses/application/ListMonths'
import { Money } from '@/modules/expenses/domain/Money'
import {
  type MonthlyBalance,
  outstandingAfter,
  type Settlement,
} from '@/modules/expenses/domain/MonthlyBalance'

/** What is owed with the expenses on screen, given what was already paid. */
export function currentDebt(
  balance: MonthlyBalance,
  payment: Debt | null
): Settlement | null {
  return outstandingAfter(
    balance.settlement,
    payment && { ...payment, amount: Money.fromCents(payment.cents) }
  )
}
