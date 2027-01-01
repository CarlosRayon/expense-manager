import type { DeviceStore } from '../../domain/DeviceStore'

/** Called like this since there was only one. Another name would lose it. */
const STORE = 'ledger'
const KEY = 'current'

export interface Format<T> {
  empty: T
  toData: (value: T) => unknown
  read: (data: unknown) => T
}

/** Keeps a single value, and tells the other tabs when it changes. */
export class IndexedDbStore<T> implements DeviceStore<T> {
  private readonly listeners = new Set<() => void>()
  private readonly channel: BroadcastChannel

  constructor(
    private readonly name: string,
    private readonly format: Format<T>
  ) {
    this.channel = new BroadcastChannel(name)
    this.channel.onmessage = () => this.notify()
  }

  read(): Promise<T> {
    return this.run('readonly', (current) => current)
  }

  async update(change: (current: T) => T): Promise<T> {
    const value = await this.run('readwrite', change)
    this.notify()
    this.channel.postMessage(null)
    return value
  }

  async clear(): Promise<void> {
    await this.update(() => this.format.empty)
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener)
    return () => this.listeners.delete(listener)
  }

  exclusively<R>(work: () => Promise<R>): Promise<R> {
    return navigator.locks.request(this.name, work) as Promise<R>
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
    change: (current: T) => T
  ): Promise<T> {
    const database = await this.open()
    try {
      return await new Promise((resolve, reject) => {
        const transaction = database.transaction(STORE, mode)
        const store = transaction.objectStore(STORE)
        const request = store.get(KEY)
        let value: T

        request.onsuccess = () => {
          try {
            const saved = request.result
            value = change(saved ? this.format.read(saved) : this.format.empty)
            if (mode === 'readwrite') store.put(this.format.toData(value), KEY)
          } catch (error) {
            reject(error)
            transaction.abort()
          }
        }
        transaction.oncomplete = () => resolve(value)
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
