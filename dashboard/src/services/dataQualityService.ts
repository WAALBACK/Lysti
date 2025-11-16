import { scrapedDataService } from './scrapedDataService';
import { MarketplaceProduct, MarketplaceData, JumiaRegion } from '@/types/scraped-data';

export interface DataQualityScore {
  overall: number;
  freshness: number;
  completeness: number;
  accuracy: number;
  relevance: number;
  details: DataQualityDetails;
}

export interface DataQualityDetails {
  totalProducts: number;
  freshProducts: number; // Products scraped within last 7 days
  completeProducts: number; // Products with all required fields
  highQualityProducts: number; // Products with good ratings/reviews
  lastScrapedDate: Date | null;
  avgProductCompleteness: number;
  missingFields: string[];
}

export interface DataFreshnessCheck {
  isFresh: boolean;
  daysSinceLastScrape: number;
  recommendRefresh: boolean;
  freshDataPercentage: number;
}

export interface AIFallbackDecision {
  useAI: boolean;
  reason: string;
  confidence: number;
  dataQuality: DataQualityScore;
  recommendedAction: 'use_scraped_data' | 'use_ai_fallback' | 'hybrid_approach';
}

export class DataQualityService {
  
  /**
   * Check data freshness for a specific category and region
   */
  async checkDataFreshness(
    category?: string,
    region?: JumiaRegion,
    userId?: string
  ): Promise<DataFreshnessCheck> {
    const products = await this.getRelevantProducts(category, region, userId);
    
    if (products.length === 0) {
      return {
        isFresh: false,
        daysSinceLastScrape: Infinity,
        recommendRefresh: true,
        freshDataPercentage: 0
      };
    }

    const now = new Date();
    const freshThreshold = 7 * 24 * 60 * 60 * 1000; // 7 days in milliseconds
    
    // Find the most recent scrape date
    const scrapeDates = products.map(p => p.scrapedAt || new Date(0));
    const lastScrapedDate = new Date(Math.max(...scrapeDates.map(d => d.getTime())));
    const daysSinceLastScrape = Math.floor((now.getTime() - lastScrapedDate.getTime()) / (24 * 60 * 60 * 1000));
    
    // Calculate percentage of fresh products
    const freshProducts = products.filter(p => {
      const scrapedAt = p.scrapedAt || new Date(0);
      return (now.getTime() - scrapedAt.getTime()) <= freshThreshold;
    });
    
    const freshDataPercentage = (freshProducts.length / products.length) * 100;
    
    return {
      isFresh: daysSinceLastScrape <= 7 && freshDataPercentage >= 50,
      daysSinceLastScrape,
      recommendRefresh: daysSinceLastScrape > 14 || freshDataPercentage < 30,
      freshDataPercentage
    };
  }

  /**
   * Calculate comprehensive data quality score
   */
  async calculateDataQualityScore(
    category?: string,
    region?: JumiaRegion,
    userId?: string
  ): Promise<DataQualityScore> {
    const products = await this.getRelevantProducts(category, region, userId);
    
    if (products.length === 0) {
      return {
        overall: 0,
        freshness: 0,
        completeness: 0,
        accuracy: 0,
        relevance: 0,
        details: {
          totalProducts: 0,
          freshProducts: 0,
          completeProducts: 0,
          highQualityProducts: 0,
          lastScrapedDate: null,
          avgProductCompleteness: 0,
          missingFields: []
        }
      };
    }

    const freshnessScore = await this.calculateFreshnessScore(products);
    const completenessScore = this.calculateCompletenessScore(products);
    const accuracyScore = this.calculateAccuracyScore(products);
    const relevanceScore = this.calculateRelevanceScore(products, category);

    const overall = Math.round((freshnessScore + completenessScore + accuracyScore + relevanceScore) / 4);

    const details = await this.generateQualityDetails(products);

    return {
      overall,
      freshness: freshnessScore,
      completeness: completenessScore,
      accuracy: accuracyScore,
      relevance: relevanceScore,
      details
    };
  }

