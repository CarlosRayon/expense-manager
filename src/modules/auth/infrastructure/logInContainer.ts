import 'server-only'

import { database } from '@/modules/shared/infrastructure/database'
import { SystemClock } from '@/modules/shared/infrastructure/SystemClock'
import { LogIn } from '../application/LogIn'
import { AccountCredentialsVerifier } from './AccountCredentialsVerifier'
import { readAuthConfig } from './authConfig'
import { JwtSessionTokens } from './JwtSessionTokens'
import { PostgresLogInAttempts } from './postgres/PostgresLogInAttempts'

/** Apart from the rest, so that checking a session needs no database. */
export function logInUseCase(): LogIn {
  const { accounts, signingKeys } = readAuthConfig(process.env)
  const clock = new SystemClock()
  return new LogIn(
    new AccountCredentialsVerifier(accounts),
    new PostgresLogInAttempts(database()),
    new JwtSessionTokens(signingKeys, clock),
    clock
  )
}
