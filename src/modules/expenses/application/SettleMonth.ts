import type { Clock } from '@/modules/shared/domain/Clock'
import type { Month } from '../domain/Month'
import type { MonthlyAccounts } from '../domain/MonthlyAccounts'

export class SettleMonth {
  constructor(
    private readonly accounts: MonthlyAccounts,
    private readonly clock: Clock
  ) {}

  /** Marks the month as paid, or as pending again. */
  async execute(month: Month, isPaid: boolean): Promise<void> {
    const account = await this.accounts.find(month)
    if (!account) return

    await this.accounts.save(
      isPaid ? account.settle(this.clock.now()) : account.undoPayment()
    )
  }
}
