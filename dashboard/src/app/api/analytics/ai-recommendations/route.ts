import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

interface AnalyticsEvent {
  type: string;
  data: any;
  timestamp: number;
}

interface AnalyticsPayload {
  sessionId: string;
  events: AnalyticsEvent[];
  summary: any;
}

// In-memory storage for analytics (in production, use a proper database)
const analyticsStore = new Map<string, any>();
const performanceMetrics = new Map<string, number[]>();
const errorCounts = new Map<string, number>();

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    // Allow anonymous analytics for better data collection
    // if (!session) {
    //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    // }

    const payload: AnalyticsPayload = await request.json();

    if (!payload.sessionId || !payload.events) {
      return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
    }

    // Process and store analytics data
    await processAnalyticsData(payload, session?.user?.id);

    return NextResponse.json({
      success: true,
      processed: payload.events.length,
      sessionId: payload.sessionId
    });

  } catch (error) {
    console.error('Analytics processing error:', error);
    return NextResponse.json(
      { error: 'Failed to process analytics data' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions);

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const timeframe = searchParams.get('timeframe') || '24h';
    const metric = searchParams.get('metric');

    const analytics = await getAnalyticsData(timeframe, metric, session.user.id);

    return NextResponse.json(analytics);

  } catch (error) {
    console.error('Analytics retrieval error:', error);
    return NextResponse.json(
      { error: 'Failed to retrieve analytics data' },
      { status: 500 }
    );
  }
}

async function processAnalyticsData(payload: AnalyticsPayload, userId?: string) {
  const { sessionId, events, summary } = payload;

  // Store session data
  analyticsStore.set(sessionId, {
    userId,
    sessionId,
    startTime: parseInt(sessionId.split('_')[1]),
    lastActivity: Date.now(),
    summary,
    eventCount: events.length
  });

  // Process individual events
  for (const event of events) {
    await processEvent(event, sessionId, userId);
  }

  // Update aggregated metrics
  updateAggregatedMetrics(events, summary);
}

async function processEvent(event: AnalyticsEvent, sessionId: string, userId?: string) {
  const { type, data, timestamp } = event;

  switch (type) {
    case 'dropdown_open':
      trackDropdownUsage(data.fieldType, 'open', timestamp);
      break;

    case 'suggestion_select':
      trackSuggestionUsage(data.fieldType, data.confidence, timestamp);
      break;

    case 'recommendation_apply':
      trackRecommendationSuccess(data.fieldType, data.confidence, timestamp);
      break;

    case 'performance_metric':
      trackPerformanceMetric(data.metric, data.value, timestamp);
      break;

    case 'api_response':
      trackAPIPerformance(data.endpoint, data.responseTime, data.success, timestamp);
      break;

    case 'error':
      trackError(data.errorType, data.component, timestamp);
      break;

    case 'user_feedback':
      trackUserFeedback(data.fieldType, data.rating, timestamp);
      break;

    case 'database_query':
      trackDatabasePerformance(data.queryType, data.responseTime, data.resultCount, timestamp);
      break;

    case 'cache_performance':
      trackCachePerformance(data.cacheType, data.operation, data.hit, data.responseTime, timestamp);
      break;

    case 'recommendation_satisfaction':
      trackRecommendationSatisfaction(data.fieldType, data.satisfactionScore, timestamp);
      break;

    case 'resource_usage':
      trackResourceUsage(data.resourceType, data.usage, timestamp);
      break;

    case 'ab_test':
      trackABTest(data.testName, data.variant, data.outcome, timestamp);
      break;
  }
}

function trackDropdownUsage(fieldType: string, action: string, timestamp: number) {
  const key = `dropdown_${fieldType}_${action}`;
  const count = analyticsStore.get(key) || 0;
  analyticsStore.set(key, count + 1);
}

