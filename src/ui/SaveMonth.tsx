'use client'

import { useRouter } from 'next/navigation'
import { useState, useTransition } from 'react'
import { saveMonth } from '@/app/actions'
import type { ExpenseSheet } from '@/modules/expenses/domain/ExpenseSheet'
import { formatMonth } from '@/ui/format'
import IssueList from '@/ui/IssueList'

interface SaveMonthProps {
  sheet: ExpenseSheet
  note: string | null
  /** Newest first. */
  months: string[]
  openedMonth?: string
}

type Outcome = Awaited<ReturnType<typeof saveMonth>>

export default function SaveMonth({
  sheet,
  note,
  months,
  openedMonth,
}: SaveMonthProps) {
  const router = useRouter()
  const [month, setMonth] = useState(openedMonth ?? months[0])
  const [outcome, setOutcome] = useState<Outcome | null>(null)
  const [isPending, startTransition] = useTransition()

  const save = (confirmed: boolean) =>
    startTransition(async () => {
      try {
        const result = await saveMonth({ month, sheet, note, confirmed })
        setOutcome(result)
        if (result.status === 'saved') {
          router.push(`/?mes=${month}`, { scroll: false })
        }
      } catch {
        setOutcome({ status: 'failed' })
      }
    })

  return (
    <section className="mt-8 rounded-lg bg-white p-6 shadow-lg">
      <div className="flex flex-wrap items-end gap-4">
        <div>
          <label
            htmlFor="month"
            className="mb-1 block text-sm font-medium text-gray-700"
          >
            Mes de estas cuentas
          </label>
          <select
            id="month"
            value={month}
            onChange={(event) => {
              setMonth(event.target.value)
              setOutcome(null)
            }}
            className="rounded-md border border-gray-300 bg-white px-3 py-2 shadow-sm"
          >
            {months.map((option) => (
              <option key={option} value={option}>
                {formatMonth(option)}
              </option>
            ))}
          </select>
        </div>
        <button
          onClick={() => save(false)}
          disabled={isPending}
          className="rounded-lg bg-green-600 px-6 py-2 font-semibold text-white shadow-md transition hover:bg-green-700 focus:ring-2 focus:ring-green-500 focus:ring-offset-2 focus:outline-none disabled:opacity-60"
        >
          {isPending ? 'Guardando…' : 'Guardar mes'}
        </button>
      </div>

      {outcome?.status === 'needs-confirmation' && (
        <div className="mt-4">
          {outcome.alreadyExists && (
            <p role="alert" className="text-sm font-semibold text-amber-900">
              Ya hay cuentas guardadas de {formatMonth(month)}. Se sustituirán
              por estas.
            </p>
          )}
          <IssueList issues={outcome.leftOut} />
          <div className="mt-3 flex gap-3">
            <button
              onClick={() => save(true)}
              disabled={isPending}
              className="rounded-md bg-amber-700 px-4 py-2 text-sm font-semibold text-white hover:bg-amber-800 disabled:opacity-60"
            >
              {outcome.alreadyExists ? 'Sustituir' : 'Guardar igualmente'}
            </button>
            <button
              onClick={() => setOutcome(null)}
              className="rounded-md border border-gray-300 px-4 py-2 text-sm"
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
      <p role="status" className="mt-3 text-sm text-gray-700">
        {outcome?.status === 'saved' && 'Mes guardado.'}
        {outcome?.status === 'empty' && 'No hay ningún gasto que guardar.'}
        {outcome?.status === 'failed' &&
          'No se ha podido guardar. Inténtalo de nuevo.'}
      </p>
    </section>
  )
}
