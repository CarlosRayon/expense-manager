import { expect, it } from 'vitest'
import { databaseUrl } from './infrastructure/databaseUrl'

it('never uses the real database in previews', () => {
  const env = { DATABASE_URL: 'real', VERCEL_ENV: 'preview' }
  expect(() => databaseUrl(env)).toThrow('PREVIEW_DATABASE_URL')
  expect(databaseUrl({ ...env, PREVIEW_DATABASE_URL: 'test' })).toBe('test')
  expect(databaseUrl({ ...env, VERCEL_ENV: 'production' })).toBe('real')
})
