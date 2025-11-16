'use client';

import { JumiaRegion } from '@/types/scraped-data';

/**
 * Client-side service for AI content storage and reuse system
 * Provides methods to interact with AI content APIs from the frontend
 */

export interface ClientContentFeedback {
  contentId: string;
  action: 'selected' | 'applied' | 'dismissed' | 'rated';
  feedback?: 'helpful' | 'not_helpful' | 'partially_helpful';
  rating?: number; // 1-5 stars
  comment?: string;
  contextData: {
    productName: string;
    category: string;
    region: JumiaRegion;
  };
}

export interface ClientContentRequest {
  contentType: 'title' | 'description';
  productAttributes: {
    name: string;
    category: string;
    brand?: string;
    priceRange?: 'budget' | 'mid-range' | 'premium';
    region: JumiaRegion;
  };
  minQualityScore?: number;
  limit?: number;
  sortBy?: 'quality' | 'recent' | 'popular';
}

export interface ClientStorageRequest {
  contentType: 'title' | 'description';
  content: string;
  productData: {
    name: string;
    category: string;
    brand?: string;
    price?: number;
  };
  region: JumiaRegion;
  generationMetadata: {
    aiModel?: string;
    prompt?: string;
    confidence?: number;
    basedOnCompetitorData?: boolean;
    competitorInsights?: string[];
  };
}

export class AIContentClientService {
  private baseUrl: string;

  constructor() {
    this.baseUrl = process.env.NEXT_PUBLIC_API_URL || '';
  }

