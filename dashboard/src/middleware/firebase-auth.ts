import { NextRequest, NextResponse } from 'next/server'
import { verifyIdToken } from '@/lib/firebase-admin'

export async function authMiddleware(request: NextRequest) {
  const token = request.headers.get('authorization')?.replace('Bearer ', '')

  if (!token) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const decodedToken = await verifyIdToken(token)
    // Add user info to request headers
    const response = NextResponse.next()
    response.headers.set('x-user-id', decodedToken.uid)
    response.headers.set('x-user-email', decodedToken.email || '')
    return response
  } catch (error) {
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }
}