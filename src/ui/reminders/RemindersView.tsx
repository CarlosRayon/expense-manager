'use client'

import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import {
  groupByStatus,
  type Reminder,
} from '@/modules/expenses/domain/Reminder'
import AddButton from '@/ui/AddButton'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import Loading from '@/ui/ledger/Loading'
import ReminderDialog from './ReminderDialog'
import ReminderList from './ReminderList'

interface Editing {
  /** Null to add a new one. */
  current: Reminder | null
}

export default function RemindersView() {
  const { ledger, reminders, isLoading } = useLedger()
  const [editing, setEditing] = useState<Editing | null>(null)

  if (!ledger || isLoading) return <Loading />

  const today = CalendarDate.of(new Date())
  const { open, upcoming, past } = groupByStatus(reminders, today)
  const list = {
    today,
    unsent: new Set(ledger.reminderChanges.map(({ id }) => id)),
    onEdit: (current: Reminder) => setEditing({ current }),
  }

  return (
    <div className="max-w-2xl">
      <h1 className="text-2xl font-bold">Recordatorios</h1>
      <p className="text-muted mt-1 mb-4">
        Los pagos que hay que tener presentes y cuándo tocan.
      </p>
      <div className="space-y-6">
        {open.length > 0 && (
          <section aria-labelledby="open-title">
            <h2 id="open-title" className="mb-2 font-semibold">
              Ahora
            </h2>
            <ReminderList reminders={open} {...list} />
          </section>
        )}
        <section aria-labelledby="upcoming-title">
          <h2 id="upcoming-title" className="mb-2 font-semibold">
            Próximos
          </h2>
          {upcoming.length > 0 ? (
            <ReminderList reminders={upcoming} {...list} />
          ) : (
            <p className="card text-muted p-4 md:px-6">
              {reminders.length === 0
                ? 'Todavía no hay ninguno. Añade, por ejemplo, el IBI, los seguros o la tasa de basuras.'
                : 'No hay ninguno más adelante.'}
            </p>
          )}
        </section>
        {past.length > 0 && (
          <details className="group">
            <summary className="mb-2 flex min-h-11 list-none items-center gap-2 font-semibold [&::-webkit-details-marker]:hidden">
              Pasados
              <span className="text-muted font-normal">{past.length}</span>
              <ChevronDown
                aria-hidden
                className="text-muted size-5 transition-transform group-open:rotate-180"
              />
            </summary>
            <ReminderList reminders={past} {...list} />
          </details>
        )}
      </div>
      <AddButton onClick={() => setEditing({ current: null })}>
        Añadir recordatorio
      </AddButton>
      {editing && (
        <ReminderDialog {...editing} onClose={() => setEditing(null)} />
      )}
    </div>
  )
}
