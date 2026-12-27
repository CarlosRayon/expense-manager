import { ChartColumn, Table2 } from 'lucide-react'

interface TableToggleProps {
  isTable: boolean
  onChange: (isTable: boolean) => void
}

/** The same amounts, to read them one by one. */
export default function TableToggle({ isTable, onChange }: TableToggleProps) {
  const Icon = isTable ? ChartColumn : Table2
  return (
    <button
      onClick={() => onChange(!isTable)}
      className="text-muted hover:text-ink hover:bg-field -mr-2 flex min-h-11 shrink-0 items-center gap-1.5 rounded-xl px-2 text-sm font-medium"
    >
      <Icon aria-hidden className="size-4" />
      {isTable ? 'Ver gráfico' : 'Ver tabla'}
    </button>
  )
}
