import type { Clock } from '@/modules/shared/domain/Clock'
import { receive } from '../domain/DeviceLedger'
import type { DeviceLedgerStore } from '../domain/DeviceLedgerStore'
import {
  type ServerProblem,
  ServerUnavailable,
} from '@/modules/shared/domain/ServerUnavailable'
import type { LedgerServer, SettleRequest } from '../domain/LedgerServer'
import type { SyncDevice } from './SyncDevice'

export type SettleResult = 'done' | 'changed' | ServerProblem

/**
 * Device side of a payment. It needs connection on purpose: both must be
 * looking at the same accounts to close them.
 */
export class SettleFromDevice {
  constructor(
    private readonly store: DeviceLedgerStore,
    private readonly server: LedgerServer,
    private readonly sync: SyncDevice,
    private readonly clock: Clock
  ) {}

  async execute(request: SettleRequest): Promise<SettleResult> {
    const synced = await this.sync.execute()
    if (synced !== 'synced') return synced

    try {
      return await this.store.exclusively(async () => {
        const { isDone, ...snapshot } = await this.server.settle(request)
        await this.store.update((ledger) =>
          receive(ledger, [], { ...snapshot, results: [] }, this.clock.now())
        )
        return isDone ? 'done' : 'changed'
      })
    } catch (error) {
      if (error instanceof ServerUnavailable) return error.problem
      throw error
    }
  }
}
