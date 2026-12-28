/** The first list with the items of the second one added or replaced. */
export function mergeById<T extends { id: string }>(
  items: readonly T[],
  changed: readonly T[]
): T[] {
  return [
    ...new Map([...items, ...changed].map((item) => [item.id, item])).values(),
  ]
}
