import 'server-only'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { authUseCases } from '../container'

export const SESSION_COOKIE = 'session'

export async function isValidToken(token: string | undefined) {
  return token ? authUseCases().verifySession.execute(token) : false
}

export async function hasSession(): Promise<boolean> {
  return isValidToken((await cookies()).get(SESSION_COOKIE)?.value)
}

/** Call it in every private page, server action and route handler. */
export async function requireSession(): Promise<void> {
  if (!(await hasSession())) redirect('/login')
}

export async function saveSession(token: string, expiresAt: Date) {
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    path: '/',
    expires: expiresAt,
  })
}

export async function clearSession() {
  ;(await cookies()).delete(SESSION_COOKIE)
}
