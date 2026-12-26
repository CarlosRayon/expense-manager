import { createHmac } from 'node:crypto'

const MIN_PASSWORD_LENGTH = 12
const MIN_SECRET_LENGTH = 32

export class AuthNotConfigured extends Error {}

export interface AuthConfig {
  sharedPassword: string
  signingKey: Uint8Array
}

export function readAuthConfig(
  env: Record<string, string | undefined>
): AuthConfig {
  const sharedPassword = env.APP_PASSWORD ?? ''
  const secret = env.SESSION_SECRET ?? ''

  if (sharedPassword.length < MIN_PASSWORD_LENGTH) {
    throw new AuthNotConfigured(
      `APP_PASSWORD must have at least ${MIN_PASSWORD_LENGTH} characters`
    )
  }
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new AuthNotConfigured(
      `SESSION_SECRET must have at least ${MIN_SECRET_LENGTH} characters`
    )
  }

  return {
    sharedPassword,
    // Depends on the password too, so changing it closes every open session.
    signingKey: createHmac('sha256', secret).update(sharedPassword).digest(),
  }
}
