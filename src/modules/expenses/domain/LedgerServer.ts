import type { SyncReply } from './DeviceLedger'
import type { ExpenseChange } from './ExpenseChange'
import type { LedgerSnapshot } from './Ledger'
import type { Month } from './Month'
import type { Settlement } from './MonthlyBalance'
import type { Reminder } from './Reminder'
import type { Tag } from './Tag'

export interface SyncRequest {
  changes: ExpenseChange[]
  /** The ones that are new or have changed. */
  tags: Tag[]
  /** The same. */
  reminders: Reminder[]
}

export interface SettleRequest {
  month: Month
  isPaid: boolean
  /** What was owed on screen, to avoid paying something nobody has seen. */
  expected: Settlement | null
}

export interface SettleReply extends LedgerSnapshot {
  /** False when the debt is no longer the expected one. */
  isDone: boolean
}

/** Port: how a device talks to the server. */
export interface LedgerServer {
  sync(request: SyncRequest): Promise<SyncReply>
  settle(request: SettleRequest): Promise<SettleReply>
}

export type ServerProblem = 'offline' | 'logged-out' | 'failed'

export class ServerUnavailable extends Error {
  constructor(readonly problem: ServerProblem) {
    super(`The server is not available: ${problem}`)
  }
}
