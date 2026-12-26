import type { CategoryId } from './Category'
import type { PersonId } from './Person'

/** The month as written: the text of each person's expenses by category. */
export type ExpenseSheet = Record<PersonId, Partial<Record<CategoryId, string>>>

export function emptySheet(): ExpenseSheet {
  return { carlos: {}, ines: {} }
}
