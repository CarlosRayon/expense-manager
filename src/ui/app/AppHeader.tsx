import SyncStatus from '@/ui/ledger/SyncStatus'
import MainMenu from './MainMenu'

/** Shared by every private page. */
export default function AppHeader() {
  return (
    <header className="border-line bg-surface border-b pt-[env(safe-area-inset-top)]">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 md:px-8">
        <p className="text-lg font-bold tracking-tight">Gastos</p>
        <MainMenu />
        <div className="ml-auto min-w-0">
          <SyncStatus />
        </div>
      </div>
    </header>
  )
}
