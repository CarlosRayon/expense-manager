import 'server-only'

import { database } from '@/modules/shared/infrastructure/database'
import { SystemClock } from '@/modules/shared/infrastructure/SystemClock'
import { SettleMonth } from '../application/SettleMonth'
import { SyncLedger } from '../application/SyncLedger'
import { hashedCopyId } from './hashedCopyId'
import { PostgresLedger } from './postgres/PostgresLedger'

/** Composition root: the only place that chooses the server adapters. */
export function expensesUseCases() {
  const ledger = new PostgresLedger(database())
  const clock = new SystemClock()

  return {
    syncLedger: new SyncLedger(ledger, clock, hashedCopyId),
    settleMonth: new SettleMonth(ledger, clock),
  }
}
