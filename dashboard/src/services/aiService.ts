'use client';

import { ProductData, CompetitorData, OptimizationRecommendation, JumiaCountry } from '@/types';
import { OCRResult, StructuredData } from '@/types/ocr';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { firebaseGeminiService } from './firebaseGeminiService';

/**
 * Simple encryption utilities for sensitive data
 * Note: In production, use a proper encryption library like crypto-js
 */
class EncryptionUtils {
  private static readonly KEY = 'jumia-optimizer-key'; // In production, use environment variable

  static encrypt(text: string): string {
    try {
      // Simple base64 encoding with key (not secure for production)
      const encoded = btoa(text + this.KEY);
      return encoded;
    } catch (error) {
      console.error('Encryption failed:', error);
      return text; // Fallback to plain text
    }
  }

  static decrypt(encryptedText: string): string {
    try {
      const decoded = atob(encryptedText);
      return decoded.replace(this.KEY, '');
    } catch (error) {
      console.error('Decryption failed:', error);
      return encryptedText; // Fallback to encrypted text
    }
  }

  static hashApiKey(apiKey: string): string {
    // Simple hash for API key storage (not secure for production)
    let hash = 0;
    for (let i = 0; i < apiKey.length; i++) {
      const char = apiKey.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString();
  }
}

/**
 * Sanitize text input to prevent XSS and injection attacks
 */
function sanitizeInput(input: string): string {
  if (typeof input !== 'string') return '';

  return input
    .replace(/</g, '<')
    .replace(/>/g, '>')
    .replace(/"/g, '"')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;')
    .replace(/\\/g, '&#x5C;')
    .replace(/`/g, '&#x60;')
    .replace(/\$/g, '&#x24;')
    .replace(/\{/g, '&#x7B;')
    .replace(/\}/g, '&#x7D;')
    .trim();
}

/**
 * Validate and sanitize OCR text
 */
function sanitizeOCRText(text: string): string {
  if (!text || typeof text !== 'string') return '';

  // Remove potentially dangerous characters while preserving readability
  return text
    .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '') // Remove control characters
    .replace(/<script[^>]*>.*?<\/script>/gi, '') // Remove script tags
    .replace(/<[^>]*>/g, '') // Remove HTML tags
    .replace(/javascript:/gi, '') // Remove javascript: URLs
    .replace(/on\w+\s*=/gi, '') // Remove event handlers
    .trim()
    .substring(0, 10000); // Limit length to prevent abuse
}

// AI Service Configuration
interface AIServiceConfig {
  apiKey?: string;
  model?: string;
  maxRetries: number;
  timeout: number;
}

// AI Analysis Request/Response Types
interface AIAnalysisRequest {
  ocrText: string;
  ocrResult: OCRResult;
  context?: {
    country?: JumiaCountry;
    category?: string;
    userProductData?: Partial<ProductData>;
  };
}

interface AIAnalysisResponse {
  structuredData: ProductData;
  confidence: number;
  extractedFields: string[];
  warnings: string[];
}

interface AIRecommendationRequest {
  userProduct: ProductData;
  competitors: CompetitorData[];
  context?: {
    profitMargin?: number;
    targetROI?: number;
  };
}

interface AIRecommendationResponse {
  recommendations: OptimizationRecommendation[];
  overallScore: number;
  keyInsights: string[];
}

/**
 * Simple cache implementation for AI responses
 */
class AICache {
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();

  set(key: string, data: any, ttlMinutes: number = 30): void {
    const ttl = ttlMinutes * 60 * 1000; // Convert to milliseconds
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  get(key: string): any | null {
    const entry = this.cache.get(key);
    if (!entry) return null;

    const now = Date.now();
    if (now - entry.timestamp > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  clear(): void {
    this.cache.clear();
  }

  size(): number {
    return this.cache.size;
  }

  // Clean expired entries
  cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    this.cache.forEach((entry, key) => {
      if (now - entry.timestamp > entry.ttl) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => this.cache.delete(key));
  }
}

/**
 * AI Service for intelligent data extraction and analysis
 * Converts OCR text into structured product data and generates optimization recommendations
 */
export class AIService {
  private config: AIServiceConfig;
  private requestCount = 0;
  private lastRequestTime = 0;
  private cache: AICache;
  private geminiClient: GoogleGenerativeAI | null = null;

  constructor(config: Partial<AIServiceConfig> = {}) {
    this.config = {
      model: 'gemini-pro',
      maxRetries: 3,
      timeout: 30000,
      ...config
    };

    // Initialize cache
    this.cache = new AICache();

    // Get API key from environment if not provided in config
    if (!this.config.apiKey && typeof process !== 'undefined' && process.env) {
      this.config.apiKey = process.env.GEMINI_API_KEY;
    }

    // Decrypt API key if provided and it looks encrypted
    if (this.config.apiKey && this.config.apiKey.length > 100) {
      this.config.apiKey = EncryptionUtils.decrypt(this.config.apiKey);
    }

    // Initialize Gemini client if API key is available
    if (this.config.apiKey) {
      this.geminiClient = new GoogleGenerativeAI(this.config.apiKey);
    }

    // Set up periodic cache cleanup
    if (typeof window !== 'undefined') {
      setInterval(() => this.cache.cleanup(), 5 * 60 * 1000); // Clean every 5 minutes
    }
  }

  /**
   * Set API key with encryption
   */
  setApiKey(apiKey: string): void {
    this.config.apiKey = apiKey;
  }

  /**
   * Create cache key for extraction requests
   */
  private createExtractionCacheKey(text: string, context?: any): string {
    const contextStr = context ? JSON.stringify({
      country: context.country,
      category: context.category,
      userProductData: context.userProductData
    }) : '';
    return `extraction_${this.simpleHash(text + contextStr)}`;
  }

  /**
   * Create cache key for recommendation requests
   */
  private createRecommendationCacheKey(userProduct: any, competitors: any[]): string {
    const productStr = JSON.stringify({
      title: userProduct.title,
      price: userProduct.price,
      category: userProduct.category
    });
    const competitorsStr = JSON.stringify(competitors.map(c => ({
      title: c.productTitle,
      price: c.price,
      rating: c.rating
    })));
    return `recommendation_${this.simpleHash(productStr + competitorsStr)}`;
  }

  /**
   * Simple hash function for cache keys
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return hash.toString(36); // Convert to base36 for shorter keys
  }

  /**
   * Get encrypted API key for storage
   */
  getEncryptedApiKey(): string | undefined {
    return this.config.apiKey ? EncryptionUtils.encrypt(this.config.apiKey) : undefined;
  }

  /**
   * Get API key hash for validation
   */
  getApiKeyHash(): string | undefined {
    return this.config.apiKey ? EncryptionUtils.hashApiKey(this.config.apiKey) : undefined;
  }

  /**
   * Extract structured product data from OCR text using AI
   */
  async extractProductData(request: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    try {
      console.log('Starting AI product data extraction...');

      // Validate and sanitize input
      const sanitizedText = sanitizeOCRText(request.ocrText);
      if (!sanitizedText || sanitizedText.trim().length < 10) {
        throw new Error('OCR text too short for meaningful analysis');
      }

      // Create cache key based on sanitized text and context
      const cacheKey = this.createExtractionCacheKey(sanitizedText, request.context);

      // Check cache first
      const cachedResult = this.cache.get(cacheKey);
      if (cachedResult) {
        console.log('Returning cached AI extraction result');
        return cachedResult;
      }

      // Rate limiting
      await this.enforceRateLimit();

      // Update request with sanitized text
      const sanitizedRequest = { ...request, ocrText: sanitizedText };

      // Extract product data using Gemini
      const result = await this.extractWithGemini(sanitizedRequest);

      // Cache the result for 30 minutes
      this.cache.set(cacheKey, result, 30);
      console.log('AI extraction result cached');

      return result;

    } catch (error) {
      console.error('AI product data extraction failed:', error);
      throw new Error(`AI extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate optimization recommendations using AI
   */
  async generateRecommendations(request: AIRecommendationRequest): Promise<AIRecommendationResponse> {
    try {
      console.log('Generating AI optimization recommendations...');

      // Validate input
      if (!request.userProduct || !request.competitors.length) {
        throw new Error('User product and competitor data required for recommendations');
      }

      // Create cache key
      const cacheKey = this.createRecommendationCacheKey(request.userProduct, request.competitors);

      // Check cache first
      const cachedResult = this.cache.get(cacheKey);
      if (cachedResult) {
        console.log('Returning cached AI recommendation result');
        return cachedResult;
      }

      // Rate limiting
      await this.enforceRateLimit();

      // Generate recommendations using Gemini
      const result = await this.recommendWithGemini(request);

      // Cache the result for 15 minutes (recommendations can be cached shorter)
      this.cache.set(cacheKey, result, 15);
      console.log('AI recommendation result cached');

      return result;

    } catch (error) {
      console.error('AI recommendation generation failed:', error);
      throw new Error(`AI recommendation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Extract product data using Gemini API
   */
  private async extractWithGemini(request: AIAnalysisRequest): Promise<AIAnalysisResponse> {
    const prompt = this.buildExtractionPrompt(request);

    const response = await this.callGemini(prompt);

    return this.parseExtractionResponse(response, request);
  }



  /**
   * Generate recommendations using Gemini
   */
  private async recommendWithGemini(request: AIRecommendationRequest): Promise<AIRecommendationResponse> {
    const prompt = this.buildRecommendationPrompt(request);

    const response = await this.callGemini(prompt);

    return this.parseRecommendationResponse(response, request);
  }



  /**
   * Build extraction prompt for AI
   */
  private buildExtractionPrompt(request: AIAnalysisRequest): string {
    const sanitizedText = sanitizeInput(request.ocrText);
    const sanitizedCountry = sanitizeInput(request.context?.country || 'Kenya');
    const sanitizedCategory = sanitizeInput(request.context?.category || 'Unknown');

    return `
Extract structured product data from the following OCR text from a Jumia product listing.

OCR Text:
"""
${sanitizedText}
"""

Context:
- Country: ${sanitizedCountry}
- Category: ${sanitizedCategory}
- OCR Confidence: ${request.ocrResult.confidence}%

Please extract and return a JSON object with the following structure:
{
  "title": "Product title (string)",
  "price": "Current price as number (no currency symbols)",
  "originalPrice": "Original price if discounted (number or null)",
  "discount": "Discount percentage (number or null)",
  "category": "Product category (string)",
  "brand": "Brand name if available (string or null)",
  "description": "Product description (string or null)",
  "availability": "in_stock, out_of_stock, or limited",
  "rating": "Product rating (number 1-5 or null)",
  "reviewCount": "Number of reviews (number or null)",
  "sku": "Product SKU if available (string or null)",
  "extractedFields": ["list of successfully extracted fields"],
  "confidence": "Confidence score 0-100 for extraction quality",
  "warnings": ["list of potential issues or uncertainties"]
}

Focus on accuracy over completeness. If a field cannot be reliably extracted, set it to null.
`;
  }

  /**
   * Build recommendation prompt for AI
   */
  private buildRecommendationPrompt(request: AIRecommendationRequest): string {
    const userProduct = request.userProduct;
    const competitors = request.competitors;

    // Sanitize user product data
    const sanitizedTitle = sanitizeInput(userProduct.title);
    const sanitizedCategory = sanitizeInput(userProduct.category);
    const sanitizedDescription = sanitizeInput(userProduct.description || 'Not provided');

    // Sanitize competitor data
    const sanitizedCompetitors = competitors.map(comp => ({
      ...comp,
      productTitle: sanitizeInput(comp.productTitle)
    }));

    return `
Analyze this Jumia product listing against competitors and provide optimization recommendations.

User's Product:
- Title: ${sanitizedTitle}
- Price: ${userProduct.price}
- Category: ${sanitizedCategory}
- Description: ${sanitizedDescription}

Competitors (${sanitizedCompetitors.length}):
${sanitizedCompetitors.map((comp, i) => `
${i + 1}. ${comp.productTitle}
   Price: ${comp.price}${comp.originalPrice ? ` (was ${comp.originalPrice})` : ''}
   Rating: ${comp.rating || 'N/A'} (${comp.reviewCount || 0} reviews)
`).join('')}

Please provide optimization recommendations in JSON format:
{
  "recommendations": [
    {
      "type": "title|description|pricing|keywords|images",
      "priority": "high|medium|low",
      "title": "Short recommendation title",
      "description": "Detailed explanation",
      "currentValue": "Current value if applicable",
      "suggestedValue": "Suggested improvement",
      "impact": {
        "visibility": "0-100 expected visibility improvement",
        "conversion": "0-100 expected conversion improvement",
        "profit": "0-100 expected profit impact"
      },
      "confidence": "0-100 confidence in recommendation",
      "reasoning": "Why this recommendation will help"
    }
  ],
  "overallScore": "0-100 current optimization score vs competitors",
  "keyInsights": ["3-5 key insights from the analysis"]
}

Focus on actionable, specific recommendations that will improve competitiveness.
`;
  }

  /**
   * Parse AI extraction response
   */
  private parseExtractionResponse(response: any, request: AIAnalysisRequest): AIAnalysisResponse {
    try {
      // Sanitize response if it's a string
      const sanitizedResponse = typeof response === 'string' ? sanitizeInput(response) : response;
      const parsed = typeof sanitizedResponse === 'string' ? JSON.parse(sanitizedResponse) : sanitizedResponse;

      // Build ProductData object with sanitized fields
      const structuredData: ProductData = {
        title: sanitizeInput(parsed.title || ''),
        price: parsed.price || 0,
        originalPrice: parsed.originalPrice || undefined,
        discount: parsed.discount || undefined,
        category: sanitizeInput(parsed.category || 'Unknown'),
        brand: parsed.brand ? sanitizeInput(parsed.brand) : undefined,
        description: parsed.description ? sanitizeInput(parsed.description) : undefined,
        url: '',
        sku: parsed.sku ? sanitizeInput(parsed.sku) : undefined,
        availability: parsed.availability || 'in_stock',
        rating: parsed.rating || undefined,
        reviewCount: parsed.reviewCount || undefined,
        extractedAt: Date.now(),
        country: request.context?.country || 'Kenya'
      };

      return {
        structuredData,
        confidence: parsed.confidence || 50,
        extractedFields: parsed.extractedFields || [],
        warnings: parsed.warnings || []
      };

    } catch (error) {
      console.error('Failed to parse AI extraction response:', error);
      throw new Error('Invalid AI response format');
    }
  }

  /**
   * Parse AI recommendation response
   */
  private parseRecommendationResponse(response: any, request: AIRecommendationRequest): AIRecommendationResponse {
    try {
      // Sanitize response if it's a string
      const sanitizedResponse = typeof response === 'string' ? sanitizeInput(response) : response;
      const parsed = typeof sanitizedResponse === 'string' ? JSON.parse(sanitizedResponse) : sanitizedResponse;

      return {
        recommendations: parsed.recommendations || [],
        overallScore: parsed.overallScore || 50,
        keyInsights: parsed.keyInsights || []
      };

    } catch (error) {
      console.error('Failed to parse AI recommendation response:', error);
      throw new Error('Invalid AI response format');
    }
  }


  /**
   * Rate limiting to prevent API abuse
   */
  private async enforceRateLimit(): Promise<void> {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    const minInterval = 1000; // 1 second between requests

    if (timeSinceLastRequest < minInterval) {
      await new Promise(resolve => setTimeout(resolve, minInterval - timeSinceLastRequest));
    }

    this.lastRequestTime = Date.now();
    this.requestCount++;
  }

  /**
   * Secure API call wrapper with authentication and validation
   */
  private async secureApiCall(url: string, options: RequestInit = {}): Promise<any> {
    // Ensure HTTPS
    if (!url.startsWith('https://')) {
      throw new Error('API calls must use HTTPS');
    }

    // Add security headers
    const secureOptions: RequestInit = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
        'X-API-Key': this.config.apiKey || '',
        ...options.headers,
      },
      // Prevent credential leakage
      credentials: 'omit',
      // Set timeout
      signal: AbortSignal.timeout(this.config.timeout),
    };

    try {
      const response = await fetch(url, secureOptions);

      // Validate response
      if (!response.ok) {
        throw new Error(`API call failed: ${response.status} ${response.statusText}`);
      }

      // Check content type
      const contentType = response.headers.get('content-type');
      if (contentType && !contentType.includes('application/json')) {
        throw new Error('Invalid response content type');
      }

      const data = await response.json();

      // Basic response validation
      if (typeof data !== 'object' || data === null) {
        throw new Error('Invalid API response format');
      }

      return data;
    } catch (error) {
      if (error instanceof Error) {
        // Log security-related errors
        if (error.message.includes('fetch')) {
          console.error('Network security error:', error.message);
        }
        throw error;
      }
      throw new Error('Unknown API error');
    }
  }

  /**
   * Call Gemini API with security measures
   * Now supports both direct Gemini API and Firebase + Gemini
   */
  async callGemini(prompt: string): Promise<any> {
    // Try Firebase + Gemini first (preferred method)
    try {
      console.log('Attempting Firebase + Gemini API call...');
      const result = await firebaseGeminiService.generateContent(prompt);
      console.log('Firebase + Gemini API call successful');
      return result;
    } catch (firebaseError) {
      console.warn('Firebase + Gemini failed, falling back to direct API:', firebaseError);
      
      // Fallback to direct Gemini API
      if (!this.config.apiKey || !this.geminiClient) {
        throw new Error('Both Firebase + Gemini and direct Gemini API are unavailable');
      }

      try {
        const model = this.geminiClient.getGenerativeModel({ model: this.config.model || 'gemini-pro' });

        const result = await model.generateContent(prompt);
        const response = await result.response;
        const text = response.text();

        return text;
      } catch (error) {
        console.error('Direct Gemini API call also failed:', error);
        throw new Error(`All Gemini API methods failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
      }
    }
  }


  /**
   * Validate extracted product data
   */
  validateProductData(data: ProductData): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!data.title || data.title.trim().length < 3) {
      errors.push('Product title is required and must be at least 3 characters');
    }

    if (!data.price || data.price <= 0) {
      errors.push('Product price must be greater than 0');
    }

    if (data.discount && (data.discount < 0 || data.discount > 100)) {
      errors.push('Discount must be between 0 and 100 percent');
    }

    if (data.rating && (data.rating < 0 || data.rating > 5)) {
      errors.push('Rating must be between 0 and 5');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  /**
   * Get service statistics
   */
  getStats(): { requestCount: number; lastRequestTime: number } {
    return {
      requestCount: this.requestCount,
      lastRequestTime: this.lastRequestTime
    };
  }
}

// Export utility functions for testing
export { sanitizeInput, sanitizeOCRText, EncryptionUtils };

// Export singleton instance
export const aiService = new AIService();