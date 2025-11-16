import { NextRequest, NextResponse } from 'next/server'
import { rateLimit } from '@/lib/rate-limit'

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Rate limiting for API routes
  if (pathname.startsWith('/api/')) {
    const { allowed, remaining, resetTime } = rateLimit(request)

    if (!allowed) {
      return NextResponse.json(
        {
          error: 'Too many requests',
          retryAfter: Math.ceil((resetTime - Date.now()) / 1000)
        },
        {
          status: 429,
          headers: {
            'Retry-After': Math.ceil((resetTime - Date.now()) / 1000).toString(),
            'X-RateLimit-Remaining': remaining.toString(),
          },
        }
      )
    }

    // Add rate limit headers
    const response = NextResponse.next()
    response.headers.set('X-RateLimit-Remaining', remaining.toString())
    response.headers.set('X-RateLimit-Reset', resetTime.toString())

    // TODO: Firebase authentication for API routes (except auth routes)
    // Temporarily disabled due to Edge Runtime compatibility issues
    // Will be re-enabled once Firebase Admin SDK supports Edge Runtime
    // if (!pathname.startsWith('/api/auth/')) {
    //   const token = request.headers.get('authorization')?.replace('Bearer ', '')
    //   if (!token) {
    //     return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    //   }
    //   try {
    //     const decodedToken = await verifyIdToken(token)
    //     response.headers.set('x-user-id', decodedToken.uid)
    //     response.headers.set('x-user-email', decodedToken.email || '')
    //   } catch (error) {
    //     return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
    //   }
    // }

    return response
  }

  // For dashboard routes, redirect to login if no auth
  // This will be handled by the client-side auth context
  return NextResponse.next()
}

export const config = {
  matcher: ['/api/:path*', '/dashboard/:path*'],
}