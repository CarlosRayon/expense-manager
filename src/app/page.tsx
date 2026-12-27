import { requireSession } from '@/modules/auth/infrastructure/next/session'
import AppHeader from '@/ui/app/AppHeader'
import AppUpdater from '@/ui/app/AppUpdater'
import ConflictList from '@/ui/ledger/ConflictList'
import LedgerNotices from '@/ui/ledger/LedgerNotices'
import LedgerProvider from '@/ui/ledger/LedgerProvider'
import MonthView from '@/ui/month/MonthView'

/**
 * This page is saved on the device to open without connection, so it must not
 * contain any data: LedgerProvider reads it from the device.
 */
export default async function HomePage() {
  await requireSession()

  return (
    <LedgerProvider>
      <AppUpdater />
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-32 md:px-8 md:pt-8">
        <LedgerNotices />
        <ConflictList />
        <MonthView />
      </main>
    </LedgerProvider>
  )
}
