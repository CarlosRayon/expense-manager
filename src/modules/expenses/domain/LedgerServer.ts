import type { SyncReply } from './DeviceLedger'
import type { ExpenseChange } from './ExpenseChange'
import type { LedgerSnapshot } from './Ledger'
import type { Month } from './Month'
import type { Settlement } from './MonthlyBalance'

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
  sync(changes: ExpenseChange[]): Promise<SyncReply>
  settle(request: SettleRequest): Promise<SettleReply>
}

export type ServerProblem = 'offline' | 'logged-out' | 'failed'

export class ServerUnavailable extends Error {
  constructor(readonly problem: ServerProblem) {
    super(`The server is not available: ${problem}`)
  }
}
