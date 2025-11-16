import { PrismaClient } from '@prisma/client'
import { getFirestore } from 'firebase-admin/firestore'
import { getAuth } from 'firebase-admin/auth'
import { initializeApp, cert } from 'firebase-admin/app'
import * as fs from 'fs'
import * as path from 'path'

// Initialize Firebase Admin
const serviceAccount = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'firebase-service-account.json'), 'utf8')
)

initializeApp({
  credential: cert(serviceAccount),
})

const prisma = new PrismaClient()
const db = getFirestore()
const auth = getAuth()

export class DataMigration {
  async migrateAllData() {
    console.log('Starting complete data migration to Firebase...')

    try {
      await this.migrateUsers()
      await this.migrateCategories()
      await this.migrateRecommendations()
      await this.migrateDataValidationLogs()

      console.log('Data migration completed successfully!')
    } catch (error) {
      console.error('Data migration failed:', error)
      throw error
    } finally {
      await prisma.$disconnect()
    }
  }

  async migrateUsers() {
    console.log('Migrating users...')

    const users = await prisma.user.findMany({
      include: {
        sellerData: true,
        notifications: true,
        notificationPreferences: true,
        sellerListings: true,
        competitorListings: true,
        screenshotOCRs: true,
        vendorCenterData: true,
        marketplaceData: {
          include: {
            scrapedProducts: true,
            scrapingSessions: true
          }
        },
        scrapingSessions: true,
        dataValidationLogs: true
      }
    })

    let migratedCount = 0

    for (const user of users) {
      try {
        await this.migrateUserData(user)
        migratedCount++
        console.log(`Migrated user ${user.id} (${migratedCount}/${users.length})`)
      } catch (error) {
        console.error(`Failed to migrate user ${user.id}:`, error)
      }
    }

    console.log(`Successfully migrated ${migratedCount} out of ${users.length} users`)
  }

