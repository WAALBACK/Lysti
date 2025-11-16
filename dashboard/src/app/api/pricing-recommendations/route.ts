import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { pricingRecommendationGenerator, PricingContext } from '@/services/pricingRecommendationGenerator';
import { rateLimit } from '@/lib/rate-limit';
import { JumiaRegion } from '@/types/scraped-data';

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (10 requests per minute per user)
    const { allowed, remaining, resetTime } = rateLimit(request, 10, 60 * 1000);

    if (!allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': new Date(resetTime).toISOString(),
          }
        }
      );
    }

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { productData, region, userId, costPrice, targetMargin, competitorData } = body;

    // Validate required fields
    if (!productData) {
      return NextResponse.json(
        { error: 'Product data is required' },
        { status: 400 }
      );
    }

    // Validate region
    const validRegions: JumiaRegion[] = [
      'nigeria', 'kenya', 'uganda', 'ivory-coast', 'egypt', 
      'ghana', 'senegal', 'morocco', 'algeria'
    ];

    if (region && !validRegions.includes(region)) {
      return NextResponse.json(
        { error: 'Invalid region specified' },
        { status: 400 }
      );
    }

    // Create pricing context
    const pricingContext: PricingContext = {
      productData: {
        title: productData.title || '',
        description: productData.description || '',
        price: productData.price || 0,
        brand: productData.brand || '',
        category: productData.category || '',
        color: productData.color || '',
        model: productData.model || '',
        specifications: productData.specifications || {},
        images: productData.images || []
      },
      region: region || 'kenya',
      userId: session.user.id,
      costPrice,
      targetMargin,
      competitorData
    };

    console.log('Generating pricing recommendations for:', {
      title: pricingContext.productData.title,
      category: pricingContext.productData.category,
      region: pricingContext.region,
      hasCompetitorData: !!competitorData?.length
    });

    // Generate pricing recommendations
    const analysisResult = await pricingRecommendationGenerator.generatePricingRecommendations(pricingContext);

    // Format response
    const response = {
      success: true,
      data: {
        recommendations: analysisResult.recommendations.map(rec => ({
          id: `pricing-${rec.priceType}-${Date.now()}`,
          price: rec.price,
          priceType: rec.priceType,
          reasoning: rec.reasoning,
          confidence: rec.confidence,
          expectedImpact: rec.expectedImpact,
          dataSource: rec.dataSource,
          competitorCount: rec.competitorCount,
          marketPosition: rec.marketPosition
        })),
        marketAnalysis: {
          averagePrice: analysisResult.marketAnalysis.averagePrice,
          medianPrice: analysisResult.marketAnalysis.medianPrice,
          priceRange: analysisResult.marketAnalysis.priceRange,
          competitorCount: analysisResult.marketAnalysis.competitorCount,
          marketPosition: analysisResult.marketAnalysis.marketPosition,
          priceDistribution: analysisResult.marketAnalysis.priceDistribution
        },
        dataQuality: {
          source: analysisResult.dataQuality.source,
          freshness: analysisResult.dataQuality.freshness,
          confidence: analysisResult.dataQuality.confidence,
          sampleSize: analysisResult.dataQuality.sampleSize
        },
        generatedAt: analysisResult.generatedAt,
        context: {
          region: pricingContext.region,
          category: pricingContext.productData.category,
          hasUserCostPrice: !!costPrice,
          hasTargetMargin: !!targetMargin
        }
      }
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('Error generating pricing recommendations:', error);
    
    // Return appropriate error response
    if (error instanceof Error) {
      if (error.message.includes('insufficient data')) {
        return NextResponse.json(
          { 
            error: 'Insufficient market data for accurate pricing recommendations',
            suggestion: 'Try adding more product details or check back later as we gather more data'
          },
          { status: 422 }
        );
      }
      
      if (error.message.includes('AI service')) {
        return NextResponse.json(
          { 
            error: 'AI service temporarily unavailable',
            suggestion: 'Please try again in a few moments'
          },
          { status: 503 }
        );
      }
    }

    return NextResponse.json(
      { 
        error: 'Failed to generate pricing recommendations',
        suggestion: 'Please check your input data and try again'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Rate limiting (20 requests per minute per user)
    const { allowed, remaining, resetTime } = rateLimit(request, 20, 60 * 1000);

    if (!allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': new Date(resetTime).toISOString(),
          }
        }
      );
    }

    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'health') {
      // Health check endpoint
      return NextResponse.json({
        success: true,
        status: 'healthy',
        services: {
          pricingGenerator: 'available',
          contextAnalyzer: 'available',
          database: 'connected'
        },
        timestamp: Date.now()
      });
    }

    if (action === 'regions') {
      // Return supported regions
      const regions = [
        { code: 'kenya', name: 'Kenya', currency: 'KES', symbol: 'KSh' },
        { code: 'nigeria', name: 'Nigeria', currency: 'NGN', symbol: '₦' },
        { code: 'uganda', name: 'Uganda', currency: 'UGX', symbol: 'UGX' },
        { code: 'ivory-coast', name: 'Côte d\'Ivoire', currency: 'XOF', symbol: 'XOF' },
        { code: 'egypt', name: 'Egypt', currency: 'EGP', symbol: 'EGP' },
        { code: 'ghana', name: 'Ghana', currency: 'GHS', symbol: 'GH₵' },
        { code: 'senegal', name: 'Senegal', currency: 'XOF', symbol: 'XOF' },
        { code: 'morocco', name: 'Morocco', currency: 'MAD', symbol: 'MAD' },
        { code: 'algeria', name: 'Algeria', currency: 'DZD', symbol: 'DZD' }
      ];

      return NextResponse.json({
        success: true,
        data: { regions }
      });
    }

    if (action === 'categories') {
      // Return supported categories for pricing analysis
      const categories = [
        'Electronics',
        'Fashion',
        'Home & Garden',
        'Health & Beauty',
        'Sports',
        'Baby & Kids',
        'Automotive',
        'Books',
        'General'
      ];

      return NextResponse.json({
        success: true,
        data: { categories }
      });
    }

    return NextResponse.json(
      { error: 'Invalid action parameter' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Error handling GET request:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}