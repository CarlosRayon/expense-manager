import { expect, it } from 'vitest'
import { databaseUrl } from './infrastructure/databaseUrl'

it('never uses the real database in previews', () => {
  const env = { DATABASE_URL: 'real', VERCEL_ENV: 'preview' }
  expect(() => databaseUrl(env)).toThrow('PREVIEW_DATABASE_URL')
  expect(databaseUrl({ ...env, PREVIEW_DATABASE_URL: 'test' })).toBe('test')
  expect(databaseUrl({ ...env, VERCEL_ENV: 'production' })).toBe('real')
})

it('always checks who is at the other end', () => {
  const at = (mode: string) => `postgresql://a:b@host/db?sslmode=${mode}&x=1`
  for (const mode of ['prefer', 'require', 'verify-ca', 'verify-full']) {
    expect(databaseUrl({ DATABASE_URL: at(mode) })).toBe(at('verify-full'))
  }
})
