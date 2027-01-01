import { Clock, Pencil, Tag } from 'lucide-react'
import type { ReactNode } from 'react'
import type { CalendarDate } from '@/modules/expenses/domain/CalendarDate'
import {
  groupByTag,
  type PrivateExpense,
} from '@/modules/notebook/domain/PrivateExpense'
import { capitalize, formatCents } from '@/ui/format'

interface ListProps {
  /** Of a single month, newest first. */
  expenses: PrivateExpense[]
  /** Ids of the ones that only this device has. */
  unsent: ReadonlySet<string>
  onEdit: (expense: PrivateExpense) => void
}

const weekday = new Intl.DateTimeFormat('es-ES', {
  weekday: 'long',
  day: 'numeric',
  timeZone: 'UTC',
})

/** "Lunes 28". The month is already on screen. */
const formatDay = (date: CalendarDate) =>
  capitalize(weekday.format(new Date(`${date}T00:00:00Z`)).replace(',', ''))

export function ExpensesByDay({ expenses, ...list }: ListProps) {
  const days = [...new Set(expenses.map(({ date }) => date.day))]

  return (
    <div className="card overflow-hidden">
      {days.map((day) => {
        const ofDay = expenses.filter(({ date }) => date.day === day)
        return (
          <section key={day}>
            <h3 className="bg-heading text-muted px-4 py-2 text-sm font-medium md:px-6">
              {formatDay(ofDay[0].date)}
            </h3>
            <Rows
              expenses={ofDay}
              describe={({ tag }) =>
                tag && (
                  <>
                    <Tag aria-hidden className="size-3.5 shrink-0" />
                    <span className="truncate">{tag}</span>
                  </>
                )
              }
              {...list}
            />
          </section>
        )
      })}
    </div>
  )
}

export function ExpensesByTag({
  expenses,
  onEditTag,
  ...list
}: ListProps & { onEditTag: (tag: string) => void }) {
  return (
    <div className="space-y-3">
      {groupByTag(expenses).map(({ tag, expenses, cents }) => (
        <section key={tag ?? ''} className="card overflow-hidden">
          <div className="bg-heading flex min-h-13 items-center gap-1 px-4 md:px-6">
            <h3
              className={`truncate ${tag ? 'font-semibold' : 'text-muted font-medium'}`}
            >
              {tag ?? 'Sin etiqueta'}
            </h3>
            {tag && (
              <button
                onClick={() => onEditTag(tag)}
                aria-label={`Cambiar la etiqueta ${tag}`}
                className="text-muted hover:text-ink grid size-11 shrink-0 place-items-center rounded-xl"
              >
                <Pencil aria-hidden className="size-4" />
              </button>
            )}
            <span className="ml-auto shrink-0 font-semibold tabular-nums">
              {formatCents(cents)}
            </span>
          </div>
          <Rows
            expenses={expenses}
            describe={({ date }) => formatDay(date)}
            {...list}
          />
        </section>
      ))}
    </div>
  )
}

function Rows({
  expenses,
  unsent,
  describe,
  onEdit,
}: ListProps & { describe: (expense: PrivateExpense) => ReactNode }) {
  return (
    <ul className="divide-line divide-y">
      {expenses.map((expense) => {
        const note = describe(expense)
        return (
          <li key={expense.id}>
            <button
              onClick={() => onEdit(expense)}
              className="hover:bg-field flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left -outline-offset-2 md:px-6"
            >
              <span className="min-w-0 flex-1">
                <span className="block wrap-anywhere">
                  {expense.description}
                </span>
                {(note || unsent.has(expense.id)) && (
                  <span className="text-muted flex items-center gap-1 text-sm">
                    {note}
                    {unsent.has(expense.id) && (
                      <span className="ml-1 flex shrink-0 items-center gap-1">
                        <Clock aria-hidden className="size-3.5" />
                        Sin enviar
                      </span>
                    )}
                  </span>
                )}
              </span>
              <span className="shrink-0 font-semibold tabular-nums">
                {formatCents(expense.amount.cents)}
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
