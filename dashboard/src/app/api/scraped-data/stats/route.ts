import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { scrapedDataService } from '@/services/scrapedDataService';
import { rateLimit } from '@/lib/rate-limit';

// Rate limiting for stats API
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
    const days = parseInt(searchParams.get('days') || '30');
    const region = searchParams.get('region');
    const userId = session.user.id;

    if (days < 1 || days > 365) {
      return NextResponse.json(
        { error: 'Days parameter must be between 1 and 365' },
        { status: 400 }
      );
    }

    // Get scraping statistics
    const scrapingStats = await scrapedDataService.getScrapingStats(userId, days);

    // Get data counts
    const [vendorCenterCount, marketplaceCount] = await Promise.all([
      scrapedDataService.getVendorCenterDataCount(userId),
      scrapedDataService.getMarketplaceProductCount(region as any)
    ]);

    // Get recent sessions for activity timeline
    const recentSessions = await scrapedDataService.getScrapingSessionsByUserId(userId, 10);

    // Calculate additional metrics
    const now = new Date();
    const startDate = new Date(now.getTime() - (days * 24 * 60 * 60 * 1000));

    const recentSessionsInPeriod = recentSessions.filter(s => 
      new Date(s.startTime) >= startDate
    );

    const avgSessionDuration = recentSessionsInPeriod
      .filter(s => s.endTime)
      .reduce((sum, s) => {
        const duration = new Date(s.endTime!).getTime() - new Date(s.startTime).getTime();
        return sum + duration;
      }, 0) / Math.max(recentSessionsInPeriod.filter(s => s.endTime).length, 1);

    const sessionsByType = recentSessionsInPeriod.reduce((acc, s) => {
      acc[s.type] = (acc[s.type] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    const sessionsByStatus = recentSessionsInPeriod.reduce((acc, s) => {
      acc[s.status] = (acc[s.status] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    // Calculate daily activity for the period
    const dailyActivity = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = new Date(now.getTime() - (i * 24 * 60 * 60 * 1000));
      const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
      const dayEnd = new Date(dayStart.getTime() + 24 * 60 * 60 * 1000);

      const sessionsOnDay = recentSessions.filter(s => {
        const sessionDate = new Date(s.startTime);
        return sessionDate >= dayStart && sessionDate < dayEnd;
      });

      const itemsScrapedOnDay = sessionsOnDay.reduce((sum, s) => sum + s.itemsScraped, 0);

      dailyActivity.push({
        date: dayStart.toISOString().split('T')[0],
        sessions: sessionsOnDay.length,
        itemsScraped: itemsScrapedOnDay,
        completedSessions: sessionsOnDay.filter(s => s.status === 'completed').length,
        failedSessions: sessionsOnDay.filter(s => s.status === 'failed').length
      });
    }

    const stats = {
      period: {
        days,
        startDate: startDate.toISOString(),
        endDate: now.toISOString()
      },
      scraping: {
        ...scrapingStats,
        avgSessionDurationMs: avgSessionDuration,
        avgSessionDurationMinutes: Math.round(avgSessionDuration / (1000 * 60)),
        sessionsByType,
        sessionsByStatus
      },
      data: {
        vendorCenterRecords: vendorCenterCount,
        marketplaceProducts: marketplaceCount,
        totalRecords: vendorCenterCount + marketplaceCount
      },
      activity: {
        daily: dailyActivity,
        recentSessions: recentSessions.slice(0, 5).map(s => ({
          id: s.id,
          type: s.type,
          domain: s.domain,
          status: s.status,
          startTime: s.startTime,
          endTime: s.endTime,
          itemsScraped: s.itemsScraped,
          duration: s.endTime ? 
            new Date(s.endTime).getTime() - new Date(s.startTime).getTime() : 
            null
        }))
      }
    };

    return NextResponse.json(stats);
  } catch (error) {
    console.error('Error fetching scraped data stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch scraped data statistics' },
      { status: 500 }
    );
  }
}