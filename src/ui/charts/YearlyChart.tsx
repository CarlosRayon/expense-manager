import type { YearSpending } from '@/modules/expenses/application/spendingReport'
import { formatCents } from '@/ui/format'
import AmountTable from './AmountTable'
import ColumnChart from './ColumnChart'
import Hint from './Hint'

interface YearlyChartProps {
  title: string
  years: YearSpending[]
  isTable: boolean
  onSelect: (year: number) => void
}

export default function YearlyChart({
  title,
  years,
  isTable,
  onSelect,
}: YearlyChartProps) {
  if (isTable) {
    return (
      <AmountTable
        title={title}
        headers={['Año', 'Media al mes', 'Meses']}
        rows={years.map(({ year, average, countedMonths }) => [
          String(year),
          formatCents(average.cents),
          String(countedMonths),
        ])}
      />
    )
  }

  return (
    <>
      <ColumnChart
        title={title}
        columns={years.map(({ year, average, countedMonths }) => {
          const months = countMonths(countedMonths)
          return {
            id: String(year),
            label: { short: String(year), long: String(year) },
            detail: countedMonths < 12 ? months : undefined,
            cents: average.cents,
            look: 'normal',
            description: `${year}: ${formatCents(average.cents)} al mes, de ${months}. Ver mes a mes`,
          }
        })}
        onSelect={(year) => onSelect(Number(year))}
      />
      <div className="border-line mt-4 border-t pt-4">
        <Hint>Toca un año para verlo mes a mes.</Hint>
      </div>
    </>
  )
}

const countMonths = (count: number) =>
  count === 1 ? '1 mes' : `${count} meses`
