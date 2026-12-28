import {
  type CategoryLayout,
  ORIGINAL_LAYOUT,
  restoreLayout,
} from '../../domain/CategoryLayout'
import type { CategoryLayoutStore } from '../../domain/CategoryLayoutStore'

/** Read at once, so that the list is never painted in another order first. */
export class LocalStorageLayoutStore implements CategoryLayoutStore {
  private readonly listeners = new Set<() => void>()
  private layout: CategoryLayout | null = null

  constructor(private readonly key: string) {}

  read(): CategoryLayout {
    return (this.layout ??= this.load())
  }

  write(layout: CategoryLayout): void {
    this.layout = layout
    try {
      localStorage.setItem(this.key, JSON.stringify(layout))
    } catch (error) {
      // Still used until the app is closed.
      console.error('Could not keep how the categories are shown', error)
    }
    this.notify()
  }

  subscribe(listener: () => void): () => void {
    if (this.listeners.size === 0) addEventListener('storage', this.reload)
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
      if (this.listeners.size === 0) removeEventListener('storage', this.reload)
    }
  }

  /** Another tab has changed it. */
  private readonly reload = ({ key }: StorageEvent) => {
    if (key !== null && key !== this.key) return
    this.layout = null
    this.notify()
  }

  private load(): CategoryLayout {
    try {
      const { order, collapsed } = JSON.parse(localStorage.getItem(this.key)!)
      return restoreLayout(order, collapsed)
    } catch {
      return ORIGINAL_LAYOUT
    }
  }

  private notify() {
    this.listeners.forEach((listener) => listener())
  }
}
