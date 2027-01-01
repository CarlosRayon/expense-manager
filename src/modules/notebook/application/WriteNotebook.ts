import { cleanTagName } from '@/modules/expenses/domain/Tag'
import {
  changePrivateExpenses,
  currentPrivateExpenses,
  type DeviceNotebooks,
  type NotebookStore,
  openNotebook,
} from '../domain/DeviceNotebooks'
import {
  cleanPrivateExpense,
  isSameTagName,
  type PrivateExpense,
  type PrivateExpenseProblem,
  tagNames,
} from '../domain/PrivateExpense'

/** Device side: everything is safe here before being sent. */
export class WriteNotebook {
  constructor(private readonly store: NotebookStore) {}

  async save(expense: PrivateExpense): Promise<'done' | PrivateExpenseProblem> {
    const cleaned = cleanPrivateExpense(expense)
    if (typeof cleaned === 'string') return cleaned

    await this.store.update((device) => {
      // Written like the ones that already have it.
      const tag =
        tagNames(expensesIn(device).filter(({ id }) => id !== expense.id)).find(
          (name) => isSameTagName(name, cleaned.tag)
        ) ?? cleaned.tag
      return changePrivateExpenses(device, [{ ...cleaned, tag }])
    })
    return 'done'
  }

  async remove(expense: PrivateExpense): Promise<void> {
    await this.store.update((device) =>
      changePrivateExpenses(device, [{ ...expense, isDeleted: true }])
    )
  }

  /** In every month. With the name of another tag, both become one. */
  async renameTag(tag: string, text: string): Promise<'done' | 'wrong-tag'> {
    const name = cleanTagName(text)
    if (!name) return 'wrong-tag'

    await this.store.update((device) => {
      const other = tagNames(expensesIn(device)).find(
        (known) => isSameTagName(known, name) && !isSameTagName(known, tag)
      )
      return retag(device, tag, other ?? name)
    })
    return 'done'
  }

  /** The expenses stay, without a tag. */
  async removeTag(tag: string): Promise<void> {
    await this.store.update((device) => retag(device, tag, null))
  }

  /** Until the server says who it is. Nothing that is waiting gets lost. */
  async close(): Promise<void> {
    await this.store.update((device) => ({ ...device, member: null }))
  }
}

const expensesIn = (device: DeviceNotebooks): PrivateExpense[] =>
  currentPrivateExpenses(openNotebook(device) ?? { expenses: [], changes: [] })

const retag = (
  device: DeviceNotebooks,
  from: string,
  to: string | null
): DeviceNotebooks =>
  changePrivateExpenses(
    device,
    expensesIn(device)
      .filter(({ tag }) => isSameTagName(tag, from))
      .map((expense) => ({ ...expense, tag: to }))
  )
