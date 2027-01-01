import { SyncDeviceNotebook } from '../../application/SyncDeviceNotebook'
import { WriteNotebook } from '../../application/WriteNotebook'
import { HttpNotebookServer } from './HttpNotebookServer'
import { IndexedDbNotebookStore } from './IndexedDbNotebookStore'

let useCases: ReturnType<typeof compose> | undefined

/**
 * Composition root of what runs on the device, shared by the page and the
 * service worker. Never call it while rendering on the server.
 */
export function deviceNotebook() {
  return (useCases ??= compose())
}

function compose() {
  const store = new IndexedDbNotebookStore('private-notebook')
  return {
    store,
    write: new WriteNotebook(store),
    sync: new SyncDeviceNotebook(store, new HttpNotebookServer()),
  }
}
