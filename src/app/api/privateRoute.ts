import type { MemberId } from '@/modules/auth/domain/Member'
import { renewSession } from '@/modules/auth/infrastructure/next/session'
import { InvalidData } from '@/modules/shared/application/readData'

/** Wraps every private route handler that takes and returns JSON. */
export function privateRoute(
  handle: (data: unknown, memberId: MemberId) => Promise<unknown>
) {
  return async (request: Request): Promise<Response> => {
    const memberId = await renewSession()
    if (!memberId) return new Response(null, { status: 401 })

    try {
      return Response.json(await handle(await request.json(), memberId))
    } catch (error) {
      const isInvalid =
        error instanceof InvalidData || error instanceof SyntaxError
      console.error(`${request.method} ${request.url} failed`, error)
      return new Response(null, { status: isInvalid ? 400 : 500 })
    }
  }
}
