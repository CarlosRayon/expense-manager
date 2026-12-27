import type { Expense } from './Expense'
import {
  type ChangeResult,
  type ExpenseChange,
  isSameChange,
  type VersionedExpense,
} from './ExpenseChange'
import type { LedgerSnapshot } from './Ledger'

/**
 * The copy of the accounts that each device keeps. Changes are written here
 * first and stay in the queue until the server confirms them.
 */
export interface DeviceLedger extends LedgerSnapshot {
  /** One per expense at most. */
  changes: QueuedChange[]
  /** Null until the first contact with the server. */
  syncedAt: Date | null
}

export interface QueuedChange extends ExpenseChange {
  /** What someone else did to the expense first. It waits for a decision. */
  conflict: VersionedExpense | null
}

export interface SyncReply extends LedgerSnapshot {
  results: ChangeResult[]
}

export const EMPTY_LEDGER: DeviceLedger = {
  expenses: [],
  payments: [],
  changes: [],
  syncedAt: null,
}

/** The expenses to show: those of the server with the queue on top. */
export function currentExpenses(ledger: DeviceLedger): Expense[] {
  const changes = ledger.changes.filter(({ conflict }) => !conflict)
  const changed = new Set(changes.map(({ expense }) => expense.id))
  return [
    ...ledger.expenses.filter(({ expense }) => !changed.has(expense.id)),
    ...changes.filter(({ isDeleted }) => !isDeleted),
  ]
    .map(({ expense }) => expense)
    .sort(
      (one, other) =>
        (one.day ?? 0) - (other.day ?? 0) ||
        one.createdAt.getTime() - other.createdAt.getTime()
    )
}

export function changeExpense(
  ledger: DeviceLedger,
  expense: Expense,
  isDeleted: boolean
): DeviceLedger {
  const queued = findById(ledger.changes, expense.id)
  const known = findById(ledger.expenses, expense.id)
  const baseRevision =
    queued && !queued.conflict
      ? queued.baseRevision
      : (known ?? queued?.conflict)?.revision

  return withChange(ledger, expense.id, {
    expense,
    isDeleted,
    baseRevision: baseRevision ?? 0,
    conflict: null,
  })
}

export function changesToSend(ledger: DeviceLedger): QueuedChange[] {
  return ledger.changes.filter(({ conflict }) => !conflict)
}

/** Takes in the answer of the server to the changes that were sent. */
export function receive(
  ledger: DeviceLedger,
  sent: readonly ExpenseChange[],
  reply: SyncReply,
  now: Date
): DeviceLedger {
  const results = new Map(
    reply.results.map((result) => [result.current.expense.id, result])
  )
  const changes = ledger.changes.flatMap((change): QueuedChange[] => {
    const result = results.get(change.expense.id)
    if (!result) return [change]
    if (result.status === 'conflict') {
      return [{ ...change, conflict: result.current }]
    }
    // It may have been changed again while it was on its way.
    const sentChange = findById(sent, change.expense.id)
    return sentChange && isSameChange(sentChange, change)
      ? []
      : [{ ...change, baseRevision: result.current.revision }]
  })
  const { expenses, payments } = reply
  return { expenses, payments, changes, syncedAt: now }
}

export function resolveConflict(
  ledger: DeviceLedger,
  expenseId: string,
  keep: 'mine' | 'theirs'
): DeviceLedger {
  const change = findById(ledger.changes, expenseId)
  if (!change?.conflict) return ledger

  return withChange(
    ledger,
    expenseId,
    keep === 'mine'
      ? {
          ...change,
          baseRevision: change.conflict.revision,
          conflict: null,
        }
      : null
  )
}

function withChange(
  ledger: DeviceLedger,
  expenseId: string,
  change: QueuedChange | null
): DeviceLedger {
  const others = ledger.changes.filter(
    ({ expense }) => expense.id !== expenseId
  )
  return { ...ledger, changes: change ? [...others, change] : others }
}

function findById<T extends { expense: Expense }>(
  items: readonly T[],
  id: string
) {
  return items.find(({ expense }) => expense.id === id)
}
