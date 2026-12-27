'use client'

import type { QueuedChange } from '@/modules/expenses/domain/DeviceLedger'
import type { Expense } from '@/modules/expenses/domain/Expense'
import { describeExpense } from '@/ui/format'
import { useLedger } from './LedgerProvider'

/** Expenses changed on two devices at once. Nothing is lost: the user picks. */
export default function ConflictList() {
  const { ledger } = useLedger()
  const conflicts = ledger?.changes.filter(({ conflict }) => conflict) ?? []
  if (conflicts.length === 0) return null

  return (
    <section
      role="alert"
      aria-labelledby="conflicts-title"
      className="bg-warn-surface text-warn mb-6 rounded-2xl p-5"
    >
      <h2 id="conflicts-title" className="font-bold">
        Habéis cambiado lo mismo a la vez
      </h2>
      <ul className="mt-3 space-y-5">
        {conflicts.map((change) => (
          <Conflict key={change.expense.id} change={change} />
        ))}
      </ul>
    </section>
  )
}

function Conflict({ change }: { change: QueuedChange }) {
  const { resolve } = useLedger()
  const { expense, conflict } = change
  if (!conflict) return null

  return (
    <li>
      <dl className="space-y-1">
        <Version
          label="En este dispositivo"
          expense={expense}
          isDeleted={change.isDeleted}
        />
        <Version
          label="En el otro"
          expense={conflict.expense}
          isDeleted={conflict.isDeleted}
        />
      </dl>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          onClick={() => resolve(expense.id, 'theirs')}
          className="button-secondary"
        >
          Dejar lo del otro
        </button>
        <button
          onClick={() => resolve(expense.id, 'mine')}
          className="button-secondary"
        >
          Dejar lo de este
        </button>
      </div>
    </li>
  )
}

function Version({
  label,
  expense,
  isDeleted,
}: {
  label: string
  expense: Expense
  isDeleted: boolean
}) {
  const { tags } = useLedger()
  return (
    <div>
      <dt className="inline">{label}: </dt>
      <dd className="inline font-semibold">
        {isDeleted ? 'borrado' : describeExpense(expense, tags)}
      </dd>
    </div>
  )
}
