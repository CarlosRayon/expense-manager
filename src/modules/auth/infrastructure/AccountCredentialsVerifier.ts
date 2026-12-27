import { createHash, timingSafeEqual } from 'node:crypto'
import type { CredentialsVerifier } from '../domain/CredentialsVerifier'
import type { MemberId } from '../domain/Member'
import { type Account, normalizeEmail } from './authConfig'

/** One account per member, all of them known beforehand. */
export class AccountCredentialsVerifier implements CredentialsVerifier {
  constructor(private readonly accounts: Account[]) {}

  async verify(email: string, password: string): Promise<MemberId | null> {
    const given = digest(email, password)
    // Always looks at all of them, email and password together, so that the
    // time it takes does not tell which emails exist.
    const [account] = this.accounts.filter((account) =>
      timingSafeEqual(digest(account.email, account.password), given)
    )
    return account?.memberId ?? null
  }
}

/** Digests have equal length, which timingSafeEqual requires. */
const digest = (email: string, password: string) =>
  createHash('sha256')
    .update(JSON.stringify([normalizeEmail(email), password.normalize('NFC')]))
    .digest()
