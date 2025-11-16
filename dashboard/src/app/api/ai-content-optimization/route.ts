import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { aiContentStorageService } from '@/services/aiContentStorageService';
import { rateLimit } from '@/lib/rate-limit';

/**
 * API endpoint for AI content storage optimization and maintenance
 * Handles cleanup of low-quality content and storage optimization
 */

export async function POST(request: NextRequest) {
  try {
    // Check rate limiting (5 requests per hour for optimization)
    const { allowed, remaining, resetTime } = rateLimit(request, 5, 60 * 60 * 1000);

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

    // Check authentication and admin privileges
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { error: 'Authentication required' },
        { status: 401 }
      );
    }

    // For now, allow all authenticated users. In production, you might want to restrict this to admins
    // if (session.user.role !== 'admin') {
    //   return NextResponse.json(
    //     { error: 'Admin privileges required' },
    //     { status: 403 }
    //   );
    // }

    const body = await request.json();
    const { action = 'optimize' } = body;

    if (action !== 'optimize') {
      return NextResponse.json(
        { error: 'Invalid action. Only "optimize" is supported' },
        { status: 400 }
      );
    }

    // Perform content storage optimization
    const result = await aiContentStorageService.optimizeContentStorage();

    return NextResponse.json({
      success: true,
      data: {
        ...result,
        message: `Optimization complete: ${result.removedContent} items removed, ${result.optimizedContent} items optimized`,
        storageReductionKB: result.storageReduction
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('AI content optimization error:', error);

    return NextResponse.json(
      {
        error: 'Content optimization failed. Please try again.',
        code: 'OPTIMIZATION_FAILED'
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
    const userId = searchParams.get('userId') || session.user.id;
    const contentType = searchParams.get('contentType') as 'title' | 'description' | undefined;
    const category = searchParams.get('category');
    const days = parseInt(searchParams.get('days') || '30');

    // Get comprehensive analytics for optimization insights
    const analytics = await aiContentStorageService.getContentPerformanceAnalytics(
      userId,
      contentType,
      category || undefined,
      days
    );

    // Calculate optimization recommendations
    const optimizationRecommendations = generateOptimizationRecommendations(analytics);

    return NextResponse.json({
      success: true,
      data: {
        analytics,
        optimizationRecommendations,
        message: 'Content optimization analysis complete'
      },
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('AI content optimization analysis error:', error);

    return NextResponse.json(
      {
        error: 'Failed to analyze content for optimization. Please try again.',
        code: 'ANALYSIS_FAILED'
      },
      { status: 500 }
    );
  }
}

/**
 * Generate optimization recommendations based on analytics data
 */
function generateOptimizationRecommendations(analytics: any): {
  priority: 'high' | 'medium' | 'low';
  recommendation: string;
  impact: string;
  action: string;
}[] {
  const recommendations: {
    priority: 'high' | 'medium' | 'low';
    recommendation: string;
    impact: string;
    action: string;
  }[] = [];

  // Check average quality score
  if (analytics.averageQualityScore < 60) {
    recommendations.push({
      priority: 'high',
      recommendation: 'Improve AI content generation quality',
      impact: 'Higher quality content will increase user adoption and satisfaction',
      action: 'Review and enhance AI prompts and generation parameters'
    });
  }

  // Check reuse rate
  if (analytics.reuseStatistics.averageReuseRate < 0.5) {
    recommendations.push({
      priority: 'medium',
      recommendation: 'Increase content reusability',
      impact: 'Better reuse rates reduce AI generation costs and improve efficiency',
      action: 'Create more generic, adaptable content patterns'
    });
  }

  // Check category performance variance
  const categoryScores = Object.values(analytics.categoryPerformance) as number[];
  const maxScore = Math.max(...categoryScores);
  const minScore = Math.min(...categoryScores);
  
  if (maxScore - minScore > 20) {
    recommendations.push({
      priority: 'medium',
      recommendation: 'Balance category performance',
      impact: 'Consistent quality across categories improves overall user experience',
      action: 'Focus on improving content generation for underperforming categories'
    });
  }

  // Check total content volume
  if (analytics.totalContent < 50) {
    recommendations.push({
      priority: 'low',
      recommendation: 'Increase content library size',
      impact: 'Larger content library provides more reuse opportunities',
      action: 'Generate more diverse content across different product categories'
    });
  }

  // Check improvement opportunities from analytics
  analytics.improvementOpportunities.forEach((opportunity: string) => {
    recommendations.push({
      priority: 'medium',
      recommendation: opportunity,
      impact: 'Addresses specific performance gaps identified in the data',
      action: 'Implement targeted improvements based on user behavior analysis'
    });
  });

  return recommendations;
}