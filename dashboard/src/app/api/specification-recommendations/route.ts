import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { specificationRecommendationEngine } from '@/services/specificationRecommendationEngine';
import { rateLimit } from '@/lib/rate-limit';

// Rate limiting for specification recommendations (moderate due to database queries)
export async function POST(request: NextRequest) {
  try {
    // Check rate limiting (10 requests per minute for specification recommendations)
    const { allowed, remaining, resetTime } = rateLimit(request, 10, 60 * 1000);

    if (!allowed) {
      return NextResponse.json(
        { error: 'Rate limit exceeded. Please try again later.' },
        {
          status: 429,
          headers: {
            'X-RateLimit-Remaining': remaining.toString(),
            'X-RateLimit-Reset': new Date(resetTime).toISOString(),
          }
        }
      );
    }

    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { userProduct, region, competitorLimit } = body;

    // Validate required fields
    if (!userProduct) {
      return NextResponse.json(
        { error: 'User product data is required' },
        { status: 400 }
      );
    }

    if (!region) {
      return NextResponse.json(
        { error: 'Region is required' },
        { status: 400 }
      );
    }

    // Generate specification recommendations
    const result = await specificationRecommendationEngine.generateSpecificationRecommendations({
      userProduct,
      region,
      competitorLimit: competitorLimit || 20
    });

    return NextResponse.json({
      success: true,
      data: result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Specification recommendations error:', error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes('No competitor data available')) {
        return NextResponse.json(
          {
            error: 'No competitor data available for specification analysis. Please ensure products have been scraped for your category and region.',
            code: 'NO_COMPETITOR_DATA'
          },
          { status: 404 }
        );
      }

      if (error.message.includes('API key not configured')) {
        return NextResponse.json(
          {
            error: 'AI service not configured. Please contact support.',
            code: 'AI_SERVICE_NOT_CONFIGURED'
          },
          { status: 503 }
        );
      }

      if (error.message.includes('Rate limit')) {
        return NextResponse.json(
          {
            error: 'AI service rate limit exceeded. Please try again later.',
            code: 'AI_RATE_LIMIT'
          },
          { status: 429 }
        );
      }
    }

    return NextResponse.json(
      {
        error: 'Specification recommendations failed. Please try again.',
        code: 'RECOMMENDATION_FAILED'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Check authentication
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get('action');

    if (action === 'status') {
      // Return service status and capabilities
      return NextResponse.json({
        success: true,
        data: {
          available: true,
          capabilities: [
            'generate-recommendations',
            'analyze-competitors',
            'categorize-specifications'
          ],
          categories: ['feature', 'benefit', 'technical'],
          rateLimit: {
            requestsPerMinute: 10,
            remaining: 10 // This would be calculated from actual rate limiter
          }
        }
      });
    }

    return NextResponse.json(
      { error: 'Invalid action for GET request' },
      { status: 400 }
    );

  } catch (error) {
    console.error('Specification recommendations status error:', error);
    return NextResponse.json(
      { error: 'Failed to get service status' },
      { status: 500 }
    );
  }
}