  /**
   * Store AI-generated content with categorization and quality scoring
   */
  async storeContent(request: ClientStorageRequest): Promise<{
    success: boolean;
    contentId?: string;
    error?: string;
  }> {
    try {
      const response = await fetch('/api/ai-content-storage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'store',
          ...request
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to store content');
      }

      return {
        success: true,
        contentId: result.data?.contentId
      };

    } catch (error) {
      console.error('Failed to store AI content:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Retrieve AI-generated content for reuse
   */
  async retrieveContentForReuse(request: ClientContentRequest): Promise<{
    success: boolean;
    content?: any[];
    recommendedContent?: any;
    totalFound?: number;
    averageQuality?: number;
    error?: string;
  }> {
    try {
      const response = await fetch('/api/ai-content-reuse', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to retrieve content');
      }

      return {
        success: true,
        content: result.data?.content || [],
        recommendedContent: result.data?.recommendedContent,
        totalFound: result.data?.totalFound || 0,
        averageQuality: result.data?.averageQuality || 0
      };

    } catch (error) {
      console.error('Failed to retrieve AI content:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Record user feedback on AI-generated content
   */
  async recordFeedback(feedback: ClientContentFeedback): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const response = await fetch('/api/ai-content-feedback', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(feedback)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to record feedback');
      }

      return { success: true };

    } catch (error) {
      console.error('Failed to record feedback:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get content performance analytics
   */
  async getAnalytics(params?: {
    contentType?: 'title' | 'description';
    category?: string;
    days?: number;
  }): Promise<{
    success: boolean;
    analytics?: any;
    error?: string;
  }> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.contentType) searchParams.set('contentType', params.contentType);
      if (params?.category) searchParams.set('category', params.category);
      if (params?.days) searchParams.set('days', params.days.toString());

      const response = await fetch(`/api/ai-content-feedback?${searchParams.toString()}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to get analytics');
      }

      return {
        success: true,
        analytics: result.data
      };

    } catch (error) {
      console.error('Failed to get analytics:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get optimization recommendations
   */
  async getOptimizationRecommendations(params?: {
    contentType?: 'title' | 'description';
    category?: string;
    days?: number;
  }): Promise<{
    success: boolean;
    recommendations?: any[];
    analytics?: any;
    error?: string;
  }> {
    try {
      const searchParams = new URLSearchParams();
      if (params?.contentType) searchParams.set('contentType', params.contentType);
      if (params?.category) searchParams.set('category', params.category);
      if (params?.days) searchParams.set('days', params.days.toString());

      const response = await fetch(`/api/ai-content-optimization?${searchParams.toString()}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to get optimization recommendations');
      }

      return {
        success: true,
        recommendations: result.data?.optimizationRecommendations || [],
        analytics: result.data?.analytics
      };

    } catch (error) {
      console.error('Failed to get optimization recommendations:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Optimize content storage (admin function)
   */
  async optimizeStorage(): Promise<{
    success: boolean;
    result?: {
      removedContent: number;
      optimizedContent: number;
      storageReduction: number;
    };
    error?: string;
  }> {
    try {
      const response = await fetch('/api/ai-content-optimization', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ action: 'optimize' })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to optimize storage');
      }

      return {
        success: true,
        result: {
          removedContent: result.data?.removedContent || 0,
          optimizedContent: result.data?.optimizedContent || 0,
          storageReduction: result.data?.storageReductionKB || 0
        }
      };

    } catch (error) {
      console.error('Failed to optimize storage:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Helper method to determine price range from price value
   */
  static determinePriceRange(price: number, currency: string = 'NGN'): 'budget' | 'mid-range' | 'premium' {
    // Price thresholds by currency (in local currency units)
    const thresholds: Record<string, { budget: number; premium: number }> = {
      'NGN': { budget: 50000, premium: 200000 },
      'KES': { budget: 5000, premium: 20000 },
      'UGX': { budget: 180000, premium: 720000 },
      'XOF': { budget: 30000, premium: 120000 },
      'EGP': { budget: 1500, premium: 6000 },
      'GHS': { budget: 300, premium: 1200 },
      'MAD': { budget: 500, premium: 2000 },
      'DZD': { budget: 6000, premium: 24000 }
    };

    const threshold = thresholds[currency] || thresholds['NGN'];

    if (price < threshold.budget) return 'budget';
    if (price > threshold.premium) return 'premium';
    return 'mid-range';
  }

  /**
   * Helper method to extract brand from product name
   */
  static extractBrand(productName: string): string | undefined {
    const commonBrands = [
      'iPhone', 'Samsung', 'Tecno', 'Infinix', 'Huawei', 'Nokia', 'Sony', 'LG', 
      'Apple', 'Google', 'OnePlus', 'Xiaomi', 'Oppo', 'Vivo', 'Realme'
    ];
    
    const lowerName = productName.toLowerCase();
    
    for (const brand of commonBrands) {
      if (lowerName.includes(brand.toLowerCase())) {
        return brand;
      }
    }
    
    // Try first word as brand
    const firstWord = productName.split(' ')[0];
    if (firstWord && firstWord.length > 2) {
      return firstWord;
    }
    
    return undefined;
  }

  /**
   * Trigger feedback loop implementation to improve future AI generation
   */
  async implementFeedbackLoop(): Promise<{
    success: boolean;
    result?: {
      patternsLearned: number;
      improvementsApplied: number;
      qualityImprovements: Array<{ area: string; improvement: number }>;
    };
    error?: string;
  }> {
    try {
      const response = await fetch('/api/ai-content-storage', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'feedback_loop'
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Failed to implement feedback loop');
      }

      return {
        success: true,
        result: {
          patternsLearned: result.data?.patternsLearned || 0,
          improvementsApplied: result.data?.improvementsApplied || 0,
          qualityImprovements: result.data?.qualityImprovements || []
        }
      };

    } catch (error) {
      console.error('Failed to implement feedback loop:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Helper method to create feedback tracking for content usage
   */
  createFeedbackTracker(contentId: string, contextData: {
    productName: string;
    category: string;
    region: JumiaRegion;
  }) {
    return {
      recordSelection: () => this.recordFeedback({
        contentId,
        action: 'selected',
        contextData
      }),
      
      recordApplication: (feedback?: 'helpful' | 'not_helpful' | 'partially_helpful') => this.recordFeedback({
        contentId,
        action: 'applied',
        feedback,
        contextData
      }),
      
      recordDismissal: () => this.recordFeedback({
        contentId,
        action: 'dismissed',
        contextData
      }),
      
      recordRating: (rating: number, comment?: string) => this.recordFeedback({
        contentId,
        action: 'rated',
        rating,
        comment,
        contextData
      })
    };
  }
}

export const aiContentClientService = new AIContentClientService();