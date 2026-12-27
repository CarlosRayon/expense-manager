import {
  deviceLedgerToData,
  readDeviceLedger,
} from '../../application/ledgerData'
import { type DeviceLedger, EMPTY_LEDGER } from '../../domain/DeviceLedger'
import type { DeviceLedgerStore } from '../../domain/DeviceLedgerStore'

const STORE = 'ledger'
const KEY = 'current'

export class IndexedDbLedgerStore implements DeviceLedgerStore {
  private readonly listeners = new Set<() => void>()
  private readonly channel: BroadcastChannel

  constructor(private readonly name: string) {
    this.channel = new BroadcastChannel(name)
    this.channel.onmessage = () => this.notify()
  }

  read(): Promise<DeviceLedger> {
    return this.run('readonly', (ledger) => ledger)
  }

  async update(
    change: (ledger: DeviceLedger) => DeviceLedger
  ): Promise<DeviceLedger> {
    const ledger = await this.run('readwrite', change)
    this.notify()
    this.channel.postMessage(null)
    return ledger
  }

  async clear(): Promise<void> {
    await this.update(() => EMPTY_LEDGER)
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  exclusively<T>(work: () => Promise<T>): Promise<T> {
    return navigator.locks.request(this.name, work) as Promise<T>
  }

  private notify() {
    this.listeners.forEach((listener) => listener())
  }

  /**
   * Opens the database every time: iOS closes the ones left open when the app
   * goes to the background.
   */
  private async run(
    mode: 'readonly' | 'readwrite',
    change: (ledger: DeviceLedger) => DeviceLedger
  ): Promise<DeviceLedger> {
    const database = await this.open()
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE, mode)
        const store = transaction.objectStore(STORE)
        const request = store.get(KEY)
        let ledger: DeviceLedger

        request.onsuccess = () => {
          try {
            const saved = request.result
            ledger = change(saved ? readDeviceLedger(saved) : EMPTY_LEDGER)
            if (mode === 'readwrite') store.put(deviceLedgerToData(ledger), KEY)
          } catch (error) {
            reject(error)
            transaction.abort()
          }
        }
        transaction.oncomplete = () => resolve(ledger)
        transaction.onabort = () => reject(transaction.error)
      })
    } finally {
      database.close()
    }
  }

  private open(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.name, 1)
      request.onupgradeneeded = () => request.result.createObjectStore(STORE)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(request.error)
    })
  }
}
