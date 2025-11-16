import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase-admin'
import { FirestoreService } from '@/services/firestore-service'
import { z } from 'zod'
import { logger } from '@/lib/logger'

const registerSchema = z.object({
  name: z.string().min(2),
  email: z.string().email(),
  password: z.string().min(6),
  countryCode: z.string().optional(),
  currency: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, email, password, countryCode = "KE", currency = "KES" } = registerSchema.parse(body)

    // Check if user already exists in Firebase Auth
    try {
      await adminAuth.getUserByEmail(email)
      return NextResponse.json(
        { error: 'User already exists' },
        { status: 400 }
      )
    } catch (error: any) {
      // User doesn't exist, which is what we want
      if (error.code !== 'auth/user-not-found') {
        throw error
      }
    }

    // Create user in Firebase Auth
    const userRecord = await adminAuth.createUser({
      email,
      password,
      displayName: name,
    })

    // Create user profile in Firestore
    const firestoreService = new FirestoreService()
    await firestoreService.createUserProfile(userRecord.uid, {
      name,
      email,
      countryCode,
      currency,
      role: 'user', // Default role
    })

    logger.info('User registered successfully', {
      userId: userRecord.uid,
      email: userRecord.email,
      timestamp: new Date().toISOString()
    });

    return NextResponse.json(
      {
        user: {
          id: userRecord.uid,
          name,
          email,
          countryCode,
          currency
        },
        message: 'User created successfully'
      },
      { status: 201 }
    )
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Registration error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}