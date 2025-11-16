import { onDocumentCreated, onDocumentUpdated } from 'firebase-functions/v2/firestore'
import { onCall, HttpsError } from 'firebase-functions/v2/https'
import { onSchedule } from 'firebase-functions/v2/scheduler'
import { getFirestore } from 'firebase-admin/firestore'
import { getAuth } from 'firebase-admin/auth'
import { getStorage } from 'firebase-admin/storage'

// Initialize Firebase Admin
import { initializeApp } from 'firebase-admin/app'
initializeApp()

const db = getFirestore()
const auth = getAuth()
const storage = getStorage()

// OCR Processing Function
export const processOCR = onDocumentCreated(
  'users/{userId}/screenshotOCR/{ocrId}',
  async (event) => {
    const { userId, ocrId } = event.params
    const ocrData = event.data?.data()

    if (!ocrData || ocrData.status !== 'pending_review') {
      return
    }

    try {
      console.log(`Processing OCR for user ${userId}, OCR ID ${ocrId}`)

      // Process OCR text extraction (placeholder - integrate with actual OCR service)
      const extractedData = await extractStructuredData(ocrData.rawText)

      // Update document with results
      await db.doc(`users/${userId}/screenshotOCR/${ocrId}`).update({
        extractedJson: extractedData,
        status: 'processed',
        updatedAt: new Date()
      })

      // Create notification
      await db.collection(`users/${userId}/notifications`).add({
        type: 'ocr_processing',
        title: 'OCR Processing Complete',
        message: 'Your screenshot has been processed successfully',
        priority: 'medium',
        isRead: false,
        createdAt: new Date(),
        updatedAt: new Date()
      })

      console.log(`OCR processing completed for user ${userId}, OCR ID ${ocrId}`)
    } catch (error) {
      console.error('OCR processing failed:', error)

      await db.doc(`users/${userId}/screenshotOCR/${ocrId}`).update({
        status: 'failed',
        updatedAt: new Date()
      })

      // Create error notification
      await db.collection(`users/${userId}/notifications`).add({
        type: 'system_error',
        title: 'OCR Processing Failed',
        message: 'Failed to process your screenshot. Please try again.',
        priority: 'high',
        isRead: false,
        createdAt: new Date(),
        updatedAt: new Date()
      })
    }
  }
)

// AI Recommendation Function
export const generateRecommendation = onCall(
  { cors: true },
  async (request) => {
    // Verify authentication
    if (!request.auth) {
      throw new HttpsError('unauthenticated', 'User must be authenticated')
    }

    const { sellerListingId } = request.data
    const userId = request.auth.uid

    if (!sellerListingId) {
      throw new HttpsError('invalid-argument', 'sellerListingId is required')
    }

    try {
      console.log(`Generating recommendation for user ${userId}, listing ${sellerListingId}`)

      // Get seller listing data
      const listingDoc = await db.doc(`users/${userId}/sellerListings/${sellerListingId}`).get()
      if (!listingDoc.exists) {
        throw new HttpsError('not-found', 'Seller listing not found')
      }

      const listingData = listingDoc.data()

      // Get competitor data for analysis
      const competitorQuery = db.collection(`users/${userId}/competitorListings`)
        .where('categoryId', '==', listingData?.categoryId)
        .orderBy('scrapedAt', 'desc')
        .limit(10)

      const competitorDocs = await competitorQuery.get()
      const competitorData = competitorDocs.docs.map(doc => doc.data())

      // Generate AI recommendation
      const recommendation = await generateAIRecommendation(listingData, competitorData)

      // Save recommendation
      const recommendationRef = await db.collection('recommendations').add({
        userId,
        sellerListingId,
        recommendedPrice: recommendation.price,
        reasoning: recommendation.reasoning,
        alternatives: recommendation.alternatives,
        aiProvider: 'openai',
        confidence: recommendation.confidence,
        createdAt: new Date()
      })

      console.log(`Recommendation generated for user ${userId}, listing ${sellerListingId}`)

      return {
        recommendationId: recommendationRef.id,
        ...recommendation
      }
    } catch (error) {
      console.error('Recommendation generation failed:', error)
      if (error instanceof HttpsError) {
        throw error
      }
      throw new HttpsError('internal', 'Failed to generate recommendation')
    }
  }
)

// Data Cleanup Function
export const cleanupExpiredData = onSchedule('every 24 hours', async () => {
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7)

  console.log('Starting cleanup of expired data...')

  try {
    // Clean up expired OCR data
    const expiredOCRQuery = db.collectionGroup('screenshotOCR')
      .where('reviewExpiresAt', '<=', sevenDaysAgo)

    const expiredOCRDocs = await expiredOCRQuery.get()

    const batch = db.batch()
    expiredOCRDocs.docs.forEach(doc => {
      batch.delete(doc.ref)
    })

    if (expiredOCRDocs.size > 0) {
      await batch.commit()
      console.log(`Cleaned up ${expiredOCRDocs.size} expired OCR documents`)
    }

    // Clean up old notifications (older than 30 days)
    const thirtyDaysAgo = new Date()
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

    const oldNotificationsQuery = db.collectionGroup('notifications')
      .where('createdAt', '<=', thirtyDaysAgo)
      .where('isRead', '==', true)

    const oldNotificationDocs = await oldNotificationsQuery.get()

    const notificationBatch = db.batch()
    oldNotificationDocs.docs.forEach(doc => {
      notificationBatch.delete(doc.ref)
    })

    if (oldNotificationDocs.size > 0) {
      await notificationBatch.commit()
      console.log(`Cleaned up ${oldNotificationDocs.size} old notifications`)
    }

    console.log('Data cleanup completed successfully')
  } catch (error) {
    console.error('Data cleanup failed:', error)
  }
})

