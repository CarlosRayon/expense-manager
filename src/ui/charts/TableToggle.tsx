import { ChartColumn, Table2 } from 'lucide-react'

interface TableToggleProps {
  isTable: boolean
  onChange: (isTable: boolean) => void
}

/** The same amounts, to read them one by one. */
export default function TableToggle({ isTable, onChange }: TableToggleProps) {
  const Icon = isTable ? ChartColumn : Table2
  return (
    <button onClick={() => onChange(!isTable)} className="button-quiet -mr-2">
      <Icon aria-hidden className="size-4" />
      {isTable ? 'Ver gráfico' : 'Ver tabla'}
    </button>
  )
}
