import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const profitCalculationSchema = z.object({
  productData: z.object({
    url: z.string().url(),
    productName: z.string().optional(),
    price: z.number().positive(),
    originalPrice: z.number().optional(),
    discount: z.number().optional(),
    commission: z.number().optional(),
    category: z.string().optional(),
    sku: z.string().optional()
  }),
  calculation: z.object({
    costPrice: z.number().min(0),
    sellingPrice: z.number().positive(),
    shippingCost: z.number().min(0).default(0),
    packagingCost: z.number().min(0).default(0),
    additionalCosts: z.number().min(0).default(0),
    commissionRate: z.number().min(0).max(100),
    commissionAmount: z.number().min(0),
    totalCosts: z.number().min(0),
    netProfit: z.number(),
    profitMargin: z.number(),
    roi: z.number(),
    breakevenPrice: z.number().min(0),
    efficiencyScore: z.number().min(0).max(100).optional(),
    riskLevel: z.enum(['low', 'medium', 'high']).optional(),
    profitabilityStatus: z.string().optional()
  }),
  timestamp: z.number(),
  syncId: z.string().optional()
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { productData, calculation, timestamp, syncId } = profitCalculationSchema.parse(body)

    // Check for recent duplicate calculations
    const recentCalculation = await prisma.sellerData.findFirst({
      where: {
        userId: session.user.id,
        type: 'profit_calculation',
        data: {
          path: ['productData', 'url'],
          equals: productData.url
        },
        createdAt: {
          gte: new Date(Date.now() - 2 * 60 * 1000) // Within last 2 minutes
        }
      }
    })

    if (recentCalculation) {
      return NextResponse.json({
        message: 'Recent calculation exists',
        data: recentCalculation
      })
    }

    // Find or create category if provided
    let categoryId = null
    if (productData.category) {
      let category = await prisma.category.findFirst({
        where: { 
          name: { 
            contains: productData.category, 
            mode: 'insensitive' 
          } 
        }
      })

      if (!category) {
        category = await prisma.category.create({
          data: {
            name: productData.category,
            commissionPercent: calculation.commissionRate,
            currencyCode: 'KES' // Default, should be dynamic based on user location
          }
        })
      }
      categoryId = category.id
    }

    // Create seller listing if it doesn't exist
    let sellerListing = await prisma.sellerListing.findFirst({
      where: {
        userId: session.user.id,
        title: productData.productName || 'Unknown Product'
      }
    })

    if (!sellerListing && categoryId) {
      sellerListing = await prisma.sellerListing.create({
        data: {
          userId: session.user.id,
          title: productData.productName || 'Unknown Product',
          description: `Product from ${productData.url}`,
          sku: productData.sku || null,
          costs: {
            buyingPrice: calculation.costPrice,
            shippingCost: calculation.shippingCost,
            packagingCost: calculation.packagingCost,
            additionalCosts: calculation.additionalCosts
          },
          desiredPrice: calculation.sellingPrice,
          globalPrice: productData.price,
          categoryId
        }
      })
    }

    // Store profit calculation
    const profitCalculationData = await prisma.sellerData.create({
      data: {
        userId: session.user.id,
        type: 'profit_calculation',
        data: JSON.stringify({
          productData,
          calculation,
          timestamp,
          syncId: syncId || `calc_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          sellerListingId: sellerListing?.id,
          calculatedAt: new Date().toISOString()
        })
      }
    })

    // Create AI recommendation if seller listing exists
    if (sellerListing) {
      const recommendationData = generateProfitRecommendation(calculation)
      
      await prisma.recommendation.create({
        data: {
          sellerListingId: sellerListing.id,
          recommendedPrice: recommendationData.recommendedPrice,
          reasoning: recommendationData.reasoning,
          alternatives: recommendationData.alternatives,
          aiProvider: 'internal',
          confidence: recommendationData.confidence
        }
      })
    }

    return NextResponse.json({
      message: 'Profit calculation stored successfully',
      data: {
        id: profitCalculationData.id,
        sellerListingId: sellerListing?.id,
        calculation: calculation,
        recommendations: sellerListing ? await getLatestRecommendations(sellerListing.id) : null
      }
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Profit calculation storage error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Generate profit-based recommendations
function generateProfitRecommendation(calculation: any) {
  const { netProfit, profitMargin, roi, breakevenPrice, sellingPrice } = calculation
  
  let recommendedPrice = sellingPrice
  let reasoning = 'Current pricing is optimal'
  let confidence = 0.8
  const alternatives = []

  // Low profit scenarios
  if (netProfit < 0) {
    recommendedPrice = breakevenPrice * 1.2 // 20% above breakeven
    reasoning = 'Current price results in loss. Recommended price ensures 20% profit margin.'
    confidence = 0.9
    
    alternatives.push({
      price: breakevenPrice * 1.1,
      reason: 'Minimum viable price (10% profit)'
    })
    alternatives.push({
      price: breakevenPrice * 1.3,
      reason: 'Conservative pricing (30% profit)'
    })
  }
  // Low margin scenarios
  else if (profitMargin < 10) {
    recommendedPrice = sellingPrice * 1.15 // 15% increase
    reasoning = 'Low profit margin detected. Recommended 15% price increase to improve profitability.'
    confidence = 0.85
    
    alternatives.push({
      price: sellingPrice * 1.1,
      reason: 'Moderate increase (10%)'
    })
    alternatives.push({
      price: sellingPrice * 1.2,
      reason: 'Aggressive increase (20%)'
    })
  }
  // High margin scenarios - could reduce price for competitiveness
  else if (profitMargin > 50) {
    recommendedPrice = sellingPrice * 0.9 // 10% decrease
    reasoning = 'High profit margin allows for competitive pricing. Consider 10% reduction to increase sales volume.'
    confidence = 0.7
    
    alternatives.push({
      price: sellingPrice * 0.95,
      reason: 'Conservative reduction (5%)'
    })
    alternatives.push({
      price: sellingPrice * 0.85,
      reason: 'Aggressive competitive pricing (15% reduction)'
    })
  }

  return {
    recommendedPrice: Math.round(recommendedPrice * 100) / 100,
    reasoning,
    confidence,
    alternatives
  }
}

// Get latest recommendations for a seller listing
async function getLatestRecommendations(sellerListingId: string) {
  return await prisma.recommendation.findMany({
    where: { sellerListingId },
    orderBy: { createdAt: 'desc' },
    take: 3
  })
}

// GET endpoint to retrieve profit calculations
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const limit = parseInt(searchParams.get('limit') || '20')
    const since = searchParams.get('since')
    const productUrl = searchParams.get('productUrl')

    const where: any = { 
      userId: session.user.id,
      type: 'profit_calculation'
    }

    if (since) {
      where.createdAt = { gte: new Date(since) }
    }

    if (productUrl) {
      where.data = {
        path: ['productData', 'url'],
        equals: productUrl
      }
    }

    const calculations = await prisma.sellerData.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: Math.min(limit, 50)
    })

    // Parse the JSON data for response
    const parsedCalculations = calculations.map(calc => ({
      id: calc.id,
      createdAt: calc.createdAt,
      updatedAt: calc.updatedAt,
      ...JSON.parse(calc.data as string)
    }))

    return NextResponse.json({ 
      data: parsedCalculations,
      count: calculations.length
    })

  } catch (error) {
    console.error('Get profit calculations error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// DELETE endpoint to remove old calculations
export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const olderThan = searchParams.get('olderThan') // ISO date string
    const id = searchParams.get('id')

    if (id) {
      // Delete specific calculation
      const deleted = await prisma.sellerData.deleteMany({
        where: {
          id,
          userId: session.user.id,
          type: 'profit_calculation'
        }
      })

      return NextResponse.json({
        message: 'Calculation deleted',
        deletedCount: deleted.count
      })
    }

    if (olderThan) {
      // Delete calculations older than specified date
      const deleted = await prisma.sellerData.deleteMany({
        where: {
          userId: session.user.id,
          type: 'profit_calculation',
          createdAt: {
            lt: new Date(olderThan)
          }
        }
      })

      return NextResponse.json({
        message: `Deleted ${deleted.count} old calculations`,
        deletedCount: deleted.count
      })
    }

    return NextResponse.json(
      { error: 'Either id or olderThan parameter required' },
      { status: 400 }
    )

  } catch (error) {
    console.error('Delete profit calculations error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}