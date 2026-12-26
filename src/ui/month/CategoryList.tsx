import {
  Car,
  Droplet,
  Flame,
  Fuel,
  House,
  type LucideIcon,
  MapPin,
  Package,
  PawPrint,
  ShoppingCart,
  Ticket,
  Wifi,
  Zap,
} from 'lucide-react'
import type { SheetIssue } from '@/modules/expenses/application/calculateBalance'
import { CATEGORIES, type CategoryId } from '@/modules/expenses/domain/Category'
import type { ExpenseSheet } from '@/modules/expenses/domain/ExpenseSheet'
import type { MonthlyBalance } from '@/modules/expenses/domain/MonthlyBalance'
import { PEOPLE, type PersonId } from '@/modules/expenses/domain/Person'
import { formatCents } from '@/ui/format'
import AmountField from './AmountField'
import SplitBar from './SplitBar'

interface CategoryListProps {
  sheet: ExpenseSheet
  balance: MonthlyBalance
  issues: SheetIssue[]
  onChange: (person: PersonId, category: CategoryId, text: string) => void
}

const ICONS: Record<CategoryId, LucideIcon> = {
  casa: House,
  luz: Zap,
  gas: Flame,
  agua: Droplet,
  internet: Wifi,
  compras: ShoppingCart,
  ocio: Ticket,
  coche: Car,
  gasolina: Fuel,
  astro: PawPrint,
  santillan: MapPin,
  otros: Package,
}

export default function CategoryList({
  sheet,
  balance,
  issues,
  onChange,
}: CategoryListProps) {
  const totals = balance.categories.map(({ category, paid }) => ({
    category,
    paid,
    cents: paid.carlos.cents + paid.ines.cents,
  }))
  const largest = Math.max(...totals.map(({ cents }) => cents), 1)

  return (
    <section
      aria-labelledby="categories-title"
      className="card px-4 py-2 md:px-6"
    >
      <h2 id="categories-title" className="pt-4 text-xl font-bold">
        Gastos por concepto
      </h2>
      <ul className="divide-line divide-y">
        {totals.map(({ category: id, paid, cents }) => {
          const category = CATEGORIES.find((category) => category.id === id)!
          const Icon = ICONS[id]
          return (
            <li
              key={id}
              className="grid grid-cols-2 gap-x-3 gap-y-4 py-5 md:gap-x-6 lg:grid-cols-[19rem_1fr_1fr]"
            >
              <div className="col-span-2 lg:col-span-1">
                <div className="flex items-center gap-3">
                  <span className="bg-field grid size-10 shrink-0 place-items-center rounded-xl">
                    <Icon aria-hidden className="size-5" />
                  </span>
                  <div className="min-w-0 lg:flex-1">
                    <h3 className="font-semibold">{category.label}</h3>
                    {category.hint && (
                      <p className="text-muted text-sm">{category.hint}</p>
                    )}
                  </div>
                  <p
                    className={`ml-auto font-semibold tabular-nums ${cents === 0 ? 'text-muted' : ''}`}
                  >
                    {formatCents(cents)}
                  </p>
                </div>
                {cents > 0 && (
                  <SplitBar
                    paid={paid}
                    fullWidthCents={largest}
                    className="mt-3 h-2"
                  />
                )}
              </div>
              {PEOPLE.map((person) => (
                <AmountField
                  key={person.id}
                  id={`${person.id}-${id}`}
                  person={person}
                  categoryLabel={category.label}
                  text={sheet[person.id][id] ?? ''}
                  paidCents={paid[person.id].cents}
                  issues={issues.filter(
                    (issue) =>
                      issue.person === person.id && issue.category === id
                  )}
                  onChange={(text) => onChange(person.id, id, text)}
                />
              ))}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
