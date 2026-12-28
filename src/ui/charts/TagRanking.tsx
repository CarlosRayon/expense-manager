import { Tags } from 'lucide-react'
import Link from 'next/link'
import type { TagSpending } from '@/modules/expenses/application/spendingReport'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import type { Month } from '@/modules/expenses/domain/Month'
import { capitalize, formatMonthName, labelOf } from '@/ui/format'
import AmountRow from './AmountRow'

interface TagRankingProps {
  category: CategoryId
  spending: TagSpending[]
  taggedCurrentMonth: Month | null
}

export default function TagRanking({
  category,
  spending,
  taggedCurrentMonth,
}: TagRankingProps) {
  const largest = Math.max(...spending.map(({ average }) => average.cents), 1)

  return (
    <section aria-labelledby="tags-title" className="card p-5 md:p-8">
      <h2 id="tags-title" className="text-xl font-bold">
        Por etiqueta
      </h2>
      {spending.length === 0 && taggedCurrentMonth ? (
        <p className="text-muted mt-2">
          {capitalize(formatMonthName(taggedCurrentMonth.toString()))} ya tiene
          gastos con etiqueta. Se verán aquí cuando termine el mes.
        </p>
      ) : spending.length === 0 ? (
        <>
          <p className="text-muted mt-2">
            Aquí se ve cuánto se va en cada etiqueta. En estos meses ningún
            gasto de {labelOf(category)} tiene una.
          </p>
          <Link href="/ajustes/etiquetas" className="button-secondary mt-4">
            <Tags aria-hidden className="size-4" />
            Etiquetas
          </Link>
        </>
      ) : (
        <>
          <p className="text-muted mt-0.5 text-sm">Media al mes</p>
          <ul className="mt-2">
            {spending.map(({ tag, average }) => (
              <li key={tag?.id ?? ''}>
                <AmountRow
                  name={tag?.name ?? 'Sin etiqueta'}
                  cents={average.cents}
                  fullWidthCents={largest}
                  isMuted={tag === null}
                />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}
