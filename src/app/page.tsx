import { logOut } from '@/app/login/actions'
import { requireSession } from '@/modules/auth/infrastructure/next/session'
import type { SavedMonth } from '@/modules/expenses/application/ListMonths'
import { Month } from '@/modules/expenses/domain/Month'
import { expensesUseCases } from '@/modules/expenses/infrastructure/container'
import Header from '@/ui/Header'
import MonthHistory from '@/ui/MonthHistory'
import MonthlyCalculator from '@/ui/MonthlyCalculator'

const SELECTABLE_MONTHS = 24

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ mes?: string | string[] }>
}) {
  await requireSession()

  const { mes } = await searchParams
  const savedMonths = await loadSavedMonths()
  const opened = savedMonths?.find(({ month }) => month === mes)

  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <form action={logOut} className="mb-4 flex justify-end">
        <button className="text-sm text-gray-600 underline hover:text-gray-900">
          Cerrar sesión
        </button>
      </form>
      <Header />
      <MonthHistory months={savedMonths} openedMonth={opened?.month} />
      <MonthlyCalculator
        key={opened?.month ?? 'new'}
        opened={opened}
        months={selectableMonths(opened?.month)}
      />
    </main>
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

/** Newest first. */
function selectableMonths(opened: string | undefined): string[] {
  const months: string[] = []
  let month = Month.of(new Date())
  for (let index = 0; index < SELECTABLE_MONTHS; index++) {
    months.push(month.toString())
    month = month.previous()
  }
  if (opened && !months.includes(opened)) months.push(opened)
  return months
}
