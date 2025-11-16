import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { pricingRecommendationGenerator } from '@/services/pricingRecommendationGenerator';

/**
 * POST /api/pricing-insights/feedback
 * Update user feedback for a pricing insight
 */
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { insightId, feedback, appliedByUser } = body;

    // Validate input
    if (!insightId || typeof insightId !== 'string') {
      return NextResponse.json(
        { error: 'Valid insight ID is required' },
        { status: 400 }
      );
    }

    if (!feedback || !['helpful', 'not_helpful', 'partially_helpful'].includes(feedback)) {
      return NextResponse.json(
        { error: 'Valid feedback is required (helpful, not_helpful, partially_helpful)' },
        { status: 400 }
      );
    }

    console.log('Updating pricing insight feedback:', { insightId, feedback, appliedByUser });

    await pricingRecommendationGenerator.updatePricingInsightFeedback(
      insightId,
      feedback,
      appliedByUser || false
    );

    return NextResponse.json({
      success: true,
      message: 'Feedback updated successfully'
    });

  } catch (error) {
    console.error('Error updating pricing insight feedback:', error);
    return NextResponse.json(
      { 
        error: 'Failed to update feedback',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}