import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { FirestoreService } from '@/services/firestore-service'
import { aiService } from '@/services/aiService'
import { z } from 'zod'
import { getCommissionRate, getCountryByCode } from '@/lib/countryUtils'
import { JumiaCountry } from '@/types/index'

const priceRecommendationSchema = z.object({
  buyingPrice: z.number().positive(),
  shippingCost: z.number().min(0).default(0),
  packagingCost: z.number().min(0).default(0),
  commissionPercent: z.number().min(0).max(100).optional(),
  desiredPrice: z.number().positive().optional(),
  categoryId: z.string().optional(),
  competitorData: z.array(z.object({
    title: z.string(),
    price: z.number(),
    rating: z.number().optional(),
    reviewCount: z.number().optional()
  })).optional(),
  sellerListingId: z.string().optional(),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const {
      buyingPrice,
      shippingCost,
      packagingCost,
      commissionPercent: providedCommissionPercent,
      desiredPrice,
      categoryId,
      competitorData,
      sellerListingId
    } = priceRecommendationSchema.parse(body)

    // Get user data for country and commission calculation
    const firestoreService = new FirestoreService()
    const user = await firestoreService.getUserById(session.user.id)

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Get category name for commission calculation
    let categoryName = 'General'
    if (categoryId) {
      const category = await firestoreService.getCategory(categoryId)
      if (category) {
        categoryName = category.name
      }
    }

    // Calculate commission rate based on user's country and category
    const userCountryCode = user.countryCode || 'KE'
    const commissionPercent = providedCommissionPercent || getCommissionRate(userCountryCode, categoryName)

    // Calculate break-even price
    const totalCosts = buyingPrice + shippingCost + packagingCost
    const breakEvenPrice = totalCosts / (1 - commissionPercent / 100)

    // Get competitor stats if not provided
    let competitorStats: any[] = []
    if (competitorData && competitorData.length > 0) {
      competitorStats = competitorData.map(c => ({
        id: c.title, // Use title as ID for provided data
        productTitle: c.title,
        title: c.title,
        price: c.price,
        rating: c.rating || undefined,
        reviewCount: c.reviewCount || undefined,
        url: '',
        extractedAt: new Date()
      }))
    } else if (categoryId) {
      const competitors = await firestoreService.getCompetitorListings(session.user.id, categoryId, 20)

      // Filter by last 30 days
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      const recentCompetitors = competitors.filter(c => c.scrapedAt && c.scrapedAt >= thirtyDaysAgo)

      competitorStats = recentCompetitors.map(c => ({
        id: c.id,
        productTitle: c.title,
        title: c.title,
        price: c.price,
        rating: c.rating || undefined,
        reviewCount: c.reviewCount || undefined,
        url: c.sourceUrl || '',
        extractedAt: c.scrapedAt || new Date()
      }))
    }

    // Calculate competitor statistics
    let avgPrice = 0
    let medianPrice = 0
    let sampleCount = 0

    if (competitorStats && competitorStats.length > 0) {
      const prices = competitorStats.map(c => c.price).sort((a, b) => a - b)
      avgPrice = prices.reduce((sum, price) => sum + price, 0) / prices.length
      medianPrice = prices.length % 2 === 0
        ? (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2
        : prices[Math.floor(prices.length / 2)]
      sampleCount = prices.length
    }

    // Category name already retrieved above

    // Build AI prompt data
    const countryObj = getCountryByCode(userCountryCode)
    const aiRequestData = {
      userProduct: {
        title: 'User Product', // Will be updated if sellerListingId provided
        price: desiredPrice || breakEvenPrice,
        category: categoryName,
        url: '',
        extractedAt: Date.now(),
        country: countryObj.name as JumiaCountry
      } as any, // Cast to bypass type checking
      competitors: competitorStats || [],
      context: {
        profitMargin: desiredPrice ? ((desiredPrice - totalCosts) / desiredPrice) * 100 : undefined,
        buyingPrice,
        shippingCost,
        packagingCost,
        commissionPercent,
        breakEvenPrice,
        avgPrice,
        medianPrice,
        sampleCount
      }
    }

    // Get AI recommendation
    const aiResponse = await aiService.generateRecommendations(aiRequestData)

    // Save recommendation to database if sellerListingId provided
    let savedRecommendationId = null
    if (sellerListingId && aiResponse.recommendations.length > 0) {
      const bestRecommendation = aiResponse.recommendations[0]

      savedRecommendationId = await firestoreService.createRecommendation({
        userId: session.user.id,
        sellerListingId,
        recommendedPrice: parseFloat(bestRecommendation.suggestedValue || breakEvenPrice.toString()),
        reasoning: bestRecommendation.description,
        alternatives: aiResponse.recommendations.slice(1).map(r => ({
          price: parseFloat(r.suggestedValue || '0'),
          reasoning: r.description || r.title
        })),
        aiProvider: 'openai', // Default provider
        confidence: bestRecommendation.confidence || 80
      })

      // Create notification for new recommendation
      await firestoreService.addNotification(session.user.id, {
        type: 'activity_export', // Using existing type, could add new one
        title: 'AI Price Recommendation Ready',
        message: `New price recommendation available for your listing: ${bestRecommendation.title}`,
        priority: 'medium',
        isRead: false,
        isDismissed: false,
        metadata: {
          recommendationId: savedRecommendationId,
          sellerListingId,
          recommendedPrice: parseFloat(bestRecommendation.suggestedValue || breakEvenPrice.toString())
        }
      })
    }

    // Return response
    return NextResponse.json({
      recommendedPrice: parseFloat(aiResponse.recommendations[0]?.suggestedValue || breakEvenPrice.toString()),
      reasoning: aiResponse.recommendations[0]?.description || 'Based on competitor analysis and cost structure',
      alternatives: aiResponse.recommendations.slice(1).map(r => ({
        price: parseFloat(r.suggestedValue || '0'),
        label: r.title,
        expectedImpact: r.impact
      })),
      competitorStats: {
        average: avgPrice,
        median: medianPrice,
        sampleSize: sampleCount
      },
      breakEvenPrice,
      commissionPercent,
      marginAtRecommended: aiResponse.recommendations[0]?.impact?.profit || 0,
      overallScore: aiResponse.overallScore,
      keyInsights: aiResponse.keyInsights,
      savedRecommendationId
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Price recommendation error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}