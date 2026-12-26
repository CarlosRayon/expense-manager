import { sheetFromExpenses } from '../domain/Expense'
import type { ExpenseSheet } from '../domain/ExpenseSheet'
import type { MonthlyAccount } from '../domain/MonthlyAccount'
import type { MonthlyAccounts } from '../domain/MonthlyAccounts'
import type { Settlement } from '../domain/MonthlyBalance'
import type { PersonId } from '../domain/Person'

/** Plain data, so it can be sent to the browser. */
export interface SavedMonth {
  month: string
  sheet: ExpenseSheet
  note: string | null
  payment: Debt | null
  outstanding: Debt | null
}

export interface Debt {
  from: PersonId
  to: PersonId
  cents: number
}

export class ListMonths {
  constructor(private readonly accounts: MonthlyAccounts) {}

  async execute(): Promise<SavedMonth[]> {
    return (await this.accounts.all()).map(toSavedMonth)
  }
}

function toSavedMonth(account: MonthlyAccount): SavedMonth {
  return {
    month: account.month.toString(),
    sheet: sheetFromExpenses(account.expenses),
    note: account.note,
    payment: toDebt(account.payment),
    outstanding: toDebt(account.outstanding()),
  }
}

function toDebt(settlement: Settlement | null): Debt | null {
  return (
    settlement && {
      from: settlement.from,
      to: settlement.to,
      cents: settlement.amount.cents,
    }
  )
}
