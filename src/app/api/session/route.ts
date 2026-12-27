import { clearSession } from '@/modules/auth/infrastructure/next/session'

export async function DELETE() {
  await clearSession()
  return new Response(null, { status: 204 })
}
