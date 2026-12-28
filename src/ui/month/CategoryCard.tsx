import { ChevronDown, Clock, Plus, Repeat, Tag as TagIcon } from 'lucide-react'
import type { Category } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import type { Paid } from '@/modules/expenses/domain/MonthlyBalance'
import {
  JOINT_ACCOUNT,
  type Payer,
  type PayerId,
  PAYERS,
} from '@/modules/expenses/domain/Payer'
import { PEOPLE } from '@/modules/expenses/domain/Person'
import { type Tag, tagOf } from '@/modules/expenses/domain/Tag'
import { CATEGORY_ICONS } from '@/ui/categoryIcons'
import { countExpenses, describeExpense, formatCents } from '@/ui/format'
import SplitBar, { PAYER_FILL } from '@/ui/SplitBar'

interface CategoryCardProps {
  category: Category
  /** Only the ones of the category. */
  expenses: Expense[]
  paid: Paid
  /** What a full bar means, the same in all the cards. */
  fullWidthCents: number
  tags: Tag[]
  /** Expenses that are only on this device yet. */
  unsent: Set<string>
  /** Only the total is shown. */
  isCollapsed: boolean
  onToggle: () => void
  onAdd: () => void
  onEdit: (expense: Expense) => void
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

export default function CategoryCard({
  category: { id, label, hint },
  expenses,
  paid,
  fullWidthCents,
  tags,
  unsent,
  isCollapsed,
  onToggle,
  onAdd,
  onEdit,
}: CategoryCardProps) {
  const Icon = CATEGORY_ICONS[id]
  const cents = paid.carlos.cents + paid.ines.cents + paid.comun.cents
  const paidBy = (payer: PayerId) =>
    expenses.filter((expense) => expense.payer === payer)
  const hasExpenses = expenses.length > 0
  const hasJoint = paidBy('comun').length > 0
  const hasShared = expenses.some(({ payer }) => payer !== 'comun')
  const payers = [
    ...(hasShared ? PEOPLE : []),
    ...(hasJoint ? [JOINT_ACCOUNT] : []),
  ]
  const detail =
    hasExpenses && isCollapsed ? countExpenses(expenses.length) : hint

  return (
    <li className="card overflow-hidden lg:grid lg:grid-cols-[23rem_1fr]">
      <div className="bg-heading lg:border-line group relative px-4 py-3 lg:border-r">
        <div className="flex items-center gap-3">
          <span className="bg-surface grid size-10 shrink-0 place-items-center rounded-xl">
            <Icon aria-hidden className="size-5" />
          </span>
          <div className="min-w-0">
            <h3 className="font-semibold">
              {hasExpenses ? (
                <button
                  onClick={onToggle}
                  aria-expanded={!isCollapsed}
                  // The whole heading can be pressed.
                  className="focus-visible:after:outline-ink flex items-center gap-1 text-left after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:rounded-2xl focus-visible:after:outline-2 focus-visible:after:-outline-offset-3"
                >
                  {label}
                  <ChevronDown
                    aria-hidden
                    className={`text-muted group-hover:text-ink size-4 shrink-0 transition-transform motion-reduce:transition-none ${isCollapsed ? '-rotate-90' : ''}`}
                  />
                </button>
              ) : (
                label
              )}
            </h3>
            {detail && <p className="text-muted text-sm">{detail}</p>}
          </div>
          {hasExpenses && (
            <p className="ml-auto font-semibold tabular-nums">
              {formatCents(cents)}
            </p>
          )}
          <button
            onClick={onAdd}
            aria-label={`Añadir gasto de ${label}`}
            className="border-line bg-surface hover:bg-field relative grid size-11 shrink-0 place-items-center rounded-xl border not-[p+&]:ml-auto"
          >
            <Plus aria-hidden className="size-5" />
          </button>
        </div>
        {cents > 0 && (
          <SplitBar
            paid={paid}
            fullWidthCents={fullWidthCents}
            className="mt-3 h-2"
          />
        )}
      </div>
      {hasExpenses && isCollapsed && (
        <div className="hidden flex-wrap items-center gap-x-6 gap-y-1 px-6 py-3 lg:flex">
          {PAYERS.filter(({ id }) => paidBy(id).length > 0).map((payer) => (
            <PayerTotal
              key={payer.id}
              payer={payer}
              cents={paid[payer.id].cents}
            />
          ))}
        </div>
      )}
      {hasExpenses && !isCollapsed && (
        <div className="grid gap-2.5 p-2.5 md:grid-cols-2 lg:gap-3 lg:p-3">
          {payers.map((payer) => (
            <PayerExpenses
              key={payer.id}
              payer={payer}
              totalCents={paid[payer.id].cents}
              expenses={paidBy(payer.id)}
              tags={tags}
              unsent={unsent}
              onEdit={onEdit}
            />
          ))}
        </div>
      )}
    </li>
  )
}

function PayerTotal({ payer, cents }: { payer: Payer; cents: number }) {
  return (
    <p className="flex flex-wrap items-center gap-x-2 text-sm">
      <span
        aria-hidden
        className={`size-2.5 rounded-full ${PAYER_FILL[payer.id]}`}
      />
      {payer.name}
      <span className="font-medium tabular-nums">{formatCents(cents)}</span>
    </p>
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
      <PayerTotal payer={payer} cents={totalCents} />
      <ul className="mt-2 flex flex-wrap gap-2">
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
