import { type Expense, isSameExpense } from './Expense'

/** An expense as the server keeps it. */
export interface VersionedExpense {
  expense: Expense
  /** Goes up by one with every change. */
  revision: number
  /** Deleted expenses are kept, so late changes to them are noticed. */
  isDeleted: boolean
}

/** What a device wants an expense to be. */
export interface ExpenseChange {
  expense: Expense
  isDeleted: boolean
  /** The revision that was on screen when it was changed. 0 when created. */
  baseRevision: number
}

export interface ChangeResult {
  /** conflict: someone else changed it first, so nothing was touched. */
  status: 'applied' | 'conflict'
  current: VersionedExpense
}

/**
 * Decides what to do with a change that may arrive days late or twice.
 * It never overwrites something the device had not seen.
 */
export function applyChange(
  current: VersionedExpense | undefined,
  change: ExpenseChange
): ChangeResult {
  const { isDeleted, baseRevision } = change
  if (!current) {
    const { expense } = change
    return { status: 'applied', current: { expense, isDeleted, revision: 1 } }
  }

  const expense = withWhatOldAppsMiss(change.expense, current.expense)

  // It had already arrived, but the answer never reached the device.
  if (isSameChange(current, { expense, isDeleted })) {
    return { status: 'applied', current }
  }

  // Same, but corrected on the device since. Nobody else has touched it.
  const isOwnCreation = baseRevision === 0 && current.revision === 1
  if (baseRevision !== current.revision && !isOwnCreation) {
    return { status: 'conflict', current }
  }
  return {
    status: 'applied',
    current: { expense, isDeleted, revision: current.revision + 1 },
  }
}

/** Old installed apps do not send what they do not know about. */
function withWhatOldAppsMiss(expense: Expense, known: Expense): Expense {
  const { isRecurring = known.isRecurring, tagId = known.tagId } = expense
  const canKeepTag =
    expense.tagId !== undefined || expense.category === known.category
  return { ...expense, isRecurring, tagId: canKeepTag ? tagId : null }
}

type Content = Pick<ExpenseChange, 'expense' | 'isDeleted'>

export function isSameChange(one: Content, other: Content): boolean {
  return (
    one.isDeleted === other.isDeleted &&
    isSameExpense(one.expense, other.expense)
  )
}
