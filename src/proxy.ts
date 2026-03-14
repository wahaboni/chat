import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { verifyTokenEdge } from '@/lib/auth'

export async function proxy(req: NextRequest) {
  const token = req.cookies.get('token')?.value
  const { pathname } = req.nextUrl

  // Public paths
  if (
    pathname === '/login' ||
    pathname === '/register' ||
    pathname.startsWith('/api/auth') ||
    pathname.startsWith('/public') ||
    pathname === '/manifest.json' ||
    pathname === '/sw.js'
  ) {
    if (token && (pathname === '/login' || pathname === '/register')) {
      const decoded = await verifyTokenEdge(token)
      if (decoded) {
        return NextResponse.redirect(new URL('/', req.url))
      }
    }
    return NextResponse.next()
  }

  // Private paths
  if (!token) {
    return NextResponse.redirect(new URL('/login', req.url))
  }

  const decoded = await verifyTokenEdge(token)
  if (!decoded) {
    const response = NextResponse.redirect(new URL('/login', req.url))
    response.cookies.delete('token')
    return response
  }

  return NextResponse.next()
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - api (API routes)
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    '/((?!api|socket.io|_next/static|_next/image|favicon.ico).*)',
  ],
}
