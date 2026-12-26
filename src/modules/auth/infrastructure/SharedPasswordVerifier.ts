import { createHash, timingSafeEqual } from 'node:crypto'
import type { PasswordVerifier } from '../domain/PasswordVerifier'

/** Single password shared by the household. */
export class SharedPasswordVerifier implements PasswordVerifier {
  constructor(private readonly sharedPassword: string) {}

  async verify(password: string): Promise<boolean> {
    // Digests have equal length, which timingSafeEqual requires.
    return timingSafeEqual(digest(password), digest(this.sharedPassword))
  }
}

const digest = (value: string) =>
  createHash('sha256').update(value.normalize('NFC')).digest()
