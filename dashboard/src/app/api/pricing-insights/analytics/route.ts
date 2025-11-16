import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { pricingRecommendationGenerator } from '@/services/pricingRecommendationGenerator';
import { JumiaRegion } from '@/types/scraped-data';

/**
 * GET /api/pricing-insights/analytics
 * Get analytics for pricing insights performance
 */
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);
    
    if (!session?.user) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const region = searchParams.get('region') as JumiaRegion | null;
    const category = searchParams.get('category');
    const days = parseInt(searchParams.get('days') || '30');

    console.log('Getting pricing insights analytics:', { region, category, days });

    const analytics = await pricingRecommendationGenerator.getPricingInsightsAnalytics(
      region || undefined,
      category || undefined,
      days
    );

    return NextResponse.json({
      success: true,
      analytics
    });

  } catch (error) {
    console.error('Error getting pricing insights analytics:', error);
    return NextResponse.json(
      { 
        error: 'Failed to get pricing insights analytics',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}