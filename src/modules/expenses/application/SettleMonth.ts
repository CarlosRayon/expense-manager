import type { Clock } from '@/modules/shared/domain/Clock'
import { type Ledger, takeSnapshot } from '../domain/Ledger'
import type { SettleReply, SettleRequest } from '../domain/LedgerServer'
import { isSameSettlement } from '../domain/MonthlyBalance'
import { accountOf } from '../domain/accountsByMonth'

/** Server side: marks a month as paid, or as pending again. */
export class SettleMonth {
  constructor(
    private readonly ledger: Ledger,
    private readonly clock: Clock
  ) {}

  execute({ month, isPaid, expected }: SettleRequest): Promise<SettleReply> {
    return this.ledger.transaction(async (records) => {
      const { expenses, payments } = await takeSnapshot(records)
      const account = accountOf(
        month,
        expenses.map(({ expense }) => expense),
        payments
      )
      const isDone =
        !isPaid || isSameSettlement(account.outstanding(), expected)
      if (isDone) {
        await records.savePayment(
          month,
          isPaid ? account.fullPayment(this.clock.now()) : null
        )
      }
      return { isDone, ...(await takeSnapshot(records)) }
    })
  }
}
