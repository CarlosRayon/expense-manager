'use client'

import { Moon, Sun } from 'lucide-react'
import { toggleTheme } from './theme'

export default function ThemeToggle() {
  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="text-muted hover:bg-field hover:text-ink grid size-11 place-items-center rounded-xl"
    >
      <Moon aria-hidden className="size-5 dark:hidden" />
      <Sun aria-hidden className="hidden size-5 dark:block" />
      <span className="sr-only dark:hidden">Cambiar a modo oscuro</span>
      <span className="sr-only hidden dark:block">Cambiar a modo claro</span>
    </button>
  )
}
