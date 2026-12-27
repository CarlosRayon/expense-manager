import { type CategoryId, findCategory } from './Category'
import { findPerson, type PersonId } from './Person'

/** The text written by each person in each category. */
export type ExpenseSheet = Record<PersonId, Partial<Record<CategoryId, string>>>

export interface NoteIssue {
  /** Neither kind is included in the sheet. */
  kind: 'unknown-category' | 'ignored-line'
  text: string
}

export interface KeepNote {
  sheet: ExpenseSheet
  issues: NoteIssue[]
}

type Section = { known: CategoryId } | { unknown: string }

const BULLET = /^(?:[-–—*•☐☑✓]|\[[ x]?\])\s*/iu

/**
 * Reads the shared note: a category per section and, inside it, a line per
 * person. Lines with amounts that cannot be placed are reported as issues.
 */
export function parseKeepNote(text: string): KeepNote {
  const sheet: ExpenseSheet = { carlos: {}, ines: {} }
  const issues: NoteIssue[] = []
  let section: Section | null = null

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim()
    const content = line.replace(BULLET, '').replace(BULLET, '')
    if (!content) continue

    const entry = readPersonLine(content)
    if (entry) {
      if (!entry.value) continue
      if (section && 'known' in section) {
        const written = sheet[entry.person]
        const previous = written[section.known]
        written[section.known] = previous
          ? `${previous} + ${entry.value}`
          : entry.value
      } else if (section) {
        issues.push({
          kind: 'unknown-category',
          text: `${section.unknown}: ${content}`,
        })
      } else {
        issues.push({ kind: 'ignored-line', text: content })
      }
      continue
    }

    const [name, ...rest] = content.split(':')
    const category = findCategory(name)
    if (category) {
      section = { known: category.id }
      // "Luz: 50€" does not say who paid.
      if (rest.join('').trim()) {
        issues.push({ kind: 'ignored-line', text: content })
      }
      continue
    }

    const hasBullet = content !== line
    const hasDigits = /\d/.test(content)
    if (!hasBullet && (content.endsWith(':') || !hasDigits || !section)) {
      section = { unknown: content.replace(/:$/, '').trim() }
    } else if (hasDigits) {
      issues.push({ kind: 'ignored-line', text: content })
    }
  }

  return { sheet, issues }
}

function readPersonLine(content: string) {
  const [, name, value] =
    content.normalize('NFC').match(/^(\p{L}+)\s*:?\s*(.*)$/u) ?? []
  const person = name && findPerson(name)
  return person ? { person: person.id, value: value.trim() } : null
}
