import type { CategoryId } from '../domain/Category'
import {
  collapse,
  expand,
  moveCategory,
  restoreOrder,
} from '../domain/CategoryLayout'
import type { CategoryLayoutStore } from '../domain/CategoryLayoutStore'

/** Device side: how each one wants to see the categories. */
export class ArrangeCategories {
  constructor(private readonly store: CategoryLayoutStore) {}

  move(id: CategoryId, position: number): void {
    this.store.write(moveCategory(this.store.read(), id, position))
  }

  restoreOrder(): void {
    this.store.write(restoreOrder(this.store.read()))
  }

  /** All of them when none is given. */
  collapse(ids?: readonly CategoryId[]): void {
    this.store.write(collapse(this.store.read(), ids))
  }

  /** All of them when none is given. */
  expand(ids?: readonly CategoryId[]): void {
    this.store.write(expand(this.store.read(), ids))
  }
}
