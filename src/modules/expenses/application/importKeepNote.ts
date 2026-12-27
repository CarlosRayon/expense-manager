import {
  type AmountIssue,
  parseAmountExpression,
} from '../domain/AmountExpression'
import { CATEGORIES, type CategoryId } from '../domain/Category'
import type { ExpenseDraft } from '../domain/Expense'
import { type NoteIssue, parseKeepNote } from '../domain/KeepNote'
import { PEOPLE, type PersonId } from '../domain/Person'

export interface PlacedIssue extends AmountIssue {
  person: PersonId
  category: CategoryId
}

export type ImportIssue = NoteIssue | PlacedIssue

export interface ImportedNote {
  /** The ones that are not in the month yet. */
  added: ExpenseDraft[]
  /** The ones left out because the month already had them. */
  repeated: ExpenseDraft[]
  /** Everything that needs a look. */
  issues: ImportIssue[]
}

/** Reads the note. The same one can be pasted again with more expenses. */
export function importKeepNote(
  text: string,
  existing: readonly ExpenseDraft[]
): ImportedNote {
  const note = parseKeepNote(text)
  const issues: ImportIssue[] = [...note.issues]
  const added: ExpenseDraft[] = []
  const repeated: ExpenseDraft[] = []
  const unmatched = existing.map(describe)

  for (const { id: category } of CATEGORIES) {
    for (const { id: person } of PEOPLE) {
      const written = parseAmountExpression(note.sheet[person][category] ?? '')
      issues.push(
        ...written.issues.map((issue) => ({ ...issue, person, category }))
      )
      for (const { amount, comment } of written.amounts) {
        if (amount.cents === 0) continue
        const draft = { payer: person, category, amount, comment }
        const match = unmatched.indexOf(describe(draft))
        if (match === -1) {
          added.push(draft)
        } else {
          // Two equal expenses in the note need two in the month.
          unmatched.splice(match, 1)
          repeated.push(draft)
        }
      }
    }
  }
  return { added, repeated, issues }
}

const describe = ({ payer, category, amount }: ExpenseDraft) =>
  [payer, category, amount.cents].join()
