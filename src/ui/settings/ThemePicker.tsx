'use client'

import { Moon, Smartphone, Sun } from 'lucide-react'
import { useSyncExternalStore } from 'react'
import Option from '@/ui/Option'
import { chosenTheme, chooseTheme, subscribeToTheme } from '@/ui/app/theme'

const CHOICES = [
  { choice: null, label: 'Sistema', icon: Smartphone },
  { choice: 'light', label: 'Claro', icon: Sun },
  { choice: 'dark', label: 'Oscuro', icon: Moon },
] as const

export default function ThemePicker() {
  // The server does not know it.
  const chosen = useSyncExternalStore(
    subscribeToTheme,
    chosenTheme,
    () => undefined
  )

  return (
    <fieldset aria-labelledby="theme-title" className="grid grid-cols-3 gap-2">
      {CHOICES.map(({ choice, label, icon: Icon }) => (
        <Option
          key={label}
          name="theme"
          checked={chosen === choice}
          onChange={() => chooseTheme(choice)}
        >
          <Icon aria-hidden className="size-4" />
          {label}
        </Option>
      ))}
    </fieldset>
  )
}
