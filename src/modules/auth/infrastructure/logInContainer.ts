import 'server-only'

import { database } from '@/modules/shared/infrastructure/database'
import { SystemClock } from '@/modules/shared/infrastructure/SystemClock'
import { LogIn } from '../application/LogIn'
import { readAuthConfig } from './authConfig'
import { JwtSessionTokens } from './JwtSessionTokens'
import { PostgresLogInAttempts } from './postgres/PostgresLogInAttempts'
import { SharedPasswordVerifier } from './SharedPasswordVerifier'

/** Apart from the rest, so that checking a session needs no database. */
export function logInUseCase(): LogIn {
  const { sharedPassword, signingKey } = readAuthConfig(process.env)
  const clock = new SystemClock()
  return new LogIn(
    new SharedPasswordVerifier(sharedPassword),
    new PostgresLogInAttempts(database()),
    new JwtSessionTokens(signingKey, clock),
    clock
  )
}
