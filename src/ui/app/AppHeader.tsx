import SyncStatus from '@/ui/ledger/SyncStatus'
import LogOutButton from './LogOutButton'
import ThemeToggle from './ThemeToggle'

/** Shared by every private page. Links to new sections go in the middle. */
export default function AppHeader() {
  return (
    <header className="border-line bg-surface border-b pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1 px-4 md:px-8">
        <p className="mr-auto text-lg font-bold tracking-tight">Gastos</p>
        <SyncStatus />
        <ThemeToggle />
        <LogOutButton />
      </div>
    </header>
  )
}
