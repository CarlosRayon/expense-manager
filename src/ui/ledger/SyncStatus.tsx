'use client'

import { CloudCheck, CloudOff, CloudUpload } from 'lucide-react'
import { changesToSend } from '@/modules/expenses/domain/DeviceLedger'
import { useLedger } from './LedgerProvider'

/** Says whether everything is safe on the server or still only here. */
export default function SyncStatus() {
  const { ledger, notebook, sync } = useLedger()
  if (!ledger) return null

  // Without the conflicts, which wait for a decision.
  const waiting =
    changesToSend(ledger).length +
    ledger.tagChanges.length +
    ledger.reminderChanges.length +
    (notebook?.changes.length ?? 0)
  const unsent = waiting > 0 ? ` · ${waiting} sin enviar` : ''
  const [Icon, text] =
    sync === 'offline'
      ? [CloudOff, `Sin conexión${unsent}`]
      : sync === 'logged-out'
        ? [CloudOff, `Sesión caducada${unsent}`]
        : sync === 'failed'
          ? [CloudOff, `Sin sincronizar${unsent}`]
          : waiting > 0
            ? [CloudUpload, 'Enviando…']
            : [CloudCheck, 'Al día']

  return (
    <p
      role="status"
      className="text-muted flex min-w-0 items-center gap-1.5 text-sm"
    >
      <Icon aria-hidden className="size-4 shrink-0" />
      {text}
    </p>
  )
}
