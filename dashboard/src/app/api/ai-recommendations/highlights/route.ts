import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { highlightsRecommendationService } from '@/services/highlightsRecommendationService';
import { rateLimit } from '@/lib/rate-limit';
import { JumiaRegion } from '@/types/scraped-data';

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (15 requests per minute per user)
    const { allowed, remaining, resetTime } = rateLimit(request, 15, 60 * 1000);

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
    const { userProduct, region, competitorLimit } = body;

    // Validate required fields
    if (!userProduct || !userProduct.name) {
      return NextResponse.json(
        { error: 'Missing required field: userProduct.name' },
        { status: 400 }
      );
    }

    if (!region) {
      return NextResponse.json(
        { error: 'Missing required field: region' },
        { status: 400 }
      );
    }

    // Validate region
    const validRegions: JumiaRegion[] = [
      'nigeria', 'kenya', 'uganda', 'ivory-coast', 'egypt', 
      'ghana', 'senegal', 'morocco', 'algeria'
    ];

    if (!validRegions.includes(region)) {
      return NextResponse.json(
        { error: `Invalid region. Must be one of: ${validRegions.join(', ')}` },
        { status: 400 }
      );
    }

    // Validate competitor limit
    const limit = competitorLimit || 25;
    if (limit < 5 || limit > 50) {
      return NextResponse.json(
        { error: 'competitorLimit must be between 5 and 50' },
        { status: 400 }
      );
    }

    console.log(`[HighlightsAPI] Processing highlights request for product: ${userProduct.name}`);

    // Generate highlights recommendations
    const recommendations = await highlightsRecommendationService.generateHighlightsRecommendations({
      userProduct: {
        name: userProduct.name,
        category: userProduct.category,
        brand: userProduct.brand,
        model: userProduct.model,
        currentHighlights: userProduct.currentHighlights || [],
        specifications: userProduct.specifications || {}
      },
      region: region as JumiaRegion,
      competitorLimit: limit
    });

    console.log(`[HighlightsAPI] Generated ${recommendations.recommendations.length} highlights recommendations`);

    // Add metadata
    const response = {
      ...recommendations,
      metadata: {
        userId: session.user.id,
        requestedAt: new Date().toISOString(),
        processingTime: Date.now(),
        version: '1.0.0'
      }
    };

    return NextResponse.json(response);

  } catch (error) {
    console.error('[HighlightsAPI] Error generating highlights recommendations:', error);
    
    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes('No competitor data available')) {
        return NextResponse.json(
          { 
            error: 'Insufficient competitor data',
            message: 'Not enough competitor data available for this product category and region. Try a different category or region.',
            suggestions: [
              'Check if the product category is correctly specified',
              'Try a broader product category',
              'Consider a different region with more data'
            ]
          },
          { status: 404 }
        );
      }

      if (error.message.includes('Firebase') || error.message.includes('Firestore')) {
        return NextResponse.json(
          { 
            error: 'Database connection error',
            message: 'Unable to access competitor data. Please try again later.'
          },
          { status: 503 }
        );
      }
    }

    return NextResponse.json(
      { 
        error: 'Internal server error',
        message: 'Failed to generate highlights recommendations. Please try again later.'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Return API documentation
    return NextResponse.json({
      endpoint: '/api/ai-recommendations/highlights',
      method: 'POST',
      description: 'Generate product highlights recommendations based on stored competitive intelligence',
      parameters: {
        userProduct: {
          name: 'string (required) - Product name',
          category: 'string (optional) - Product category',
          brand: 'string (optional) - Product brand',
          model: 'string (optional) - Product model',
          currentHighlights: 'string[] (optional) - Current product highlights',
          specifications: 'object (optional) - Current product specifications'
        },
        region: 'string (required) - Jumia region (nigeria, kenya, uganda, etc.)',
        competitorLimit: 'number (optional) - Number of competitors to analyze (5-50, default: 25)'
      },
      response: {
        recommendations: 'HighlightRecommendation[] - Array of highlight recommendations',
        analysis: 'HighlightsAnalysis - Detailed analysis of competitor highlights',
        confidence: 'number - Overall confidence score (0-100)',
        dataQuality: 'object - Data quality metrics'
      },
      rateLimit: '15 requests per minute',
      examples: {
        request: {
          userProduct: {
            name: 'Samsung Galaxy A54 5G',
            category: 'Electronics',
            brand: 'Samsung',
            currentHighlights: ['5G connectivity', 'Triple camera'],
            specifications: {
              'Display Size': '6.4 inches',
              'Storage': '128GB'
            }
          },
          region: 'nigeria',
          competitorLimit: 20
        }
      }
    });

  } catch (error) {
    console.error('[HighlightsAPI] Error in GET request:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve API documentation' },
      { status: 500 }
    );
  }
}