'use client'

import { useEffect, useRef } from 'react'
import type { ImportIssue } from '@/modules/expenses/application/importKeepNote'
import { formatMonth } from '@/ui/format'
import IssueList from './IssueList'

interface ConfirmSaveDialogProps {
  month: string
  alreadyExists: boolean
  leftOut: ImportIssue[]
  isPending: boolean
  onConfirm: () => void
  onCancel: () => void
}

export default function ConfirmSaveDialog({
  month,
  alreadyExists,
  leftOut,
  isPending,
  onConfirm,
  onCancel,
}: ConfirmSaveDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialog}
      onClose={onCancel}
      aria-labelledby="confirm-title"
      className="card text-ink m-auto w-[calc(100%-2rem)] max-w-md p-6 backdrop:bg-black/50"
    >
      <h2 id="confirm-title" className="text-xl font-bold">
        {alreadyExists
          ? `¿Sustituir ${formatMonth(month)}?`
          : '¿Guardar sin estos gastos?'}
      </h2>
      {alreadyExists && (
        <p className="mt-2">
          Ya hay cuentas guardadas de este mes. Se cambiarán por las que ves en
          pantalla.
        </p>
      )}
      {leftOut.length > 0 && (
        <div className="mt-4">
          <p className="mb-2">Esto no se ha sumado y no se guardará:</p>
          <IssueList issues={leftOut} />
        </div>
      )}
      <div className="mt-6 flex justify-end gap-3">
        <button
          onClick={() => dialog.current?.close()}
          className="button-secondary"
        >
          Cancelar
        </button>
        <button
          onClick={onConfirm}
          disabled={isPending}
          className="button-primary"
        >
          {alreadyExists ? 'Sustituir' : 'Guardar igualmente'}
        </button>
      </div>
    </dialog>
  )
}
