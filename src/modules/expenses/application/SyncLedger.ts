import type { Clock } from '@/modules/shared/domain/Clock'
import type { SyncReply } from '../domain/DeviceLedger'
import { applyChange, type ChangeResult } from '../domain/ExpenseChange'
import { type Ledger, takeSnapshot } from '../domain/Ledger'
import type { SyncRequest } from '../domain/LedgerServer'
import { Month } from '../domain/Month'
import { type CopyId, missingCopies } from '../domain/recurringExpenses'

/**
 * Server side: takes the changes of a device and answers with everything. It
 * also copies the recurring expenses to the months that have started. Only the
 * server does it, so two devices never make the same copy.
 */
export class SyncLedger {
  constructor(
    private readonly ledger: Ledger,
    private readonly clock: Clock,
    private readonly copyId: CopyId
  ) {}

  execute({ changes, tags, reminders }: SyncRequest): Promise<SyncReply> {
    return this.ledger.transaction(async (records) => {
      const known = new Map(
        (await records.expenses()).map((item) => [item.expense.id, item])
      )
      const results: ChangeResult[] = []
      for (const change of changes) {
        const result = applyChange(known.get(change.expense.id), change)
        known.set(change.expense.id, result.current)
        results.push(result)
      }

      const copies = missingCopies(
        [...known.values()],
        Month.atHome(this.clock.now()),
        this.copyId
      )
      await records.saveTags(tags)
      await records.saveReminders(reminders)
      await records.saveExpenses([
        ...results
          .filter(({ status }) => status === 'applied')
          .map(({ current }) => current),
        ...copies,
      ])
      return {
        results,
        ...(await takeSnapshot(records, [...known.values(), ...copies])),
      }
    })
  }
}
