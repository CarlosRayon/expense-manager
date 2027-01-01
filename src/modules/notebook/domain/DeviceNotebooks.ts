import type { MemberId } from '@/modules/auth/domain/Member'
import { mergeById } from '@/modules/expenses/domain/mergeById'
import type { DeviceStore } from '@/modules/shared/domain/DeviceStore'
import type { NotebookReply } from './NotebookServer'
import { isSamePrivateExpense, type PrivateExpense } from './PrivateExpense'

/** The private expenses of one person. */
export interface Notebook {
  /** As the server has them, deleted ones included. */
  expenses: PrivateExpense[]
  /** Waiting to be sent. The last one to arrive wins: only one person writes. */
  changes: PrivateExpense[]
}

/**
 * What a device keeps. Two people can use the same one, so each has their own
 * notebook: nobody sees the other one, and what is waiting is never mixed up.
 */
export interface DeviceNotebooks {
  /** Whose is the open one. Null until the server says who is logged in. */
  member: MemberId | null
  notebooks: Partial<Record<MemberId, Notebook>>
}

/** Port: where the device keeps them, also without connection. */
export type NotebookStore = DeviceStore<DeviceNotebooks>

export const EMPTY_NOTEBOOK: Notebook = { expenses: [], changes: [] }

export const NO_NOTEBOOKS: DeviceNotebooks = { member: null, notebooks: {} }

/** Null when it is not known who is using the device. */
export const openNotebook = (device: DeviceNotebooks): Notebook | null =>
  device.member && (device.notebooks[device.member] ?? EMPTY_NOTEBOOK)

/** Without the deleted ones, and with the changes that are waiting. */
export const currentPrivateExpenses = (notebook: Notebook): PrivateExpense[] =>
  mergeById(notebook.expenses, notebook.changes).filter(
    ({ isDeleted }) => !isDeleted
  )

/** Of everyone: it is what would be lost by clearing the device. */
export const countUnsent = ({ notebooks }: DeviceNotebooks): number =>
  Object.values(notebooks).reduce((sum, { changes }) => sum + changes.length, 0)

export function changePrivateExpenses(
  device: DeviceNotebooks,
  changed: readonly PrivateExpense[]
): DeviceNotebooks {
  const notebook = openNotebook(device)
  if (!device.member || !notebook) throw new Error('No notebook is open')

  const known = mergeById(notebook.expenses, notebook.changes)
  const changes = changed.filter(
    (expense) => !known.some((item) => isSamePrivateExpense(item, expense))
  )
  return {
    ...device,
    notebooks: {
      ...device.notebooks,
      [device.member]: {
        ...notebook,
        changes: mergeById(notebook.changes, changes),
      },
    },
  }
}

/** Opens the notebook of whoever the server says. */
export function receiveNotebook(
  device: DeviceNotebooks,
  { member, expenses }: NotebookReply
): DeviceNotebooks {
  const { changes } = device.notebooks[member] ?? EMPTY_NOTEBOOK
  return {
    member,
    notebooks: {
      ...device.notebooks,
      [member]: {
        expenses,
        // They wait until they come back in the answer, just as they are here.
        changes: changes.filter(
          (change) =>
            !expenses.some((expense) => isSamePrivateExpense(expense, change))
        ),
      },
    },
  }
}
