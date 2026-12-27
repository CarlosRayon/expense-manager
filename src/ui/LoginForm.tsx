'use client'

import { Eye, EyeOff } from 'lucide-react'
import { useActionState, useState } from 'react'
import { logIn } from '@/app/login/actions'

export default function LoginForm() {
  const [state, action, isPending] = useActionState(logIn, {})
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
