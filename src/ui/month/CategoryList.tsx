import {
  ArrowUpDown,
  ChevronsDownUp,
  ChevronsUpDown,
  Download,
} from 'lucide-react'
import { CATEGORIES, type CategoryId } from '@/modules/expenses/domain/Category'
import type { Expense } from '@/modules/expenses/domain/Expense'
import type { MonthlyAccount } from '@/modules/expenses/domain/MonthlyAccount'
import type { Tag } from '@/modules/expenses/domain/Tag'
import { arrangeCategories, useCategoryLayout } from '@/ui/categoryLayout'
import CategoryCard from './CategoryCard'

interface CategoryListProps {
  account: MonthlyAccount<Expense>
  tags: Tag[]
  /** Expenses that are only on this device yet. */
  unsent: Set<string>
  onAdd: (category: CategoryId) => void
  onEdit: (expense: Expense) => void
  onSort: () => void
  onExport: () => void
}

export default function CategoryList({
  account,
  tags,
  unsent,
  onAdd,
  onEdit,
  onSort,
  onExport,
}: CategoryListProps) {
  const { order, collapsed } = useCategoryLayout()
  const totals = account.balance().categories
  const largest = Math.max(
    ...totals.map(
      ({ paid }) => paid.carlos.cents + paid.ines.cents + paid.comun.cents
    ),
    1
  )
  const used = order.filter((id) =>
    account.expenses.some(({ category }) => category === id)
  )
  const isAllCollapsed = used.every((id) => collapsed.includes(id))

  return (
    <section aria-labelledby="categories-title">
      <div className="mb-3 flex flex-wrap items-center gap-x-3">
        <h2
          id="categories-title"
          className="min-w-0 flex-1 text-xl font-bold md:flex-none"
        >
          Gastos por concepto
        </h2>
        {/* On phones they go below, where there is room for their names. */}
        <div className="order-last -mx-2 flex w-full gap-x-2 pt-1 md:order-none md:ml-auto md:w-auto md:pt-0">
          {used.length > 0 && (
            <button
              onClick={() =>
                isAllCollapsed
                  ? arrangeCategories().expand()
                  : arrangeCategories().collapse()
              }
              className="button-quiet"
            >
              {isAllCollapsed ? (
                <ChevronsUpDown aria-hidden className="size-4" />
              ) : (
                <ChevronsDownUp aria-hidden className="size-4" />
              )}
              {isAllCollapsed ? 'Desplegar todo' : 'Plegar todo'}
            </button>
          )}
          <button onClick={onSort} className="button-quiet">
            <ArrowUpDown aria-hidden className="size-4" />
            Ordenar
          </button>
        </div>
        {used.length > 0 && (
          <button onClick={onExport} className="button-secondary">
            <Download aria-hidden className="size-4" />
            Exportar
          </button>
        )}
      </div>
      <ul className="space-y-3">
        {order.map((id) => {
          const isCollapsed = collapsed.includes(id)
          return (
            <CategoryCard
              key={id}
              category={CATEGORIES.find((category) => category.id === id)!}
              expenses={account.expenses.filter(
                ({ category }) => category === id
              )}
              paid={totals.find(({ category }) => category === id)!.paid}
              fullWidthCents={largest}
              tags={tags}
              unsent={unsent}
              isCollapsed={isCollapsed}
              onToggle={() =>
                isCollapsed
                  ? arrangeCategories().expand([id])
                  : arrangeCategories().collapse([id])
              }
              onAdd={() => onAdd(id)}
              onEdit={onEdit}
            />
          )
        })}
      </ul>
    </section>
  )
}
