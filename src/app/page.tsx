import { redirect } from 'next/navigation'
import { requireSession } from '@/modules/auth/infrastructure/next/session'
import type { SavedMonth } from '@/modules/expenses/application/ListMonths'
import { suggestMonth } from '@/modules/expenses/application/suggestMonth'
import { Month } from '@/modules/expenses/domain/Month'
import { expensesUseCases } from '@/modules/expenses/infrastructure/container'
import AppHeader from '@/ui/AppHeader'
import MonthView from '@/ui/month/MonthView'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string | string[] }>
}) {
  await requireSession()

  const { mes } = await searchParams
  const savedMonths = await loadSavedMonths()
  const now = new Date()
  const currentMonth = Month.of(now)
  const month = Month.parse(String(mes))

  if (!month || month.isAfter(currentMonth)) {
    const saved = savedMonths?.map(({ month }) => month) ?? []
    redirect(`/?mes=${suggestMonth(now, saved)}`)
  }

  return (
    <>
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-32 md:px-8 md:pt-8">
        {!savedMonths && (
          <p
            role="alert"
            className="bg-warn-surface text-warn mb-6 rounded-xl px-4 py-3"
          >
            No se han podido leer los meses guardados. Puedes hacer las cuentas
            igualmente.
          </p>
        )}
        <MonthView
          month={month.toString()}
          currentMonth={currentMonth.toString()}
          saved={
            savedMonths?.find((saved) => saved.month === month.toString()) ??
            null
          }
          savedMonths={(savedMonths ?? []).map((saved) => ({
            month: saved.month,
            isPending: saved.outstanding !== null,
          }))}
        />
      </main>
    </>
  )
}

/** Null when the database is not available: the calculator still works. */
async function loadSavedMonths(): Promise<SavedMonth[] | null> {
  try {
    return await expensesUseCases().listMonths.execute()
  } catch (error) {
    console.error('Could not read the saved months', error)
    return null
  }
}
