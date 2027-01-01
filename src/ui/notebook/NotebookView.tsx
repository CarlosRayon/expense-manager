'use client'

import { LockKeyhole } from 'lucide-react'
import { useSearchParams } from 'next/navigation'
import { useState } from 'react'
import { Money } from '@/modules/expenses/domain/Money'
import { Month } from '@/modules/expenses/domain/Month'
import { currentPrivateExpenses } from '@/modules/notebook/domain/DeviceNotebooks'
import {
  expensesOfMonth,
  type PrivateExpense,
} from '@/modules/notebook/domain/PrivateExpense'
import AddButton from '@/ui/AddButton'
import { formatCents, formatMonth } from '@/ui/format'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import Loading from '@/ui/ledger/Loading'
import MonthPicker from '@/ui/month/MonthPicker'
import Option from '@/ui/Option'
import PrivateExpenseDialog from './PrivateExpenseDialog'
import { ExpensesByDay, ExpensesByTag } from './PrivateExpenseLists'
import PrivateTagDialog from './PrivateTagDialog'

type Editing = { expense: PrivateExpense | null } | { tag: string }

export default function NotebookView() {
  const { notebook, sync } = useLedger()
  const params = useSearchParams()
  const [editing, setEditing] = useState<Editing | null>(null)

  if (!notebook) {
    return sync === 'syncing' || sync === 'synced' ? (
      <Loading />
    ) : (
      <p className="card text-muted p-5 md:p-8">
        Para abrir tus gastos privados hace falta conexión una vez, y así saber
        quién eres. Después funcionan también sin ella.
      </p>
    )
  }

  const today = new Date()
  const currentMonth = Month.of(today)
  const month = Month.parse(params.get('mes') ?? '') ?? currentMonth
  const isByTag = params.get('por') === 'etiqueta'
  const show = (month: Month, isByTag: boolean) => {
    const query = new URLSearchParams({
      ...(month.toString() !== currentMonth.toString() && {
        mes: month.toString(),
      }),
      ...(isByTag && { por: 'etiqueta' }),
    }).toString()
    window.history.replaceState(null, '', `/privado${query && `?${query}`}`)
  }

  const all = currentPrivateExpenses(notebook)
  const expenses = expensesOfMonth(all, month)
  const list = {
    expenses,
    unsent: new Set(notebook.changes.map(({ id }) => id)),
    onEdit: (expense: PrivateExpense) => setEditing({ expense }),
  }

  return (
    <>
      <h1 className="sr-only">Gastos privados</h1>
      <MonthPicker
        month={month.toString()}
        currentMonth={currentMonth.toString()}
        firstYear={Math.min(...all.map(({ date }) => date.month.year))}
        onSelect={(month) => show(month, isByTag)}
      />
      <div className="max-w-2xl space-y-6">
        <section aria-labelledby="total-title" className="card p-5 md:p-8">
          <h2 id="total-title" className="text-lg font-medium">
            Tus gastos de {formatMonth(month.toString())}
          </h2>
          <p className="text-4xl font-bold tracking-tight min-[360px]:text-5xl">
            {formatCents(Money.sum(expenses.map(({ amount }) => amount)).cents)}
          </p>
          <p className="text-muted mt-3 flex gap-2 text-sm">
            <LockKeyhole aria-hidden className="mt-0.5 size-4 shrink-0" />
            Solo los ves tú. No cuentan en las cuentas comunes.
          </p>
        </section>
        {expenses.length === 0 ? (
          <p className="card text-muted p-5 md:px-8">
            No has apuntado nada en {formatMonth(month.toString())}.
          </p>
        ) : (
          <section aria-label="Gastos">
            <fieldset className="mb-3 grid grid-cols-2 gap-2">
              <legend className="sr-only">Agrupar</legend>
              <Option
                name="group"
                checked={!isByTag}
                onChange={() => show(month, false)}
              >
                Por día
              </Option>
              <Option
                name="group"
                checked={isByTag}
                onChange={() => show(month, true)}
              >
                Por etiqueta
              </Option>
            </fieldset>
            {isByTag ? (
              <ExpensesByTag
                {...list}
                onEditTag={(tag) => setEditing({ tag })}
              />
            ) : (
              <ExpensesByDay {...list} />
            )}
          </section>
        )}
      </div>
      <AddButton onClick={() => setEditing({ expense: null })}>
        Añadir gasto
      </AddButton>
      {editing && 'expense' in editing && (
        <PrivateExpenseDialog
          expense={editing.expense}
          expenses={all}
          month={month}
          today={today}
          onSaved={(month) => show(month, isByTag)}
          onClose={() => setEditing(null)}
        />
      )}
      {editing && 'tag' in editing && (
        <PrivateTagDialog
          tag={editing.tag}
          expenses={all}
          onClose={() => setEditing(null)}
        />
      )}
    </>
  )
}