// Process scraping session completion
export const processScrapingCompletion = onDocumentUpdated(
  'users/{userId}/scrapingSessions/{sessionId}',
  async (event) => {
    const { userId, sessionId } = event.params
    const newData = event.data?.after.data()
    const previousData = event.data?.before.data()

    // Only process if status changed to 'completed' or 'failed'
    if (!newData || previousData?.status === newData.status) {
      return
    }

    if (newData.status === 'completed' || newData.status === 'failed') {
      try {
        console.log(`Processing scraping session completion for user ${userId}, session ${sessionId}`)

        // Create notification
        const notificationType = newData.status === 'completed' ? 'activity_export' : 'system_error'
        const title = newData.status === 'completed'
          ? 'Scraping Session Completed'
          : 'Scraping Session Failed'
        const message = newData.status === 'completed'
          ? `Successfully scraped ${newData.itemsScraped || 0} items from ${newData.domain}`
          : `Failed to scrape data from ${newData.domain}. ${newData.errors?.length || 0} errors occurred.`

        await db.collection(`users/${userId}/notifications`).add({
          type: notificationType,
          title,
          message,
          priority: newData.status === 'completed' ? 'medium' : 'high',
          isRead: false,
          createdAt: new Date(),
          updatedAt: new Date(),
          metadata: {
            sessionId,
            domain: newData.domain,
            itemsScraped: newData.itemsScraped || 0,
            errors: newData.errors?.length || 0
          }
        })

        console.log(`Notification created for scraping session ${sessionId}`)
      } catch (error) {
        console.error('Failed to process scraping completion:', error)
      }
    }
  }
)

// Helper Functions

async function extractStructuredData(rawText: string): Promise<Record<string, any>> {
  // Placeholder for OCR text processing
  // In a real implementation, this would use AI/ML services to extract structured data
  // For now, return a basic structure

  console.log('Extracting structured data from OCR text...')

  // Basic keyword extraction (placeholder logic)
  const extractedData: Record<string, any> = {
    title: '',
    price: null,
    description: '',
    specifications: {},
    extractedAt: new Date()
  }

  // Simple text analysis (this would be replaced with proper NLP/AI processing)
  const lines = rawText.split('\n').map(line => line.trim()).filter(line => line.length > 0)

  for (const line of lines) {
    // Look for price patterns
    const priceMatch = line.match(/\$?(\d+(?:\.\d{2})?)/)
    if (priceMatch && !extractedData.price) {
      extractedData.price = parseFloat(priceMatch[1])
    }

    // Look for title-like content (first substantial line)
    if (!extractedData.title && line.length > 10 && line.length < 100) {
      extractedData.title = line
    }

    // Add to description
    if (extractedData.description.length < 500) {
      extractedData.description += line + ' '
    }
  }

  extractedData.description = extractedData.description.trim()

  return extractedData
}

async function generateAIRecommendation(
  listingData: any,
  competitorData: any[]
): Promise<{
  price: number
  reasoning: string
  alternatives: Array<{ price: number; reasoning: string }>
  confidence: number
}> {
  // Placeholder for AI recommendation logic
  // In a real implementation, this would use OpenAI, Claude, or other AI services

  console.log('Generating AI recommendation...')

  const currentPrice = listingData.desiredPrice || listingData.globalPrice || 0
  const costs = listingData.costs || {}
  const totalCost = (costs.buyingPrice || 0) + (costs.shippingCost || 0) + (costs.packagingCost || 0)

  // Calculate competitor average price
  const competitorPrices = competitorData
    .map(c => c.price)
    .filter(p => p > 0)

  const avgCompetitorPrice = competitorPrices.length > 0
    ? competitorPrices.reduce((sum, price) => sum + price, 0) / competitorPrices.length
    : currentPrice

  // Simple recommendation logic (placeholder)
  const recommendedPrice = Math.max(totalCost * 1.3, avgCompetitorPrice * 0.95)
  const margin = ((recommendedPrice - totalCost) / recommendedPrice) * 100

  const reasoning = `Based on competitor analysis and your costs of $${totalCost.toFixed(2)}, ` +
    `recommended price of $${recommendedPrice.toFixed(2)} provides a ${margin.toFixed(1)}% margin. ` +
    `Average competitor price is $${avgCompetitorPrice.toFixed(2)}.`

  const alternatives = [
    {
      price: recommendedPrice * 0.95,
      reasoning: 'Conservative pricing for higher sales volume'
    },
    {
      price: recommendedPrice * 1.05,
      reasoning: 'Premium pricing for higher margins'
    }
  ]

  return {
    price: Math.round(recommendedPrice * 100) / 100, // Round to 2 decimal places
    reasoning,
    alternatives,
    confidence: 0.75 // Placeholder confidence score
  }
}