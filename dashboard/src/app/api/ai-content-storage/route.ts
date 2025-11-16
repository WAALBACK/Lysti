import { NextRequest, NextResponse } from 'next/server';
import { getServerSession } from 'next-auth';
import { authOptions } from '@/lib/auth';
import { aiContentStorageService } from '@/services/aiContentStorageService';
import { rateLimit } from '@/lib/rate-limit';

export async function POST(request: NextRequest) {
  try {
    // Check rate limiting (10 requests per minute for content storage)
    const { allowed, remaining, resetTime } = rateLimit(request, 10, 60 * 1000);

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
      content, 
      productData, 
      region, 
      generationMetadata,
      action = 'store' // 'store', 'retrieve', 'feedback', 'analytics'
    } = body;

    // Handle different actions
    switch (action) {
      case 'store':
        return await handleStoreContent(body, session.user.id);
      case 'retrieve':
        return await handleRetrieveContent(body);
      case 'feedback':
        return await handleContentFeedback(body, session.user.id);
      case 'analytics':
        return await handleContentAnalytics(body, session.user.id);
      case 'feedback_loop':
        return await handleFeedbackLoop(session.user.id);
      default:
        return NextResponse.json(
          { error: 'Invalid action. Must be "store", "retrieve", "feedback", "analytics", or "feedback_loop"' },
          { status: 400 }
        );
    }

  } catch (error) {
    console.error('AI content storage API error:', error);

    return NextResponse.json(
      {
        error: 'AI content storage operation failed. Please try again.',
        code: 'OPERATION_FAILED'
      },
      { status: 500 }
    );
  }
}

async function handleStoreContent(body: any, userId: string) {
  const { contentType, content, productData, region, generationMetadata } = body;

  // Validate required fields for storage
  if (!contentType || !content || !productData || !region || !generationMetadata) {
    return NextResponse.json(
      { error: 'Missing required fields for storage: contentType, content, productData, region, generationMetadata' },
      { status: 400 }
    );
  }

  if (!['title', 'description'].includes(contentType)) {
    return NextResponse.json(
      { error: 'Invalid contentType. Must be "title" or "description"' },
      { status: 400 }
    );
  }

  // Store AI-generated content with enhanced categorization and quality scoring
  const contentId = await aiContentStorageService.storeAIGeneratedContent(
    contentType,
    content,
    {
      name: productData.name,
      category: productData.category,
      brand: productData.brand,
      price: productData.price,
      region: region
    },
    {
      aiModel: generationMetadata.aiModel || 'gemini-pro',
      prompt: generationMetadata.prompt || '',
      confidence: generationMetadata.confidence || 50,
      basedOnCompetitorData: generationMetadata.basedOnCompetitorData || false,
      competitorInsights: generationMetadata.competitorInsights || []
    },
    userId
  );

  return NextResponse.json({
    success: true,
    data: {
      contentId,
      contentType,
      stored: true,
      message: 'AI-generated content stored successfully with quality scoring and categorization'
    },
    timestamp: new Date().toISOString()
  });
}

async function handleRetrieveContent(body: any) {
  const { contentType, productData, minQualityScore, limit, sortBy } = body;

  // Validate required fields for retrieval
  if (!contentType || !productData) {
    return NextResponse.json(
      { error: 'Missing required fields for retrieval: contentType, productData' },
      { status: 400 }
    );
  }

  // Retrieve content for reuse
  const result = await aiContentStorageService.retrieveContentForReuse({
    contentType,
    productAttributes: {
      name: productData.name,
      category: productData.category,
      brand: productData.brand,
      priceRange: productData.priceRange,
      region: productData.region
    },
    minQualityScore: minQualityScore || 60,
    limit: limit || 10,
    sortBy: sortBy || 'quality'
  });

  return NextResponse.json({
    success: true,
    data: result,
    timestamp: new Date().toISOString()
  });
}

async function handleContentFeedback(body: any, userId: string) {
  const { contentId, action, feedback, rating, comment, contextData } = body;

  // Validate required fields for feedback
  if (!contentId || !action || !contextData) {
    return NextResponse.json(
      { error: 'Missing required fields for feedback: contentId, action, contextData' },
      { status: 400 }
    );
  }

  // Record user feedback
  await aiContentStorageService.recordContentFeedback({
    contentId,
    userId,
    action,
    feedback,
    rating,
    comment,
    contextData: {
      productName: contextData.productName,
      category: contextData.category,
      region: contextData.region,
      timestamp: new Date()
    }
  });

  return NextResponse.json({
    success: true,
    data: {
      message: 'Content feedback recorded successfully',
      contentId,
      action
    },
    timestamp: new Date().toISOString()
  });
}

async function handleContentAnalytics(body: any, userId: string) {
  const { contentType, category, days } = body;

  // Get content performance analytics
  const analytics = await aiContentStorageService.getContentPerformanceAnalytics(
    userId,
    contentType,
    category,
    days || 30
  );

  return NextResponse.json({
    success: true,
    data: analytics,
    timestamp: new Date().toISOString()
  });
}

async function handleFeedbackLoop(userId: string) {
  // Implement feedback loop to improve future AI generation
  const result = await aiContentStorageService.implementFeedbackLoop();

  return NextResponse.json({
    success: true,
    data: {
      ...result,
      message: `Feedback loop implemented: ${result.patternsLearned} patterns learned, ${result.improvementsApplied} improvements applied`
    },
    timestamp: new Date().toISOString()
  });
}

