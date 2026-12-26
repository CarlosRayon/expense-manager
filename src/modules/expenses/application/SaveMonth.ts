import { expensesFromSheet } from '../domain/Expense'
import type { ExpenseSheet } from '../domain/ExpenseSheet'
import { parseKeepNote } from '../domain/KeepNote'
import type { Month } from '../domain/Month'
import { MonthlyAccount } from '../domain/MonthlyAccount'
import type { MonthlyAccounts } from '../domain/MonthlyAccounts'
import { calculateBalance } from './calculateBalance'
import type { ImportIssue } from './importKeepNote'

export interface SaveMonthRequest {
  month: Month
  sheet: ExpenseSheet
  note: string | null
  /** The user has seen the warnings and wants to go ahead. */
  confirmed: boolean
}

export type SaveMonthResult =
  | { status: 'saved' }
  | { status: 'empty' }
  | {
      status: 'needs-confirmation'
      alreadyExists: boolean
      /** Expenses that were written but are not being saved. */
      leftOut: ImportIssue[]
    }

export class SaveMonth {
  constructor(private readonly accounts: MonthlyAccounts) {}

  async execute(request: SaveMonthRequest): Promise<SaveMonthResult> {
    const { month, sheet, note, confirmed } = request

    const expenses = expensesFromSheet(sheet)
    if (expenses.length === 0) return { status: 'empty' }

    const existing = await this.accounts.find(month)
    const leftOut: ImportIssue[] = [
      ...parseKeepNote(note ?? '').issues,
      ...calculateBalance(sheet).issues.filter(
        ({ kind }) => kind === 'unreadable'
      ),
    ]
    if (!confirmed && (existing || leftOut.length > 0)) {
      return {
        status: 'needs-confirmation',
        alreadyExists: existing !== null,
        leftOut,
      }
    }

    await this.accounts.save(
      existing
        ? existing.replaceExpenses(expenses, note)
        : new MonthlyAccount(month, expenses, note)
    )
    return { status: 'saved' }
  }
}
