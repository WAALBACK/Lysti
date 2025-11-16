import { scrapedDataService } from './scrapedDataService';
import { aiService } from './aiService';
import { MarketplaceProduct, JumiaRegion } from '@/types/scraped-data';

// Types for highlights recommendations
export interface HighlightsRequest {
  userProduct: {
    name: string;
    category?: string;
    brand?: string;
    model?: string;
    currentHighlights?: string[];
    specifications?: Record<string, string>;
  };
  region: JumiaRegion;
  competitorLimit?: number;
}

export interface HighlightRecommendation {
  highlight: string;
  category: 'feature' | 'benefit' | 'technical' | 'quality' | 'usability';
  priority: 'high' | 'medium' | 'low';
  reasoning: string;
  confidence: number;
  competitorFrequency: number;
  successScore: number;
  correlationWithRating: number;
  salesImpact: 'high' | 'medium' | 'low';
}

export interface HighlightsAnalysis {
  topPerformingHighlights: {
    highlight: string;
    frequency: number;
    avgRating: number;
    avgReviews: number;
    successProducts: string[];
  }[];
  categoryPatterns: Record<string, {
    frequency: number;
    avgRating: number;
    topHighlights: string[];
  }>;
  missingHighlights: string[];
  competitorAdvantages: string[];
  ratingCorrelations: {
    highlight: string;
    correlation: number;
    avgRatingWithFeature: number;
    avgRatingWithoutFeature: number;
  }[];
  trendingHighlights?: string[]; // Enhanced: Add trending highlights
}

export interface HighlightsResponse {
  recommendations: HighlightRecommendation[];
  analysis: HighlightsAnalysis;
  confidence: number;
  dataQuality: {
    competitorCount: number;
    avgRating: number;
    dataFreshness: number;
    highlightsCoverage: number;
  };
}

/**
 * Database-driven highlights recommendation system
 * Analyzes stored competitor product data to identify features that correlate with high ratings/sales
 */
export class HighlightsRecommendationService {
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private readonly CACHE_TTL = 30 * 60 * 1000; // 30 minutes

  constructor() {
    // Clean cache every 10 minutes
    if (typeof window !== 'undefined') {
      setInterval(() => this.cleanCache(), 10 * 60 * 1000);
    }
  }

