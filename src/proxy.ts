import { NextResponse, type NextRequest } from 'next/server'
import {
  isValidToken,
  SESSION_COOKIE,
} from '@/modules/auth/infrastructure/next/session'

/** Every route is private unless it is excluded here or in the matcher. */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl
  if (pathname === '/login') return NextResponse.next()

  if (await isValidToken(request.cookies.get(SESSION_COOKIE)?.value)) {
    return NextResponse.next()
  }
  return pathname.startsWith('/api/')
    ? new NextResponse(null, { status: 401 })
    : NextResponse.redirect(new URL('/login', request.url))
}

export const config = {
  // Only the files of the app itself are public. None of them has any data.
  matcher:
    '/((?!_next/static/|_next/image|serwist/|icons/|manifest\\.webmanifest$|(?:icon\\.svg|apple-icon\\.png)$).*)',
}
