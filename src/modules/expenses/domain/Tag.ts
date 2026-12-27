import type { CategoryId } from './Category'
import type { Expense } from './Expense'
import { withoutAccents } from './normalizeName'

export const MAX_TAG_LENGTH = 30

/** Groups the expenses of a category, like the supermarket in "Compras". */
export interface Tag {
  /** Comes from its first name: see newTag. */
  id: string
  category: CategoryId
  name: string
  /** It is no longer offered, but the expenses that have it keep it. */
  isDeleted: boolean
}

export interface TagInUse {
  tag: Tag
  uses: number
}

/** Null when there is nothing left to use as a name. */
export function cleanTagName(text: string): string | null {
  const name = text.trim().replace(/\s+/g, ' ')
  return name.length > 0 && name.length <= MAX_TAG_LENGTH ? name : null
}

/** "Ahorramas" and "ahorramás" are the same. */
export function findTagNamed(
  tags: readonly Tag[],
  category: CategoryId,
  name: string
): Tag | undefined {
  const matches = tags.filter(
    (tag) =>
      tag.category === category &&
      withoutAccents(tag.name) === withoutAccents(name)
  )
  return matches.find(({ isDeleted }) => !isDeleted) ?? matches[0]
}

/**
 * The tag with that name, also if it was deleted, or a new one. The id comes
 * from the name so that two devices without connection make the same tag.
 */
export function newTag(
  tags: readonly Tag[],
  category: CategoryId,
  name: string
): Tag {
  const known = findTagNamed(tags, category, name)
  if (known)
    return known.isDeleted ? { ...known, name, isDeleted: false } : known

  const firstId = `${category}:${withoutAccents(name)}`
  let id = firstId
  // Taken when that tag has another name now.
  for (let next = 2; tags.some((tag) => tag.id === id); next++) {
    id = `${firstId}:${next}`
  }
  return { id, category, name, isDeleted: false }
}

/** The ones to choose from in a category, most used first. */
export function tagsInUse(
  tags: readonly Tag[],
  category: CategoryId,
  expenses: readonly Expense[]
): TagInUse[] {
  return tags
    .filter((tag) => tag.category === category && !tag.isDeleted)
    .map((tag) => ({ tag, uses: countUses(tag, expenses) }))
    .sort(
      (one, other) =>
        other.uses - one.uses ||
        one.tag.name.localeCompare(other.tag.name, 'es')
    )
}

export const countUses = (tag: Tag, expenses: readonly Expense[]): number =>
  expenses.filter(({ tagId }) => tagId === tag.id).length

export const tagOf = (
  { tagId }: Pick<Expense, 'tagId'>,
  tags: readonly Tag[]
): Tag | undefined => tags.find(({ id }) => id === tagId)

export function isSameTag(one: Tag, other: Tag): boolean {
  return (
    one.id === other.id &&
    one.category === other.category &&
    one.name === other.name &&
    one.isDeleted === other.isDeleted
  )
}

/** The first list with the tags of the second one added or replaced. */
export function mergeTags(
  tags: readonly Tag[],
  changed: readonly Tag[]
): Tag[] {
  return [
    ...new Map([...tags, ...changed].map((tag) => [tag.id, tag])).values(),
  ]
}
