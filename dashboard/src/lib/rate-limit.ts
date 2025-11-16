import { NextRequest } from 'next/server'

// Simple in-memory rate limiter (for production, use Redis or similar)
const rateLimitMap = new Map<string, { count: number; resetTime: number }>()

export function rateLimit(
  request: NextRequest,
  maxRequests: number = 100,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
): { allowed: boolean; remaining: number; resetTime: number } {
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
  const key = `${ip}:${request.nextUrl.pathname}`

  const now = Date.now()
  const windowStart = now - windowMs

  let entry = rateLimitMap.get(key)

  if (!entry || entry.resetTime < windowStart) {
    entry = { count: 0, resetTime: now + windowMs }
    rateLimitMap.set(key, entry)
  }

  entry.count++

  const allowed = entry.count <= maxRequests
  const remaining = Math.max(0, maxRequests - entry.count)

  return {
    allowed,
    remaining,
    resetTime: entry.resetTime,
  }
}

// Clean up old entries periodically
setInterval(() => {
  const now = Date.now()
  for (const [key, entry] of rateLimitMap.entries()) {
    if (entry.resetTime < now) {
      rateLimitMap.delete(key)
    }
  }
}, 60 * 1000) // Clean every minute