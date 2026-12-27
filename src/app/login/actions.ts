'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthNotConfigured } from '@/modules/auth/infrastructure/authConfig'
import { logInUseCase } from '@/modules/auth/infrastructure/logInContainer'
import { saveSession } from '@/modules/auth/infrastructure/next/session'

const PROBLEMS = {
  'wrong-credentials': 'Email o contraseña incorrectos.',
  'too-many-attempts':
    'Demasiados intentos. Espera 15 minutos y vuelve a probar.',
}

export interface LogInState {
  error?: string
  /** What was typed, so that only the password has to be typed again. */
  email?: string
}

export async function logIn(
  _previous: LogInState,
  formData: FormData
): Promise<LogInState> {
  const email = formData.get('email')
  const password = formData.get('password')
  if (typeof email !== 'string' || typeof password !== 'string') {
    return { error: 'Escribe tu email y tu contraseña.' }
  }

  try {
    const result = await logInUseCase().execute(
      email,
      password,
      // Vercel writes it, so nobody can pretend to be somewhere else.
      (await headers()).get('x-real-ip') ?? 'unknown'
    )
    if (!result.ok) return { error: PROBLEMS[result.reason], email }
    await saveSession(result.token, result.expiresAt)
  } catch (error) {
    if (error instanceof AuthNotConfigured) {
      console.error(error.message)
      return { error: 'El acceso no está configurado en el servidor.', email }
    }
    console.error('Could not log in', error)
    return {
      error: 'No se ha podido entrar. Vuelve a probar en un momento.',
      email,
    }
  }

  redirect('/')
}
