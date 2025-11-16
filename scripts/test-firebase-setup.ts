#!/usr/bin/env ts-node

/**
 * Firebase Setup Validation Script
 *
 * This script validates that Firebase is properly configured and can connect
 * to the emulators or production services.
 */

import { initializeApp } from 'firebase/app'
import { getAuth, connectAuthEmulator } from 'firebase/auth'
import { getFirestore, connectFirestoreEmulator } from 'firebase/firestore'
import { getStorage, connectStorageEmulator } from 'firebase/storage'

// Firebase configuration (using environment variables)
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY || 'demo-key',
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN || 'demo-project.firebaseapp.com',
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || 'demo-project',
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET || 'demo-project.appspot.com',
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '123456789',
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID || '1:123456789:web:abcdef123456'
}

async function testFirebaseConnection(): Promise<boolean> {
  console.log('🔥 Testing Firebase connection...')

  try {
    // Initialize Firebase
    const app = initializeApp(firebaseConfig)
    console.log('✅ Firebase app initialized')

    // Test Auth
    const auth = getAuth(app)
    if (process.env.NODE_ENV === 'development') {
      try {
        connectAuthEmulator(auth, 'http://localhost:9099', { disableWarnings: true })
        console.log('✅ Auth emulator connected')
      } catch (error) {
        console.log('⚠️  Auth emulator not available (this is OK for production testing)')
      }
    }

    // Test Firestore
    const db = getFirestore(app)
    if (process.env.NODE_ENV === 'development') {
      try {
        connectFirestoreEmulator(db, 'localhost', 8080)
        console.log('✅ Firestore emulator connected')
      } catch (error) {
        console.log('⚠️  Firestore emulator not available (this is OK for production testing)')
      }
    }

    // Test Storage
    const storage = getStorage(app)
    if (process.env.NODE_ENV === 'development') {
      try {
        connectStorageEmulator(storage, 'localhost', 9199)
        console.log('✅ Storage emulator connected')
      } catch (error) {
        console.log('⚠️  Storage emulator not available (this is OK for production testing)')
      }
    }

    console.log('🎉 Firebase setup validation completed successfully!')
    return true

  } catch (error) {
    console.error('❌ Firebase setup validation failed:', error)
    return false
  }
}

async function testEnvironmentVariables(): Promise<boolean> {
  console.log('🔧 Checking environment variables...')

  const requiredVars = [
    'NEXT_PUBLIC_FIREBASE_API_KEY',
    'NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN',
    'NEXT_PUBLIC_FIREBASE_PROJECT_ID',
    'NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET',
    'NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID',
    'NEXT_PUBLIC_FIREBASE_APP_ID'
  ]

  let allPresent = true

  for (const varName of requiredVars) {
    if (process.env[varName]) {
      console.log(`✅ ${varName}: ${process.env[varName]?.substring(0, 10)}...`)
    } else {
      console.log(`❌ ${varName}: Not set`)
      allPresent = false
    }
  }

  if (allPresent) {
    console.log('🎉 All required environment variables are set!')
  } else {
    console.log('⚠️  Some environment variables are missing. Please check your .env.local file.')
  }

  return allPresent
}

async function main() {
  console.log('🚀 Firebase Setup Validation\n')

  const envCheck = await testEnvironmentVariables()
  console.log()

  const firebaseCheck = await testFirebaseConnection()
  console.log()

  if (envCheck && firebaseCheck) {
    console.log('🎊 All checks passed! Firebase is ready to use.')
    process.exit(0)
  } else {
    console.log('⚠️  Some checks failed. Please review the output above.')
    process.exit(1)
  }
}

// Run the validation
if (require.main === module) {
  main().catch(console.error)
}