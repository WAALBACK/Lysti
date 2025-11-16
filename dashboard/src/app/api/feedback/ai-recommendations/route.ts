import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';

interface FeedbackItem {
    type: string;
    subType?: string;
    fieldType?: string;
    action?: string;
    suggestionId?: string;
    suggestionConfidence?: number;
    rating?: number;
    reason?: string;
    comments?: string;
    timestamp: number;
    sessionId?: string;
}

interface FeedbackPayload {
    feedback: FeedbackItem[];
    timestamp: number;
}

// In-memory storage for feedback (in production, use a proper database)
const feedbackStore = new Map<string, FeedbackItem[]>();
const aggregatedFeedbackStore = new Map<string, any>();
const satisfactionRatings = new Map<string, number[]>();

export async function POST(request: NextRequest) {
    try {
        const session = await getServerSession(authOptions);

        // Allow anonymous feedback for better data collection
        // if (!session) {
        //   return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        // }

        const payload: FeedbackPayload = await request.json();

        if (!payload.feedback || !Array.isArray(payload.feedback)) {
            return NextResponse.json({ error: 'Invalid payload' }, { status: 400 });
        }

        // Process and store feedback data
        await processFeedbackData(payload, session?.user?.id);

        return NextResponse.json({
            success: true,
            processed: payload.feedback.length,
            timestamp: payload.timestamp
        });

    } catch (error) {
        console.error('Feedback processing error:', error);
        return NextResponse.json(
            { error: 'Failed to process feedback data' },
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
        const fieldType = searchParams.get('fieldType');

        const feedback = await getFeedbackData(timeframe, fieldType, session.user.id);

        return NextResponse.json(feedback);

    } catch (error) {
        console.error('Feedback retrieval error:', error);
        return NextResponse.json(
            { error: 'Failed to retrieve feedback data' },
            { status: 500 }
        );
    }
}

async function processFeedbackData(payload: FeedbackPayload, userId?: string) {
    const { feedback } = payload;

    // Process each feedback item
    for (const item of feedback) {
        await processFeedbackItem(item, userId);
    }

    // Update aggregated metrics
    updateAggregatedFeedbackMetrics(feedback);
}

async function processFeedbackItem(item: FeedbackItem, userId?: string) {
    const { type, subType, fieldType, rating, timestamp, sessionId } = item;

    // Store feedback by session
    if (sessionId) {
        if (!feedbackStore.has(sessionId)) {
            feedbackStore.set(sessionId, []);
        }
        feedbackStore.get(sessionId)!.push(item);
    }

    // Process different feedback types
    switch (type) {
        case 'implicit':
            trackImplicitFeedback(fieldType!, item.action!, timestamp);
            break;

        case 'explicit':
            if (subType === 'recommendation_rating') {
                trackRecommendationRating(fieldType!, item.suggestionId!, rating!, timestamp);
            } else if (subType === 'detailed_feedback') {
                trackDetailedFeedback(fieldType!, item.suggestionId!, item.reason!, item.comments, timestamp);
            } else if (subType === 'satisfaction_rating') {
                trackSatisfactionRating(rating!, timestamp);
            }
            break;
    }
}

function trackImplicitFeedback(fieldType: string, action: string, timestamp: number) {
    const key = `implicit_${fieldType}_${action}`;
    const data = aggregatedFeedbackStore.get(key) || { count: 0, timestamps: [] };
    data.count += 1;
    data.timestamps.push(timestamp);

    // Keep only last 100 timestamps
    if (data.timestamps.length > 100) {
        data.timestamps = data.timestamps.slice(-100);
    }

    aggregatedFeedbackStore.set(key, data);
}

function trackRecommendationRating(fieldType: string, suggestionId: string, rating: number, timestamp: number) {
    const key = `rating_${fieldType}`;
    const data = aggregatedFeedbackStore.get(key) || { count: 0, totalRating: 0, ratings: [] };
    data.count += 1;
    data.totalRating += rating;
    data.ratings.push({ rating, timestamp, suggestionId });
    data.averageRating = data.totalRating / data.count;

    // Keep only last 100 ratings
    if (data.ratings.length > 100) {
        data.ratings = data.ratings.slice(-100);
    }

    aggregatedFeedbackStore.set(key, data);
}

function trackDetailedFeedback(fieldType: string, suggestionId: string, reason: string, comments: string | undefined, timestamp: number) {
    const key = `detailed_${fieldType}`;
    const data = aggregatedFeedbackStore.get(key) || { count: 0, reasons: new Map(), comments: [] };
    data.count += 1;

    // Track reasons
    const reasonCount = data.reasons.get(reason) || 0;
    data.reasons.set(reason, reasonCount + 1);

    // Track comments if provided
    if (comments) {
        data.comments.push({ comment: comments, timestamp, suggestionId });
        // Keep only last 50 comments
        if (data.comments.length > 50) {
            data.comments = data.comments.slice(-50);
        }
    }

    aggregatedFeedbackStore.set(key, data);
}

function trackSatisfactionRating(rating: number, timestamp: number) {
    const key = 'overall_satisfaction';
    const ratings = satisfactionRatings.get(key) || [];
    ratings.push(rating);

    // Keep only last 1000 ratings
    if (ratings.length > 1000) {
        ratings.splice(0, ratings.length - 1000);
    }

    satisfactionRatings.set(key, ratings);
}

function updateAggregatedFeedbackMetrics(feedback: FeedbackItem[]) {
    // Update daily/hourly aggregates
    const now = new Date();
    const dayKey = `daily_feedback_${now.toISOString().split('T')[0]}`;
    const hourKey = `hourly_feedback_${now.toISOString().split('T')[0]}_${now.getHours()}`;

    const dailyData = aggregatedFeedbackStore.get(dayKey) || { count: 0, types: new Map() };
    const hourlyData = aggregatedFeedbackStore.get(hourKey) || { count: 0, types: new Map() };

    dailyData.count += feedback.length;
    hourlyData.count += feedback.length;

    // Track feedback types
    feedback.forEach(item => {
        const typeCount = dailyData.types.get(item.type) || 0;
        dailyData.types.set(item.type, typeCount + 1);

        const hourlyTypeCount = hourlyData.types.get(item.type) || 0;
        hourlyData.types.set(item.type, hourlyTypeCount + 1);
    });

    aggregatedFeedbackStore.set(dayKey, dailyData);
    aggregatedFeedbackStore.set(hourKey, hourlyData);
}

async function getFeedbackData(timeframe: string, fieldType?: string, userId?: string) {
    const now = Date.now();
    const timeframes = {
        '1h': 60 * 60 * 1000,
        '24h': 24 * 60 * 60 * 1000,
        '7d': 7 * 24 * 60 * 60 * 1000,
        '30d': 30 * 24 * 60 * 60 * 1000
    };

    const timeWindow = timeframes[timeframe as keyof typeof timeframes] || timeframes['24h'];
    const cutoff = now - timeWindow;

    const feedbackData = {
        timeframe,
        generatedAt: now,
        summary: {
            totalFeedback: 0,
            implicitFeedback: 0,
            explicitFeedback: 0,
            satisfactionRatings: 0,
            averageSatisfaction: null as number | null
        },
        fieldTypeFeedback: {} as any,
        implicitActions: {} as any,
        detailedFeedback: {} as any
    };

    // Collect satisfaction ratings
    const satisfactionData = satisfactionRatings.get('overall_satisfaction') || [];
    const recentSatisfaction = satisfactionData.filter(rating => {
        // Since we don't store timestamps for satisfaction ratings, include all recent data
        return true; // In production, you'd want to store timestamps
    });

    if (recentSatisfaction.length > 0) {
        feedbackData.summary.satisfactionRatings = recentSatisfaction.length;
        feedbackData.summary.averageSatisfaction = recentSatisfaction.reduce((sum, r) => sum + r, 0) / recentSatisfaction.length;
    }

    // Collect feedback by field type
    for (const [key, data] of aggregatedFeedbackStore.entries()) {
        if (key.startsWith('rating_') && (!fieldType || key.includes(fieldType))) {
            const field = key.replace('rating_', '');
            feedbackData.fieldTypeFeedback[field] = {
                totalRatings: data.count,
                averageRating: data.averageRating,
                recentRatings: data.ratings.slice(-10) // Last 10 ratings
            };
            feedbackData.summary.explicitFeedback += data.count;
        } else if (key.startsWith('implicit_') && (!fieldType || key.includes(fieldType))) {
            const parts = key.replace('implicit_', '').split('_');
            const field = parts[0];
            const action = parts.slice(1).join('_');

            if (!feedbackData.implicitActions[field]) {
                feedbackData.implicitActions[field] = {};
            }
            feedbackData.implicitActions[field][action] = data.count;
            feedbackData.summary.implicitFeedback += data.count;
        } else if (key.startsWith('detailed_') && (!fieldType || key.includes(fieldType))) {
            const field = key.replace('detailed_', '');
            feedbackData.detailedFeedback[field] = {
                totalDetailed: data.count,
                reasons: Object.fromEntries(data.reasons),
                recentComments: data.comments.slice(-5) // Last 5 comments
            };
        }
    }

    feedbackData.summary.totalFeedback = feedbackData.summary.implicitFeedback + feedbackData.summary.explicitFeedback;

    return feedbackData;
}
