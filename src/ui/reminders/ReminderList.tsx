import { Clock } from 'lucide-react'
import type { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import { type Reminder, statusOf } from '@/modules/expenses/domain/Reminder'
import { CATEGORY_ICONS } from '@/ui/categoryIcons'
import { labelOf } from '@/ui/format'
import { describeDates, describeWait } from './reminderText'

interface ReminderListProps {
  reminders: Reminder[]
  today: CalendarDate
  /** The ones with changes that are only on this device yet. */
  unsent: Set<string>
  onEdit: (reminder: Reminder) => void
}

export default function ReminderList({
  reminders,
  today,
  unsent,
  onEdit,
}: ReminderListProps) {
  return (
    <ul className="card divide-line divide-y overflow-hidden">
      {reminders.map((reminder) => {
        const { id, category, comment } = reminder
        const Icon = CATEGORY_ICONS[category]
        const isOpen = statusOf(reminder, today) === 'open'
        return (
          <li key={id}>
            <button
              onClick={() => onEdit(reminder)}
              className="hover:bg-field flex w-full items-start gap-3 px-4 py-3 text-left -outline-offset-2 md:px-6"
            >
              <span className="bg-field grid size-10 shrink-0 place-items-center rounded-xl">
                <Icon aria-hidden className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold wrap-anywhere">
                  {comment}
                </span>
                <span className="text-muted block text-sm">
                  {labelOf(category)} · {describeDates(reminder, today)}
                </span>
                <span
                  className={`mt-1 inline-flex items-center gap-1.5 text-sm ${isOpen ? 'bg-warn-surface text-warn rounded-lg px-2 py-0.5 font-medium' : ''}`}
                >
                  {describeWait(reminder, today)}
                </span>
                {unsent.has(id) && (
                  <span className="text-muted ml-2 inline-flex items-center gap-1 text-sm">
                    <Clock aria-hidden className="size-3.5" />
                    Sin enviar
                  </span>
                )}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
