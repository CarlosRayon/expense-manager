import { CATEGORIES, type CategoryId } from './Category'

/** How someone wants to see the categories. It never changes an amount. */
export interface CategoryLayout {
  /** All of them, once each. */
  order: readonly CategoryId[]
  /** Those that only show their total. */
  collapsed: readonly CategoryId[]
}

const ORIGINAL_ORDER = CATEGORIES.map(({ id }) => id)

export const ORIGINAL_LAYOUT: CategoryLayout = {
  order: ORIGINAL_ORDER,
  collapsed: [],
}

/**
 * It may have been kept by another version: what is not a category any more is
 * left out, and a new one goes after the one it originally follows.
 */
export function restoreLayout(
  order: readonly unknown[],
  collapsed: readonly unknown[]
): CategoryLayout {
  const known = [...new Set(order)].filter(isCategoryId)
  ORIGINAL_ORDER.forEach((id, index) => {
    if (known.includes(id)) return
    known.splice(known.indexOf(ORIGINAL_ORDER[index - 1]) + 1, 0, id)
  })
  return {
    order: known,
    collapsed: [...new Set(collapsed)].filter(isCategoryId),
  }
}

/** Beyond the ends it stays at the end. */
export function moveCategory(
  layout: CategoryLayout,
  id: CategoryId,
  position: number
): CategoryLayout {
  const order = layout.order.filter((other) => other !== id)
  order.splice(Math.max(position, 0), 0, id)
  return { ...layout, order }
}

export const restoreOrder = (layout: CategoryLayout): CategoryLayout => ({
  ...layout,
  order: ORIGINAL_ORDER,
})

export const hasOriginalOrder = ({ order }: CategoryLayout): boolean =>
  order.every((id, index) => id === ORIGINAL_ORDER[index])

export const collapse = (
  layout: CategoryLayout,
  ids: readonly CategoryId[] = ORIGINAL_ORDER
): CategoryLayout => ({
  ...layout,
  collapsed: [...new Set([...layout.collapsed, ...ids])],
})

export const expand = (
  layout: CategoryLayout,
  ids: readonly CategoryId[] = ORIGINAL_ORDER
): CategoryLayout => ({
  ...layout,
  collapsed: layout.collapsed.filter((id) => !ids.includes(id)),
})

const isCategoryId = (value: unknown): value is CategoryId =>
  ORIGINAL_ORDER.some((id) => id === value)
