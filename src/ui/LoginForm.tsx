'use client'

import { useActionState } from 'react'
import { logIn } from '@/app/login/actions'

export default function LoginForm() {
  const [state, action, isPending] = useActionState(logIn, {})

  return (
    <form action={action} className="rounded-lg bg-white p-6 shadow-lg">
      <label
        htmlFor="password"
        className="mb-1 block text-sm font-medium text-gray-700"
      >
        Contraseña
      </label>
      <input
        type="password"
        id="password"
        name="password"
        autoComplete="current-password"
        required
        autoFocus
        aria-describedby="login-error"
        className="w-full rounded-md border border-gray-300 px-3 py-2 shadow-sm focus:border-blue-500 focus:ring-blue-500 focus:outline-none"
      />
      <p id="login-error" role="alert" className="mt-2 text-sm text-red-600">
        {state.error}
      </p>
      <button
        disabled={isPending}
        className="mt-4 w-full rounded-lg bg-blue-600 px-4 py-2 font-semibold text-white shadow-md transition hover:bg-blue-700 focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:outline-none disabled:opacity-60"
      >
        {isPending ? 'Entrando…' : 'Entrar'}
      </button>
    </form>
  )
}
