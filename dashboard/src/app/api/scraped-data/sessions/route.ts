import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { scrapedDataService } from '@/services/scrapedDataService';
import { rateLimit } from '@/lib/rate-limit';

// Rate limiting for scraping sessions API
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
    const status = searchParams.get('status');
    const limit = parseInt(searchParams.get('limit') || '20');
    const userId = session.user.id;

    if (status === 'active') {
      const activeSessions = await scrapedDataService.getActiveScrapingSessions(userId);
      return NextResponse.json({ sessions: activeSessions, status: 'active' });
    } else {
      const allSessions = await scrapedDataService.getScrapingSessionsByUserId(userId, limit);
      return NextResponse.json({ sessions: allSessions, status: 'all' });
    }
  } catch (error) {
    console.error('Error fetching scraping sessions:', error);
    return NextResponse.json(
      { error: 'Failed to fetch scraping sessions' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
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

    const body = await request.json();
    const { type, domain, status = 'active' } = body;

    if (!type || !domain) {
      return NextResponse.json(
        { error: 'Missing required fields: type and domain' },
        { status: 400 }
      );
    }

    if (!['vendorcenter', 'marketplace'].includes(type)) {
      return NextResponse.json(
        { error: 'Invalid type. Must be "vendorcenter" or "marketplace"' },
        { status: 400 }
      );
    }

    const sessionData = {
      userId: session.user.id,
      type,
      domain,
      status,
      startTime: new Date(),
      itemsScraped: 0,
      errors: [],
      rateLimit: {
        requestsPerMinute: 10,
        currentRequests: 0,
        resetTime: new Date(Date.now() + 60000) // 1 minute from now
      }
    };

    const result = await scrapedDataService.createScrapingSession(sessionData);

    return NextResponse.json({ 
      success: true, 
      session: result 
    });
  } catch (error) {
    console.error('Error creating scraping session:', error);
    return NextResponse.json(
      { error: 'Failed to create scraping session' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    // Rate limiting (30 requests per minute per user)
    const { allowed, remaining, resetTime } = rateLimit(request, 30, 60 * 1000);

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
    const { sessionId, status, itemsScraped, errors, rateLimit: rateLimitData } = body;

    if (!sessionId) {
      return NextResponse.json(
        { error: 'Missing required field: sessionId' },
        { status: 400 }
      );
    }

    const updateData: any = {};
    
    if (status) {
      updateData.status = status;
      if (status === 'completed' || status === 'failed') {
        updateData.endTime = new Date();
      }
    }
    
    if (itemsScraped !== undefined) {
      updateData.itemsScraped = itemsScraped;
    }
    
    if (errors) {
      updateData.errors = errors;
    }
    
    if (rateLimitData) {
      updateData.rateLimit = rateLimitData;
    }

    const result = await scrapedDataService.updateScrapingSession(sessionId, updateData);

    return NextResponse.json({ 
      success: true, 
      session: result 
    });
  } catch (error) {
    console.error('Error updating scraping session:', error);
    return NextResponse.json(
      { error: 'Failed to update scraping session' },
      { status: 500 }
    );
  }
}