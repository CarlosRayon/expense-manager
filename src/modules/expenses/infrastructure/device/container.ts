import { SystemClock } from '@/modules/shared/infrastructure/SystemClock'
import { ArrangeCategories } from '../../application/ArrangeCategories'
import { ChangeExpenses } from '../../application/ChangeExpenses'
import { ManageReminders } from '../../application/ManageReminders'
import { ManageTags } from '../../application/ManageTags'
import { SettleFromDevice } from '../../application/SettleFromDevice'
import { SyncDevice } from '../../application/SyncDevice'
import { HttpLedgerServer } from './HttpLedgerServer'
import { IndexedDbLedgerStore } from './IndexedDbLedgerStore'
import { LocalStorageLayoutStore } from './LocalStorageLayoutStore'

let useCases: ReturnType<typeof compose> | undefined

/**
 * Composition root of what runs on the device, shared by the page and the
 * service worker. Never call it while rendering on the server.
 */
export function deviceUseCases() {
  return (useCases ??= compose())
}

function compose() {
  const store = new IndexedDbLedgerStore('expense-manager')
  const layoutStore = new LocalStorageLayoutStore('category-layout')
  const server = new HttpLedgerServer()
  const clock = new SystemClock()
  const syncDevice = new SyncDevice(store, server, clock)

  return {
    ledger: store,
    categoryLayout: layoutStore,
    arrangeCategories: new ArrangeCategories(layoutStore),
    changeExpenses: new ChangeExpenses(store),
    manageTags: new ManageTags(store),
    manageReminders: new ManageReminders(store),
    syncDevice,
    settleMonth: new SettleFromDevice(store, server, syncDevice, clock),
  }
}
