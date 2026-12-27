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
    <section
      aria-labelledby="categories-title"
      className="card px-4 py-2 md:px-6"
    >
      <div className="flex min-h-11 items-center justify-between gap-3 pt-3 pb-1">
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
      <ul className="divide-line divide-y">
        {totals.map(({ category: id, paid, cents }) => {
          const category = CATEGORIES.find((category) => category.id === id)!
          const Icon = CATEGORY_ICONS[id]
          const expenses = account.expenses.filter(
            (expense) => expense.category === id
          )
          const paidBy = (payer: PayerId) => account.expensesOf(payer, id)
          const hasShared = expenses.some(({ payer }) => payer !== 'comun')
          return (
            <li
              key={id}
              className="grid grid-cols-2 gap-x-3 gap-y-3 py-3 md:gap-x-6 lg:grid-cols-[21rem_1fr_1fr]"
            >
              <div className="col-span-2 lg:col-span-1">
                <div className="flex items-center gap-3">
                  <span className="bg-field grid size-10 shrink-0 place-items-center rounded-xl">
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
                    className="border-line hover:bg-field grid size-11 shrink-0 place-items-center rounded-xl border not-[p+&]:ml-auto"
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
              {hasShared &&
                PEOPLE.map((person) => (
                  <PayerExpenses
                    key={person.id}
                    payer={person}
                    totalCents={paid[person.id].cents}
                    expenses={paidBy(person.id)}
                    tags={tags}
                    unsent={unsent}
                    onEdit={onEdit}
                    className="md:col-span-1"
                  />
                ))}
              {paidBy('comun').length > 0 && (
                <PayerExpenses
                  payer={JOINT_ACCOUNT}
                  totalCents={paid.comun.cents}
                  expenses={paidBy('comun')}
                  tags={tags}
                  unsent={unsent}
                  onEdit={onEdit}
                  className="lg:col-start-2"
                />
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
  className,
}: {
  payer: Payer
  totalCents: number
  expenses: Expense[]
  tags: Tag[]
  unsent: Set<string>
  onEdit: (expense: Expense) => void
  className: string
}) {
  // An empty cell keeps each person always on the same side.
  if (expenses.length === 0) return <div className="hidden md:block" />

  return (
    <div className={`col-span-2 min-w-0 ${className}`}>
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
                className="bg-field border-line hover:border-muted flex min-h-10 max-w-full items-center gap-1.5 rounded-xl border px-3"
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
