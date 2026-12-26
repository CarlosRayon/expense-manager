import { sheetFromExpenses } from '../domain/Expense'
import type { ExpenseSheet } from '../domain/ExpenseSheet'
import type { MonthlyAccount } from '../domain/MonthlyAccount'
import type { MonthlyAccounts } from '../domain/MonthlyAccounts'
import type { PersonId } from '../domain/Person'

/** Plain data, so it can be sent to the browser. */
export interface SavedMonth {
  month: string
  totalCents: number
  outstanding: { from: PersonId; to: PersonId; cents: number } | null
  hasPayment: boolean
  sheet: ExpenseSheet
  note: string | null
}

export class ListMonths {
  constructor(private readonly accounts: MonthlyAccounts) {}

  async execute(): Promise<SavedMonth[]> {
    return (await this.accounts.all()).map(toSavedMonth)
  }
}

function toSavedMonth(account: MonthlyAccount): SavedMonth {
  const outstanding = account.outstanding()
  return {
    month: account.month.toString(),
    totalCents: account.balance().total.cents,
    outstanding: outstanding && {
      from: outstanding.from,
      to: outstanding.to,
      cents: outstanding.amount.cents,
    },
    hasPayment: account.payment !== null,
    sheet: sheetFromExpenses(account.expenses),
    note: account.note,
  }
}
