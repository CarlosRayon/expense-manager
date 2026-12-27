'use client'

import type { ReactNode } from 'react'
import { countWaiting } from '@/modules/expenses/domain/DeviceLedger'
import { useLedger } from './LedgerProvider'

/** Problems that need the user to do something. */
export default function LedgerNotices() {
  const { ledger, sync, isBroken } = useLedger()
  const isSending = ledger !== null && countWaiting(ledger) > 0

  if (isBroken) {
    return (
      <Notice>
        Este navegador no permite guardar datos, así que la app no puede
        funcionar. Prueba fuera del modo privado.
      </Notice>
    )
  }
  if (sync === 'logged-out') {
    return (
      <Notice>
        Tu sesión ha caducado.{' '}
        {isSending && 'Tus cambios siguen en este dispositivo. '}
        <a href="/login" className="font-semibold underline">
          Vuelve a entrar
        </a>{' '}
        para ponerte al día.
      </Notice>
    )
  }
  if (sync === 'failed') {
    return (
      <Notice>
        El servidor no responde bien. Puedes seguir apuntando: se guarda en este
        dispositivo y se enviará más tarde.
      </Notice>
    )
  }
  if (sync === 'offline' && ledger && !ledger.syncedAt) {
    return (
      <Notice>
        Todavía no se han podido descargar los gastos. Lo que apuntes ahora se
        enviará cuando haya conexión.
      </Notice>
    )
  }
  return null
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p
      role="alert"
      className="bg-warn-surface text-warn mb-6 rounded-xl px-4 py-3"
    >
      {children}
    </p>
  )
}
