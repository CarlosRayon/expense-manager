import { CalendarDate } from '../domain/CalendarDate'
import { CATEGORIES } from '../domain/Category'
import type { DeviceLedger, SyncReply } from '../domain/DeviceLedger'
import type { Expense } from '../domain/Expense'
import type {
  ChangeResult,
  ExpenseChange,
  VersionedExpense,
} from '../domain/ExpenseChange'
import type { LedgerSnapshot } from '../domain/Ledger'
import type {
  SettleReply,
  SettleRequest,
  SyncRequest,
} from '../domain/LedgerServer'
import { Money } from '../domain/Money'
import { Month } from '../domain/Month'
import type { Payment } from '../domain/MonthlyAccount'
import type { Settlement } from '../domain/MonthlyBalance'
import { PAYERS } from '../domain/Payer'
import { PEOPLE } from '../domain/Person'
import { cleanReminder, type Reminder } from '../domain/Reminder'
import { cleanTagName, type Tag } from '../domain/Tag'

/**
 * The accounts as plain JSON, to send them and to keep them on the device.
 * Installed apps can be some versions behind the server: add fields as
 * optional and never change the meaning of the existing ones. A new category or
 * payer stops them from syncing, without losing anything, until they update.
 */
export class InvalidData extends Error {}

export function syncRequestToData({ changes, tags, reminders }: SyncRequest) {
  return {
    changes: changes.map(changeToData),
    tags,
    reminders: reminders.map(reminderToData),
  }
}

export function readSyncRequest(data: unknown): SyncRequest {
  const { changes, tags, reminders } = readObject(data)
  return {
    changes: readList(changes, readChange),
    tags: readTags(tags),
    reminders: readReminders(reminders),
  }
}

export function syncReplyToData(reply: SyncReply) {
  return { ...snapshotToData(reply), results: reply.results.map(resultToData) }
}

export function readSyncReply(data: unknown): SyncReply {
  return {
    ...readSnapshot(data),
    results: readList(readObject(data).results, readResult),
  }
}

export function settleRequestToData(request: SettleRequest) {
  const { month, isPaid, expected } = request
  return {
    month: month.toString(),
    isPaid,
    expected: expected && settlementToData(expected),
  }
}

export function readSettleRequest(data: unknown): SettleRequest {
  const { month, isPaid, expected } = readObject(data)
  return {
    month: readMonth(month),
    isPaid: isPaid === true,
    expected: expected ? readSettlement(expected) : null,
  }
}

export function settleReplyToData(reply: SettleReply) {
  return { ...snapshotToData(reply), isDone: reply.isDone }
}

export function readSettleReply(data: unknown): SettleReply {
  return { ...readSnapshot(data), isDone: readObject(data).isDone === true }
}

export function deviceLedgerToData(ledger: DeviceLedger) {
  return {
    ...snapshotToData(ledger),
    changes: ledger.changes.map((change) => ({
      ...changeToData(change),
      conflict: change.conflict && versionedToData(change.conflict),
    })),
    tagChanges: ledger.tagChanges,
    reminderChanges: ledger.reminderChanges.map(reminderToData),
    syncedAt: ledger.syncedAt?.toISOString() ?? null,
  }
}

export function readDeviceLedger(data: unknown): DeviceLedger {
  const { changes, tagChanges, reminderChanges, syncedAt } = readObject(data)
  return {
    ...readSnapshot(data),
    changes: readList(changes, (item) => {
      const { conflict } = readObject(item)
      return {
        ...readChange(item),
        conflict: conflict ? readVersioned(conflict) : null,
      }
    }),
    tagChanges: readTags(tagChanges),
    reminderChanges: readReminders(reminderChanges),
    syncedAt: syncedAt ? readDate(syncedAt) : null,
  }
}

function snapshotToData(snapshot: LedgerSnapshot) {
  const { expenses, payments, tags, reminders } = snapshot
  return {
    expenses: expenses.map(versionedToData),
    payments: payments.map((payment) => ({
      ...settlementToData(payment),
      month: payment.month.toString(),
      paidAt: payment.paidAt.toISOString(),
    })),
    tags,
    reminders: reminders.map(reminderToData),
  }
}

function readSnapshot(data: unknown): LedgerSnapshot {
  const { expenses, payments, tags, reminders } = readObject(data)
  return {
    expenses: readList(expenses, readVersioned),
    payments: readList(payments, (item): Payment => {
      const { month, paidAt } = readObject(item)
      return {
        ...readSettlement(item),
        month: readMonth(month),
        paidAt: readDate(paidAt),
      }
    }),
    tags: readTags(tags),
    reminders: readReminders(reminders),
  }
}

function versionedToData(versioned: VersionedExpense) {
  const { expense, revision, isDeleted } = versioned
  return { expense: expenseToData(expense), revision, isDeleted }
}

function readVersioned(data: unknown): VersionedExpense {
  const { expense, revision, isDeleted } = readObject(data)
  return {
    expense: readExpense(expense),
    revision: readInteger(revision),
    isDeleted: isDeleted === true,
  }
}

function changeToData({ expense, isDeleted, baseRevision }: ExpenseChange) {
  return { expense: expenseToData(expense), isDeleted, baseRevision }
}

function readChange(data: unknown): ExpenseChange {
  const { expense, isDeleted, baseRevision } = readObject(data)
  return {
    expense: readExpense(expense),
    isDeleted: isDeleted === true,
    baseRevision: readInteger(baseRevision),
  }
}

