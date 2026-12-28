'use client'

import { useSearchParams } from 'next/navigation'
import { useMemo } from 'react'
import {
  reportSpending,
  type SpendingQuery,
} from '@/modules/expenses/application/spendingReport'
import type { CategoryId } from '@/modules/expenses/domain/Category'
import { accountsByMonth } from '@/modules/expenses/domain/accountsByMonth'
import { Month } from '@/modules/expenses/domain/Month'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import Loading from '@/ui/ledger/Loading'
import AverageCard from './AverageCard'
import CategoryRanking from './CategoryRanking'
import ChartFilters from './ChartFilters'
import { queryHref, readQuery } from './chartsQuery'
import PayersCard from './PayersCard'
import TagRanking from './TagRanking'
import YearsByCategory from './YearsByCategory'

export default function ChartsView() {
  const { ledger, expenses, tags, isLoading } = useLedger()
  const { period, category } = readQuery(useSearchParams())
  // As text: it only changes with the calendar, not every time it is painted.
  const today = Month.of(new Date()).toString()

  const accounts = useMemo(
    () => accountsByMonth(expenses, ledger?.payments ?? []),
    [expenses, ledger?.payments]
  )
  const report = useMemo(
    () =>
      reportSpending(accounts, tags, { period, category }, Month.parse(today)!),
    [accounts, tags, period, category, today]
  )

  if (isLoading) return <Loading />

  const query = { period, category }
  const currentMonth = Month.parse(today)!
  const firstYear = Math.min(
    currentMonth.year,
    ...accounts.map(({ month }) => month.year)
  )
  const show = (changes: Partial<SpendingQuery>) => {
    window.history.pushState(null, '', queryHref({ ...query, ...changes }))
  }
  const openCategory = (category: CategoryId) => {
    show({ category })
    window.scrollTo(0, 0)
  }

  return (
    <>
      <h1 className="sr-only">Gráficos</h1>
      <ChartFilters
        query={query}
        years={{ first: firstYear, last: currentMonth.year }}
        onChange={show}
      />
      <div className="space-y-6">
        <AverageCard
          report={report}
          query={query}
          currentMonth={currentMonth}
          onSelectYear={(period) => show({ period })}
        />
        {report.countedMonths > 0 && (
          <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
            {category ? (
              <TagRanking
                category={category}
                spending={report.tags}
                taggedCurrentMonth={report.taggedCurrentMonth}
              />
            ) : period === 'all' ? (
              <YearsByCategory report={report} onSelect={openCategory} />
            ) : (
              <CategoryRanking
                period={period}
                spending={report.categories}
                onSelect={openCategory}
              />
            )}
            <PayersCard report={report} isEverything={category === null} />
          </div>
        )}
      </div>
    </>
  )
}
