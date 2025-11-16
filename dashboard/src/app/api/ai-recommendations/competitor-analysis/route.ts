import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { competitorAnalysisService } from '@/services/competitorAnalysisService';
import { rateLimit } from '@/lib/rate-limit';
import { JumiaRegion } from '@/types/scraped-data';

interface CompetitorAnalysisRequest {
  analysisType: 'titles' | 'descriptions' | 'features' | 'complete';
  category?: string;
  region?: JumiaRegion;
  minRating?: number;
  minReviews?: number;
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (5 requests per minute per user - analysis is resource intensive)
    const { allowed, remaining, resetTime } = rateLimit(request, 5, 60 * 1000);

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

    const body: CompetitorAnalysisRequest = await request.json();
    const { 
      analysisType, 
      category, 
      region, 
      minRating = 4.0, 
      minReviews = 10 
    } = body;

    if (!analysisType || !['titles', 'descriptions', 'features', 'complete'].includes(analysisType)) {
      return NextResponse.json(
        { error: 'Invalid analysisType. Must be "titles", "descriptions", "features", or "complete"' },
        { status: 400 }
      );
    }

    let result: any = {};

    switch (analysisType) {
      case 'titles':
        result.titlePatterns = await competitorAnalysisService.analyzeTitlePatterns(
          category, region, minRating, minReviews
        );
        break;

      case 'descriptions':
        result.descriptionStructures = await competitorAnalysisService.analyzeDescriptionStructures(
          category, region, minRating, minReviews
        );
        break;

      case 'features':
        result.successfulFeatures = await competitorAnalysisService.analyzeSuccessfulFeatures(
          category, region, minRating, minReviews
        );
        break;

      case 'complete':
        result = await competitorAnalysisService.analyzeContentSuccessPatterns(
          category, region
        );
        break;
    }

    return NextResponse.json({
      success: true,
      analysisType,
      filters: {
        category,
        region,
        minRating,
        minReviews
      },
      timestamp: new Date().toISOString(),
      ...result
    });

  } catch (error) {
    console.error('Error performing competitor analysis:', error);
    return NextResponse.json(
      { error: 'Failed to perform competitor analysis' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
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

    const { searchParams } = new URL(request.url);
    const type = searchParams.get('type') as 'titles' | 'descriptions' | 'features';
    const category = searchParams.get('category');
    const region = searchParams.get('region') as JumiaRegion;
    const minRating = parseFloat(searchParams.get('minRating') || '4.0');
    const minReviews = parseInt(searchParams.get('minReviews') || '10');

    if (!type || !['titles', 'descriptions', 'features'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid type parameter. Must be "titles", "descriptions", or "features"' },
        { status: 400 }
      );
    }

    let result: any = {};

    switch (type) {
      case 'titles':
        result.titlePatterns = await competitorAnalysisService.analyzeTitlePatterns(
          category, region, minRating, minReviews
        );
        break;

      case 'descriptions':
        result.descriptionStructures = await competitorAnalysisService.analyzeDescriptionStructures(
          category, region, minRating, minReviews
        );
        break;

      case 'features':
        result.successfulFeatures = await competitorAnalysisService.analyzeSuccessfulFeatures(
          category, region, minRating, minReviews
        );
        break;
    }

    return NextResponse.json({
      success: true,
      type,
      filters: {
        category,
        region,
        minRating,
        minReviews
      },
      timestamp: new Date().toISOString(),
      ...result
    });

  } catch (error) {
    console.error('Error getting competitor analysis:', error);
    return NextResponse.json(
      { error: 'Failed to get competitor analysis' },
      { status: 500 }
    );
  }
}