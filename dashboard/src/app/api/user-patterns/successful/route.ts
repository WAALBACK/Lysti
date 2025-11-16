import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const patternQuerySchema = z.object({
  category: z.string().optional(),
  fieldType: z.enum(['pricing', 'sku', 'specifications', 'title', 'description']).optional(),
  limit: z.number().min(1).max(100).default(50),
  minSuccessRate: z.number().min(0).max(1).default(0.5)
})

export async function GET(request: NextRequest) {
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
        success: true,
        data: [],
        message: 'Historical analysis not consented'
      })
    }

    const { searchParams } = new URL(request.url)
    const query = patternQuerySchema.parse({
      category: searchParams.get('category'),
      fieldType: searchParams.get('fieldType'),
      limit: searchParams.get('limit') ? parseInt(searchParams.get('limit')!) : 50,
      minSuccessRate: searchParams.get('minSuccessRate') ? parseFloat(searchParams.get('minSuccessRate')!) : 0.5
    })

    // Get successful patterns from user's historical data
    const patterns = await getSuccessfulPatterns(session.user.id, query)

    return NextResponse.json({ 
      success: true,
      data: patterns 
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid query parameters', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Get successful patterns error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * Get successful patterns from user's historical data
 */
async function getSuccessfulPatterns(userId: string, query: any) {
  try {
    // Get user's successful listings and extract patterns
    const successfulListings = await prisma.sellerListing.findMany({
      where: {
        userId,
        // Add conditions for successful listings (you might need to add success metrics to the schema)
      },
      include: {
        category: true,
        recommendations: {
          where: {
            confidence: { gte: query.minSuccessRate }
          }
        }
      },
      take: query.limit,
      orderBy: {
        updatedAt: 'desc'
      }
    })

    // Analyze patterns from successful listings
    const patterns = []
    const patternMap = new Map()

    for (const listing of successfulListings) {
      // Extract pricing patterns
      if (!query.fieldType || query.fieldType === 'pricing') {
        if (listing.globalPrice && listing.desiredPrice) {
          const pricingPattern = {
            type: 'pricing',
            category: listing.category.name,
            pattern: {
              priceRatio: listing.globalPrice / listing.desiredPrice,
              priceRange: getPriceRange(listing.globalPrice),
              currency: 'NGN' // Default, should be dynamic
            },
            successRate: calculateSuccessRate(listing),
            frequency: 1,
            lastUsed: listing.updatedAt,
            metadata: {
              listingId: listing.id,
              actualPrice: listing.globalPrice,
              desiredPrice: listing.desiredPrice
            }
          }

          const key = `pricing_${listing.category.name}_${pricingPattern.pattern.priceRange}`
          if (patternMap.has(key)) {
            const existing = patternMap.get(key)
            existing.frequency += 1
            existing.successRate = (existing.successRate + pricingPattern.successRate) / 2
            existing.lastUsed = listing.updatedAt > existing.lastUsed ? listing.updatedAt : existing.lastUsed
          } else {
            patternMap.set(key, pricingPattern)
          }
        }
      }

      // Extract SKU patterns
      if (!query.fieldType || query.fieldType === 'sku') {
        if (listing.sku) {
          const skuPattern = {
            type: 'sku',
            category: listing.category.name,
            pattern: {
              format: extractSKUFormat(listing.sku),
              length: listing.sku.length,
              hasNumbers: /\d/.test(listing.sku),
              hasLetters: /[a-zA-Z]/.test(listing.sku)
            },
            successRate: calculateSuccessRate(listing),
            frequency: 1,
            lastUsed: listing.updatedAt,
            metadata: {
              listingId: listing.id,
              exampleSKU: listing.sku
            }
          }

          const key = `sku_${listing.category.name}_${skuPattern.pattern.format}`
          if (patternMap.has(key)) {
            const existing = patternMap.get(key)
            existing.frequency += 1
            existing.successRate = (existing.successRate + skuPattern.successRate) / 2
            existing.lastUsed = listing.updatedAt > existing.lastUsed ? listing.updatedAt : existing.lastUsed
          } else {
            patternMap.set(key, skuPattern)
          }
        }
      }

      // Extract title patterns
      if (!query.fieldType || query.fieldType === 'title') {
        if (listing.title) {
          const titlePattern = {
            type: 'title',
            category: listing.category.name,
            pattern: {
              length: listing.title.length,
              wordCount: listing.title.split(' ').length,
              hasNumbers: /\d/.test(listing.title),
              hasBrand: extractBrandFromTitle(listing.title),
              structure: analyzeTitleStructure(listing.title)
            },
            successRate: calculateSuccessRate(listing),
            frequency: 1,
            lastUsed: listing.updatedAt,
            metadata: {
              listingId: listing.id,
              exampleTitle: listing.title.substring(0, 50) + '...'
            }
          }

          const key = `title_${listing.category.name}_${titlePattern.pattern.structure}`
          if (patternMap.has(key)) {
            const existing = patternMap.get(key)
            existing.frequency += 1
            existing.successRate = (existing.successRate + titlePattern.successRate) / 2
            existing.lastUsed = listing.updatedAt > existing.lastUsed ? listing.updatedAt : existing.lastUsed
          } else {
            patternMap.set(key, titlePattern)
          }
        }
      }

      // Extract description patterns
      if (!query.fieldType || query.fieldType === 'description') {
        if (listing.description) {
          const descriptionPattern = {
            type: 'description',
            category: listing.category.name,
            pattern: {
              length: listing.description.length,
              wordCount: listing.description.split(' ').length,
              hasFeatures: /features?:/i.test(listing.description),
              hasSpecifications: /specifications?:/i.test(listing.description),
              hasBenefits: /benefits?:/i.test(listing.description),
              structure: analyzeDescriptionStructure(listing.description)
            },
            successRate: calculateSuccessRate(listing),
            frequency: 1,
            lastUsed: listing.updatedAt,
            metadata: {
              listingId: listing.id,
              exampleDescription: listing.description.substring(0, 100) + '...'
            }
          }

          const key = `description_${listing.category.name}_${descriptionPattern.pattern.structure}`
          if (patternMap.has(key)) {
            const existing = patternMap.get(key)
            existing.frequency += 1
            existing.successRate = (existing.successRate + descriptionPattern.successRate) / 2
            existing.lastUsed = listing.updatedAt > existing.lastUsed ? listing.updatedAt : existing.lastUsed
          } else {
            patternMap.set(key, descriptionPattern)
          }
        }
      }
    }

    // Convert map to array and filter by success rate
    const filteredPatterns = Array.from(patternMap.values())
      .filter(pattern => pattern.successRate >= query.minSuccessRate)
      .sort((a, b) => {
        // Sort by success rate and frequency
        const scoreA = (a.successRate * 0.7) + (a.frequency * 0.3)
        const scoreB = (b.successRate * 0.7) + (b.frequency * 0.3)
        return scoreB - scoreA
      })

    return filteredPatterns
  } catch (error) {
    console.error('Error getting successful patterns:', error)
    return []
  }
}

// Helper functions
function calculateSuccessRate(listing: any): number {
  // This is a simplified success rate calculation
  // In a real system, you'd have metrics like views, conversions, sales, etc.
  let score = 0.5 // Base score

  // If listing has recommendations with high confidence, increase score
  if (listing.recommendations && listing.recommendations.length > 0) {
    const avgConfidence = listing.recommendations.reduce((sum: number, rec: any) => sum + (rec.confidence || 0), 0) / listing.recommendations.length
    score += avgConfidence * 0.3
  }

  // If listing has been updated recently (active management), increase score
  const daysSinceUpdate = (Date.now() - new Date(listing.updatedAt).getTime()) / (1000 * 60 * 60 * 24)
  if (daysSinceUpdate < 30) {
    score += 0.2
  }

  return Math.min(score, 1.0)
}

function getPriceRange(price: number): string {
  if (price < 10000) return 'low'
  if (price < 50000) return 'medium'
  if (price < 100000) return 'high'
  return 'premium'
}

function extractSKUFormat(sku: string): string {
  // Analyze SKU format patterns
  if (/^[A-Z]{2,4}\d{3,6}$/.test(sku)) return 'letters_numbers'
  if (/^[A-Z]+$/.test(sku)) return 'letters_only'
  if (/^\d+$/.test(sku)) return 'numbers_only'
  if (/^[A-Z]+-\d+$/.test(sku)) return 'letters_dash_numbers'
  return 'mixed'
}

function extractBrandFromTitle(title: string): boolean {
  // Simple brand detection - in reality, you'd have a brand database
  const commonBrands = ['Samsung', 'Apple', 'Nike', 'Adidas', 'Sony', 'LG', 'HP', 'Dell']
  return commonBrands.some(brand => title.toLowerCase().includes(brand.toLowerCase()))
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