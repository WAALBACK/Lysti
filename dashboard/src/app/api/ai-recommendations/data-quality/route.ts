import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { dataQualityService } from '@/services/dataQualityService';
import { rateLimit } from '@/lib/rate-limit';
import { JumiaRegion } from '@/types/scraped-data';

interface DataQualityRequest {
  category?: string;
  region?: JumiaRegion;
  checkType: 'freshness' | 'quality' | 'fallback_decision' | 'all';
  minQualityThreshold?: number;
}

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

    const body: DataQualityRequest = await request.json();
    const { 
      category, 
      region, 
      checkType, 
      minQualityThreshold = 60 
    } = body;

    if (!checkType || !['freshness', 'quality', 'fallback_decision', 'all'].includes(checkType)) {
      return NextResponse.json(
        { error: 'Invalid checkType. Must be "freshness", "quality", "fallback_decision", or "all"' },
        { status: 400 }
      );
    }

    const userId = session.user.id;
    let result: any = {};

    switch (checkType) {
      case 'freshness':
        result.freshness = await dataQualityService.checkDataFreshness(category, region, userId);
        break;

      case 'quality':
        result.quality = await dataQualityService.calculateDataQualityScore(category, region, userId);
        break;

      case 'fallback_decision':
        result.fallbackDecision = await dataQualityService.shouldUseAIFallback(
          category, region, userId, minQualityThreshold
        );
        break;

      case 'all':
        const [freshness, quality, fallbackDecision] = await Promise.all([
          dataQualityService.checkDataFreshness(category, region, userId),
          dataQualityService.calculateDataQualityScore(category, region, userId),
          dataQualityService.shouldUseAIFallback(category, region, userId, minQualityThreshold)
        ]);
        
        result = {
          freshness,
          quality,
          fallbackDecision
        };
        break;
    }

    return NextResponse.json({
      success: true,
      checkType,
      filters: {
        category,
        region,
        minQualityThreshold
      },
      timestamp: new Date().toISOString(),
      ...result
    });

  } catch (error) {
    console.error('Error checking data quality:', error);
    return NextResponse.json(
      { error: 'Failed to check data quality' },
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
    const category = searchParams.get('category');
    const region = searchParams.get('region') as JumiaRegion;
    const type = searchParams.get('type') || 'quality';
    const minQualityThreshold = parseInt(searchParams.get('minQualityThreshold') || '60');

    const userId = session.user.id;
    let result: any = {};

    switch (type) {
      case 'freshness':
        result.freshness = await dataQualityService.checkDataFreshness(category, region, userId);
        break;

      case 'quality':
        result.quality = await dataQualityService.calculateDataQualityScore(category, region, userId);
        break;

      case 'fallback':
        result.fallbackDecision = await dataQualityService.shouldUseAIFallback(
          category, region, userId, minQualityThreshold
        );
        break;

      default:
        result.quality = await dataQualityService.calculateDataQualityScore(category, region, userId);
        break;
    }

    return NextResponse.json({
      success: true,
      type,
      filters: {
        category,
        region,
        minQualityThreshold
      },
      timestamp: new Date().toISOString(),
      ...result
    });

  } catch (error) {
    console.error('Error getting data quality info:', error);
    return NextResponse.json(
      { error: 'Failed to get data quality info' },
      { status: 500 }
    );
  }
}