import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { aiContentStorageService } from '@/services/aiContentStorageService';
import { rateLimit } from '@/lib/rate-limit';

/**
 * API endpoint for retrieving AI-generated content for reuse
 * Implements intelligent content matching and quality-based recommendations
 */

export async function POST(request: NextRequest) {
  try {
    // Check rate limiting (15 requests per minute for content retrieval)
    const { allowed, remaining, resetTime } = rateLimit(request, 15, 60 * 1000);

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
    const { 
      contentType, 
      productAttributes, 
      minQualityScore = 60, 
      limit = 10, 
      sortBy = 'quality' 
    } = body;

    // Validate required fields
    if (!contentType || !productAttributes) {
      return NextResponse.json(
        { error: 'Missing required fields: contentType, productAttributes' },
        { status: 400 }
      );
    }

    if (!['title', 'description'].includes(contentType)) {
      return NextResponse.json(
        { error: 'Invalid contentType. Must be "title" or "description"' },
        { status: 400 }
      );
    }

    if (!productAttributes.name || !productAttributes.category || !productAttributes.region) {
      return NextResponse.json(
        { error: 'Missing required productAttributes: name, category, region' },
        { status: 400 }
      );
    }

    // Retrieve content for reuse
    const result = await aiContentStorageService.retrieveContentForReuse({
      contentType,
      productAttributes: {
        name: productAttributes.name,
        category: productAttributes.category,
        brand: productAttributes.brand,
        priceRange: productAttributes.priceRange,
        region: productAttributes.region
      },
      minQualityScore,
      limit,
      sortBy
    });

    // Log content impression for analytics
    if (result.content.length > 0) {
      // Record impressions for all returned content
      const impressionPromises = result.content.map(content => 
        aiContentStorageService.recordContentFeedback({
          contentId: content.id!,
          userId: session.user.id,
          action: 'dismissed', // Will be updated to 'selected' if user actually selects
          contextData: {
            productName: productAttributes.name,
            category: productAttributes.category,
            region: productAttributes.region,
            timestamp: new Date()
          }
        }).catch(error => {
          console.warn(`Failed to record impression for content ${content.id}:`, error);
        })
      );

      // Don't wait for impression logging to complete
      Promise.all(impressionPromises);
    }

    return NextResponse.json({
      success: true,
      data: {
        ...result,
        message: `Found ${result.totalFound} matching content items`,
        query: {
          contentType,
          productAttributes,
          minQualityScore,
          limit,
          sortBy
        }
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('AI content reuse error:', error);

    return NextResponse.json(
      {
        error: 'Failed to retrieve content for reuse. Please try again.',
        code: 'RETRIEVAL_FAILED'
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
    const contentType = searchParams.get('contentType') as 'title' | 'description';
    const category = searchParams.get('category');
    const region = searchParams.get('region');
    const brand = searchParams.get('brand');
    const priceRange = searchParams.get('priceRange') as 'budget' | 'mid-range' | 'premium';
    const minQualityScore = parseInt(searchParams.get('minQualityScore') || '60');
    const limit = parseInt(searchParams.get('limit') || '10');
    const sortBy = searchParams.get('sortBy') as 'quality' | 'recent' | 'popular' || 'quality';

    // Validate required parameters
    if (!contentType || !category || !region) {
      return NextResponse.json(
        { error: 'Missing required parameters: contentType, category, region' },
        { status: 400 }
      );
    }

    // Retrieve content for reuse
    const result = await aiContentStorageService.retrieveContentForReuse({
      contentType,
      productAttributes: {
        name: '', // Not required for GET requests
        category,
        brand: brand || undefined,
        priceRange: priceRange || undefined,
        region: region as any
      },
      minQualityScore,
      limit,
      sortBy
    });

    return NextResponse.json({
      success: true,
      data: {
        ...result,
        message: `Found ${result.totalFound} matching content items`,
        query: {
          contentType,
          category,
          region,
          brand,
          priceRange,
          minQualityScore,
          limit,
          sortBy
        }
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('AI content reuse GET error:', error);

    return NextResponse.json(
      {
        error: 'Failed to retrieve content. Please try again.',
        code: 'RETRIEVAL_FAILED'
      },
      { status: 500 }
    );
  }
}