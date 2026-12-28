import { changeReminder } from '../domain/DeviceLedger'
import type { DeviceLedgerStore } from '../domain/DeviceLedgerStore'
import {
  cleanReminder,
  type Reminder,
  type ReminderProblem,
} from '../domain/Reminder'

export type SaveReminderResult = 'done' | ReminderProblem

/** Device side: like the expenses, they are safe here before being sent. */
export class ManageReminders {
  constructor(private readonly store: DeviceLedgerStore) {}

  async save(reminder: Reminder): Promise<SaveReminderResult> {
    const cleaned = cleanReminder(reminder)
    if (typeof cleaned === 'string') return cleaned

    await this.store.update((ledger) => changeReminder(ledger, cleaned))
    return 'done'
  }

  async remove(reminder: Reminder): Promise<void> {
    await this.store.update((ledger) =>
      changeReminder(ledger, { ...reminder, isDeleted: true })
    )
  }
}
