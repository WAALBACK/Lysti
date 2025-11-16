import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const trackSuccessSchema = z.object({
  fieldType: z.enum(['pricing', 'sku', 'specifications', 'title', 'description']),
  category: z.string(),
  recommendation: z.object({
    value: z.any(),
    source: z.string(),
    confidence: z.number().min(0).max(1)
  }),
  outcome: z.enum(['applied', 'modified', 'rejected']),
  productData: z.record(z.any()),
  timestamp: z.string()
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user has consented to historical analysis
    const privacySettings = await prisma.sellerData.findFirst({
      where: {
        userId: session.user.id,
        type: 'privacy_settings'
      }
    })

    if (!privacySettings || !(privacySettings.data as any)?.historicalAnalysisConsent) {
      return NextResponse.json({ 
        success: false,
        message: 'Historical analysis not consented'
      }, { status: 403 })
    }

    const body = await request.json()
    const trackingData = trackSuccessSchema.parse(body)

    // Store the tracking data
    const savedTracking = await prisma.sellerData.create({
      data: {
        userId: session.user.id,
        type: 'recommendation_tracking',
        data: {
          ...trackingData,
          trackedAt: new Date().toISOString(),
          sessionId: generateSessionId()
        }
      }
    })

    // Update user patterns based on the outcome
    await updateUserPatterns(session.user.id, trackingData)

    // If the recommendation was successful, update success patterns
    if (trackingData.outcome === 'applied' || trackingData.outcome === 'modified') {
      await updateSuccessPatterns(session.user.id, trackingData)
    }

    return NextResponse.json({ 
      success: true,
      data: {
        trackingId: savedTracking.id,
        message: 'Recommendation success tracked successfully'
      }
    }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Track recommendation success error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * Update user patterns based on recommendation outcome
 */
async function updateUserPatterns(userId: string, trackingData: any) {
  try {
    const patternKey = `${trackingData.category}_${trackingData.fieldType}`
    
    // Get existing patterns
    const existingPatterns = await prisma.sellerData.findFirst({
      where: {
        userId,
        type: 'user_patterns'
      }
    })

    let patterns = existingPatterns ? (existingPatterns.data as any) : {}
    
    if (!patterns[patternKey]) {
      patterns[patternKey] = {
        totalRecommendations: 0,
        appliedRecommendations: 0,
        modifiedRecommendations: 0,
        rejectedRecommendations: 0,
        averageConfidence: 0,
        lastUpdated: new Date().toISOString(),
        sources: {}
      }
    }

    const pattern = patterns[patternKey]
    
    // Update counters
    pattern.totalRecommendations += 1
    if (trackingData.outcome === 'applied') {
      pattern.appliedRecommendations += 1
    } else if (trackingData.outcome === 'modified') {
      pattern.modifiedRecommendations += 1
    } else if (trackingData.outcome === 'rejected') {
      pattern.rejectedRecommendations += 1
    }

    // Update average confidence
    pattern.averageConfidence = (
      (pattern.averageConfidence * (pattern.totalRecommendations - 1)) + 
      trackingData.recommendation.confidence
    ) / pattern.totalRecommendations

    // Track source performance
    const source = trackingData.recommendation.source
    if (!pattern.sources[source]) {
      pattern.sources[source] = {
        total: 0,
        applied: 0,
        modified: 0,
        rejected: 0
      }
    }
    
    pattern.sources[source].total += 1
    pattern.sources[source][trackingData.outcome] += 1

    pattern.lastUpdated = new Date().toISOString()

    // Save updated patterns
    await prisma.sellerData.upsert({
      where: {
        userId_type: {
          userId,
          type: 'user_patterns'
        }
      },
      update: {
        data: patterns,
        updatedAt: new Date()
      },
      create: {
        userId,
        type: 'user_patterns',
        data: patterns
      }
    })

  } catch (error) {
    console.error('Error updating user patterns:', error)
  }
}

/**
 * Update success patterns for applied/modified recommendations
 */
async function updateSuccessPatterns(userId: string, trackingData: any) {
  try {
    const successKey = `${trackingData.category}_${trackingData.fieldType}_success`
    
    // Get existing success patterns
    const existingSuccess = await prisma.sellerData.findFirst({
      where: {
        userId,
        type: 'success_patterns'
      }
    })

    let successPatterns = existingSuccess ? (existingSuccess.data as any) : {}
    
    if (!successPatterns[successKey]) {
      successPatterns[successKey] = {
        patterns: [],
        lastUpdated: new Date().toISOString()
      }
    }

    // Extract pattern from the recommendation
    const pattern = extractPattern(trackingData)
    if (pattern) {
      // Check if similar pattern exists
      const existingPatternIndex = successPatterns[successKey].patterns.findIndex(
        (p: any) => isSimilarPattern(p, pattern)
      )

      if (existingPatternIndex >= 0) {
        // Update existing pattern
        const existing = successPatterns[successKey].patterns[existingPatternIndex]
        existing.frequency += 1
        existing.lastUsed = new Date().toISOString()
        existing.successRate = calculatePatternSuccessRate(existing)
      } else {
        // Add new pattern
        successPatterns[successKey].patterns.push({
          ...pattern,
          frequency: 1,
          lastUsed: new Date().toISOString(),
          successRate: trackingData.outcome === 'applied' ? 1.0 : 0.8, // Modified gets slightly lower score
          createdAt: new Date().toISOString()
        })
      }

      // Keep only top 20 patterns per category/field type
      successPatterns[successKey].patterns = successPatterns[successKey].patterns
        .sort((a: any, b: any) => {
          const scoreA = (a.successRate * 0.7) + (a.frequency * 0.3)
          const scoreB = (b.successRate * 0.7) + (b.frequency * 0.3)
          return scoreB - scoreA
        })
        .slice(0, 20)

      successPatterns[successKey].lastUpdated = new Date().toISOString()

      // Save updated success patterns
      await prisma.sellerData.upsert({
        where: {
          userId_type: {
            userId,
            type: 'success_patterns'
          }
        },
        update: {
          data: successPatterns,
          updatedAt: new Date()
        },
        create: {
          userId,
          type: 'success_patterns',
          data: successPatterns
        }
      })
    }

  } catch (error) {
    console.error('Error updating success patterns:', error)
  }
}

/**
 * Extract pattern from tracking data
 */
function extractPattern(trackingData: any) {
  const { fieldType, recommendation, productData } = trackingData

  switch (fieldType) {
    case 'pricing':
      return {
        type: 'pricing',
        value: recommendation.value,
        priceRange: getPriceRange(recommendation.value),
        source: recommendation.source,
        confidence: recommendation.confidence,
        productContext: {
          hasCompetitorData: !!productData.competitorData,
          category: trackingData.category
        }
      }

    case 'sku':
      return {
        type: 'sku',
        format: extractSKUFormat(recommendation.value),
        length: recommendation.value.length,
        source: recommendation.source,
        confidence: recommendation.confidence,
        productContext: {
          brand: productData.brand,
          category: trackingData.category
        }
      }

    case 'specifications':
      return {
        type: 'specifications',
        specType: categorizeSpecification(recommendation.value),
        length: recommendation.value.length,
        source: recommendation.source,
        confidence: recommendation.confidence,
        productContext: {
          category: trackingData.category
        }
      }

    case 'title':
      return {
        type: 'title',
        structure: analyzeTitleStructure(recommendation.value),
        length: recommendation.value.length,
        wordCount: recommendation.value.split(' ').length,
        source: recommendation.source,
        confidence: recommendation.confidence,
        productContext: {
          category: trackingData.category
        }
      }

    case 'description':
      return {
        type: 'description',
        structure: analyzeDescriptionStructure(recommendation.value),
        length: recommendation.value.length,
        wordCount: recommendation.value.split(' ').length,
        source: recommendation.source,
        confidence: recommendation.confidence,
        productContext: {
          category: trackingData.category
        }
      }

    default:
      return null
  }
}

// Helper functions
function generateSessionId(): string {
  return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15)
}

function getPriceRange(price: number): string {
  if (price < 10000) return 'low'
  if (price < 50000) return 'medium'
  if (price < 100000) return 'high'
  return 'premium'
}

function extractSKUFormat(sku: string): string {
  if (/^[A-Z]{2,4}\d{3,6}$/.test(sku)) return 'letters_numbers'
  if (/^[A-Z]+$/.test(sku)) return 'letters_only'
  if (/^\d+$/.test(sku)) return 'numbers_only'
  if (/^[A-Z]+-\d+$/.test(sku)) return 'letters_dash_numbers'
  return 'mixed'
}

function categorizeSpecification(spec: string): string {
  if (/color|colour/i.test(spec)) return 'color'
  if (/size|dimension/i.test(spec)) return 'size'
  if (/weight/i.test(spec)) return 'weight'
  if (/material/i.test(spec)) return 'material'
  if (/feature/i.test(spec)) return 'feature'
  return 'general'
}

function analyzeTitleStructure(title: string): string {
  const words = title.split(' ')
  if (words.length <= 3) return 'short'
  if (words.length <= 6) return 'medium'
  if (words.length <= 10) return 'long'
  return 'very_long'
}

function analyzeDescriptionStructure(description: string): string {
  const words = description.split(' ')
  if (words.length <= 20) return 'brief'
  if (words.length <= 50) return 'moderate'
  if (words.length <= 100) return 'detailed'
  return 'comprehensive'
}

function isSimilarPattern(pattern1: any, pattern2: any): boolean {
  // Simple similarity check - in production, you'd want more sophisticated matching
  return pattern1.type === pattern2.type && 
         JSON.stringify(pattern1.productContext) === JSON.stringify(pattern2.productContext)
}

function calculatePatternSuccessRate(pattern: any): number {
  // Simple success rate calculation based on frequency and recency
  const baseRate = 0.8
  const frequencyBonus = Math.min(pattern.frequency * 0.05, 0.2)
  return Math.min(baseRate + frequencyBonus, 1.0)
}