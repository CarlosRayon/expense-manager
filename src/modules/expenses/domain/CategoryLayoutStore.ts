import type { CategoryLayout } from './CategoryLayout'

/** Port: where each device keeps its own. It is not sent to the server. */
export interface CategoryLayoutStore {
  /** The same object until it changes. */
  read(): CategoryLayout
  write(layout: CategoryLayout): void
  /** Also tells about changes made by other tabs. */
  subscribe(listener: () => void): () => void
}