  /**
   * Determine whether to use AI fallback based on data quality
   */
  async shouldUseAIFallback(
    category?: string,
    region?: JumiaRegion,
    userId?: string,
    minQualityThreshold = 60
  ): Promise<AIFallbackDecision> {
    const dataQuality = await this.calculateDataQualityScore(category, region, userId);
    const freshness = await this.checkDataFreshness(category, region, userId);
    
    let useAI = false;
    let reason = '';
    let confidence = 0;
    let recommendedAction: 'use_scraped_data' | 'use_ai_fallback' | 'hybrid_approach' = 'use_scraped_data';

    // Decision logic
    if (dataQuality.overall < minQualityThreshold) {
      if (dataQuality.details.totalProducts === 0) {
        useAI = true;
        reason = 'No scraped data available for the specified criteria';
        confidence = 95;
        recommendedAction = 'use_ai_fallback';
      } else if (dataQuality.freshness < 30) {
        useAI = true;
        reason = 'Scraped data is too old and may not reflect current market conditions';
        confidence = 85;
        recommendedAction = 'use_ai_fallback';
      } else if (dataQuality.completeness < 40) {
        useAI = true;
        reason = 'Scraped data lacks sufficient detail for quality recommendations';
        confidence = 80;
        recommendedAction = 'use_ai_fallback';
      } else if (dataQuality.accuracy < 50) {
        useAI = true;
        reason = 'Scraped data quality is questionable based on validation metrics';
        confidence = 75;
        recommendedAction = 'hybrid_approach';
      } else {
        useAI = false;
        reason = 'Data quality is below threshold but usable with caution';
        confidence = 60;
        recommendedAction = 'hybrid_approach';
      }
    } else {
      // High quality data available
      if (dataQuality.overall >= 80 && freshness.isFresh) {
        useAI = false;
        reason = 'High quality, fresh scraped data available';
        confidence = 95;
        recommendedAction = 'use_scraped_data';
      } else if (dataQuality.overall >= 70) {
        useAI = false;
        reason = 'Good quality scraped data available';
        confidence = 85;
        recommendedAction = 'use_scraped_data';
      } else {
        useAI = false;
        reason = 'Acceptable quality scraped data available';
        confidence = 70;
        recommendedAction = 'hybrid_approach';
      }
    }

    return {
      useAI,
      reason,
      confidence,
      dataQuality,
      recommendedAction
    };
  }

  /**
   * Get relevant products based on filters
   */
  private async getRelevantProducts(
    category?: string,
    region?: JumiaRegion,
    userId?: string
  ): Promise<(MarketplaceProduct & { scrapedAt?: Date })[]> {
    let products: (MarketplaceProduct & { scrapedAt?: Date })[] = [];

    if (category) {
      const categoryProducts = await scrapedDataService.getScrapedProductsByCategory(category, 100);
      products = categoryProducts;
    } else if (region) {
      const marketplaceData = await scrapedDataService.getMarketplaceDataByRegion(region, 20);
      products = marketplaceData.flatMap(data => 
        data.products.map(product => ({
          ...product,
          scrapedAt: data.scrapedAt
        }))
      );
    } else if (userId) {
      const marketplaceData = await scrapedDataService.getMarketplaceDataByUserId(userId, undefined, 20);
      products = marketplaceData.flatMap(data => 
        data.products.map(product => ({
          ...product,
          scrapedAt: data.scrapedAt
        }))
      );
    }

    return products;
  }

  /**
   * Calculate freshness score (0-100)
   */
  private async calculateFreshnessScore(products: (MarketplaceProduct & { scrapedAt?: Date })[]): Promise<number> {
    if (products.length === 0) return 0;

    const now = new Date();
    const scores = products.map(product => {
      const scrapedAt = product.scrapedAt || new Date(0);
      const daysSinceScraped = (now.getTime() - scrapedAt.getTime()) / (24 * 60 * 60 * 1000);
      
      // Score decreases over time: 100 for today, 90 for 1 day ago, etc.
      if (daysSinceScraped <= 1) return 100;
      if (daysSinceScraped <= 3) return 90;
      if (daysSinceScraped <= 7) return 80;
      if (daysSinceScraped <= 14) return 60;
      if (daysSinceScraped <= 30) return 40;
      return 20;
    });

    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }

  /**
   * Calculate completeness score (0-100)
   */
  private calculateCompletenessScore(products: MarketplaceProduct[]): number {
    if (products.length === 0) return 0;

    const requiredFields = ['title', 'originalPrice', 'currency', 'description'];
    const optionalFields = ['verifiedRating', 'reviewCount', 'category', 'mainFeatures', 'specifications'];

    const scores = products.map(product => {
      let score = 0;
      
      // Required fields (60% of score)
      const requiredScore = requiredFields.reduce((sum, field) => {
        return sum + (product[field as keyof MarketplaceProduct] ? 15 : 0);
      }, 0);
      
      // Optional fields (40% of score)
      const optionalScore = optionalFields.reduce((sum, field) => {
        const value = product[field as keyof MarketplaceProduct];
        if (Array.isArray(value)) {
          return sum + (value.length > 0 ? 8 : 0);
        } else if (typeof value === 'object' && value !== null) {
          return sum + (Object.keys(value).length > 0 ? 8 : 0);
        } else {
          return sum + (value ? 8 : 0);
        }
      }, 0);

      return Math.min(100, requiredScore + optionalScore);
    });

    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }

  /**
   * Calculate accuracy score based on data validation (0-100)
   */
  private calculateAccuracyScore(products: MarketplaceProduct[]): number {
    if (products.length === 0) return 0;

    const scores = products.map(product => {
      let score = 100;
      
      // Check for data inconsistencies
      if (product.discountedPrice && product.originalPrice && product.discountedPrice > product.originalPrice) {
        score -= 20; // Discount price higher than original
      }
      
      if (product.verifiedRating && (product.verifiedRating < 0 || product.verifiedRating > 5)) {
        score -= 15; // Invalid rating range
      }
      
      if (product.reviewCount && product.reviewCount < 0) {
        score -= 10; // Negative review count
      }
      
      if (product.title && product.title.length < 10) {
        score -= 10; // Very short title
      }
      
      if (product.description && product.description.length < 20) {
        score -= 10; // Very short description
      }
      
      // Check for placeholder or dummy data
      const placeholderPatterns = ['lorem ipsum', 'test', 'dummy', 'placeholder', 'sample'];
      const titleLower = (product.title || '').toLowerCase();
      const descLower = (product.description || '').toLowerCase();
      
      if (placeholderPatterns.some(pattern => titleLower.includes(pattern) || descLower.includes(pattern))) {
        score -= 25;
      }

      return Math.max(0, score);
    });

    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }

