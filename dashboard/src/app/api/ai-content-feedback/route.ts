import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { aiContentStorageService } from '@/services/aiContentStorageService';
import { rateLimit } from '@/lib/rate-limit';

/**
 * API endpoint for AI content feedback and analytics
 * Handles user interactions with AI-generated content to improve future recommendations
 */

export async function POST(request: NextRequest) {
  try {
    // Check rate limiting (20 requests per minute for feedback)
    const { allowed, remaining, resetTime } = rateLimit(request, 20, 60 * 1000);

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
    const { action, contentId, feedback, rating, comment, contextData } = body;

    // Validate required fields
    if (!action || !contentId) {
      return NextResponse.json(
        { error: 'Missing required fields: action, contentId' },
        { status: 400 }
      );
    }

    if (!['selected', 'applied', 'dismissed', 'rated'].includes(action)) {
      return NextResponse.json(
        { error: 'Invalid action. Must be "selected", "applied", "dismissed", or "rated"' },
        { status: 400 }
      );
    }

    // Record content feedback
    await aiContentStorageService.recordContentFeedback({
      contentId,
      userId: session.user.id,
      action,
      feedback,
      rating,
      comment,
      contextData: {
        productName: contextData?.productName || 'Unknown',
        category: contextData?.category || 'Unknown',
        region: contextData?.region || 'nigeria',
        timestamp: new Date()
      }
    });

    return NextResponse.json({
      success: true,
      data: {
        message: 'Feedback recorded successfully',
        contentId,
        action,
        userId: session.user.id
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('AI content feedback error:', error);

    return NextResponse.json(
      {
        error: 'Failed to record feedback. Please try again.',
        code: 'FEEDBACK_FAILED'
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
    const contentType = searchParams.get('contentType') as 'title' | 'description' | undefined;
    const category = searchParams.get('category');
    const days = parseInt(searchParams.get('days') || '30');

    // Get content performance analytics
    const analytics = await aiContentStorageService.getContentPerformanceAnalytics(
      session.user.id,
      contentType,
      category || undefined,
      days
    );

    return NextResponse.json({
      success: true,
      data: analytics,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('AI content analytics error:', error);

    return NextResponse.json(
      {
        error: 'Failed to retrieve analytics. Please try again.',
        code: 'ANALYTICS_FAILED'
      },
      { status: 500 }
    );
  }
}