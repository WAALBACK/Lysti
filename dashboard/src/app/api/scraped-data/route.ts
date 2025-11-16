import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { scrapedDataService } from '@/services/scrapedDataService';
import { validateScrapedData } from '@/utils/dataValidation';
import { rateLimit } from '@/lib/rate-limit';

// Rate limiting for scraped data API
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
    const type = searchParams.get('type'); // 'vendorcenter' | 'marketplace'
    const region = searchParams.get('region');
    const limit = parseInt(searchParams.get('limit') || '10');
    const userId = session.user.id;

    if (type === 'vendorcenter') {
      const data = await scrapedDataService.getVendorCenterDataByUserId(userId, limit);
      return NextResponse.json({ data, type: 'vendorcenter' });
    } else if (type === 'marketplace') {
      const data = await scrapedDataService.getMarketplaceDataByUserId(
        userId, 
        region as any, 
        limit
      );
      return NextResponse.json({ data, type: 'marketplace' });
    } else {
      // Get both types
      const [vendorCenterData, marketplaceData] = await Promise.all([
        scrapedDataService.getVendorCenterDataByUserId(userId, Math.ceil(limit / 2)),
        scrapedDataService.getMarketplaceDataByUserId(userId, undefined, Math.ceil(limit / 2))
      ]);

      return NextResponse.json({
        vendorCenterData,
        marketplaceData,
        type: 'all'
      });
    }
  } catch (error) {
    console.error('Error fetching scraped data:', error);
    return NextResponse.json(
      { error: 'Failed to fetch scraped data' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    // Rate limiting (5 requests per minute per user)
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

    const body = await request.json();
    const { type, data } = body;

    if (!type || !data) {
      return NextResponse.json(
        { error: 'Missing required fields: type and data' },
        { status: 400 }
      );
    }

    // Validate the data
    const validation = validateScrapedData(data, type);
    
    // Log validation results
    await scrapedDataService.createDataValidationLog({
      userId: session.user.id,
      dataType: type,
      dataId: data.id || 'unknown',
      validationRules: validation.results.map(r => ({ field: r.field, rule: r.rule })),
      validationResults: validation.results,
      isValid: validation.isValid,
      errors: validation.errors,
      warnings: validation.warnings,
      createdAt: new Date()
    });

    if (!validation.isValid) {
      return NextResponse.json(
        { 
          error: 'Data validation failed', 
          validationErrors: validation.errors,
          validationWarnings: validation.warnings
        },
        { status: 400 }
      );
    }

    // Add user ID to data
    const dataWithUserId = {
      ...data,
      userId: session.user.id
    };

    let result;
    if (type === 'vendorcenter') {
      result = await scrapedDataService.createVendorCenterData(dataWithUserId);
    } else if (type === 'marketplace') {
      result = await scrapedDataService.createMarketplaceData(dataWithUserId);
    } else {
      return NextResponse.json(
        { error: 'Invalid data type. Must be "vendorcenter" or "marketplace"' },
        { status: 400 }
      );
    }

    return NextResponse.json({ 
      success: true, 
      data: result,
      validation: {
        isValid: validation.isValid,
        warnings: validation.warnings
      }
    });
  } catch (error) {
    console.error('Error creating scraped data:', error);
    return NextResponse.json(
      { error: 'Failed to create scraped data' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Rate limiting (2 requests per minute per user)
    const { allowed, remaining, resetTime } = rateLimit(request, 2, 60 * 1000);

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
    const days = parseInt(searchParams.get('days') || '90');

    if (days < 1 || days > 365) {
      return NextResponse.json(
        { error: 'Days parameter must be between 1 and 365' },
        { status: 400 }
      );
    }

    const result = await scrapedDataService.cleanupOldData(days);

    return NextResponse.json({
      success: true,
      message: `Cleaned up data older than ${days} days`,
      deletedCounts: result
    });
  } catch (error) {
    console.error('Error cleaning up scraped data:', error);
    return NextResponse.json(
      { error: 'Failed to cleanup scraped data' },
      { status: 500 }
    );
  }
}