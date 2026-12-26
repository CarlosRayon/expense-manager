import type { DeviceLedger } from './DeviceLedger'

/** Port: where the device keeps its copy, also without connection. */
export interface DeviceLedgerStore {
  read(): Promise<DeviceLedger>
  /** Nobody else can write between the reading and the writing. */
  update(change: (ledger: DeviceLedger) => DeviceLedger): Promise<DeviceLedger>
  clear(): Promise<void>
  /** Also tells about changes made by other tabs. */
  subscribe(listener: () => void): () => void
  /** Only one conversation with the server at a time. */
  exclusively<T>(work: () => Promise<T>): Promise<T>
}
