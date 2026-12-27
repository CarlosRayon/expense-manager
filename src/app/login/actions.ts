'use server'

import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AuthNotConfigured } from '@/modules/auth/infrastructure/authConfig'
import { logInUseCase } from '@/modules/auth/infrastructure/logInContainer'
import { saveSession } from '@/modules/auth/infrastructure/next/session'

const PROBLEMS = {
  'wrong-password': 'Contraseña incorrecta.',
  'too-many-attempts':
    'Demasiados intentos. Espera 15 minutos y vuelve a probar.',
}

export interface LogInState {
  error?: string
}

export async function logIn(
  _previous: LogInState,
  formData: FormData
): Promise<LogInState> {
  const password = formData.get('password')
  if (typeof password !== 'string') return { error: 'Escribe la contraseña.' }

  try {
    const result = await logInUseCase().execute(
      password,
      // Vercel writes it, so nobody can pretend to be somewhere else.
      (await headers()).get('x-real-ip') ?? 'unknown'
    )
    if (!result.ok) return { error: PROBLEMS[result.reason] }
    await saveSession(result.token, result.expiresAt)
  } catch (error) {
    if (error instanceof AuthNotConfigured) {
      console.error(error.message)
      return { error: 'El acceso no está configurado en el servidor.' }
    }
    console.error('Could not log in', error)
    return { error: 'No se ha podido entrar. Vuelve a probar en un momento.' }
  }

  redirect('/')
}
