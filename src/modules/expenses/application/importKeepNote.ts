import type { ExpenseSheet } from '../domain/ExpenseSheet'
import { type NoteIssue, parseKeepNote } from '../domain/KeepNote'
import { calculateBalance, type SheetIssue } from './calculateBalance'

export type ImportIssue = NoteIssue | SheetIssue

/** Fills a sheet from the note and reports everything that needs a look. */
export function importKeepNote(text: string): {
  sheet: ExpenseSheet
  issues: ImportIssue[]
} {
  const { sheet, issues } = parseKeepNote(text)
  return { sheet, issues: [...issues, ...calculateBalance(sheet).issues] }
}
