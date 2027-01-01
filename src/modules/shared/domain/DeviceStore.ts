/** Port: where the device keeps something, also without connection. */
export interface DeviceStore<T> {
  read(): Promise<T>
  /** Nobody else can write between the reading and the writing. */
  update(change: (current: T) => T): Promise<T>
  clear(): Promise<void>
  /** Also tells about changes made by other tabs. */
  subscribe(listener: () => void): () => void
  /** Only one conversation with the server at a time. */
  exclusively<R>(work: () => Promise<R>): Promise<R>
}