function trackSuggestionUsage(fieldType: string, confidence: number, timestamp: number) {
  const key = `suggestion_${fieldType}`;
  const data = analyticsStore.get(key) || { count: 0, totalConfidence: 0 };
  data.count += 1;
  data.totalConfidence += confidence;
  data.averageConfidence = data.totalConfidence / data.count;
  analyticsStore.set(key, data);
}

function trackRecommendationSuccess(fieldType: string, confidence: number, timestamp: number) {
  const key = `success_${fieldType}`;
  const data = analyticsStore.get(key) || { count: 0, totalConfidence: 0 };
  data.count += 1;
  data.totalConfidence += confidence;
  data.averageConfidence = data.totalConfidence / data.count;
  analyticsStore.set(key, data);
}

function trackPerformanceMetric(metric: string, value: number, timestamp: number) {
  if (!performanceMetrics.has(metric)) {
    performanceMetrics.set(metric, []);
  }

  const values = performanceMetrics.get(metric)!;
  values.push(value);

  // Keep only last 1000 values
  if (values.length > 1000) {
    values.splice(0, values.length - 1000);
  }
}

function trackAPIPerformance(endpoint: string, responseTime: number, success: boolean, timestamp: number) {
  const key = `api_${endpoint.replace(/[^a-zA-Z0-9]/g, '_')}`;
  trackPerformanceMetric(`${key}_response_time`, responseTime, timestamp);

  const successKey = `${key}_success_rate`;
  const data = analyticsStore.get(successKey) || { total: 0, successful: 0 };
  data.total += 1;
  if (success) data.successful += 1;
  data.rate = data.successful / data.total;
  analyticsStore.set(successKey, data);
}

function trackError(errorType: string, component: string, timestamp: number) {
  const key = `error_${errorType}_${component}`;
  const count = errorCounts.get(key) || 0;
  errorCounts.set(key, count + 1);
}

function trackUserFeedback(fieldType: string, rating: number, timestamp: number) {
  const key = `feedback_${fieldType}`;
  const data = analyticsStore.get(key) || { count: 0, totalRating: 0 };
  data.count += 1;
  data.totalRating += rating;
  data.averageRating = data.totalRating / data.count;
  analyticsStore.set(key, data);
}

function trackDatabasePerformance(queryType: string, responseTime: number, resultCount: number, timestamp: number) {
  trackPerformanceMetric(`db_${queryType}_response_time`, responseTime, timestamp);
  trackPerformanceMetric(`db_${queryType}_result_count`, resultCount, timestamp);

  // Track query efficiency
  if (resultCount > 0 && responseTime > 0) {
    const efficiency = resultCount / responseTime;
    trackPerformanceMetric(`db_${queryType}_efficiency`, efficiency, timestamp);
  }
}

function trackCachePerformance(cacheType: string, operation: string, hit: boolean, responseTime: number, timestamp: number) {
  const key = `cache_${cacheType}_${operation}`;
  trackPerformanceMetric(`${key}_response_time`, responseTime, timestamp);

  // Track cache hit rates
  const hitRateKey = `${key}_hit_rate`;
  const hitData = analyticsStore.get(hitRateKey) || { total: 0, hits: 0 };
  hitData.total += 1;
  if (hit) hitData.hits += 1;
  hitData.rate = hitData.hits / hitData.total;
  analyticsStore.set(hitRateKey, hitData);
}

function trackRecommendationSatisfaction(fieldType: string, satisfactionScore: number, timestamp: number) {
  const key = `satisfaction_${fieldType}`;
  const data = analyticsStore.get(key) || { count: 0, totalScore: 0, scores: [] };
  data.count += 1;
  data.totalScore += satisfactionScore;
  data.scores.push(satisfactionScore);
  data.averageScore = data.totalScore / data.count;

  // Keep only last 100 scores for trend analysis
  if (data.scores.length > 100) {
    data.scores = data.scores.slice(-100);
  }

  analyticsStore.set(key, data);
}

