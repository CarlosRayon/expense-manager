'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useLedger } from '@/ui/ledger/LedgerProvider'

export default function LogOutButton() {
  const router = useRouter()
  const { ledger, forget } = useLedger()

  const handleClick = async () => {
    const waiting = ledger?.changes.length ?? 0
    const question =
      waiting > 0
        ? 'Hay cambios sin enviar y se perderán. ¿Cerrar sesión de todas formas?'
        : '¿Cerrar sesión en este dispositivo?'
    if (!confirm(question)) return

    const response = await fetch('/api/session', { method: 'DELETE' }).catch(
      () => null
    )
    if (!response || response.status >= 500) {
      alert('Necesitas conexión para cerrar sesión.')
      return
    }
    await forget()
    router.replace('/login')
  }

  return (
    <button
      onClick={handleClick}
      className="text-muted hover:bg-field hover:text-ink grid size-11 shrink-0 place-items-center rounded-xl"
    >
      <LogOut aria-hidden className="size-5" />
      <span className="sr-only">Cerrar sesión</span>
    </button>
  )
}