  /**
   * Generate highlights recommendations using stored competitive intelligence
   */
  async generateHighlightsRecommendations(request: HighlightsRequest): Promise<HighlightsResponse> {
    try {
      console.log('[HighlightsService] Starting highlights recommendation generation...');

      // Get competitor data from database
      const competitors = await this.getCompetitorData(request);
      
      if (competitors.length === 0) {
        throw new Error('No competitor data available for highlights analysis');
      }

      console.log(`[HighlightsService] Analyzing ${competitors.length} competitor products for highlights patterns`);

      // Analyze competitor highlights and features
      const analysis = this.analyzeCompetitorHighlights(competitors);

      // Generate AI-powered recommendations
      const recommendations = await this.generateAIHighlightsRecommendations(request, competitors, analysis);

      // Calculate overall confidence
      const confidence = this.calculateOverallConfidence(competitors, analysis, recommendations);

      // Assess data quality
      const dataQuality = this.assessDataQuality(competitors);

      return {
        recommendations,
        analysis,
        confidence,
        dataQuality
      };

    } catch (error) {
      console.error('[HighlightsService] Error generating recommendations:', error);
      throw new Error(`Highlights recommendation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get relevant competitor data for highlights analysis with enhanced database querying
   */
  private async getCompetitorData(request: HighlightsRequest): Promise<MarketplaceProduct[]> {
    const cacheKey = `highlights_competitors_${request.userProduct.category}_${request.region}_${request.competitorLimit || 25}`;

    // Check cache first
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    let competitors: MarketplaceProduct[] = [];

    // Enhanced category-based search with multiple strategies
    if (request.userProduct.category) {
      console.log(`[HighlightsService] Querying database for category: ${request.userProduct.category}`);
      
      // Primary search by exact category match
      const categoryResults = await scrapedDataService.getScrapedProductsByCategory(
        request.userProduct.category,
        Math.min(request.competitorLimit || 25, 50) // Get more for better filtering
      );
      competitors = this.mapToMarketplaceProducts(categoryResults);

      // If insufficient results, try broader category search
      if (competitors.length < 10) {
        const broadCategoryTerms = this.extractBroadCategoryTerms(request.userProduct.category);
        for (const term of broadCategoryTerms) {
          const broadResults = await scrapedDataService.getScrapedProductsByCategory(
            term,
            20
          );
          const mappedBroad = this.mapToMarketplaceProducts(broadResults);
          competitors = [...competitors, ...mappedBroad];
        }
      }
    }

    // Enhanced product name similarity search with brand matching
    if (competitors.length === 0) {
      console.log(`[HighlightsService] No category results, searching by product similarity`);
      
      const searchQuery = this.extractSearchTerms(request.userProduct.name);
      const searchResults = await scrapedDataService.searchScrapedProducts(
        searchQuery,
        request.region,
        request.competitorLimit || 25
      );
      competitors = this.mapToMarketplaceProducts(searchResults);

      // If brand is provided, prioritize same-brand products for better insights
      if (request.userProduct.brand && competitors.length > 0) {
        const brandResults = competitors.filter(c => 
          c.title.toLowerCase().includes(request.userProduct.brand.toLowerCase())
        );
        const nonBrandResults = competitors.filter(c => 
          !c.title.toLowerCase().includes(request.userProduct.brand.toLowerCase())
        );
        
        // Combine with brand products first for better analysis
        competitors = [...brandResults, ...nonBrandResults];
      }
    }

    // Enhanced filtering for high-quality products with comprehensive highlights data
    const filteredCompetitors = competitors
      .filter(c => this.hasComprehensiveHighlightsData(c)) // Enhanced highlights check
      .filter(c => c.verifiedRating && c.verifiedRating >= 3.0) // Decent rating threshold
      .filter(c => c.reviewCount && c.reviewCount >= 5) // Minimum reviews for reliability
      .filter(c => this.hasRecentData(c)) // Prioritize recent data
      .sort((a, b) => {
        // Enhanced success score calculation
        const scoreA = this.calculateEnhancedSuccessScore(a);
        const scoreB = this.calculateEnhancedSuccessScore(b);
        return scoreB - scoreA;
      })
      .slice(0, request.competitorLimit || 25);

    console.log(`[HighlightsService] Filtered to ${filteredCompetitors.length} high-quality competitor products`);

    // Cache the results
    this.setCache(cacheKey, filteredCompetitors, this.CACHE_TTL);

    return filteredCompetitors;
  }

  /**
   * Check if product has highlights data
   */
  private hasHighlightsData(product: MarketplaceProduct): boolean {
    return !!(
      (product.mainFeatures && product.mainFeatures.length > 0) ||
      (product.keyFeatures && product.keyFeatures.length > 0) ||
      (product.description && product.description.length > 50) ||
      (product.specifications && Object.keys(product.specifications).length > 2)
    );
  }

  /**
   * Enhanced check for comprehensive highlights data
   */
  private hasComprehensiveHighlightsData(product: MarketplaceProduct): boolean {
    const hasBasicHighlights = this.hasHighlightsData(product);
    if (!hasBasicHighlights) return false;

    // Additional quality checks for comprehensive data
    const highlightsCount = this.getHighlightsCount(product);
    const hasDetailedSpecs = product.specifications && Object.keys(product.specifications).length >= 3;
    const hasRichDescription = product.description && product.description.length > 100;
    const hasMultipleFeatureSources = [
      product.mainFeatures?.length > 0,
      product.keyFeatures?.length > 0,
      hasDetailedSpecs,
      hasRichDescription
    ].filter(Boolean).length >= 2;

    return highlightsCount >= 3 && hasMultipleFeatureSources;
  }

  /**
   * Check if product data is recent enough for analysis
   */
  private hasRecentData(product: MarketplaceProduct): boolean {
    const scrapedAt = (product as any).scrapedAt;
    if (!scrapedAt) return true; // If no date, assume it's acceptable

    const now = new Date();
    const dataAge = now.getTime() - new Date(scrapedAt).getTime();
    const maxAge = 90 * 24 * 60 * 60 * 1000; // 90 days in milliseconds

    return dataAge <= maxAge;
  }

  /**
   * Extract broader category terms for expanded search
   */
  private extractBroadCategoryTerms(category: string): string[] {
    const categoryMap: Record<string, string[]> = {
      'Electronics': ['Phone', 'Mobile', 'Smartphone', 'Device', 'Gadget'],
      'Fashion': ['Clothing', 'Apparel', 'Wear', 'Style', 'Outfit'],
      'Home & Garden': ['Home', 'Kitchen', 'Furniture', 'Decor', 'Garden'],
      'Sports': ['Fitness', 'Exercise', 'Outdoor', 'Athletic', 'Sport'],
      'Beauty': ['Cosmetics', 'Skincare', 'Makeup', 'Personal Care', 'Beauty'],
      'Books': ['Literature', 'Education', 'Reading', 'Academic', 'Novel'],
      'Automotive': ['Car', 'Vehicle', 'Auto', 'Motor', 'Transport']
    };

    const broadTerms = categoryMap[category] || [];
    
    // Also extract words from the category itself
    const categoryWords = category.toLowerCase().split(/[\s&-]+/)
      .filter(word => word.length > 2)
      .map(word => word.charAt(0).toUpperCase() + word.slice(1));

    return [...broadTerms, ...categoryWords].slice(0, 3); // Limit to 3 terms
  }

  /**
   * Calculate product success score for ranking
   */
  private calculateProductSuccessScore(product: MarketplaceProduct): number {
    const rating = product.verifiedRating || 0;
    const reviews = product.reviewCount || 1;
    const highlightsCount = this.getHighlightsCount(product);
    
    // Success score: rating * log(reviews) * sqrt(highlights)
    return rating * Math.log(reviews + 1) * Math.sqrt(highlightsCount + 1);
  }

  /**
   * Enhanced success score calculation with additional factors
   */
  private calculateEnhancedSuccessScore(product: MarketplaceProduct): number {
    const rating = product.verifiedRating || 0;
    const reviews = product.reviewCount || 1;
    const highlightsCount = this.getHighlightsCount(product);
    
    // Base success score
    let score = rating * Math.log(reviews + 1) * Math.sqrt(highlightsCount + 1);
    
    // Bonus factors for enhanced scoring
    
    // Data freshness bonus (newer data gets higher score)
    const scrapedAt = (product as any).scrapedAt;
    if (scrapedAt) {
      const dataAge = new Date().getTime() - new Date(scrapedAt).getTime();
      const maxAge = 30 * 24 * 60 * 60 * 1000; // 30 days
      const freshnessFactor = Math.max(0.5, 1 - (dataAge / maxAge));
      score *= freshnessFactor;
    }
    
    // Comprehensive data bonus
    if (this.hasComprehensiveHighlightsData(product)) {
      score *= 1.2; // 20% bonus for comprehensive data
    }
    
    // High engagement bonus (high rating + many reviews)
    if (rating >= 4.5 && reviews >= 50) {
      score *= 1.3; // 30% bonus for highly successful products
    }
    
    // Flash sale penalty (might indicate lower quality or desperation)
    if (product.flashSale) {
      score *= 0.9; // 10% penalty for flash sale items
    }
    
    // Detailed specifications bonus
    const specsCount = product.specifications ? Object.keys(product.specifications).length : 0;
    if (specsCount >= 5) {
      score *= 1.1; // 10% bonus for detailed specifications
    }
    
    return score;
  }

  /**
   * Get total highlights count for a product
   */
  private getHighlightsCount(product: MarketplaceProduct): number {
    let count = 0;
    if (product.mainFeatures) count += product.mainFeatures.length;
    if (product.keyFeatures) count += product.keyFeatures.length;
    if (product.specifications) count += Object.keys(product.specifications).length;
    return count;
  }

  /**
   * Map scraped data to MarketplaceProduct format
   */
  private mapToMarketplaceProducts(scrapedData: any[]): MarketplaceProduct[] {
    return scrapedData.map(p => ({
      id: p.productId || p.id,
      title: p.title,
      originalPrice: p.originalPrice,
      discountedPrice: p.discountedPrice,
      discountPercentage: p.discountPercentage,
      currency: p.currency,
      verifiedRating: p.verifiedRating,
      reviewCount: p.reviewCount,
      flashSale: p.flashSale,
      description: p.description,
      specifications: p.specifications as Record<string, string>,
      technicalSheet: p.technicalSheet as Record<string, string>,
      mainFeatures: p.mainFeatures as string[],
      keyFeatures: p.keyFeatures as string[],
      whatsInTheBox: p.whatsInTheBox as string[],
      unitsRemaining: p.unitsRemaining,
      specialOffers: p.specialOffers as string[],
      reviews: p.reviews as any[],
      images: p.images as string[],
      category: p.category,
      seller: p.seller,
      sourceUrl: p.sourceUrl
    }));
  }

  /**
   * Extract search terms from product name
   */
  private extractSearchTerms(productName: string): string {
    const stopWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
    const words = productName.toLowerCase().split(/\s+/);
    const keyWords = words.filter(word =>
      word.length > 2 &&
      !stopWords.includes(word) &&
      !/^\d+$/.test(word)
    );
    return keyWords.slice(0, 3).join(' ');
  }

  /**
   * Enhanced analysis of competitor highlights to identify success patterns and sales correlations
   */
  private analyzeCompetitorHighlights(competitors: MarketplaceProduct[]): HighlightsAnalysis {
    console.log(`[HighlightsService] Analyzing highlights from ${competitors.length} competitor products`);
    
    const highlightFrequency = new Map<string, {
      count: number;
      ratings: number[];
      reviewCounts: number[];
      products: string[];
      salesIndicators: number[]; // Enhanced: track sales indicators
      successScores: number[]; // Enhanced: track overall success scores
    }>();

    const categoryPatterns = new Map<string, {
      frequency: number;
      ratings: number[];
      highlights: string[];
      salesCorrelation: number; // Enhanced: track sales correlation
    }>();

    // Enhanced extraction and analysis with sales correlation tracking
    competitors.forEach(competitor => {
      const allHighlights = this.extractAllHighlights(competitor);
      const rating = competitor.verifiedRating || 0;
      const reviewCount = competitor.reviewCount || 0;
      const successScore = this.calculateEnhancedSuccessScore(competitor);
      
      // Calculate sales indicator (combination of reviews, rating, and engagement)
      const salesIndicator = this.calculateSalesIndicator(competitor);

      allHighlights.forEach(highlight => {
        const normalizedHighlight = this.normalizeHighlight(highlight);
        
        if (!highlightFrequency.has(normalizedHighlight)) {
          highlightFrequency.set(normalizedHighlight, {
            count: 0,
            ratings: [],
            reviewCounts: [],
            products: [],
            salesIndicators: [],
            successScores: []
          });
        }

        const highlightData = highlightFrequency.get(normalizedHighlight)!;
        highlightData.count++;
        highlightData.ratings.push(rating);
        highlightData.reviewCounts.push(reviewCount);
        highlightData.products.push(competitor.title);
        highlightData.salesIndicators.push(salesIndicator);
        highlightData.successScores.push(successScore);

        // Enhanced category pattern tracking with sales correlation
        const category = this.categorizeHighlight(normalizedHighlight);
        if (!categoryPatterns.has(category)) {
          categoryPatterns.set(category, {
            frequency: 0,
            ratings: [],
            highlights: [],
            salesCorrelation: 0
          });
        }
        
        const categoryData = categoryPatterns.get(category)!;
        categoryData.frequency++;
        categoryData.ratings.push(rating);
        categoryData.highlights.push(normalizedHighlight);
      });
    });

    // Enhanced top performing highlights identification with sales correlation
    const topPerformingHighlights = Array.from(highlightFrequency.entries())
      .filter(([, data]) => data.count >= Math.max(2, Math.ceil(competitors.length * 0.1))) // At least 2 or 10% of products
      .map(([highlight, data]) => {
        const avgRating = data.ratings.reduce((sum, r) => sum + r, 0) / data.ratings.length;
        const avgReviews = data.reviewCounts.reduce((sum, r) => sum + r, 0) / data.reviewCounts.length;
        const avgSalesIndicator = data.salesIndicators.reduce((sum, s) => sum + s, 0) / data.salesIndicators.length;
        const avgSuccessScore = data.successScores.reduce((sum, s) => sum + s, 0) / data.successScores.length;
        
        return {
          highlight,
          frequency: data.count,
          avgRating,
          avgReviews,
          avgSalesIndicator, // Enhanced: average sales performance
          avgSuccessScore, // Enhanced: average success score
          successProducts: data.products.slice(0, 3)
        };
      })
      .sort((a, b) => {
        // Enhanced sorting: combine frequency, rating, and sales indicators
        const scoreA = (a.frequency * 0.3) + (a.avgRating * 0.3) + (a.avgSalesIndicator * 0.4);
        const scoreB = (b.frequency * 0.3) + (b.avgRating * 0.3) + (b.avgSalesIndicator * 0.4);
        return scoreB - scoreA;
      })
      .slice(0, 20); // Increased to top 20 highlights

    console.log(`[HighlightsService] Identified ${topPerformingHighlights.length} top-performing highlights`);

    // Enhanced rating correlations with sales impact analysis
    const ratingCorrelations = this.calculateEnhancedRatingCorrelations(competitors, highlightFrequency);

    // Enhanced category patterns with sales correlation
    const categoryPatternsObj: Record<string, any> = {};
    categoryPatterns.forEach((data, category) => {
      const avgRating = data.ratings.reduce((sum, r) => sum + r, 0) / data.ratings.length;
      
      // Calculate sales correlation for this category
      const categoryHighlights = data.highlights;
      const salesCorrelation = this.calculateCategorySalesCorrelation(category, competitors);
      
      categoryPatternsObj[category] = {
        frequency: data.frequency,
        avgRating,
        salesCorrelation, // Enhanced: sales correlation score
        topHighlights: [...new Set(categoryHighlights)]
          .slice(0, 5)
          .sort((a, b) => {
            // Sort by frequency in successful products
            const freqA = topPerformingHighlights.find(h => h.highlight === a)?.frequency || 0;
            const freqB = topPerformingHighlights.find(h => h.highlight === b)?.frequency || 0;
            return freqB - freqA;
          })
      };
    });

    // Enhanced missing highlights identification
    const missingHighlights = this.identifyEnhancedMissingHighlights(topPerformingHighlights, competitors);
    
    // Enhanced competitor advantages analysis
    const competitorAdvantages = this.identifyEnhancedCompetitorAdvantages(topPerformingHighlights, ratingCorrelations);

    // Enhanced: Identify trending highlights based on recent high-performing products
    const trendingHighlights = this.identifyTrendingHighlights(competitors, topPerformingHighlights);

    return {
      topPerformingHighlights,
      categoryPatterns: categoryPatternsObj,
      missingHighlights,
      competitorAdvantages,
      ratingCorrelations,
      trendingHighlights // Enhanced: Add trending highlights to analysis
    };
  }

  /**
   * Extract all highlights from a product
   */
  private extractAllHighlights(product: MarketplaceProduct): string[] {
    const highlights: string[] = [];

    // Add main features
    if (product.mainFeatures) {
      highlights.push(...product.mainFeatures);
    }

    // Add key features
    if (product.keyFeatures) {
      highlights.push(...product.keyFeatures);
    }

    // Extract highlights from specifications
    if (product.specifications) {
      Object.entries(product.specifications).forEach(([key, value]) => {
        if (this.isHighlightWorthy(key, value)) {
          highlights.push(`${key}: ${value}`);
        }
      });
    }

    // Extract highlights from description
    if (product.description) {
      const descriptionHighlights = this.extractHighlightsFromDescription(product.description);
      highlights.push(...descriptionHighlights);
    }

    return highlights.filter(h => h && h.trim().length > 3);
  }

  /**
   * Check if a specification is highlight-worthy
   */
  private isHighlightWorthy(key: string, value: string): boolean {
    const highlightKeywords = [
      'warranty', 'guarantee', 'certified', 'premium', 'professional', 'advanced',
      'high-quality', 'durable', 'waterproof', 'wireless', 'bluetooth', 'smart',
      'energy-efficient', 'eco-friendly', 'portable', 'lightweight', 'compact'
    ];

    const keyLower = key.toLowerCase();
    const valueLower = value.toLowerCase();

    return highlightKeywords.some(keyword => 
      keyLower.includes(keyword) || valueLower.includes(keyword)
    ) || value.length > 10; // Detailed specifications are often highlights
  }

  /**
   * Extract highlights from product description
   */
  private extractHighlightsFromDescription(description: string): string[] {
    const highlights: string[] = [];
    
    // Look for bullet points or numbered lists
    const bulletRegex = /[•·▪▫◦‣⁃]\s*([^•·▪▫◦‣⁃\n]+)/g;
    const numberRegex = /\d+\.\s*([^\d\n]+)/g;
    
    let match;
    while ((match = bulletRegex.exec(description)) !== null) {
      highlights.push(match[1].trim());
    }
    
    while ((match = numberRegex.exec(description)) !== null) {
      highlights.push(match[1].trim());
    }

    // Look for sentences with highlight keywords
    const sentences = description.split(/[.!?]+/);
    sentences.forEach(sentence => {
      if (this.containsHighlightKeywords(sentence) && sentence.length > 10 && sentence.length < 100) {
        highlights.push(sentence.trim());
      }
    });

    return highlights.slice(0, 5); // Limit to 5 highlights per description
  }

  /**
   * Check if sentence contains highlight keywords
   */
  private containsHighlightKeywords(sentence: string): boolean {
    const keywords = [
      'feature', 'benefit', 'advantage', 'quality', 'premium', 'professional',
      'advanced', 'innovative', 'unique', 'special', 'exclusive', 'certified',
      'warranty', 'guarantee', 'durable', 'reliable', 'efficient', 'powerful'
    ];

    const sentenceLower = sentence.toLowerCase();
    return keywords.some(keyword => sentenceLower.includes(keyword));
  }

  /**
   * Normalize highlight text for consistent comparison
   */
  private normalizeHighlight(highlight: string): string {
    return highlight.toLowerCase()
      .replace(/[^\w\s:]/g, '') // Remove special characters except colons
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Categorize highlight by type
   */
  private categorizeHighlight(highlight: string): string {
    const technicalKeywords = ['size', 'weight', 'dimension', 'capacity', 'memory', 'storage', 'processor', 'battery', 'resolution'];
    const qualityKeywords = ['premium', 'professional', 'certified', 'warranty', 'guarantee', 'durable', 'reliable'];
    const usabilityKeywords = ['easy', 'simple', 'user-friendly', 'convenient', 'portable', 'lightweight', 'compact'];
    const featureKeywords = ['wireless', 'bluetooth', 'smart', 'advanced', 'innovative', 'multi-function'];

    const normalizedHighlight = highlight.toLowerCase();

    if (technicalKeywords.some(keyword => normalizedHighlight.includes(keyword))) {
      return 'technical';
    }
    if (qualityKeywords.some(keyword => normalizedHighlight.includes(keyword))) {
      return 'quality';
    }
    if (usabilityKeywords.some(keyword => normalizedHighlight.includes(keyword))) {
      return 'usability';
    }
    if (featureKeywords.some(keyword => normalizedHighlight.includes(keyword))) {
      return 'feature';
    }

    return 'benefit'; // Default category
  }

  /**
   * Calculate sales indicator for a product (combination of engagement metrics)
   */
  private calculateSalesIndicator(product: MarketplaceProduct): number {
    const rating = product.verifiedRating || 0;
    const reviews = product.reviewCount || 0;
    const hasFlashSale = product.flashSale ? 1 : 0;
    
    // Sales indicator: weighted combination of rating, reviews, and engagement
    // Higher rating and more reviews indicate better sales performance
    let indicator = (rating * 0.4) + (Math.log(reviews + 1) * 0.5);
    
    // Flash sale might indicate either popularity or need to move inventory
    // We'll treat it neutrally in the base calculation
    if (hasFlashSale) {
      indicator *= 1.1; // Slight boost for flash sale engagement
    }
    
    // Normalize to 0-10 scale
    return Math.min(10, indicator);
  }

  /**
   * Calculate sales correlation for a specific category
   */
  private calculateCategorySalesCorrelation(category: string, competitors: MarketplaceProduct[]): number {
    const categoryProducts = competitors.filter(c => {
      const highlights = this.extractAllHighlights(c);
      return highlights.some(h => this.categorizeHighlight(h) === category);
    });
    
    if (categoryProducts.length === 0) return 0;
    
    const avgSalesIndicator = categoryProducts.reduce((sum, p) => 
      sum + this.calculateSalesIndicator(p), 0) / categoryProducts.length;
    
    const overallAvgSalesIndicator = competitors.reduce((sum, p) => 
      sum + this.calculateSalesIndicator(p), 0) / competitors.length;
    
    // Return correlation as difference from overall average
    return Math.round((avgSalesIndicator - overallAvgSalesIndicator) * 100) / 100;
  }

  /**
   * Enhanced rating correlations with sales impact analysis
   */
  private calculateEnhancedRatingCorrelations(
    competitors: MarketplaceProduct[],
    highlightFrequency: Map<string, any>
  ): any[] {
    const correlations: any[] = [];

    highlightFrequency.forEach((data, highlight) => {
      if (data.count >= 2) { // Lowered threshold for more insights
        const avgRatingWith = data.ratings.reduce((sum: number, r: number) => sum + r, 0) / data.ratings.length;
        const avgSalesIndicatorWith = data.salesIndicators.reduce((sum: number, s: number) => sum + s, 0) / data.salesIndicators.length;
        
        // Calculate averages for products WITHOUT this highlight
        const productsWithoutHighlight = competitors.filter(c => {
          const allHighlights = this.extractAllHighlights(c);
          return !allHighlights.some(h => this.normalizeHighlight(h) === highlight);
        });
        
        if (productsWithoutHighlight.length > 0) {
          const avgRatingWithout = productsWithoutHighlight.reduce((sum, c) => sum + (c.verifiedRating || 0), 0) / productsWithoutHighlight.length;
          const avgSalesIndicatorWithout = productsWithoutHighlight.reduce((sum, c) => sum + this.calculateSalesIndicator(c), 0) / productsWithoutHighlight.length;
          
          const ratingCorrelation = avgRatingWith - avgRatingWithout;
          const salesCorrelation = avgSalesIndicatorWith - avgSalesIndicatorWithout;
          
          // Combined correlation score
          const combinedCorrelation = (ratingCorrelation * 0.6) + (salesCorrelation * 0.4);
          
          correlations.push({
            highlight,
            correlation: Math.round(ratingCorrelation * 100) / 100,
            salesCorrelation: Math.round(salesCorrelation * 100) / 100,
            combinedCorrelation: Math.round(combinedCorrelation * 100) / 100,
            avgRatingWithFeature: Math.round(avgRatingWith * 100) / 100,
            avgRatingWithoutFeature: Math.round(avgRatingWithout * 100) / 100,
            avgSalesWithFeature: Math.round(avgSalesIndicatorWith * 100) / 100,
            avgSalesWithoutFeature: Math.round(avgSalesIndicatorWithout * 100) / 100,
            sampleSize: data.count
          });
        }
      }
    });

    return correlations
      .sort((a, b) => b.combinedCorrelation - a.combinedCorrelation)
      .slice(0, 15); // Top 15 correlations
  }

  /**
   * Enhanced missing highlights identification based on successful patterns and sales correlation
   */
  private identifyEnhancedMissingHighlights(topHighlights: any[], competitors: MarketplaceProduct[]): string[] {
    // Essential highlights that should be considered based on successful products
    const essentialHighlights = [
      'warranty coverage', 'quality assurance', 'customer support', 'easy installation',
      'user-friendly design', 'energy efficient', 'durable construction', 'value for money',
      'fast delivery', 'return policy', 'brand reputation', 'certified quality',
      'premium materials', 'advanced technology', 'multi-functional', 'compact design',
      'high performance', 'reliable operation', 'easy maintenance', 'cost effective'
    ];

    // Enhanced: Add sales-driven highlights based on high-performing products
    const salesDrivenHighlights = this.extractSalesDrivenHighlights(competitors);

    // Get highlights that appear frequently in successful products
    const successfulHighlights = topHighlights
      .filter(h => h.avgRating >= 4.0 && h.frequency >= 3)
      .map(h => this.normalizeHighlight(h.highlight));

    // Identify category-specific missing highlights
    const categorySpecificHighlights = this.getCategorySpecificHighlights(competitors);

    const existingHighlights = topHighlights.map(h => this.normalizeHighlight(h.highlight));

    // Combine essential, category-specific, and sales-driven highlights
    const allPotentialHighlights = [...essentialHighlights, ...categorySpecificHighlights, ...salesDrivenHighlights];

    const missingHighlights = allPotentialHighlights.filter(essential => 
      !existingHighlights.some(existing => 
        existing.includes(essential.replace(/\s+/g, '')) ||
        essential.replace(/\s+/g, '').includes(existing.replace(/\s+/g, ''))
      )
    );

    // Prioritize based on success patterns
    return missingHighlights
      .sort((a, b) => {
        // Prioritize highlights that appear in successful products of same category
        const aInSuccessful = successfulHighlights.some(s => s.includes(a.replace(/\s+/g, '')));
        const bInSuccessful = successfulHighlights.some(s => s.includes(b.replace(/\s+/g, '')));
        
        if (aInSuccessful && !bInSuccessful) return -1;
        if (!aInSuccessful && bInSuccessful) return 1;
        return 0;
      })
      .slice(0, 8); // Top 8 missing highlights
  }

  /**
   * Extract sales-driven highlights from high-performing products
   */
  private extractSalesDrivenHighlights(competitors: MarketplaceProduct[]): string[] {
    // Filter for products with exceptional sales performance
    const highPerformers = competitors.filter(c => {
      const salesIndicator = this.calculateSalesIndicator(c);
      const rating = c.verifiedRating || 0;
      const reviews = c.reviewCount || 0;
      
      // High performers: top 25% by sales indicator AND good ratings
      return salesIndicator >= 7 && rating >= 4.2 && reviews >= 20;
    });

    if (highPerformers.length === 0) return [];

    // Extract unique highlights from high performers
    const salesHighlights = new Set<string>();
    
    highPerformers.forEach(product => {
      const highlights = this.extractAllHighlights(product);
      highlights.forEach(highlight => {
        const normalized = this.normalizeHighlight(highlight);
        // Focus on benefit and quality highlights that drive sales
        if (this.isSalesDrivingHighlight(normalized)) {
          salesHighlights.add(normalized);
        }
      });
    });

    return Array.from(salesHighlights).slice(0, 8); // Top 8 sales-driven highlights
  }

  /**
   * Check if a highlight is likely to drive sales based on keywords
   */
  private isSalesDrivingHighlight(highlight: string): boolean {
    const salesKeywords = [
      'free shipping', 'money back', 'satisfaction guarantee', 'best seller',
      'top rated', 'customer favorite', 'award winning', 'industry leading',
      'proven results', 'trusted brand', 'exclusive offer', 'limited time',
      'premium quality', 'professional grade', 'certified authentic',
      'fast delivery', 'same day', 'instant', 'immediate', 'quick setup',
      'easy returns', 'no questions asked', 'lifetime support', 'expert support'
    ];

    return salesKeywords.some(keyword => 
      highlight.toLowerCase().includes(keyword.toLowerCase())
    );
  }

  /**
   * Get category-specific highlights based on competitor analysis
   */
  private getCategorySpecificHighlights(competitors: MarketplaceProduct[]): string[] {
    const categoryHighlights: string[] = [];
    
    // Analyze what categories are most common
    const categories = competitors.map(c => c.category).filter(Boolean);
    const mostCommonCategory = this.getMostFrequentValue(categories);
    
    if (mostCommonCategory) {
      const categorySpecific: Record<string, string[]> = {
        'Electronics': [
          'fast charging', 'wireless connectivity', 'high resolution', 'long battery life',
          'water resistant', 'shock proof', 'lightweight design', 'premium build quality'
        ],
        'Fashion': [
          'comfortable fit', 'breathable fabric', 'stylish design', 'easy care',
          'size variety', 'color options', 'seasonal collection', 'trendy style'
        ],
        'Home & Garden': [
          'space saving', 'easy assembly', 'weather resistant', 'low maintenance',
          'eco friendly', 'multi purpose', 'decorative appeal', 'practical design'
        ],
        'Sports': [
          'performance enhancing', 'comfortable grip', 'sweat resistant', 'adjustable fit',
          'professional grade', 'injury prevention', 'training support', 'competition ready'
        ]
      };
      
      categoryHighlights.push(...(categorySpecific[mostCommonCategory] || []));
    }
    
    return categoryHighlights;
  }

  /**
   * Get most frequent value from array
   */
  private getMostFrequentValue(arr: string[]): string | null {
    if (arr.length === 0) return null;
    
    const frequency: Record<string, number> = {};
    arr.forEach(item => {
      frequency[item] = (frequency[item] || 0) + 1;
    });
    
    return Object.keys(frequency).reduce((a, b) => 
      frequency[a] > frequency[b] ? a : b
    );
  }

  /**
   * Identify trending highlights based on recent high-performing products
   */
  private identifyTrendingHighlights(competitors: MarketplaceProduct[], topHighlights: any[]): string[] {
    // Filter for recent products (assuming scrapedAt field exists)
    const recentProducts = competitors.filter(c => {
      const scrapedAt = (c as any).scrapedAt;
      if (!scrapedAt) return true; // Include if no date available
      
      const productDate = new Date(scrapedAt);
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      
      return productDate >= thirtyDaysAgo;
    });

    if (recentProducts.length < 3) return []; // Need sufficient recent data

    // Find highlights that appear more frequently in recent high-performers
    const recentHighlightFreq = new Map<string, number>();
    const overallHighlightFreq = new Map<string, number>();

    // Count highlights in recent high-performing products
    recentProducts
      .filter(p => {
        const salesIndicator = this.calculateSalesIndicator(p);
        return salesIndicator >= 6 && (p.verifiedRating || 0) >= 4.0;
      })
      .forEach(product => {
        const highlights = this.extractAllHighlights(product);
        highlights.forEach(h => {
          const normalized = this.normalizeHighlight(h);
          recentHighlightFreq.set(normalized, (recentHighlightFreq.get(normalized) || 0) + 1);
        });
      });

    // Count highlights in all products for comparison
    competitors.forEach(product => {
      const highlights = this.extractAllHighlights(product);
      highlights.forEach(h => {
        const normalized = this.normalizeHighlight(h);
        overallHighlightFreq.set(normalized, (overallHighlightFreq.get(normalized) || 0) + 1);
      });
    });

    // Identify trending highlights (more frequent in recent products)
    const trending: string[] = [];
    
    recentHighlightFreq.forEach((recentCount, highlight) => {
      const overallCount = overallHighlightFreq.get(highlight) || 0;
      const recentRate = recentCount / recentProducts.length;
      const overallRate = overallCount / competitors.length;
      
      // Trending if appears 50% more frequently in recent products
      if (recentRate > overallRate * 1.5 && recentCount >= 2) {
        trending.push(highlight);
      }
    });

    return trending.slice(0, 5); // Top 5 trending highlights
  }

  /**
   * Enhanced competitor advantages identification
   */
  private identifyEnhancedCompetitorAdvantages(
    topHighlights: any[],
    correlations: any[]
  ): string[] {
    const advantages: string[] = [];

    // Highlights with strong combined correlations (rating + sales)
    correlations.slice(0, 5).forEach(c => {
      if (c.combinedCorrelation > 0.15) {
        advantages.push(
          `"${c.highlight}": Strong performance correlation (+${c.combinedCorrelation.toFixed(2)} combined score, +${c.correlation.toFixed(2)} rating, +${c.salesCorrelation.toFixed(2)} sales)`
        );
      }
    });

    // Frequently mentioned highlights in top products with high sales indicators
    topHighlights.slice(0, 5).forEach(h => {
      if (h.avgRating > 4.2 && h.frequency >= 3 && h.avgSalesIndicator > 6) {
        advantages.push(
          `"${h.highlight}": High-performance feature (${h.avgRating.toFixed(1)}/5 avg rating, ${h.frequency} products, ${h.avgSalesIndicator.toFixed(1)} sales score)`
        );
      }
    });

    // Remove duplicates and limit
    return [...new Set(advantages)].slice(0, 8);
  }

  /**
   * Generate AI-powered highlights recommendations
   */
  private async generateAIHighlightsRecommendations(
    request: HighlightsRequest,
    competitors: MarketplaceProduct[],
    analysis: HighlightsAnalysis
  ): Promise<HighlightRecommendation[]> {
    const prompt = this.buildHighlightsPrompt(request, competitors, analysis);
    
    try {
      const aiResponse = await aiService.callGemini(prompt);
      const parsedResponse = this.parseAIResponse(aiResponse);
      
      // Enhance AI recommendations with database insights
      return this.enhanceRecommendationsWithData(parsedResponse, analysis);
    } catch (error) {
      console.error('[HighlightsService] AI generation failed, using fallback:', error);
      return this.generateFallbackRecommendations(analysis);
    }
  }

  /**
   * Build enhanced AI prompt leveraging database-driven competitive intelligence
   */
  private buildHighlightsPrompt(
    request: HighlightsRequest,
    competitors: MarketplaceProduct[],
    analysis: HighlightsAnalysis
  ): string {
    const topCompetitors = competitors.slice(0, 5);
    const topHighlights = analysis.topPerformingHighlights.slice(0, 12);
    const topCorrelations = analysis.ratingCorrelations.slice(0, 8);

    return `
Generate intelligent product highlights using comprehensive competitive intelligence from database analysis:

PRODUCT CONTEXT:
- Name: ${request.userProduct.name}
- Category: ${request.userProduct.category || 'Unknown'}
- Brand: ${request.userProduct.brand || 'Unknown'}
- Model: ${request.userProduct.model || 'Unknown'}
- Region: ${request.region}
- Current Highlights: ${JSON.stringify(request.userProduct.currentHighlights || [])}
- Current Specifications: ${JSON.stringify(request.userProduct.specifications || {})}

DATABASE ANALYSIS RESULTS:
Analyzed ${competitors.length} competitor products from stored marketplace data.

TOP PERFORMING COMPETITORS (by success score):
${topCompetitors.map((c, i) => `
${i + 1}. ${c.title}
   Rating: ${c.verifiedRating}/5 (${c.reviewCount} reviews)
   Success Score: ${this.calculateEnhancedSuccessScore(c).toFixed(1)}
   Sales Indicator: ${this.calculateSalesIndicator(c).toFixed(1)}/10
   Key Features: ${(c.mainFeatures || []).slice(0, 3).join(', ')}
   Main Highlights: ${(c.keyFeatures || []).slice(0, 3).join(', ')}
`).join('')}

HIGHEST PERFORMING HIGHLIGHTS (database-driven success patterns):
${topHighlights.map(h => `
- "${h.highlight}" 
  Frequency: ${h.frequency}/${competitors.length} products (${Math.round(h.frequency/competitors.length*100)}%)
  Avg Rating: ${h.avgRating.toFixed(1)}/5
  Avg Reviews: ${Math.round(h.avgReviews)}
  Sales Score: ${(h as any).avgSalesIndicator ? (h as any).avgSalesIndicator.toFixed(1) : 'N/A'}/10
  Success Products: ${h.successProducts.slice(0, 2).join(', ')}
`).join('')}

STRONGEST PERFORMANCE CORRELATIONS (rating + sales impact):
${topCorrelations.map(c => `
- "${c.highlight}"
  Combined Correlation: +${(c as any).combinedCorrelation?.toFixed(2) || c.correlation.toFixed(2)}
  Rating Impact: +${c.correlation.toFixed(2)} (${c.avgRatingWithFeature}/5 vs ${c.avgRatingWithoutFeature}/5)
  Sales Impact: +${(c as any).salesCorrelation?.toFixed(2) || 'N/A'} (${(c as any).avgSalesWithFeature?.toFixed(1) || 'N/A'} vs ${(c as any).avgSalesWithoutFeature?.toFixed(1) || 'N/A'})
  Sample Size: ${(c as any).sampleSize || 'N/A'} products
`).join('')}

CATEGORY PERFORMANCE PATTERNS:
${Object.entries(analysis.categoryPatterns).map(([category, data]) => `
- ${category}: ${data.frequency} occurrences
  Avg Rating: ${data.avgRating.toFixed(1)}/5
  Sales Correlation: ${(data as any).salesCorrelation?.toFixed(2) || 'N/A'}
  Top Highlights: ${data.topHighlights.slice(0, 3).join(', ')}
`).join('')}

MISSING OPPORTUNITIES:
${analysis.missingHighlights.slice(0, 5).map(missing => `- ${missing}`).join('\n')}

COMPETITOR ADVANTAGES:
${analysis.competitorAdvantages.slice(0, 5).join('\n')}

TRENDING HIGHLIGHTS (recent high-performers):
${analysis.trendingHighlights ? analysis.trendingHighlights.slice(0, 5).map(trend => `- ${trend}`).join('\n') : 'No trending patterns identified'}

GENERATION REQUIREMENTS:
Generate highlight recommendations that:
1. PRIORITIZE features with strongest combined rating + sales correlations from database analysis
2. LEVERAGE highlights proven successful in similar products (high frequency + high performance)
3. ADDRESS identified missing opportunities that could improve market competitiveness
4. CATEGORIZE by impact type: feature, benefit, technical, quality, usability
5. RANK by database-proven success patterns and sales impact potential
6. PROVIDE data-driven reasoning citing specific database insights and competitor analysis
7. FOCUS on highlights that correlate with both high ratings AND strong sales indicators

Return JSON format with enhanced data-driven insights:
{
  "recommendations": [
    {
      "highlight": "Premium build quality with 2-year warranty",
      "category": "quality",
      "priority": "high",
      "reasoning": "Found in 12/15 top-rated products (80%), correlates with +0.4 rating increase and +1.2 sales score improvement. Appears in highest-performing competitors with 4.6+ ratings.",
      "confidence": 92,
      "salesImpact": "high"
    }
  ]
}
`;
  }

  /**
   * Parse AI response into recommendations
   */
  private parseAIResponse(response: any): HighlightRecommendation[] {
    try {
      const parsed = typeof response === 'string' ? JSON.parse(response) : response;
      return parsed.recommendations || [];
    } catch (error) {
      console.error('[HighlightsService] Failed to parse AI response:', error);
      return [];
    }
  }

  /**
   * Enhance AI recommendations with comprehensive database insights
   */
  private enhanceRecommendationsWithData(
    aiRecommendations: any[],
    analysis: HighlightsAnalysis
  ): HighlightRecommendation[] {
    return aiRecommendations.map(rec => {
      const normalizedHighlight = this.normalizeHighlight(rec.highlight);
      
      // Enhanced matching with better similarity detection
      const matchingHighlight = analysis.topPerformingHighlights.find(h => 
        this.calculateHighlightSimilarity(normalizedHighlight, this.normalizeHighlight(h.highlight)) > 0.6
      );

      // Enhanced correlation matching
      const correlation = analysis.ratingCorrelations.find(c =>
        this.calculateHighlightSimilarity(normalizedHighlight, this.normalizeHighlight(c.highlight)) > 0.6
      );

      // Calculate enhanced confidence based on database evidence
      let enhancedConfidence = rec.confidence || 50;
      
      if (matchingHighlight) {
        // Boost confidence based on frequency and performance
        const frequencyBoost = Math.min(20, matchingHighlight.frequency * 3);
        const ratingBoost = Math.max(0, (matchingHighlight.avgRating - 3.5) * 15);
        const salesBoost = (matchingHighlight as any).avgSalesIndicator ? 
          Math.max(0, ((matchingHighlight as any).avgSalesIndicator - 5) * 2) : 0;
        
        enhancedConfidence += frequencyBoost + ratingBoost + salesBoost;
      }
      
      if (correlation && (correlation as any).combinedCorrelation > 0.1) {
        enhancedConfidence += Math.min(15, (correlation as any).combinedCorrelation * 50);
      }

      // Enhanced sales impact calculation
      const enhancedSalesImpact = this.calculateEnhancedSalesImpact(
        matchingHighlight, 
        correlation, 
        analysis.categoryPatterns
      );

      // Enhanced reasoning with database evidence
      let enhancedReasoning = rec.reasoning || 'AI-generated recommendation based on competitive analysis';
      
      if (matchingHighlight || correlation) {
        const evidenceParts: string[] = [];
        
        if (matchingHighlight) {
          evidenceParts.push(
            `Found in ${matchingHighlight.frequency} successful products (${matchingHighlight.avgRating.toFixed(1)}/5 avg rating)`
          );
          
          if ((matchingHighlight as any).avgSalesIndicator) {
            evidenceParts.push(
              `${(matchingHighlight as any).avgSalesIndicator.toFixed(1)}/10 sales performance score`
            );
          }
        }
        
        if (correlation) {
          evidenceParts.push(
            `+${correlation.correlation.toFixed(2)} rating correlation`
          );
          
          if ((correlation as any).salesCorrelation) {
            evidenceParts.push(
              `+${(correlation as any).salesCorrelation.toFixed(2)} sales correlation`
            );
          }
        }
        
        if (evidenceParts.length > 0) {
          enhancedReasoning += `. Database evidence: ${evidenceParts.join(', ')}.`;
        }
      }

      return {
        highlight: rec.highlight,
        category: rec.category || 'benefit',
        priority: this.calculateEnhancedPriority(rec.priority, matchingHighlight, correlation),
        reasoning: enhancedReasoning,
        confidence: Math.min(100, Math.round(enhancedConfidence)),
        competitorFrequency: matchingHighlight ? matchingHighlight.frequency : 0,
        successScore: matchingHighlight ? 
          Math.round(matchingHighlight.avgRating * 20 + ((matchingHighlight as any).avgSalesIndicator || 0) * 2) : 50,
        correlationWithRating: correlation ? correlation.correlation : 0,
        salesImpact: enhancedSalesImpact
      };
    });
  }

  /**
   * Calculate similarity between two highlights using fuzzy matching
   */
  private calculateHighlightSimilarity(highlight1: string, highlight2: string): number {
    const words1 = highlight1.toLowerCase().split(/\s+/);
    const words2 = highlight2.toLowerCase().split(/\s+/);
    
    let matchingWords = 0;
    const totalWords = Math.max(words1.length, words2.length);
    
    words1.forEach(word1 => {
      if (words2.some(word2 => 
        word1.includes(word2) || word2.includes(word1) || 
        this.calculateLevenshteinDistance(word1, word2) <= 2
      )) {
        matchingWords++;
      }
    });
    
    return matchingWords / totalWords;
  }

  /**
   * Calculate Levenshtein distance for fuzzy string matching
   */
  private calculateLevenshteinDistance(str1: string, str2: string): number {
    const matrix = Array(str2.length + 1).fill(null).map(() => Array(str1.length + 1).fill(null));
    
    for (let i = 0; i <= str1.length; i++) matrix[0][i] = i;
    for (let j = 0; j <= str2.length; j++) matrix[j][0] = j;
    
    for (let j = 1; j <= str2.length; j++) {
      for (let i = 1; i <= str1.length; i++) {
        const indicator = str1[i - 1] === str2[j - 1] ? 0 : 1;
        matrix[j][i] = Math.min(
          matrix[j][i - 1] + 1,
          matrix[j - 1][i] + 1,
          matrix[j - 1][i - 1] + indicator
        );
      }
    }
    
    return matrix[str2.length][str1.length];
  }

  /**
   * Calculate enhanced sales impact with comprehensive analysis
   */
  private calculateEnhancedSalesImpact(
    matchingHighlight?: any,
    correlation?: any,
    categoryPatterns?: Record<string, any>
  ): 'high' | 'medium' | 'low' {
    let impactScore = 0;
    
    // Base impact from correlation
    if (correlation) {
      const combinedCorr = (correlation as any).combinedCorrelation || correlation.correlation;
      if (combinedCorr > 0.3) impactScore += 3;
      else if (combinedCorr > 0.15) impactScore += 2;
      else if (combinedCorr > 0.05) impactScore += 1;
    }
    
    // Impact from frequency and performance
    if (matchingHighlight) {
      if (matchingHighlight.frequency >= 5 && matchingHighlight.avgRating >= 4.2) impactScore += 3;
      else if (matchingHighlight.frequency >= 3 && matchingHighlight.avgRating >= 4.0) impactScore += 2;
      else if (matchingHighlight.frequency >= 2) impactScore += 1;
      
      // Sales indicator boost
      const salesIndicator = (matchingHighlight as any).avgSalesIndicator;
      if (salesIndicator && salesIndicator >= 7) impactScore += 2;
      else if (salesIndicator && salesIndicator >= 5) impactScore += 1;
    }
    
    // Category pattern boost
    if (categoryPatterns) {
      const relevantCategories = Object.values(categoryPatterns).filter((pattern: any) => 
        pattern.salesCorrelation && pattern.salesCorrelation > 0.1
      );
      if (relevantCategories.length > 0) impactScore += 1;
    }
    
    // Convert score to impact level
    if (impactScore >= 5) return 'high';
    if (impactScore >= 2) return 'medium';
    return 'low';
  }

  /**
   * Calculate enhanced priority based on database evidence
   */
  private calculateEnhancedPriority(
    originalPriority: string,
    matchingHighlight?: any,
    correlation?: any
  ): 'high' | 'medium' | 'low' {
    let priorityScore = originalPriority === 'high' ? 3 : originalPriority === 'medium' ? 2 : 1;
    
    // Boost based on database evidence
    if (matchingHighlight && matchingHighlight.frequency >= 4 && matchingHighlight.avgRating >= 4.3) {
      priorityScore += 1;
    }
    
    if (correlation && (correlation as any).combinedCorrelation > 0.2) {
      priorityScore += 1;
    }
    
    // Convert back to priority level
    if (priorityScore >= 4) return 'high';
    if (priorityScore >= 2) return 'medium';
    return 'low';
  }



  /**
   * Generate enhanced fallback recommendations using database insights when AI fails
   */
  private generateFallbackRecommendations(analysis: HighlightsAnalysis): HighlightRecommendation[] {
    const recommendations: HighlightRecommendation[] = [];

    console.log('[HighlightsService] AI generation failed, using enhanced database-driven fallback');

    // Use top performing highlights with enhanced database analysis
    analysis.topPerformingHighlights
      .slice(0, 10) // Increased from 8 to 10
      .forEach(highlight => {
        const correlation = analysis.ratingCorrelations.find(c => 
          this.calculateHighlightSimilarity(
            this.normalizeHighlight(c.highlight), 
            this.normalizeHighlight(highlight.highlight)
          ) > 0.7
        );

        // Enhanced reasoning with database evidence
        let reasoning = `Database analysis: Found in ${highlight.frequency} high-performing products with ${highlight.avgRating.toFixed(1)}/5 average rating`;
        
        if ((highlight as any).avgSalesIndicator) {
          reasoning += ` and ${(highlight as any).avgSalesIndicator.toFixed(1)}/10 sales performance score`;
        }
        
        if (correlation) {
          reasoning += `. Correlates with +${correlation.correlation.toFixed(2)} rating improvement`;
          
          if ((correlation as any).salesCorrelation) {
            reasoning += ` and +${(correlation as any).salesCorrelation.toFixed(2)} sales improvement`;
          }
        }

        // Enhanced confidence calculation
        let confidence = Math.min(highlight.frequency * 8 + highlight.avgRating * 12, 85);
        
        if ((highlight as any).avgSalesIndicator) {
          confidence += Math.min(10, (highlight as any).avgSalesIndicator);
        }
        
        if (correlation && (correlation as any).combinedCorrelation > 0.1) {
          confidence += Math.min(15, (correlation as any).combinedCorrelation * 50);
        }

        // Enhanced success score with sales indicators
        let successScore = Math.round(highlight.avgRating * 20);
        if ((highlight as any).avgSalesIndicator) {
          successScore += Math.round((highlight as any).avgSalesIndicator * 3);
        }

        // Enhanced priority calculation
        let priority: 'high' | 'medium' | 'low' = 'medium';
        if (highlight.frequency >= 5 && highlight.avgRating >= 4.2) {
          priority = 'high';
        } else if (highlight.frequency >= 7 || highlight.avgRating >= 4.5) {
          priority = 'high';
        } else if (highlight.frequency <= 2 && highlight.avgRating < 3.8) {
          priority = 'low';
        }

        // Enhanced sales impact with comprehensive analysis
        const salesImpact = this.calculateEnhancedSalesImpact(
          highlight, 
          correlation, 
          analysis.categoryPatterns
        );

        recommendations.push({
          highlight: highlight.highlight,
          category: this.categorizeHighlight(highlight.highlight) as any,
          priority,
          reasoning,
          confidence: Math.min(100, Math.round(confidence)),
          competitorFrequency: highlight.frequency,
          successScore: Math.min(100, successScore),
          correlationWithRating: correlation ? correlation.correlation : 0,
          salesImpact
        });
      });

    // Sort by enhanced success criteria
    recommendations.sort((a, b) => {
      const scoreA = (a.confidence * 0.3) + (a.successScore * 0.4) + (Math.abs(a.correlationWithRating) * 30);
      const scoreB = (b.confidence * 0.3) + (b.successScore * 0.4) + (Math.abs(b.correlationWithRating) * 30);
      return scoreB - scoreA;
    });

    console.log(`[HighlightsService] Generated ${recommendations.length} enhanced fallback recommendations`);

    return recommendations;
  }



  /**
   * Calculate overall confidence score
   */
  private calculateOverallConfidence(
    competitors: MarketplaceProduct[],
    analysis: HighlightsAnalysis,
    recommendations: HighlightRecommendation[]
  ): number {
    let confidence = 0;

    // Base confidence on competitor count
    confidence += Math.min(competitors.length * 4, 40);

    // Add confidence based on data quality
    const avgRating = competitors.reduce((sum, c) => sum + (c.verifiedRating || 0), 0) / competitors.length;
    confidence += avgRating * 12;

    // Add confidence based on highlights coverage
    const highlightsCoverage = analysis.topPerformingHighlights.length;
    confidence += Math.min(highlightsCoverage * 2, 25);

    // Add confidence based on correlation strength
    const avgCorrelation = analysis.ratingCorrelations.reduce((sum, c) => sum + Math.abs(c.correlation), 0) / 
                          Math.max(analysis.ratingCorrelations.length, 1);
    confidence += avgCorrelation * 15;

    // Add confidence based on recommendation quality
    const avgRecConfidence = recommendations.reduce((sum, r) => sum + r.confidence, 0) / 
                            Math.max(recommendations.length, 1);
    confidence += avgRecConfidence * 0.25;

    return Math.min(Math.round(confidence), 100);
  }

  /**
   * Assess data quality metrics
   */
  private assessDataQuality(competitors: MarketplaceProduct[]) {
    const avgRating = competitors.reduce((sum, c) => sum + (c.verifiedRating || 0), 0) / competitors.length;
    const now = new Date();
    const avgAge = competitors.reduce((sum, c) => {
      const scrapedAt = (c as any).scrapedAt || now;
      return sum + (now.getTime() - new Date(scrapedAt).getTime());
    }, 0) / competitors.length;

    const dataFreshness = Math.max(0, 100 - (avgAge / (24 * 60 * 60 * 1000))); // Days to percentage
    
    // Calculate highlights coverage
    const highlightsCoverage = competitors.reduce((sum, c) => {
      return sum + (this.hasHighlightsData(c) ? 1 : 0);
    }, 0) / competitors.length * 100;

    return {
      competitorCount: competitors.length,
      avgRating: Math.round(avgRating * 10) / 10,
      dataFreshness: Math.round(dataFreshness),
      highlightsCoverage: Math.round(highlightsCoverage)
    };
  }

  /**
   * Cache management methods
   */
  private getFromCache(key: string): any {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  private setCache(key: string, data: any, ttl: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl
    });
  }

  private cleanCache(): void {
    const now = Date.now();
    for (const [key, cached] of this.cache.entries()) {
      if (now - cached.timestamp >= cached.ttl) {
        this.cache.delete(key);
      }
    }
  }
}

export const highlightsRecommendationService = new HighlightsRecommendationService();