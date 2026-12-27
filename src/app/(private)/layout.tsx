import type { ReactNode } from 'react'
import AppHeader from '@/ui/app/AppHeader'
import AppUpdater from '@/ui/app/AppUpdater'
import ConflictList from '@/ui/ledger/ConflictList'
import LedgerNotices from '@/ui/ledger/LedgerNotices'
import LedgerProvider from '@/ui/ledger/LedgerProvider'

/**
 * What all the private pages share. They are saved on the device to open
 * without connection (src/app/serwist), so they must not contain any data:
 * LedgerProvider reads it from the device.
 */
export default function PrivateLayout({ children }: { children: ReactNode }) {
  return (
    <LedgerProvider>
      <AppUpdater />
      <AppHeader />
      <main className="mx-auto max-w-6xl px-4 pt-6 pb-44 md:px-8 md:pt-8 md:pb-32">
        <LedgerNotices />
        <ConflictList />
        {children}
      </main>
    </LedgerProvider>
  )
}
