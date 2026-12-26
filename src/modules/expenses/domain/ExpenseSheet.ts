import { CATEGORIES, type CategoryId } from './Category'
import { PEOPLE, type PersonId } from './Person'

/** The month as written: the text of each person's expenses by category. */
export type ExpenseSheet = Record<PersonId, Partial<Record<CategoryId, string>>>

export function isSameSheet(one: ExpenseSheet, other: ExpenseSheet): boolean {
  return PEOPLE.every(({ id: person }) =>
    CATEGORIES.every(
      ({ id: category }) =>
        (one[person][category] ?? '').trim() ===
        (other[person][category] ?? '').trim()
    )
  )
}

export function emptySheet(): ExpenseSheet {
  return { carlos: {}, ines: {} }
}
