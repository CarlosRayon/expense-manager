import { PGlite } from '@electric-sql/pglite'
import { drizzle } from 'drizzle-orm/pglite'
import { migrate } from 'drizzle-orm/pglite/migrator'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { LogIn } from './application/LogIn'
import { RenewSession } from './application/RenewSession'
import { VerifySession } from './application/VerifySession'
import { AuthNotConfigured, readAuthConfig } from './infrastructure/authConfig'
import { JwtSessionTokens } from './infrastructure/JwtSessionTokens'
import { PostgresLogInAttempts } from './infrastructure/postgres/PostgresLogInAttempts'
import { SharedPasswordVerifier } from './infrastructure/SharedPasswordVerifier'

const env = {
  APP_PASSWORD: 'contraseña-de-prueba',
  SESSION_SECRET: 'x'.repeat(32),
}
const DAY = 24 * 60 * 60 * 1000
const HOME = '203.0.113.7'

const client = new PGlite()
const db = drizzle(client)
beforeAll(() => migrate(db, { migrationsFolder: 'migrations' }))
beforeEach(() => client.exec('truncate log_in_attempts'))

function setup(overrides: Partial<typeof env> = {}) {
  const clock = { time: Date.UTC(2026, 0, 1), now: () => new Date(clock.time) }
  const config = readAuthConfig({ ...env, ...overrides })
  const tokens = new JwtSessionTokens(config.signingKey, clock)
  return {
    clock,
    logIn: new LogIn(
      new SharedPasswordVerifier(config.sharedPassword),
      new PostgresLogInAttempts(db),
      tokens,
      clock
    ),
    verifySession: new VerifySession(tokens, clock),
    renewSession: new RenewSession(tokens, clock),
  }
}

async function tokenFrom(logIn: LogIn) {
  const result = await logIn.execute(env.APP_PASSWORD, HOME)
  if (!result.ok) throw new Error('login failed')
  return result.token
}

describe('auth', () => {
  it('opens a session with the shared password', async () => {
    const { logIn, verifySession } = setup()
    expect(await verifySession.execute(await tokenFrom(logIn))).toBe(true)
  })

  it.each(['', 'otra', env.APP_PASSWORD + ' '])(
    'rejects the password "%s"',
    async (password) => {
      expect(await setup().logIn.execute(password, HOME)).toEqual({
        ok: false,
        reason: 'wrong-password',
      })
    }
  )

  it('accepts the password typed with decomposed accents', async () => {
    const result = await setup().logIn.execute(
      env.APP_PASSWORD.normalize('NFD'),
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
    const { verifySession } = setup()
    const foreign = await tokenFrom(
      setup({ SESSION_SECRET: 'y'.repeat(32) }).logIn
    )
    const unsigned = `${btoa('{"alg":"none"}')}.${btoa('{"exp":9999999999}')}.`
    for (const token of [foreign, unsigned, 'garbage']) {
      expect(await verifySession.execute(token)).toBe(false)
    }
  })

  it('closes open sessions when the password changes', async () => {
    const token = await tokenFrom(setup().logIn)
    const { verifySession } = setup({ APP_PASSWORD: 'una-clave-distinta' })
    expect(await verifySession.execute(token)).toBe(false)
  })

  it('refuses a missing or weak configuration', () => {
    expect(() => readAuthConfig({})).toThrow(AuthNotConfigured)
    expect(() => readAuthConfig({ ...env, APP_PASSWORD: 'corta' })).toThrow(
      AuthNotConfigured
    )
    expect(() => readAuthConfig({ ...env, SESSION_SECRET: 'corto' })).toThrow(
      AuthNotConfigured
    )
  })
})

describe('too many attempts', () => {
  const BLOCKED = { ok: false, reason: 'too-many-attempts' }
  const fail = async (logIn: LogIn, times: number, source: string) => {
    for (let time = 0; time < times; time++) await logIn.execute('no', source)
  }

  it('block the address for 15 minutes, even with the right password', async () => {
    const { clock, logIn } = setup()
    await fail(logIn, 10, HOME)
    expect(await logIn.execute(env.APP_PASSWORD, HOME)).toEqual(BLOCKED)
    expect((await logIn.execute(env.APP_PASSWORD, '198.51.100.1')).ok).toBe(
      true
    )

    clock.time += 15 * 60 * 1000
    expect((await logIn.execute(env.APP_PASSWORD, HOME)).ok).toBe(true)
  })

  it('are counted even when they arrive at once', async () => {
    const { logIn } = setup()
    const results = await Promise.all(
      Array.from({ length: 15 }, () => logIn.execute('no', HOME))
    )
    const blocked = results.filter(
      (result) => !result.ok && result.reason === 'too-many-attempts'
    )
    expect(blocked).toHaveLength(5)
  })

  it('start again after getting the password right', async () => {
    const { logIn } = setup()
    await fail(logIn, 9, HOME)
    expect((await logIn.execute(env.APP_PASSWORD, HOME)).ok).toBe(true)
    await fail(logIn, 9, HOME)
    expect((await logIn.execute(env.APP_PASSWORD, HOME)).ok).toBe(true)
  })

  it('are also limited when each one comes from a different address', async () => {
    const { logIn } = setup()
    for (let host = 0; host < 100; host++)
      await fail(logIn, 1, `2001:db8::${host}`)
    expect(await logIn.execute(env.APP_PASSWORD, HOME)).toEqual(BLOCKED)
  })
})
