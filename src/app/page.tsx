import { requireSession } from '@/modules/auth/infrastructure/next/session'
import { logOut } from '@/app/login/actions'
import Header from '@/ui/Header'
import MonthlyCalculator from '@/ui/MonthlyCalculator'

export default async function HomePage() {
  await requireSession()

  return (
    <main className="mx-auto max-w-6xl p-4 md:p-8">
      <form action={logOut} className="mb-4 flex justify-end">
        <button className="text-sm text-gray-600 underline hover:text-gray-900">
          Cerrar sesión
        </button>
      </form>
      <Header />
      <MonthlyCalculator />
    </main>
  )
}
