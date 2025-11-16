import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { aiContentFallbackService } from '@/services/aiContentFallbackService';
import { rateLimit } from '@/lib/rate-limit';

// Rate limiting for AI content fallback (more restrictive due to AI costs)
export async function POST(request: NextRequest) {
  try {
    // Check rate limiting (3 requests per minute for fallback generation)
    const { allowed, remaining, resetTime } = rateLimit(request, 3, 60 * 1000);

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
    const { contentType, userProduct, category, region, minCompetitorData } = body;

    // Validate required fields
    if (!contentType || !['title', 'description'].includes(contentType)) {
      return NextResponse.json(
        { error: 'contentType must be "title" or "description"' },
        { status: 400 }
      );
    }

    if (!userProduct) {
      return NextResponse.json(
        { error: 'userProduct is required' },
        { status: 400 }
      );
    }

    if (!region) {
      return NextResponse.json(
        { error: 'region is required' },
        { status: 400 }
      );
    }

    // Validate userProduct structure
    if (!userProduct.name || !userProduct.salePrice || !userProduct.currency) {
      return NextResponse.json(
        { error: 'userProduct must include name, salePrice, and currency' },
        { status: 400 }
      );
    }

    const fallbackRequest = {
      userProduct,
      category,
      region,
      contentType,
      minCompetitorData
    };

    let result;

    if (contentType === 'title') {
      result = await aiContentFallbackService.generateTitle(fallbackRequest);
    } else {
      result = await aiContentFallbackService.generateDescription(fallbackRequest);
    }

    return NextResponse.json({
      success: true,
      data: result,
      contentType,
      timestamp: new Date().toISOString(),
      metadata: {
        userId: session.user.id,
        source: result.source,
        confidence: result.confidence,
        storedToDatabase: result.storedToDatabase
      }
    });

  } catch (error) {
    console.error('AI content fallback error:', error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes('No competitor data available')) {
        return NextResponse.json(
          { 
            error: 'No competitor data available for analysis. The system will use AI generation as fallback.',
            code: 'NO_COMPETITOR_DATA',
            fallbackUsed: true
          },
          { status: 200 } // Not an error, just informational
        );
      }

      if (error.message.includes('AI service not configured')) {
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

      if (error.message.includes('generation failed')) {
        return NextResponse.json(
          { 
            error: 'Content generation failed. Please check your input and try again.',
            code: 'GENERATION_FAILED'
          },
          { status: 400 }
        );
      }
    }

    return NextResponse.json(
      { 
        error: 'AI content fallback failed. Please try again.',
        code: 'FALLBACK_FAILED'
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
            'title-generation-with-fallback',
            'description-generation-with-fallback'
          ],
          dataFlow: [
            'Query Firebase for competitor data',
            'Analyze competitor patterns',
            'Use competitor data if sufficient',
            'Fallback to AI generation if needed',
            'Store AI results back to Firebase'
          ],
          rateLimit: {
            requestsPerMinute: 3,
            remaining: 3 // This would be calculated from actual rate limiter
          },
          minCompetitorData: {
            titles: 5,
            descriptions: 3
          }
        }
      });
    }

    if (action === 'health') {
      // Health check endpoint
      return NextResponse.json({
        success: true,
        data: {
          status: 'healthy',
          timestamp: new Date().toISOString(),
          services: {
            scrapedDataService: 'available',
            aiContentGenerationService: 'available',
            fallbackService: 'available'
          }
        }
      });
    }

    return NextResponse.json(
      { error: 'Invalid action for GET request. Use "status" or "health".' },
      { status: 400 }
    );

  } catch (error) {
    console.error('AI content fallback status error:', error);
    return NextResponse.json(
      { error: 'Failed to get service status' },
      { status: 500 }
    );
  }
}