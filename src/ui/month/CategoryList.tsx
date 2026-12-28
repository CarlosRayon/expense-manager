import { Clock, Download, Plus, Repeat, Tag as TagIcon } from 'lucide-react'
import { CATEGORIES, type CategoryId } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import type { MonthlyAccount } from '@/modules/expenses/domain/MonthlyAccount'
import {
  JOINT_ACCOUNT,
  type Payer,
  type PayerId,
} from '@/modules/expenses/domain/Payer'
import { PEOPLE } from '@/modules/expenses/domain/Person'
import { type Tag, tagOf } from '@/modules/expenses/domain/Tag'
import { CATEGORY_ICONS } from '@/ui/categoryIcons'
import { describeExpense, formatCents } from '@/ui/format'
import SplitBar, { PAYER_FILL } from '@/ui/SplitBar'

interface CategoryListProps {
  account: MonthlyAccount<Expense>
  tags: Tag[]
  /** Expenses that are only on this device yet. */
  unsent: Set<string>
  onAdd: (category: CategoryId) => void
  onEdit: (expense: Expense) => void
  onExport: () => void
}

const PAYER_PANEL: Record<PayerId, string> = {
  carlos: 'bg-carlos-soft',
  ines: 'bg-ines-soft',
  // It is of both, so it takes the place of both.
  comun: 'bg-comun-soft md:col-span-2',
}

const PAYER_EDGE: Record<PayerId, string> = {
  carlos: 'border-carlos-edge',
  ines: 'border-ines-edge',
  comun: 'border-comun-edge',
}

export default function CategoryList({
  account,
  tags,
  unsent,
  onAdd,
  onEdit,
  onExport,
}: CategoryListProps) {
  const totals = account.balance().categories.map(({ category, paid }) => ({
    category,
    paid,
    cents: paid.carlos.cents + paid.ines.cents + paid.comun.cents,
  }))
  const largest = Math.max(...totals.map(({ cents }) => cents), 1)

  return (
    <section aria-labelledby="categories-title">
      <div className="mb-3 flex min-h-11 items-center justify-between gap-3">
        <h2 id="categories-title" className="text-xl font-bold">
          Gastos por concepto
        </h2>
        {account.expenses.length > 0 && (
          <button onClick={onExport} className="button-secondary">
            <Download aria-hidden className="size-4" />
            Exportar
          </button>
        )}
      </div>
      <ul className="space-y-3">
        {totals.map(({ category: id, paid, cents }) => {
          const category = CATEGORIES.find((category) => category.id === id)!
          const Icon = CATEGORY_ICONS[id]
          const expenses = account.expenses.filter(
            (expense) => expense.category === id
          )
          const hasShared = expenses.some(({ payer }) => payer !== 'comun')
          const hasJoint = expenses.some(({ payer }) => payer === 'comun')
          const payers = [
            ...(hasShared ? PEOPLE : []),
            ...(hasJoint ? [JOINT_ACCOUNT] : []),
          ]
          return (
            <li
              key={id}
              className="card overflow-hidden lg:grid lg:grid-cols-[23rem_1fr]"
            >
              <div className="bg-heading lg:border-line px-4 py-3 lg:border-r">
                <div className="flex items-center gap-3">
                  <span className="bg-surface grid size-10 shrink-0 place-items-center rounded-xl">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-semibold">{category.label}</h3>
                    {category.hint && (
                      <p className="text-muted text-sm">{category.hint}</p>
                    )}
                  </div>
                  {expenses.length > 0 && (
                    <p className="ml-auto font-semibold tabular-nums">
                      {formatCents(cents)}
                    </p>
                  )}
                  <button
                    onClick={() => onAdd(id)}
                    aria-label={`Añadir gasto de ${category.label}`}
                    className="border-line bg-surface hover:bg-field grid size-11 shrink-0 place-items-center rounded-xl border not-[p+&]:ml-auto"
                  >
                    <Plus aria-hidden className="size-5" />
                  </button>
                </div>
                {cents > 0 && (
                  <SplitBar
                    paid={paid}
                    fullWidthCents={largest}
                    className="mt-3 h-2"
                  />
                )}
              </div>
              {expenses.length > 0 && (
                <div className="grid gap-2.5 p-2.5 md:grid-cols-2 lg:gap-3 lg:p-3">
                  {payers.map((payer) => (
                    <PayerExpenses
                      key={payer.id}
                      payer={payer}
                      totalCents={paid[payer.id].cents}
                      expenses={account.expensesOf(payer.id, id)}
                      tags={tags}
                      unsent={unsent}
                      onEdit={onEdit}
                    />
                  ))}
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}

function PayerExpenses({
  payer,
  totalCents,
  expenses,
  tags,
  unsent,
  onEdit,
}: {
  payer: Payer
  totalCents: number
  expenses: Expense[]
  tags: Tag[]
  unsent: Set<string>
  onEdit: (expense: Expense) => void
}) {
  // An empty cell keeps each person always on the same side.
  if (expenses.length === 0) return <div className="hidden md:block" />

  return (
    <div
      className={`min-w-0 rounded-xl px-3 pt-2.5 pb-3 ${PAYER_PANEL[payer.id]}`}
    >
      <p className="mb-2 flex flex-wrap items-center gap-x-2 text-sm">
        <span
          aria-hidden
          className={`size-2.5 rounded-full ${PAYER_FILL[payer.id]}`}
        />
        {payer.name}
        <span className="font-medium tabular-nums">
          {formatCents(totalCents)}
        </span>
      </p>
      <ul className="flex flex-wrap gap-2">
        {expenses.map((expense) => {
          const isUnsent = unsent.has(expense.id)
          const tag = tagOf(expense, tags)
          return (
            <li key={expense.id} className="max-w-full">
              <button
                onClick={() => onEdit(expense)}
                aria-label={`${describeExpense(expense, tags)}${isUnsent ? ', sin enviar' : ''}. Cambiar`}
                className={`bg-surface hover:border-muted flex min-h-10 max-w-full items-center gap-1.5 rounded-xl border px-3 ${PAYER_EDGE[payer.id]}`}
              >
                {isUnsent && (
                  <Clock aria-hidden className="text-muted size-3.5 shrink-0" />
                )}
                {expense.isRecurring && (
                  <Repeat
                    aria-hidden
                    className="text-muted size-3.5 shrink-0"
                  />
                )}
                <span className="shrink-0">
                  {formatCents(expense.amount.cents)}
                </span>
                {tag && (
                  <span className="flex min-w-0 items-center gap-1 text-sm font-medium">
                    <TagIcon
                      aria-hidden
                      className="text-muted size-3.5 shrink-0"
                    />
                    <span className="truncate">{tag.name}</span>
                  </span>
                )}
                {expense.comment && (
                  <span className="text-muted truncate text-sm">
                    {expense.comment}
                  </span>
                )}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
