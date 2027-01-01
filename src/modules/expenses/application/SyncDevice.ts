import type { Clock } from '@/modules/shared/domain/Clock'
import { changesToSend, receive } from '../domain/DeviceLedger'
import type { DeviceLedgerStore } from '../domain/DeviceLedgerStore'
import {
  type ServerProblem,
  ServerUnavailable,
} from '@/modules/shared/domain/ServerUnavailable'
import type { LedgerServer } from '../domain/LedgerServer'

export type SyncResult = 'synced' | ServerProblem

/** Device side: sends what is waiting and brings what others have done. */
export class SyncDevice {
  constructor(
    private readonly store: DeviceLedgerStore,
    private readonly server: LedgerServer,
    private readonly clock: Clock
  ) {}

  async execute(): Promise<SyncResult> {
    try {
      await this.store.exclusively(async () => {
        const waiting = await this.store.read()
        const sent = changesToSend(waiting)
        const reply = await this.server.sync({
          changes: sent,
          tags: waiting.tagChanges,
          reminders: waiting.reminderChanges,
        })
        await this.store.update((ledger) =>
          receive(ledger, sent, reply, this.clock.now())
        )
      })
      return 'synced'
    } catch (error) {
      if (error instanceof ServerUnavailable) return error.problem
      throw error
    }
  }
}
