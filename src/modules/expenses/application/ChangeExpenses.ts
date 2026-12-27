import { changeExpense, resolveConflict } from '../domain/DeviceLedger'
import type { DeviceLedgerStore } from '../domain/DeviceLedgerStore'
import type { Expense } from '../domain/Expense'

/** Device side: every change is safe here before anything is sent. */
export class ChangeExpenses {
  constructor(private readonly store: DeviceLedgerStore) {}

  async save(expenses: Expense[]): Promise<void> {
    await this.change(expenses, false)
  }

  async remove(expenses: Expense[]): Promise<void> {
    await this.change(expenses, true)
  }

  async resolve(expenseId: string, keep: 'mine' | 'theirs'): Promise<void> {
    await this.store.update((ledger) =>
      resolveConflict(ledger, expenseId, keep)
    )
  }

  private change(expenses: Expense[], isDeleted: boolean) {
    return this.store.update((ledger) =>
      expenses.reduce(
        (changed, expense) => changeExpense(changed, expense, isDeleted),
        ledger
      )
    )
  }
}