  private async migrateUserData(user: any) {
    const batch = db.batch()

    // Create user profile document
    const userProfileRef = db.collection('users').doc(user.id).collection('profile').doc('data')
    batch.set(userProfileRef, {
      name: user.name,
      email: user.email,
      role: user.role,
      countryCode: user.countryCode,
      currency: user.currency,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    })

    // Migrate seller data
    for (const sellerData of user.sellerData) {
      const sellerDataRef = db.collection('users').doc(user.id).collection('sellerData').doc()
      batch.set(sellerDataRef, {
        type: sellerData.type,
        data: sellerData.data,
        createdAt: sellerData.createdAt,
        updatedAt: sellerData.updatedAt
      })
    }

    // Migrate notifications
    for (const notification of user.notifications) {
      const notificationRef = db.collection('users').doc(user.id).collection('notifications').doc()
      batch.set(notificationRef, {
        type: notification.type,
        title: notification.title,
        message: notification.message,
        priority: notification.priority,
        isRead: notification.isRead,
        isDismissed: notification.isDismissed,
        createdAt: notification.createdAt,
        updatedAt: notification.updatedAt,
        metadata: notification.metadata
      })
    }

    // Migrate notification preferences
    for (const preference of user.notificationPreferences) {
      const preferenceRef = db.collection('users').doc(user.id).collection('notificationPreferences').doc()
      batch.set(preferenceRef, {
        notificationType: preference.notificationType,
        emailEnabled: preference.emailEnabled,
        inAppEnabled: preference.inAppEnabled,
        autoDismiss: preference.autoDismiss,
        autoDismissDelay: preference.autoDismissDelay
      })
    }

    // Migrate seller listings
    for (const listing of user.sellerListings) {
      const listingRef = db.collection('users').doc(user.id).collection('sellerListings').doc()
      batch.set(listingRef, {
        title: listing.title,
        description: listing.description,
        sku: listing.sku,
        costs: listing.costs,
        desiredPrice: listing.desiredPrice,
        globalPrice: listing.globalPrice,
        categoryId: listing.categoryId,
        createdAt: listing.createdAt,
        updatedAt: listing.updatedAt
      })
    }

    // Migrate competitor listings
    for (const listing of user.competitorListings) {
      const listingRef = db.collection('users').doc(user.id).collection('competitorListings').doc()
      batch.set(listingRef, {
        title: listing.title,
        description: listing.description,
        brand: listing.brand,
        price: listing.price,
        imageUrl: listing.imageUrl,
        sellerName: listing.sellerName,
        rating: listing.rating,
        reviewCount: listing.reviewCount,
        badges: listing.badges,
        categoryId: listing.categoryId,
        sourceUrl: listing.sourceUrl,
        scrapedAt: listing.scrapedAt
      })
    }

    // Migrate screenshot OCRs
    for (const ocr of user.screenshotOCRs) {
      const ocrRef = db.collection('users').doc(user.id).collection('screenshotOCR').doc()
      batch.set(ocrRef, {
        rawText: ocr.rawText,
        extractedJson: ocr.extractedJson,
        status: ocr.status,
        filePath: ocr.filePath,
        reviewExpiresAt: ocr.reviewExpiresAt,
        createdAt: ocr.createdAt,
        updatedAt: ocr.updatedAt
      })
    }

    // Migrate vendor center data
    for (const vendorData of user.vendorCenterData) {
      const vendorDataRef = db.collection('users').doc(user.id).collection('vendorCenterData').doc()
      batch.set(vendorDataRef, {
        shopName: vendorData.shopName,
        orders: vendorData.orders,
        products: vendorData.products,
        promotions: vendorData.promotions,
        scrapedAt: vendorData.scrapedAt,
        createdAt: vendorData.createdAt,
        updatedAt: vendorData.updatedAt
      })
    }

    // Migrate marketplace data
    for (const marketData of user.marketplaceData) {
      const marketDataRef = db.collection('users').doc(user.id).collection('marketplaceData').doc()
      batch.set(marketDataRef, {
        region: marketData.region,
        domain: marketData.domain,
        products: marketData.products,
        scrapedAt: marketData.scrapedAt,
        createdAt: marketData.createdAt,
        updatedAt: marketData.updatedAt
      })

      // Migrate associated scraping sessions
      for (const session of marketData.scrapingSessions) {
        const sessionRef = db.collection('users').doc(user.id).collection('scrapingSessions').doc()
        batch.set(sessionRef, {
          type: session.type,
          domain: session.domain,
          status: session.status,
          startTime: session.startTime,
          endTime: session.endTime,
          itemsScraped: session.itemsScraped,
          errors: session.errors,
          rateLimit: session.rateLimit,
          marketplaceDataId: marketDataRef.id,
          createdAt: session.createdAt,
          updatedAt: session.updatedAt
        })
      }
    }

    // Migrate standalone scraping sessions
    for (const session of user.scrapingSessions) {
      // Skip sessions already migrated with marketplace data
      if (session.marketplaceDataId) continue

      const sessionRef = db.collection('users').doc(user.id).collection('scrapingSessions').doc()
      batch.set(sessionRef, {
        type: session.type,
        domain: session.domain,
        status: session.status,
        startTime: session.startTime,
        endTime: session.endTime,
        itemsScraped: session.itemsScraped,
        errors: session.errors,
        rateLimit: session.rateLimit,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt
      })
    }

    // Migrate data validation logs
    for (const log of user.dataValidationLogs) {
      const logRef = db.collection('dataValidationLogs').doc()
      batch.set(logRef, {
        userId: log.userId,
        dataType: log.dataType,
        dataId: log.dataId,
        validationRules: log.validationRules,
        validationResults: log.validationResults,
        isValid: log.isValid,
        errors: log.errors,
        warnings: log.warnings,
        createdAt: log.createdAt
      })
    }

    await batch.commit()
  }

