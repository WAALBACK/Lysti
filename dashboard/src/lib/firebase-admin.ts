// Firebase Admin SDK for server-side operations
import { initializeApp, getApps, cert } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { getDatabase } from 'firebase-admin/database'

// Initialize Firebase Admin only once
if (!getApps().length) {
  // Only initialize on server side
  if (typeof window === 'undefined') {
    initializeApp({
      credential: cert({
        projectId: process.env.FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
      }),
      databaseURL: process.env.NEXT_PUBLIC_FIREBASE_DATABASE_URL,
      storageBucket: process.env.FIREBASE_STORAGE_BUCKET,
    })
  }
}

export const adminAuth = typeof window === 'undefined' ? getAuth() : null
export const adminDb = typeof window === 'undefined' ? getFirestore() : null
export const adminStorage = typeof window === 'undefined' ? getStorage() : null
export const adminDatabase = typeof window === 'undefined' ? getDatabase() : null

// Helper function to verify ID tokens
export async function verifyIdToken(token: string) {
  if (!adminAuth) throw new Error('Firebase Admin not initialized')
  try {
    const decodedToken = await adminAuth.verifyIdToken(token)
    return decodedToken
  } catch (error) {
    throw new Error('Invalid token')
  }
}

// Helper function to get user by ID
export async function getUserById(uid: string) {
  if (!adminAuth) throw new Error('Firebase Admin not initialized')
  try {
    const userRecord = await adminAuth.getUser(uid)
    return userRecord
  } catch (error) {
    return null
  }
}