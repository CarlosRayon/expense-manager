import 'server-only'

import { SystemClock } from '@/modules/shared/infrastructure/SystemClock'
import { LogIn } from '../application/LogIn'
import { VerifySession } from '../application/VerifySession'
import { readAuthConfig } from './authConfig'
import { JwtSessionTokens } from './JwtSessionTokens'
import { SharedPasswordVerifier } from './SharedPasswordVerifier'

/** Composition root: the only place that chooses the auth adapters. */
export function authUseCases() {
  const { sharedPassword, signingKey } = readAuthConfig(process.env)
  const clock = new SystemClock()
  const tokens = new JwtSessionTokens(signingKey, clock)

  return {
    logIn: new LogIn(new SharedPasswordVerifier(sharedPassword), tokens, clock),
    verifySession: new VerifySession(tokens, clock),
  }
}