  async migrateCategories() {
    console.log('Migrating categories...')

    const categories = await prisma.category.findMany()

    const batch = db.batch()

    for (const category of categories) {
      const categoryRef = db.collection('categories').doc(category.id)
      batch.set(categoryRef, {
        name: category.name,
        commissionPercent: category.commissionPercent,
        currencyCode: category.currencyCode,
        createdAt: category.createdAt,
        updatedAt: category.updatedAt
      })
    }

    await batch.commit()
    console.log(`Migrated ${categories.length} categories`)
  }

  async migrateRecommendations() {
    console.log('Migrating recommendations...')

    const recommendations = await prisma.recommendation.findMany({
      include: {
        sellerListing: true
      }
    })

    const batch = db.batch()

    for (const recommendation of recommendations) {
      const recommendationRef = db.collection('recommendations').doc()
      batch.set(recommendationRef, {
        userId: recommendation.sellerListing?.userId || '', // Need to get from related listing
        sellerListingId: recommendation.sellerListingId,
        recommendedPrice: recommendation.recommendedPrice,
        reasoning: recommendation.reasoning,
        alternatives: recommendation.alternatives,
        aiProvider: recommendation.aiProvider,
        confidence: recommendation.confidence,
        createdAt: recommendation.createdAt
      })
    }

    await batch.commit()
    console.log(`Migrated ${recommendations.length} recommendations`)
  }

  async migrateDataValidationLogs() {
    console.log('Migrating data validation logs...')

    const logs = await prisma.dataValidationLog.findMany({
      where: {
        userId: null // Only migrate logs not associated with users (already migrated above)
      }
    })

    const batch = db.batch()

    for (const log of logs) {
      const logRef = db.collection('dataValidationLogs').doc()
      batch.set(logRef, {
        userId: log.userId,
        dataType: log.dataType,
        dataId: log.dataId,
        validationRules: log.validationRules,
        validationResults: log.validationResults,
        isValid: log.isValid,
        errors: log.errors,
        warnings: log.warnings,
        createdAt: log.createdAt
      })
    }

    await batch.commit()
    console.log(`Migrated ${logs.length} data validation logs`)
  }

  async validateMigration() {
    console.log('Validating migration...')

    // Compare user counts
    const prismaUserCount = await prisma.user.count()
    const firebaseUsers = await db.collection('users').listDocuments()
    const firebaseUserCount = firebaseUsers.length

    console.log(`Prisma users: ${prismaUserCount}, Firebase users: ${firebaseUserCount}`)

    if (prismaUserCount !== firebaseUserCount) {
      console.warn('User count mismatch!')
    }

    // Compare category counts
    const prismaCategoryCount = await prisma.category.count()
    const firebaseCategories = await db.collection('categories').listDocuments()
    const firebaseCategoryCount = firebaseCategories.length

    console.log(`Prisma categories: ${prismaCategoryCount}, Firebase categories: ${firebaseCategoryCount}`)

    if (prismaCategoryCount !== firebaseCategoryCount) {
      console.warn('Category count mismatch!')
    }

    console.log('Migration validation completed')
  }

  async cleanup() {
    console.log('Cleaning up Prisma client...')
    await prisma.$disconnect()
  }
}

// CLI execution
async function main() {
  const command = process.argv[2]

  const migration = new DataMigration()

  try {
    switch (command) {
      case 'migrate':
        await migration.migrateAllData()
        break
      case 'validate':
        await migration.validateMigration()
        break
      case 'users':
        await migration.migrateUsers()
        break
      case 'categories':
        await migration.migrateCategories()
        break
      default:
        console.log('Usage: npm run migrate [migrate|validate|users|categories]')
        break
    }
  } catch (error) {
    console.error('Migration failed:', error)
    process.exit(1)
  } finally {
    await migration.cleanup()
  }
}

if (require.main === module) {
  main()
}