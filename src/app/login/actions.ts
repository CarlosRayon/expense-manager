'use server'

import { redirect } from 'next/navigation'
import { AuthNotConfigured } from '@/modules/auth/infrastructure/authConfig'
import { authUseCases } from '@/modules/auth/infrastructure/container'
import {
  clearSession,
  saveSession,
} from '@/modules/auth/infrastructure/next/session'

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
    const result = await authUseCases().logIn.execute(password)
    if (!result.ok) return { error: 'Contraseña incorrecta.' }
    await saveSession(result.token, result.expiresAt)
  } catch (error) {
    if (!(error instanceof AuthNotConfigured)) throw error
    console.error(error.message)
    return { error: 'El acceso no está configurado en el servidor.' }
  }

  redirect('/')
}

export async function logOut() {
  await clearSession()
  redirect('/login')
}
