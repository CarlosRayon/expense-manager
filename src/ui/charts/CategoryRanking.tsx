import { useState } from 'react'
import type { CategorySpending } from '@/modules/expenses/application/spendingReport'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import type { Money } from '@/modules/expenses/domain/Money'
import type { Period } from '@/modules/expenses/domain/Period'
import { CATEGORY_ICONS } from '@/ui/categoryIcons'
import { formatWholeEuros, labelOf } from '@/ui/format'
import AmountRow from './AmountRow'

interface CategoryRankingProps {
  period: Period
  spending: CategorySpending[]
  onSelect: (category: CategoryId) => void
}

const FIRST_ONES = 6

export default function CategoryRanking({
  period,
  spending,
  onSelect,
}: CategoryRankingProps) {
  const [isWhole, setIsWhole] = useState(false)
  const canCompare = spending.some(({ change }) => change)
  const visible = isWhole ? spending : spending.slice(0, FIRST_ONES)

  return (
    <section aria-labelledby="ranking-title" className="card p-5 md:p-8">
      <h2 id="ranking-title" className="text-xl font-bold">
        En qué se va
      </h2>
      <p className="text-muted mt-0.5 text-sm">
        Media al mes
        {canCompare &&
          `, y el cambio frente a ${period === 'latest' ? 'los 12 meses anteriores' : Number(period) - 1}`}
      </p>
      <ul className="divide-line mt-2 divide-y">
        {visible.map(({ category, average, change }) => (
          <li key={category}>
            <AmountRow
              icon={CATEGORY_ICONS[category]}
              name={labelOf(category)}
              note={canCompare ? describeChange(change) : null}
              cents={average.cents}
              fullWidthCents={spending[0].average.cents}
              onClick={() => onSelect(category)}
            />
          </li>
        ))}
      </ul>
      {spending.length > FIRST_ONES && (
        <button
          onClick={() => setIsWhole(!isWhole)}
          className="button-secondary mt-3 w-full"
        >
          {isWhole ? 'Ver menos' : `Ver los ${spending.length} conceptos`}
        </button>
      )}
    </section>
  )
}

function describeChange(change: Money | null): string {
  if (!change) return 'Antes casi no se apuntaba'
  if (Math.abs(change.cents) < 50) return 'Igual que antes'
  const amount = formatWholeEuros(Math.abs(change.cents))
  return `${amount} ${change.cents > 0 ? 'más' : 'menos'}`
}
