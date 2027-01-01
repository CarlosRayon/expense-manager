import 'server-only'

import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import type { MemberId } from '../../domain/Member'
import { sessionUseCases } from '../container'

export const SESSION_COOKIE = 'session'

export async function isValidToken(token: string | undefined) {
  return token ? sessionUseCases().verifySession.execute(token) : false
}

export async function hasSession(): Promise<boolean> {
  return isValidToken((await cookies()).get(SESSION_COOKIE)?.value)
}

/**
 * Like requireSession, for route handlers. It also gives the session a full
 * life again, so an installed app never asks for the password while in use.
 * Says who it is, or null without a session.
 */
export async function renewSession(): Promise<MemberId | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value
  const renewed = token && (await sessionUseCases().renewSession.execute(token))
  if (!renewed) return null

  await saveSession(renewed.token, renewed.expiresAt)
  return renewed.memberId
}

/** Call it in every private page and server action. */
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
