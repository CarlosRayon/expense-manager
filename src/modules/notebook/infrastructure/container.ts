import 'server-only'

import { database } from '@/modules/shared/infrastructure/database'
import { SyncNotebook } from '../application/SyncNotebook'
import { PostgresPrivateExpenses } from './postgres/PostgresPrivateExpenses'

/** Composition root: the only place that chooses the server adapters. */
export function notebookUseCases() {
  return {
    syncNotebook: new SyncNotebook(new PostgresPrivateExpenses(database())),
  }
}
