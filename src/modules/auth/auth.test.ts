import { describe, expect, it } from 'vitest'
import { LogIn } from './application/LogIn'
import { RenewSession } from './application/RenewSession'
import { VerifySession } from './application/VerifySession'
import { AuthNotConfigured, readAuthConfig } from './infrastructure/authConfig'
import { JwtSessionTokens } from './infrastructure/JwtSessionTokens'
import { SharedPasswordVerifier } from './infrastructure/SharedPasswordVerifier'

const env = {
  APP_PASSWORD: 'contraseña-de-prueba',
  SESSION_SECRET: 'x'.repeat(32),
}
const DAY = 24 * 60 * 60 * 1000

function setup(overrides: Partial<typeof env> = {}) {
  const clock = { time: Date.UTC(2026, 0, 1), now: () => new Date(clock.time) }
  const config = readAuthConfig({ ...env, ...overrides })
  const tokens = new JwtSessionTokens(config.signingKey, clock)
  return {
    clock,
    logIn: new LogIn(
      new SharedPasswordVerifier(config.sharedPassword),
      tokens,
      clock
    ),
    verifySession: new VerifySession(tokens, clock),
    renewSession: new RenewSession(tokens, clock),
  }
}

async function tokenFrom(logIn: LogIn) {
  const result = await logIn.execute(env.APP_PASSWORD)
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
      expect(await setup().logIn.execute(password)).toEqual({ ok: false })
    }
  )

  it('accepts the password typed with decomposed accents', async () => {
    const result = await setup().logIn.execute(
      env.APP_PASSWORD.normalize('NFD')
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
