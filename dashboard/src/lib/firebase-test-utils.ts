import { initializeTestEnvironment, RulesTestEnvironment } from '@firebase/rules-unit-testing'
import fs from 'fs'
import path from 'path'

let testEnv: RulesTestEnvironment

export async function setupFirebaseTest() {
  testEnv = await initializeTestEnvironment({
    projectId: 'test-project',
    firestore: {
      rules: fs.readFileSync(path.join(process.cwd(), 'firestore.rules'), 'utf8'),
    },
    storage: {
      rules: fs.readFileSync(path.join(process.cwd(), 'storage.rules'), 'utf8'),
    },
  })
}

export async function cleanupFirebaseTest() {
  await testEnv.cleanup()
}

export function getTestFirestore(userId?: string) {
  return testEnv.authenticatedContext(userId || 'test-user').firestore()
}

export function getTestStorage(userId?: string) {
  return testEnv.authenticatedContext(userId || 'test-user').storage()
}


export function getUnauthenticatedFirestore() {
  return testEnv.unauthenticatedContext().firestore()
}

export function getUnauthenticatedStorage() {
  return testEnv.unauthenticatedContext().storage()
}

// Helper function to create test user data
export function createTestUserProfile(overrides: Partial<any> = {}) {
  return {
    name: 'Test User',
    email: 'test@example.com',
    role: 'user',
    countryCode: 'KE',
    currency: 'KES',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  }
}

export function createTestSellerListing(overrides: Partial<any> = {}) {
  return {
    title: 'Test Product',
    description: 'Test description',
    sku: 'TEST001',
    costs: {
      buyingPrice: 100,
      shippingCost: 10,
      packagingCost: 5
    },
    desiredPrice: 150,
    categoryId: 'test-category',
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  }
}

export function createTestCompetitorListing(overrides: Partial<any> = {}) {
  return {
    title: 'Competitor Product',
    price: 140,
    sellerName: 'Competitor Seller',
    rating: 4.5,
    reviewCount: 100,
    categoryId: 'test-category',
    sourceUrl: 'https://example.com/product',
    scrapedAt: new Date(),
    ...overrides
  }
}

export function createTestNotification(overrides: Partial<any> = {}) {
  return {
    type: 'system_error',
    title: 'Test Notification',
    message: 'This is a test notification',
    priority: 'medium',
    isRead: false,
    isDismissed: false,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides
  }
}