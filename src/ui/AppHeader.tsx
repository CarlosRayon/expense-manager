import { LogOut } from 'lucide-react'
import { logOut } from '@/app/login/actions'
import ThemeToggle from '@/ui/ThemeToggle'

/** Shared by every private page. Links to new sections go in the middle. */
export default function AppHeader() {
  return (
    <header className="border-line bg-surface border-b">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 md:px-8">
        <p className="text-lg font-bold tracking-tight">
          Calculadora de gastos
        </p>
        <div className="flex items-center">
          <ThemeToggle />
          <form action={logOut}>
            <button className="text-muted hover:bg-field hover:text-ink grid size-11 place-items-center rounded-xl">
              <LogOut aria-hidden className="size-5" />
              <span className="sr-only">Cerrar sesión</span>
            </button>
          </form>
        </div>
      </div>
    </header>
  )
}
