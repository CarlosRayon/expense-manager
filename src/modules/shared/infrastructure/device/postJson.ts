import { ServerUnavailable } from '../../domain/ServerUnavailable'

const TIMEOUT_IN_MS = 20_000

export async function postJson(path: string, body: unknown): Promise<unknown> {
  let response: Response
  try {
    response = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_IN_MS),
    })
  } catch {
    throw new ServerUnavailable('offline')
  }
  if (response.status === 401) throw new ServerUnavailable('logged-out')
  if (!response.ok) throw new ServerUnavailable('failed')

  try {
    return await response.json()
  } catch {
    throw new ServerUnavailable('offline')
  }
}