function resultToData({ status, current }: ChangeResult) {
  return { status, current: versionedToData(current) }
}

function readResult(data: unknown): ChangeResult {
  const { status, current } = readObject(data)
  return {
    status: readOneOf(status, ['applied', 'conflict']),
    current: readVersioned(current),
  }
}

function expenseToData(expense: Expense) {
  const { id, month, day, payer, category, amount } = expense
  return {
    id,
    month: month.toString(),
    day,
    person: payer,
    category,
    cents: amount.cents,
    comment: expense.comment,
    isRecurring: expense.isRecurring,
    tagId: expense.tagId,
    createdAt: expense.createdAt.toISOString(),
  }
}

function readExpense(data: unknown): Expense {
  const { id, month, day, person, category, cents, comment, ...rest } =
    readObject(data)
  const amount = Money.fromCents(readInteger(cents))
  if (amount.cents === 0) throw new InvalidData('The amount is zero')
  return {
    id: readUuid(id),
    month: readMonth(month),
    day: day === null ? null : readDay(day),
    payer: readOneOf(person, ids(PAYERS)),
    category: readOneOf(category, ids(CATEGORIES)),
    amount,
    comment: typeof comment === 'string' && comment ? comment : null,
    ...(typeof rest.isRecurring === 'boolean' && {
      isRecurring: rest.isRecurring,
    }),
    ...((rest.tagId === null || typeof rest.tagId === 'string') && {
      tagId: rest.tagId,
    }),
    createdAt: readDate(rest.createdAt),
  }
}

/** Missing in what the apps without tags sent or kept. */
const readTags = (data: unknown): Tag[] => readList(data ?? [], readTag)

function readTag(data: unknown): Tag {
  const { id, category, name, isDeleted } = readObject(data)
  if (typeof id !== 'string' || !id) {
    throw new InvalidData('The tag has no valid id')
  }
  if (typeof name !== 'string' || cleanTagName(name) !== name) {
    throw new InvalidData(`Unexpected name of a tag: ${name}`)
  }
  return {
    id,
    category: readOneOf(category, ids(CATEGORIES)),
    name,
    isDeleted: isDeleted === true,
  }
}

function reminderToData(reminder: Reminder) {
  const { id, category, comment, from, until, isYearly, isDeleted } = reminder
  return {
    id,
    category,
    comment,
    from: from.toString(),
    until: until?.toString() ?? null,
    isYearly,
    isDeleted,
  }
}

/** Missing in what the apps without reminders sent or kept. */
const readReminders = (data: unknown): Reminder[] =>
  readList(data ?? [], readReminder)

function readReminder(data: unknown): Reminder {
  const { id, category, comment, from, until, ...rest } = readObject(data)
  const reminder = cleanReminder({
    id: readUuid(id),
    category: readOneOf(category, ids(CATEGORIES)),
    comment: typeof comment === 'string' ? comment : '',
    from: readCalendarDate(from),
    until: until === null ? null : readCalendarDate(until),
    isYearly: rest.isYearly === true,
    isDeleted: rest.isDeleted === true,
  })
  if (typeof reminder === 'string') {
    throw new InvalidData(`Unexpected reminder: ${reminder}`)
  }
  return reminder
}

function settlementToData({ from, to, amount }: Settlement) {
  return { from, to, cents: amount.cents }
}

function readSettlement(data: unknown): Settlement {
  const { from, to, cents } = readObject(data)
  return {
    from: readOneOf(from, ids(PEOPLE)),
    to: readOneOf(to, ids(PEOPLE)),
    amount: Money.fromCents(readInteger(cents)),
  }
}

const UUID = /^[\da-f]{8}(-[\da-f]{4}){3}-[\da-f]{12}$/

const ids = <T>(items: readonly { id: T }[]) => items.map(({ id }) => id)

function readObject(data: unknown): Record<string, unknown> {
  if (typeof data !== 'object' || data === null) {
    throw new InvalidData('An object was expected')
  }
  return data as Record<string, unknown>
}

function readList<T>(data: unknown, readItem: (item: unknown) => T): T[] {
  if (!Array.isArray(data)) throw new InvalidData('A list was expected')
  return data.map(readItem)
}

function readOneOf<T>(data: unknown, options: readonly T[]): T {
  const option = options.find((option) => option === data)
  if (option === undefined) throw new InvalidData(`Unexpected value: ${data}`)
  return option
}

function readUuid(data: unknown): string {
  if (typeof data !== 'string' || !UUID.test(data)) {
    throw new InvalidData(`An id was expected: ${data}`)
  }
  return data
}

function readInteger(data: unknown): number {
  if (!Number.isSafeInteger(data)) {
    throw new InvalidData(`An integer was expected: ${data}`)
  }
  return data as number
}

function readDay(data: unknown): number {
  const day = readInteger(data)
  if (day < 1 || day > 31) throw new InvalidData(`Unexpected day: ${day}`)
  return day
}

function readMonth(data: unknown): Month {
  const month = Month.parse(String(data))
  if (!month) throw new InvalidData(`A month was expected: ${data}`)
  return month
}

function readCalendarDate(data: unknown): CalendarDate {
  const date = CalendarDate.parse(String(data))
  if (!date) throw new InvalidData(`A day was expected: ${data}`)
  return date
}

function readDate(data: unknown): Date {
  const date = new Date(String(data))
  if (Number.isNaN(date.getTime())) {
    throw new InvalidData(`A date was expected: ${data}`)
  }
  return date
}
