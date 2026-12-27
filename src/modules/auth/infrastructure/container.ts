import 'server-only'

import { SystemClock } from '@/modules/shared/infrastructure/SystemClock'
import { RenewSession } from '../application/RenewSession'
import { VerifySession } from '../application/VerifySession'
import { readAuthConfig } from './authConfig'
import { JwtSessionTokens } from './JwtSessionTokens'

/** Composition root of the sessions. Logging in has its own. */
export function sessionUseCases() {
  const { signingKeys } = readAuthConfig(process.env)
  const clock = new SystemClock()
  const tokens = new JwtSessionTokens(signingKeys, clock)

  return {
    renewSession: new RenewSession(tokens, clock),
    verifySession: new VerifySession(tokens, clock),
  }
}
