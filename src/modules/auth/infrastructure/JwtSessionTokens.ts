import { errors, jwtVerify, SignJWT } from 'jose'
import type { Clock } from '@/modules/shared/domain/Clock'
import { Session } from '../domain/Session'
import type { SessionTokens } from '../domain/SessionTokens'

const ALGORITHM = 'HS256'

export class JwtSessionTokens implements SessionTokens {
  constructor(
    private readonly key: Uint8Array,
    private readonly clock: Clock
  ) {}

  issue(session: Session): Promise<string> {
    return new SignJWT()
      .setProtectedHeader({ alg: ALGORITHM })
      .setExpirationTime(session.expiresAt)
      .sign(this.key)
  }

  async read(token: string): Promise<Session | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        algorithms: [ALGORITHM],
        requiredClaims: ['exp'],
        currentDate: this.clock.now(),
      })
      return Session.restore(new Date(payload.exp! * 1000))
    } catch (error) {
      if (error instanceof errors.JOSEError) return null
      throw error
    }
  }
}
