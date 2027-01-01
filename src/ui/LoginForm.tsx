'use client'

import { Eye, EyeOff } from 'lucide-react'
import { useActionState, useState } from 'react'
import { logIn, type LogInState } from '@/app/login/actions'
import { deviceNotebook } from '@/modules/notebook/infrastructure/device/container'

export default function LoginForm() {
  const [state, action, isPending] = useActionState(closeAndLogIn, {})
  const [isVisible, setIsVisible] = useState(false)
  const Icon = isVisible ? EyeOff : Eye

  return (
    <form action={action} className="card p-6">
      <label htmlFor="email" className="mb-2 block font-medium">
        Email
      </label>
      <input
        type="email"
        id="email"
        name="email"
        // What password managers look for to fill in both.
        autoComplete="username"
        autoCapitalize="none"
        spellCheck={false}
        required
        autoFocus
        defaultValue={state.email}
        aria-describedby="login-error"
        className="border-line bg-field mb-4 h-12 w-full rounded-xl border px-4 text-base"
      />
      <label htmlFor="password" className="mb-2 block font-medium">
        Contraseña
      </label>
      <div className="relative">
        <input
          type={isVisible ? 'text' : 'password'}
          id="password"
          name="password"
          autoComplete="current-password"
          autoCapitalize="none"
          spellCheck={false}
          required
          aria-describedby="login-error"
          className="border-line bg-field h-12 w-full rounded-xl border pr-12 pl-4 text-base"
        />
        <button
          type="button"
          onClick={() => setIsVisible(!isVisible)}
          aria-label={isVisible ? 'Ocultar contraseña' : 'Mostrar contraseña'}
          aria-controls="password"
          className="text-muted hover:text-ink absolute inset-y-0 right-0 grid w-12 place-items-center rounded-xl"
        >
          <Icon aria-hidden className="size-5" />
        </button>
      </div>
      <p id="login-error" role="alert" className="text-bad mt-2 text-sm">
        {state.error}
      </p>
      <button disabled={isPending} className="button-primary mt-4 w-full">
        {isPending ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  )
}

/**
 * Someone else may be logging in: the private expenses of the last person stay
 * closed until the server says who it is now.
 */
async function closeAndLogIn(state: LogInState, formData: FormData) {
  try {
    await deviceNotebook().write.close()
  } catch (error) {
    // Without storage there is nothing to close.
    console.error('Could not close the private expenses', error)
  }
  return logIn(state, formData)
}
