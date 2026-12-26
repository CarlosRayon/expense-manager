import Link from 'next/link'
import { settleMonth } from '@/app/actions'
import type { SavedMonth } from '@/modules/expenses/application/ListMonths'
import { formatCents, formatMonth, nameOf } from '@/ui/format'

interface MonthHistoryProps {
  /** Null when they could not be read. */
  months: SavedMonth[] | null
  openedMonth?: string
}

export default function MonthHistory({
  months,
  openedMonth,
}: MonthHistoryProps) {
  return (
    <section id="history" className="mb-8 rounded-lg bg-white p-6 shadow-lg">
      <div className="mb-4 flex items-baseline justify-between gap-4">
        <h2 className="text-2xl font-semibold text-gray-800">
          Meses guardados
        </h2>
        {openedMonth && (
          <Link href="/" className="text-sm text-blue-700 underline">
            Nuevo mes
          </Link>
        )}
      </div>
      {months === null && (
        <p role="alert" className="text-sm text-red-700">
          No se han podido leer los meses guardados. Puedes calcular igualmente.
        </p>
      )}
      {months?.length === 0 && (
        <p className="text-sm text-gray-600">
          Todavía no hay ninguno. Calcula un mes y pulsa «Guardar mes».
        </p>
      )}
      <ul className="divide-y divide-gray-200">
        {months?.map((month) => (
          <li
            key={month.month}
            className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3"
          >
            <div>
              <Link
                href={`/?mes=${month.month}`}
                aria-current={month.month === openedMonth ? 'page' : undefined}
                className="font-semibold text-blue-700 underline aria-[current]:text-gray-900 aria-[current]:no-underline"
              >
                {formatMonth(month.month)}
              </Link>
              <p className="text-sm text-gray-600">
                Total {formatCents(month.totalCents)}. {describeDebt(month)}
              </p>
            </div>
            <PaymentButton month={month} />
          </li>
        ))}
      </ul>
    </section>
  )
}

function describeDebt({ outstanding, hasPayment }: SavedMonth): string {
  if (!outstanding) return hasPayment ? 'Pagado.' : 'Sin deuda.'
  const { from, to, cents } = outstanding
  const debt = `${nameOf(from)} debe ${formatCents(cents)} a ${nameOf(to)}.`
  return hasPayment ? `Corregido después de pagar: ${debt}` : debt
}

function PaymentButton({ month }: { month: SavedMonth }) {
  if (!month.outstanding && !month.hasPayment) return null
  const isPaid = month.outstanding !== null

  return (
    <form action={settleMonth}>
      <input type="hidden" name="month" value={month.month} />
      <input type="hidden" name="isPaid" value={String(isPaid)} />
      <button className="rounded-md border border-gray-300 px-3 py-1 text-sm text-gray-700 hover:bg-gray-50">
        {isPaid ? 'Marcar como pagado' : 'Deshacer pago'}
      </button>
    </form>
  )
}
