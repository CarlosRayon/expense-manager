import type { SyncReply } from '../domain/DeviceLedger'
import {
  applyChange,
  type ChangeResult,
  type ExpenseChange,
} from '../domain/ExpenseChange'
import { type Ledger, takeSnapshot } from '../domain/Ledger'

/** Server side: takes the changes of a device and answers with everything. */
export class SyncLedger {
  constructor(private readonly ledger: Ledger) {}

  execute(changes: ExpenseChange[]): Promise<SyncReply> {
    return this.ledger.transaction(async (records) => {
      const results: ChangeResult[] = []
      if (changes.length > 0) {
        const known = new Map(
          (await records.expenses()).map((item) => [item.expense.id, item])
        )
        for (const change of changes) {
          const result = applyChange(known.get(change.expense.id), change)
          known.set(change.expense.id, result.current)
          results.push(result)
        }
        await records.saveExpenses(
          results
            .filter(({ status }) => status === 'applied')
            .map(({ current }) => current)
        )
      }
      return { results, ...(await takeSnapshot(records)) }
    })
  }
}
