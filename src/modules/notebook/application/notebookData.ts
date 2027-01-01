import type { MemberId } from '@/modules/auth/domain/Member'
import { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import { Money } from '@/modules/expenses/domain/Money'
import {
  InvalidData,
  readDate,
  readInteger,
  readList,
  readObject,
  readOneOf,
  readUuid,
} from '@/modules/shared/application/readData'
import type { DeviceNotebooks, Notebook } from '../domain/DeviceNotebooks'
import type { NotebookReply, NotebookRequest } from '../domain/NotebookServer'
import {
  cleanPrivateExpense,
  type PrivateExpense,
} from '../domain/PrivateExpense'

/**
 * The notebook as plain JSON. Installed apps can be some versions behind the
 * server: add fields as optional. The errors end up in the log of the server,
 * so they never include the description or the tag.
 */
const MEMBERS: readonly MemberId[] = ['carlos', 'ines']

export const notebookRequestToData = (request: NotebookRequest) => ({
  member: request.member,
  changes: request.changes.map(expenseToData),
})

export function readNotebookRequest(data: unknown): NotebookRequest {
  const { member, changes } = readObject(data)
  return {
    member: member === null ? null : readOneOf(member, MEMBERS),
    changes: readList(changes, readExpense),
  }
}

export const notebookReplyToData = (reply: NotebookReply) => ({
  member: reply.member,
  expenses: reply.expenses.map(expenseToData),
})

export function readNotebookReply(data: unknown): NotebookReply {
  const { member, expenses } = readObject(data)
  return {
    member: readOneOf(member, MEMBERS),
    expenses: readList(expenses, readExpense),
  }
}

export const deviceNotebooksToData = ({
  member,
  notebooks,
}: DeviceNotebooks) => ({
  member,
  notebooks: Object.fromEntries(
    Object.entries(notebooks).map(([id, { expenses, changes }]) => [
      id,
      {
        expenses: expenses.map(expenseToData),
        changes: changes.map(expenseToData),
      },
    ])
  ),
})

export function readDeviceNotebooks(data: unknown): DeviceNotebooks {
  const { member, notebooks } = readObject(data)
  const saved = readObject(notebooks)
  return {
    member: member === null ? null : readOneOf(member, MEMBERS),
    notebooks: Object.fromEntries(
      MEMBERS.filter((id) => saved[id]).map((id) => [
        id,
        readNotebook(saved[id]),
      ])
    ),
  }
}

function readNotebook(data: unknown): Notebook {
  const { expenses, changes } = readObject(data)
  return {
    expenses: readList(expenses, readExpense),
    changes: readList(changes, readExpense),
  }
}

function expenseToData(expense: PrivateExpense) {
  const { id, date, amount, description, tag, createdAt, isDeleted } = expense
  return {
    id,
    date: date.toString(),
    cents: amount.cents,
    description,
    tag,
    createdAt: createdAt.toISOString(),
    isDeleted,
  }
}

function readExpense(data: unknown): PrivateExpense {
  const { id, date, cents, description, tag, ...rest } = readObject(data)
  const day = CalendarDate.parse(String(date))
  if (!day) throw new InvalidData('A private expense has no valid day')

  const expense = cleanPrivateExpense({
    id: readUuid(id),
    date: day,
    amount: Money.fromCents(readInteger(cents)),
    description: typeof description === 'string' ? description : '',
    tag: typeof tag === 'string' ? tag : null,
    createdAt: readDate(rest.createdAt),
    isDeleted: rest.isDeleted === true,
  })
  if (typeof expense === 'string') {
    throw new InvalidData(`Unexpected private expense: ${expense}`)
  }
  return expense
}
