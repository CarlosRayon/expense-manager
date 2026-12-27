import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { LogIn } from './application/LogIn'
import { RenewSession } from './application/RenewSession'
import { VerifySession } from './application/VerifySession'
import { AccountCredentialsVerifier } from './infrastructure/AccountCredentialsVerifier'
import { AuthNotConfigured, readAuthConfig } from './infrastructure/authConfig'
import { JwtSessionTokens } from './infrastructure/JwtSessionTokens'
import { PostgresLogInAttempts } from './infrastructure/postgres/PostgresLogInAttempts'

const env = {
  CARLOS_EMAIL: 'carlos@example.com',
  CARLOS_PASSWORD: 'contraseña-de-carlos',
  INES_EMAIL: 'ines@example.com',
  INES_PASSWORD: 'contraseña-de-ines',
  SESSION_SECRET: 'x'.repeat(32),
}
const DAY = 24 * 60 * 60 * 1000
const HOME = '203.0.113.7'

const asCarlos = (logIn: LogIn, source = HOME) =>
  logIn.execute(env.CARLOS_EMAIL, env.CARLOS_PASSWORD, source)
const asInes = (logIn: LogIn) =>
  logIn.execute(env.INES_EMAIL, env.INES_PASSWORD, HOME)

const client = new PGlite()
const db = drizzle(client)
beforeAll(() => migrate(db, { migrationsFolder: 'migrations' }))
beforeEach(() => client.exec('truncate log_in_attempts'))

function setup(overrides: Partial<typeof env> = {}) {
  const clock = { time: Date.UTC(2026, 0, 1), now: () => new Date(clock.time) }
  const config = readAuthConfig({ ...env, ...overrides })
  const tokens = new JwtSessionTokens(config.signingKeys, clock)
  return {
    clock,
    logIn: new LogIn(
      new AccountCredentialsVerifier(config.accounts),
      new PostgresLogInAttempts(db),
      tokens,
      clock
    ),
    verifySession: new VerifySession(tokens, clock),
    renewSession: new RenewSession(tokens, clock),
  }
}

async function tokenFrom(logIn: LogIn, enter = asCarlos) {
  const result = await enter(logIn)
  if (!result.ok) throw new Error('login failed')
  return result.token
}

describe('auth', () => {
  it.each([asCarlos, asInes])('opens a session for each one', async (enter) => {
    const { logIn, verifySession } = setup()
    const token = await tokenFrom(logIn, enter)
    expect(await verifySession.execute(token)).toBe(true)
  })

  it.each([
    [env.CARLOS_EMAIL, ''],
    [env.CARLOS_EMAIL, env.CARLOS_PASSWORD + ' '],
    [env.CARLOS_EMAIL, env.INES_PASSWORD],
    ['', env.CARLOS_PASSWORD],
    ['otra@example.com', env.CARLOS_PASSWORD],
  ])('rejects "%s" with "%s"', async (email, password) => {
    expect(await setup().logIn.execute(email, password, HOME)).toEqual({
      ok: false,
      reason: 'wrong-credentials',
    })
  })

  it('accepts what a phone changes while typing', async () => {
    const result = await setup().logIn.execute(
      ' Carlos@Example.com ',
      env.CARLOS_PASSWORD.normalize('NFD'),
      HOME
    )
    expect(result.ok).toBe(true)
  })

  it('expires the session after 30 days', async () => {
    const { clock, logIn, verifySession } = setup()
    const token = await tokenFrom(logIn)
    clock.time += 30 * DAY - 1000
    expect(await verifySession.execute(token)).toBe(true)
    clock.time += 1000
    expect(await verifySession.execute(token)).toBe(false)
  })

  it('stays open while it is used, but does not come back once expired', async () => {
    const { clock, logIn, renewSession, verifySession } = setup()
    const token = await tokenFrom(logIn)
    clock.time += 20 * DAY
    const renewed = await renewSession.execute(token)
    clock.time += 20 * DAY
    expect(await verifySession.execute(renewed!.token)).toBe(true)
    expect(await renewSession.execute(token)).toBeNull()
  })

  it('rejects forged tokens', async () => {
    const { logIn, verifySession } = setup()
    const foreign = await tokenFrom(
      setup({ SESSION_SECRET: 'y'.repeat(32) }).logIn
    )
    const [, payload, signature] = (await tokenFrom(logIn)).split('.')
    const signedBy = (kid?: string) =>
      `${Buffer.from(JSON.stringify({ alg: 'HS256', kid })).toString('base64url')}.${payload}.${signature}`
    const unsigned = `${btoa('{"alg":"none"}')}.${btoa('{"exp":9999999999}')}.`

    expect(await verifySession.execute(signedBy('carlos'))).toBe(true)
    for (const token of [
      foreign,
      unsigned,
      'garbage',
      signedBy('ines'),
      signedBy('__proto__'),
      signedBy(),
    ]) {
      expect(await verifySession.execute(token)).toBe(false)
    }
  })

  it.each([
    { CARLOS_PASSWORD: 'una-clave-distinta' },
    { CARLOS_EMAIL: 'nuevo@example.com' },
  ])('closes only the sessions of whoever changes: %o', async (change) => {
    const { logIn } = setup()
    const carlos = await tokenFrom(logIn)
    const ines = await tokenFrom(logIn, asInes)
    const { verifySession } = setup(change)
    expect(await verifySession.execute(carlos)).toBe(false)
    expect(await verifySession.execute(ines)).toBe(true)
  })

  it('refuses a missing or weak configuration', () => {
    for (const broken of [
      { CARLOS_PASSWORD: 'corta' },
      { INES_PASSWORD: undefined },
      { INES_EMAIL: '' },
      { INES_EMAIL: 'Carlos@example.com' },
      { SESSION_SECRET: 'corto' },
    ]) {
      expect(() => readAuthConfig({ ...env, ...broken })).toThrow(
        AuthNotConfigured
      )
    }
  })
})

describe('too many attempts', () => {
  const BLOCKED = { ok: false, reason: 'too-many-attempts' }
  const fail = async (logIn: LogIn, times: number, source: string) => {
    for (let time = 0; time < times; time++)
      await logIn.execute(env.CARLOS_EMAIL, 'no', source)
  }

  it('block the address for 15 minutes, even with the right password', async () => {
    const { clock, logIn } = setup()
    await fail(logIn, 10, HOME)
    expect(await asCarlos(logIn)).toEqual(BLOCKED)
    expect((await asCarlos(logIn, '198.51.100.1')).ok).toBe(true)

    clock.time += 15 * 60 * 1000
    expect((await asCarlos(logIn)).ok).toBe(true)
  })

  it('are counted even when they arrive at once', async () => {
    const { logIn } = setup()
    const results = await Promise.all(
      Array.from({ length: 15 }, () =>
        logIn.execute(env.CARLOS_EMAIL, 'no', HOME)
      )
    )
    const blocked = results.filter(
      (result) => !result.ok && result.reason === 'too-many-attempts'
    )
    expect(blocked).toHaveLength(5)
  })

  it('start again after getting the password right', async () => {
    const { logIn } = setup()
    await fail(logIn, 9, HOME)
    expect((await asCarlos(logIn)).ok).toBe(true)
    await fail(logIn, 9, HOME)
    expect((await asCarlos(logIn)).ok).toBe(true)
  })

  it('are also limited when each one comes from a different address', async () => {
    const { logIn } = setup()
    for (let host = 0; host < 100; host++)
      await fail(logIn, 1, `2001:db8::${host}`)
    expect(await asCarlos(logIn)).toEqual(BLOCKED)
  })
})
