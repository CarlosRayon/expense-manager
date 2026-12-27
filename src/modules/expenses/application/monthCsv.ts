import { CATEGORIES } from '../domain/Category'
import type { Expense } from '../domain/Expense'
import type { MonthlyAccount } from '../domain/MonthlyAccount'
import { PAYERS } from '../domain/Payer'
import { type Tag, tagOf } from '../domain/Tag'

const SEPARATOR = '|'
const LINE_END = '\r\n'
/** Without it Excel shows the accents wrong. */
const UTF8_MARK = '\uFEFF'

const HEADERS = [
  'Mes',
  'Día',
  'Concepto',
  'Etiqueta',
  'Pagado por',
  'Importe',
  'Comentario',
  'Fijo cada mes',
]

/** One line per expense, in the same order as on screen. */
export function monthToCsv(
  account: MonthlyAccount<Expense>,
  tags: readonly Tag[]
): string {
  const rows = CATEGORIES.flatMap((category) =>
    PAYERS.flatMap((payer) =>
      account
        .expensesOf(payer.id, category.id)
        .map(({ month, day, amount, comment, isRecurring, tagId }) => [
          month.toString(),
          // Those that come from a note have none.
          day?.toString() ?? '',
          category.label,
          tagOf({ tagId }, tags)?.name ?? '',
          payer.name,
          amount.toEuros().toFixed(2).replace('.', ','),
          comment ?? '',
          isRecurring ? 'Sí' : 'No',
        ])
    )
  )
  const lines = [HEADERS, ...rows].map((row) => row.map(escape).join(SEPARATOR))
  return UTF8_MARK + lines.join(LINE_END) + LINE_END
}

/** A comment can have anything inside, the separator too. */
const escape = (value: string) =>
  /["|\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
