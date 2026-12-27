'use client'

import {
  ChevronRight,
  type LucideIcon,
  SunMoon,
  Tags,
  User,
} from 'lucide-react'
import Link from 'next/link'
import type { ReactNode } from 'react'
import { useLedger } from '@/ui/ledger/LedgerProvider'
import LogOutButton from './LogOutButton'
import ThemePicker from './ThemePicker'

export default function SettingsMenu() {
  const { tags } = useLedger()
  const offered = tags.filter(({ isDeleted }) => !isDeleted).length

  return (
    <div className="max-w-2xl">
      <h1 className="mb-4 text-2xl font-bold">Ajustes</h1>
      <div className="space-y-6">
        <Link
          href="/ajustes/etiquetas"
          prefetch
          className="card hover:bg-field block px-4 md:px-6"
        >
          <Row
            icon={Tags}
            title="Etiquetas"
            description={
              offered === 0
                ? 'Para agrupar los gastos de cada concepto'
                : offered === 1
                  ? '1 etiqueta'
                  : `${offered} etiquetas`
            }
          >
            <ChevronRight aria-hidden className="text-muted size-5" />
          </Row>
        </Link>
        <section className="card px-4 pb-4 md:px-6">
          <Row icon={SunMoon} title={<h2 id="theme-title">Apariencia</h2>} />
          <ThemePicker />
        </section>
        <section className="card px-4 md:px-6">
          <Row
            icon={User}
            title={<h2>Sesión</h2>}
            description="Abierta en este dispositivo"
          >
            <LogOutButton />
          </Row>
        </section>
      </div>
    </div>
  )
}

function Row({
  icon: Icon,
  title,
  description,
  children,
}: {
  icon: LucideIcon
  title: ReactNode
  description?: string
  children?: ReactNode
}) {
  return (
    <div className="flex min-h-16 items-center gap-3 py-3">
      <span className="bg-field grid size-10 shrink-0 place-items-center rounded-xl">
        <Icon aria-hidden className="size-5" />
      </span>
      <div className="mr-auto min-w-0">
        <div className="font-semibold">{title}</div>
        {description && <p className="text-muted text-sm">{description}</p>}
      </div>
      {children}
    </div>
  )
}
