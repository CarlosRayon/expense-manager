'use client'

import { Download, FileSpreadsheet, ImageIcon, Share2, X } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { monthToCsv } from '@/modules/expenses/application/monthCsv'
import type { Expense } from '@/modules/expenses/domain/Expense'
import type { MonthlyAccount } from '@/modules/expenses/domain/MonthlyAccount'
import { formatMonth } from '@/ui/format'
import { drawMonth } from './monthImage'

interface ExportDialogProps {
  account: MonthlyAccount<Expense>
  onClose: () => void
}

export default function ExportDialog({ account, onClose }: ExportDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null)
  const [image, setImage] = useState<File | null>(null)
  const [error, setError] = useState('')

  const name = `gastos-${account.month}`
  const csv = new File([monthToCsv(account)], `${name}.csv`, {
    type: 'text/csv',
  })

  useEffect(() => {
    dialog.current?.showModal()
  }, [])

  // Ready beforehand: phones only let share right after the button is pressed.
  useEffect(() => {
    let isOutdated = false
    drawMonth(account).then(
      (blob) => {
        if (isOutdated) return
        setImage(new File([blob], `${name}.png`, { type: 'image/png' }))
      },
      (error) => {
        console.error('Could not draw the month', error)
        if (!isOutdated) setError('No se ha podido crear la imagen.')
      }
    )
    return () => {
      isOutdated = true
    }
  }, [account, name])

  const handleShare = async (file: File) => {
    setError('')
    try {
      await navigator.share({ files: [file] })
    } catch (error) {
      // Closing the menu of the phone without choosing anything is fine.
      if (error instanceof DOMException && error.name === 'AbortError') return
      console.error('Could not share', error)
      setError('No se ha podido compartir. Prueba a descargarlo.')
    }
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="export-title"
      className="bg-surface text-ink border-line m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl border p-5 backdrop:bg-black/50 sm:p-6"
    >
      <div className="flex items-center justify-between gap-2">
        <h2 id="export-title" className="text-xl font-bold">
          Exportar {formatMonth(account.month.toString())}
        </h2>
        <button
          type="button"
          onClick={() => dialog.current?.close()}
          aria-label="Cerrar"
          className="text-muted hover:bg-field hover:text-ink -mr-2 grid size-11 shrink-0 place-items-center rounded-xl"
        >
          <X aria-hidden className="size-5" />
        </button>
      </div>
      <ul className="divide-line mt-2 divide-y">
        <Format
          icon={ImageIcon}
          title="Imagen PNG"
          description="El resumen y todos los gastos, para enviar o guardar."
          file={image}
          onShare={handleShare}
        />
        <Format
          icon={FileSpreadsheet}
          title="Archivo CSV"
          description="Un gasto por línea, separado por |, para una hoja de cálculo."
          file={csv}
          onShare={handleShare}
        />
      </ul>
      <p role="alert" className="text-bad text-sm empty:hidden">
        {error}
      </p>
    </dialog>
  )
}

function Format({
  icon: Icon,
  title,
  description,
  file,
  onShare,
}: {
  icon: typeof Download
  title: string
  description: string
  /** Null while it is being prepared. */
  file: File | null
  onShare: (file: File) => void
}) {
  const canShare = file !== null && navigator.canShare?.({ files: [file] })

  return (
    <li className="py-4">
      <div className="flex gap-3">
        <Icon aria-hidden className="mt-0.5 size-5 shrink-0" />
        <div>
          <h3 className="font-semibold">{title}</h3>
          <p className="text-muted text-sm">{description}</p>
        </div>
      </div>
      <div className="mt-3 flex gap-2">
        <button
          type="button"
          disabled={!file}
          onClick={() => file && download(file)}
          aria-label={`Descargar ${title}`}
          className="button-secondary flex-1"
        >
          <Download aria-hidden className="size-4" />
          Descargar
        </button>
        {canShare && (
          <button
            type="button"
            onClick={() => onShare(file)}
            aria-label={`Compartir ${title}`}
            className="button-secondary flex-1"
          >
            <Share2 aria-hidden className="size-4" />
            Compartir
          </button>
        )}
      </div>
    </li>
  )
}

function download(file: File) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = file.name
  link.click()
  // Some browsers start reading it a bit later.
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
