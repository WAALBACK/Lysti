import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { aiContentGenerationService } from '@/services/aiContentGenerationService';
import { rateLimit } from '@/lib/rate-limit';

// Rate limiting for AI content generation (more restrictive due to AI costs)
export async function POST(request: NextRequest) {
  try {
    // Check rate limiting (5 requests per minute for AI generation)
    const { allowed, remaining, resetTime } = rateLimit(request, 5, 60 * 1000);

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
    const { action, ...requestData } = body;

    // Validate required fields
    if (!action) {
      return NextResponse.json(
        { error: 'Action is required' },
        { status: 400 }
      );
    }

    if (!requestData.userProduct) {
      return NextResponse.json(
        { error: 'User product data is required' },
        { status: 400 }
      );
    }

    if (!requestData.region) {
      return NextResponse.json(
        { error: 'Region is required' },
        { status: 400 }
      );
    }

    let result;

    switch (action) {
      case 'optimize-title':
        result = await aiContentGenerationService.optimizeTitle({
          ...requestData,
          userId: session.user.id
        });
        break;

      case 'generate-description':
        result = await aiContentGenerationService.generateDescription({
          ...requestData,
          userId: session.user.id
        });
        break;

      case 'enhance-specifications':
        result = await aiContentGenerationService.enhanceSpecifications({
          ...requestData,
          userId: session.user.id
        });
        break;

      case 'recommend-pricing':
        result = await aiContentGenerationService.recommendPricing({
          ...requestData,
          userId: session.user.id
        });
        break;

      case 'extract-keywords':
        result = await aiContentGenerationService.extractKeywords({
          ...requestData,
          userId: session.user.id
        });
        break;

      default:
        return NextResponse.json(
          { error: `Unknown action: ${action}` },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      data: result,
      action,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('AI content generation error:', error);

    // Handle specific error types
    if (error instanceof Error) {
      if (error.message.includes('No competitor data available')) {
        return NextResponse.json(
          { 
            error: 'No competitor data available for analysis. Please ensure products have been scraped for your category and region.',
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
        error: 'AI content generation failed. Please try again.',
        code: 'GENERATION_FAILED'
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
            'optimize-title',
            'generate-description', 
            'enhance-specifications',
            'recommend-pricing',
            'extract-keywords'
          ],
          rateLimit: {
            requestsPerMinute: 5,
            remaining: 5 // This would be calculated from actual rate limiter
          }
        }
      });
    }

    return NextResponse.json(
      { error: 'Invalid action for GET request' },
      { status: 400 }
    );

  } catch (error) {
    console.error('AI content generation status error:', error);
    return NextResponse.json(
      { error: 'Failed to get service status' },
      { status: 500 }
    );
  }
}