  /**
   * Calculate relevance score based on category matching (0-100)
   */
  private calculateRelevanceScore(products: MarketplaceProduct[], targetCategory?: string): number {
    if (products.length === 0) return 0;
    if (!targetCategory) return 80; // Default score when no category specified

    const scores = products.map(product => {
      if (!product.category) return 50; // No category info
      
      const productCategory = product.category.toLowerCase();
      const target = targetCategory.toLowerCase();
      
      if (productCategory === target) return 100; // Exact match
      if (productCategory.includes(target) || target.includes(productCategory)) return 80; // Partial match
      
      // Check for related categories (simplified)
      const relatedCategories = this.getRelatedCategories(target);
      if (relatedCategories.some(related => productCategory.includes(related))) return 60;
      
      return 30; // Different category
    });

    return Math.round(scores.reduce((sum, score) => sum + score, 0) / scores.length);
  }

  /**
   * Generate detailed quality information
   */
  private async generateQualityDetails(products: (MarketplaceProduct & { scrapedAt?: Date })[]): Promise<DataQualityDetails> {
    const now = new Date();
    const freshThreshold = 7 * 24 * 60 * 60 * 1000; // 7 days
    
    const freshProducts = products.filter(p => {
      const scrapedAt = p.scrapedAt || new Date(0);
      return (now.getTime() - scrapedAt.getTime()) <= freshThreshold;
    });

    const requiredFields = ['title', 'originalPrice', 'currency', 'description'];
    const completeProducts = products.filter(product => 
      requiredFields.every(field => product[field as keyof MarketplaceProduct])
    );

    const highQualityProducts = products.filter(product => 
      (product.verifiedRating || 0) >= 4.0 && (product.reviewCount || 0) >= 10
    );

    const scrapeDates = products.map(p => p.scrapedAt || new Date(0));
    const lastScrapedDate = scrapeDates.length > 0 ? 
      new Date(Math.max(...scrapeDates.map(d => d.getTime()))) : null;

    // Calculate average completeness
    const completenessScores = products.map(product => {
      const allFields = ['title', 'originalPrice', 'currency', 'description', 'verifiedRating', 'reviewCount', 'category', 'mainFeatures', 'specifications'];
      const filledFields = allFields.filter(field => {
        const value = product[field as keyof MarketplaceProduct];
        if (Array.isArray(value)) return value.length > 0;
        if (typeof value === 'object' && value !== null) return Object.keys(value).length > 0;
        return !!value;
      });
      return (filledFields.length / allFields.length) * 100;
    });
    
    const avgProductCompleteness = completenessScores.length > 0 ? 
      completenessScores.reduce((sum, score) => sum + score, 0) / completenessScores.length : 0;

    // Find commonly missing fields
    const fieldCounts = new Map<string, number>();
    const allFields = ['title', 'originalPrice', 'currency', 'description', 'verifiedRating', 'reviewCount', 'category', 'mainFeatures', 'specifications'];
    
    allFields.forEach(field => {
      const missingCount = products.filter(product => {
        const value = product[field as keyof MarketplaceProduct];
        if (Array.isArray(value)) return value.length === 0;
        if (typeof value === 'object' && value !== null) return Object.keys(value).length === 0;
        return !value;
      }).length;
      
      if (missingCount > products.length * 0.3) { // Missing in more than 30% of products
        fieldCounts.set(field, missingCount);
      }
    });

    const missingFields = Array.from(fieldCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([field]) => field);

    return {
      totalProducts: products.length,
      freshProducts: freshProducts.length,
      completeProducts: completeProducts.length,
      highQualityProducts: highQualityProducts.length,
      lastScrapedDate,
      avgProductCompleteness: Math.round(avgProductCompleteness),
      missingFields
    };
  }

  /**
   * Get related categories for relevance scoring
   */
  private getRelatedCategories(category: string): string[] {
    const categoryMap: { [key: string]: string[] } = {
      'electronics': ['phone', 'computer', 'laptop', 'tablet', 'camera', 'audio'],
      'phone': ['mobile', 'smartphone', 'cell', 'electronics'],
      'computer': ['laptop', 'desktop', 'pc', 'electronics'],
      'fashion': ['clothing', 'shoes', 'accessories', 'apparel'],
      'home': ['furniture', 'kitchen', 'decor', 'appliances'],
      'beauty': ['cosmetics', 'skincare', 'makeup', 'personal care'],
      'sports': ['fitness', 'outdoor', 'exercise', 'athletic']
    };

    return categoryMap[category.toLowerCase()] || [];
  }
}

export const dataQualityService = new DataQualityService();