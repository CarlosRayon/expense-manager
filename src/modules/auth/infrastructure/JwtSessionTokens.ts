import { errors, jwtVerify, SignJWT } from 'jose'
import type { Clock } from '@/modules/shared/domain/Clock'
import type { MemberId } from '../domain/Member'
import { Session } from '../domain/Session'
import type { SessionTokens } from '../domain/SessionTokens'

const ALGORITHM = 'HS256'

export class JwtSessionTokens implements SessionTokens {
  constructor(
    /** Each member has their own. */
    private readonly keys: ReadonlyMap<MemberId, Uint8Array>,
    private readonly clock: Clock
  ) {}

  async issue({ memberId, expiresAt }: Session): Promise<string> {
    return new SignJWT()
      .setProtectedHeader({ alg: ALGORITHM, kid: memberId })
      .setExpirationTime(expiresAt)
      .sign(this.keyOf(memberId))
  }

  async read(token: string): Promise<Session | null> {
    try {
      const { payload, protectedHeader } = await jwtVerify(
        token,
        ({ kid }) => this.keyOf(kid),
        {
          algorithms: [ALGORITHM],
          requiredClaims: ['exp'],
          currentDate: this.clock.now(),
        }
      )
      return Session.restore(
        protectedHeader.kid as MemberId,
        new Date(payload.exp! * 1000)
      )
    } catch (error) {
      if (error instanceof errors.JOSEError) return null
      throw error
    }
  }

  private keyOf(memberId: string | undefined): Uint8Array {
    const key = this.keys.get(memberId as MemberId)
    if (!key) throw new errors.JWKSNoMatchingKey()
    return key
  }
}
