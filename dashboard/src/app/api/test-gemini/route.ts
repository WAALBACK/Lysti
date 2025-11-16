import { NextRequest, NextResponse } from 'next/server';
import { GoogleGenerativeAI } from '@google/generative-ai';

export async function GET(request: NextRequest) {
  try {
    // Check if Gemini API key is available
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      return NextResponse.json({
        success: false,
        error: 'Gemini API key not found in environment variables',
        env_check: {
          NODE_ENV: process.env.NODE_ENV,
          AI_PROVIDER: process.env.AI_PROVIDER,
          has_gemini_key: false
        }
      }, { status: 500 });
    }

    // Validate API key format (Gemini keys typically start with 'AIza')
    if (!apiKey.startsWith('AIza')) {
      return NextResponse.json({
        success: false,
        error: 'Invalid Gemini API key format',
        env_check: {
          NODE_ENV: process.env.NODE_ENV,
          AI_PROVIDER: process.env.AI_PROVIDER,
          has_gemini_key: true,
          key_format_valid: false
        }
      }, { status: 500 });
    }

    // Test a simple API call to Gemini
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-pro' });

    // Test with a simple prompt
    const result = await model.generateContent('Say "Hello, Gemini API is working!" in exactly those words.');
    const response = await result.response;
    const text = response.text();

    if (!text || !text.includes('Gemini API is working')) {
      return NextResponse.json({
        success: false,
        error: 'Gemini API key validation failed - unexpected response',
        details: text,
        env_check: {
          NODE_ENV: process.env.NODE_ENV,
          AI_PROVIDER: process.env.AI_PROVIDER,
          has_gemini_key: true,
          key_format_valid: true,
          api_accessible: false
        }
      }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      message: 'Gemini API key is working correctly',
      test_response: text,
      available_models: ['gemini-pro', 'gemini-pro-vision'], // Common Gemini models
      env_check: {
        NODE_ENV: process.env.NODE_ENV,
        AI_PROVIDER: process.env.AI_PROVIDER,
        has_gemini_key: true,
        key_format_valid: true,
        api_accessible: true
      }
    });

  } catch (error) {
    console.error('Gemini test error:', error);
    return NextResponse.json({
      success: false,
      error: 'Failed to test Gemini API connection',
      details: error instanceof Error ? error.message : 'Unknown error',
      env_check: {
        NODE_ENV: process.env.NODE_ENV,
        AI_PROVIDER: process.env.AI_PROVIDER,
        has_gemini_key: !!process.env.GEMINI_API_KEY,
        key_format_valid: process.env.GEMINI_API_KEY?.startsWith('AIza') || false,
        api_accessible: false
      }
    }, { status: 500 });
  }
}