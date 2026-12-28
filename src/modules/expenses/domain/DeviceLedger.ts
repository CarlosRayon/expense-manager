import type { Expense } from './Expense'
import {
  type ChangeResult,
  type ExpenseChange,
  isSameChange,
  type VersionedExpense,
} from './ExpenseChange'
import type { LedgerSnapshot } from './Ledger'
import { mergeById } from './mergeById'
import { isSameReminder, type Reminder } from './Reminder'
import { isSameTag, type Tag } from './Tag'

/**
 * The copy of the accounts that each device keeps. Changes are written here
 * first and stay in the queue until the server confirms them.
 */
export interface DeviceLedger extends LedgerSnapshot {
  /** One per expense at most. */
  changes: QueuedChange[]
  /** Also waiting. The last one to arrive wins: it is only a name. */
  tagChanges: Tag[]
  /** Like the tags: the last one to arrive wins. */
  reminderChanges: Reminder[]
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
  tags: [],
  reminders: [],
  changes: [],
  tagChanges: [],
  reminderChanges: [],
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

/** Deleted ones included, with the changes that are waiting on top. */
export const currentTags = ({ tags, tagChanges }: DeviceLedger): Tag[] =>
  mergeById(tags, tagChanges)

/** Without the deleted ones, and with the changes that are waiting. */
export const currentReminders = ({
  reminders,
  reminderChanges,
}: DeviceLedger): Reminder[] =>
  mergeById(reminders, reminderChanges).filter(({ isDeleted }) => !isDeleted)

export function countWaiting(ledger: DeviceLedger): number {
  const { changes, tagChanges, reminderChanges } = ledger
  return changes.length + tagChanges.length + reminderChanges.length
}

export function changeTag(ledger: DeviceLedger, tag: Tag): DeviceLedger {
  const isKnown = currentTags(ledger).some((known) => isSameTag(known, tag))
  if (isKnown) return ledger
  return { ...ledger, tagChanges: mergeById(ledger.tagChanges, [tag]) }
}

export function changeReminder(
  ledger: DeviceLedger,
  reminder: Reminder
): DeviceLedger {
  const { reminders, reminderChanges } = ledger
  const isKnown = mergeById(reminders, reminderChanges).some((known) =>
    isSameReminder(known, reminder)
  )
  if (isKnown) return ledger
  return {
    ...ledger,
    reminderChanges: mergeById(reminderChanges, [reminder]),
  }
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
  // They wait until they come back in the answer, just as they are here.
  const tagChanges = ledger.tagChanges.filter(
    (change) => !reply.tags.some((tag) => isSameTag(tag, change))
  )
  const reminderChanges = ledger.reminderChanges.filter(
    (change) => !reply.reminders.some((item) => isSameReminder(item, change))
  )
  const { expenses, payments, tags, reminders } = reply
  return {
    expenses,
    payments,
    tags,
    reminders,
    changes,
    tagChanges,
    reminderChanges,
    syncedAt: now,
  }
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
