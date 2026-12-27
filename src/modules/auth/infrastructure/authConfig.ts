import { createHmac } from 'node:crypto'
import type { MemberId } from '../domain/Member'

const MIN_PASSWORD_LENGTH = 12
const MIN_SECRET_LENGTH = 32

const VARIABLES: { memberId: MemberId; email: string; password: string }[] = [
  { memberId: 'carlos', email: 'CARLOS_EMAIL', password: 'CARLOS_PASSWORD' },
  { memberId: 'ines', email: 'INES_EMAIL', password: 'INES_PASSWORD' },
]

export class AuthNotConfigured extends Error {}

export interface Account {
  memberId: MemberId
  email: string
  password: string
}

export interface AuthConfig {
  accounts: Account[]
  signingKeys: ReadonlyMap<MemberId, Uint8Array>
}

export function readAuthConfig(
  env: Record<string, string | undefined>
): AuthConfig {
  const accounts = VARIABLES.map((names): Account => {
    const email = normalizeEmail(env[names.email] ?? '')
    const password = env[names.password] ?? ''
    if (!email.includes('@')) {
      throw new AuthNotConfigured(`${names.email} must be an email address`)
    }
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new AuthNotConfigured(
        `${names.password} must have at least ${MIN_PASSWORD_LENGTH} characters`
      )
    }
    return { memberId: names.memberId, email, password }
  })
  if (new Set(accounts.map(({ email }) => email)).size < accounts.length) {
    throw new AuthNotConfigured('Each member needs a different email address')
  }

  const secret = env.SESSION_SECRET ?? ''
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new AuthNotConfigured(
      `SESSION_SECRET must have at least ${MIN_SECRET_LENGTH} characters`
    )
  }

  return {
    accounts,
    // They depend on the account too, so changing the email or the password of
    // someone closes every session of that person, and only those.
    signingKeys: new Map(
      accounts.map(({ memberId, email, password }) => [
        memberId,
        createHmac('sha256', secret)
          .update(JSON.stringify([memberId, email, password]))
          .digest(),
      ])
    ),
  }
}

/** Phones like to start with a capital letter or to add a space at the end. */
export const normalizeEmail = (email: string) =>
  email.trim().toLowerCase().normalize('NFC')