function trackResourceUsage(resourceType: string, usage: number, timestamp: number) {
  trackPerformanceMetric(`resource_${resourceType}`, usage, timestamp);

  // Track resource usage trends
  const trendKey = `resource_trend_${resourceType}`;
  const trend = analyticsStore.get(trendKey) || { samples: [], average: 0 };
  trend.samples.push({ usage, timestamp });

  // Keep only last 50 samples
  if (trend.samples.length > 50) {
    trend.samples = trend.samples.slice(-50);
  }

  trend.average = trend.samples.reduce((sum, sample) => sum + sample.usage, 0) / trend.samples.length;
  analyticsStore.set(trendKey, trend);
}

function trackABTest(testName: string, variant: string, outcome: string, timestamp: number) {
  const key = `ab_test_${testName}_${variant}`;
  const data = analyticsStore.get(key) || {
    total: 0,
    outcomes: new Map(),
    conversionRate: 0
  };

  data.total += 1;
  const outcomeCount = data.outcomes.get(outcome) || 0;
  data.outcomes.set(outcome, outcomeCount + 1);

  // Calculate conversion rate (assuming 'success' is the positive outcome)
  const successCount = data.outcomes.get('success') || 0;
  data.conversionRate = successCount / data.total;

  analyticsStore.set(key, data);
}

function updateAggregatedMetrics(events: AnalyticsEvent[], summary: any) {
  // Update daily/hourly aggregates
  const now = new Date();
  const dayKey = `daily_${now.toISOString().split('T')[0]}`;
  const hourKey = `hourly_${now.toISOString().split('T')[0]}_${now.getHours()}`;

  const dailyData = analyticsStore.get(dayKey) || { events: 0, sessions: new Set() };
  const hourlyData = analyticsStore.get(hourKey) || { events: 0, sessions: new Set() };

  dailyData.events += events.length;
  hourlyData.events += events.length;

  if (summary.sessionId) {
    dailyData.sessions.add(summary.sessionId);
    hourlyData.sessions.add(summary.sessionId);
  }

  analyticsStore.set(dayKey, dailyData);
  analyticsStore.set(hourKey, hourlyData);
}

async function getAnalyticsData(timeframe: string, metric?: string, userId?: string) {
  const now = Date.now();
  const timeframes = {
    '1h': 60 * 60 * 1000,
    '24h': 24 * 60 * 60 * 1000,
    '7d': 7 * 24 * 60 * 60 * 1000,
    '30d': 30 * 24 * 60 * 60 * 1000
  };

  const timeWindow = timeframes[timeframe as keyof typeof timeframes] || timeframes['24h'];
  const cutoff = now - timeWindow;

  const analytics = {
    timeframe,
    generatedAt: now,
    summary: {
      totalSessions: 0,
      totalEvents: 0,
      activeUsers: new Set(),
      errorRate: 0
    },
    dropdownUsage: {},
    suggestionMetrics: {},
    performanceMetrics: {},
    errorCounts: {},
    userFeedback: {},
    apiPerformance: {}
  };

  // Collect metrics from store
  for (const [key, value] of analyticsStore.entries()) {
    if (key.startsWith('dropdown_')) {
      analytics.dropdownUsage[key] = value;
    } else if (key.startsWith('suggestion_')) {
      analytics.suggestionMetrics[key] = value;
    } else if (key.startsWith('feedback_')) {
      analytics.userFeedback[key] = value;
    } else if (key.startsWith('api_')) {
      analytics.apiPerformance[key] = value;
    }
  }

  // Collect performance metrics
  for (const [key, values] of performanceMetrics.entries()) {
    if (values.length > 0) {
      const recentValues = values.filter(v => v > cutoff);
      if (recentValues.length > 0) {
        analytics.performanceMetrics[key] = {
          average: recentValues.reduce((sum, v) => sum + v, 0) / recentValues.length,
          min: Math.min(...recentValues),
          max: Math.max(...recentValues),
          count: recentValues.length
        };
      }
    }
  }

  // Collect error counts
  analytics.errorCounts = Object.fromEntries(errorCounts.entries());

  return analytics;
}