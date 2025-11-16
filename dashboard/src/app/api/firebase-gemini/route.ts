import { NextRequest, NextResponse } from 'next/server';
import { firebaseGeminiService } from '@/services/firebaseGeminiService';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { prompt, type = 'general', context } = body;

    if (!prompt) {
      return NextResponse.json(
        { error: 'Prompt is required' },
        { status: 400 }
      );
    }

    let result: string;

    switch (type) {
      case 'product-recommendations':
        result = await firebaseGeminiService.generateProductRecommendations(context);
        break;
      case 'field-content':
        const { fieldType } = body;
        result = await firebaseGeminiService.generateFieldContent(fieldType, context);
        break;
      case 'competitor-analysis':
        result = await firebaseGeminiService.analyzeCompetitors(context);
        break;
      default:
        result = await firebaseGeminiService.generateContent(prompt);
    }

    return NextResponse.json({
      success: true,
      content: result,
      timestamp: new Date().toISOString()
    });

  } catch (error) {
    console.error('Firebase Gemini API error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to generate content',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    message: 'Firebase + Gemini AI service is running',
    endpoints: {
      POST: 'Generate content using Firebase + Gemini',
      supportedTypes: [
        'general',
        'product-recommendations', 
        'field-content',
        'competitor-analysis'
      ]
    }
  });
}