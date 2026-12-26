import 'server-only'

import { database } from '@/modules/shared/infrastructure/database'
import { SystemClock } from '@/modules/shared/infrastructure/SystemClock'
import { SettleMonth } from '../application/SettleMonth'
import { SyncLedger } from '../application/SyncLedger'
import { PostgresLedger } from './postgres/PostgresLedger'

/** Composition root: the only place that chooses the server adapters. */
export function expensesUseCases() {
  const ledger = new PostgresLedger(database())

  return {
    syncLedger: new SyncLedger(ledger),
    settleMonth: new SettleMonth(ledger, new SystemClock()),
  }
}
