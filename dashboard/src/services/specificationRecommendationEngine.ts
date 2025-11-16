import { scrapedDataService } from './scrapedDataService';
import { aiService } from './aiService';
import { MarketplaceProduct, JumiaRegion } from '@/types/scraped-data';

// Types for specification recommendations
export interface SpecificationRequest {
  userProduct: {
    name: string;
    category?: string;
    brand?: string;
    model?: string;
    currentSpecifications?: Record<string, string>;
  };
  region: JumiaRegion;
  competitorLimit?: number;
}

export interface SpecificationRecommendation {
  specification: string;
  value: string;
  category: 'feature' | 'benefit' | 'technical';
  priority: 'high' | 'medium' | 'low';
  reasoning: string;
  confidence: number;
  competitorFrequency: number;
  successScore: number;
}

export interface SpecificationAnalysis {
  commonSpecifications: Record<string, {
    frequency: number;
    values: string[];
    avgRating: number;
    topProducts: string[];
  }>;
  missingSpecs: string[];
  competitorAdvantages: string[];
  categoryPatterns: Record<string, number>;
}

export interface SpecificationResponse {
  recommendations: SpecificationRecommendation[];
  analysis: SpecificationAnalysis;
  confidence: number;
  dataQuality: {
    competitorCount: number;
    avgRating: number;
    dataFreshness: number;
  };
}

/**
 * Database-driven specification recommendation engine
 * Analyzes stored competitor product data to generate intelligent specification suggestions
 */
export class SpecificationRecommendationEngine {
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();
  private readonly CACHE_TTL = 30 * 60 * 1000; // 30 minutes

  constructor() {
    // Clean cache every 10 minutes
    if (typeof window !== 'undefined') {
      setInterval(() => this.cleanCache(), 10 * 60 * 1000);
    }
  }

  /**
   * Generate specification recommendations using stored competitor data
   */
  async generateSpecificationRecommendations(request: SpecificationRequest): Promise<SpecificationResponse> {
    try {
      console.log('[SpecificationEngine] Starting specification recommendation generation...');

      // Get competitor data from database
      const competitors = await this.getCompetitorData(request);
      
      if (competitors.length === 0) {
        throw new Error('No competitor data available for specification analysis');
      }

      console.log(`[SpecificationEngine] Analyzing ${competitors.length} competitor products`);

      // Analyze competitor specifications
      const analysis = this.analyzeCompetitorSpecifications(competitors);

      // Generate AI-powered recommendations
      const recommendations = await this.generateAIRecommendations(request, competitors, analysis);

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
      console.error('[SpecificationEngine] Error generating recommendations:', error);
      throw new Error(`Specification recommendation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get relevant competitor data for specification analysis
   */
  private async getCompetitorData(request: SpecificationRequest): Promise<MarketplaceProduct[]> {
    const cacheKey = `spec_competitors_${request.userProduct.category}_${request.region}_${request.competitorLimit || 20}`;

    // Check cache first
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    let competitors: MarketplaceProduct[] = [];

    // Search by category if provided
    if (request.userProduct.category) {
      const categoryResults = await scrapedDataService.getScrapedProductsByCategory(
        request.userProduct.category,
        request.competitorLimit || 20
      );
      competitors = this.mapToMarketplaceProducts(categoryResults);
    }

    // If no category results, search by product name similarity
    if (competitors.length === 0) {
      const searchQuery = this.extractSearchTerms(request.userProduct.name);
      const searchResults = await scrapedDataService.searchScrapedProducts(
        searchQuery,
        request.region,
        request.competitorLimit || 20
      );
      competitors = this.mapToMarketplaceProducts(searchResults);
    }

    // Filter for high-quality products with specifications
    const filteredCompetitors = competitors
      .filter(c => c.specifications && Object.keys(c.specifications).length > 0) // Must have specifications
      .filter(c => c.verifiedRating && c.verifiedRating >= 3.5) // High-rated products
      .filter(c => c.reviewCount && c.reviewCount >= 10) // Sufficient reviews
      .sort((a, b) => {
        // Sort by performance score (rating * log(reviews) * spec count)
        const scoreA = (a.verifiedRating || 0) * Math.log(a.reviewCount || 1) * Object.keys(a.specifications || {}).length;
        const scoreB = (b.verifiedRating || 0) * Math.log(b.reviewCount || 1) * Object.keys(b.specifications || {}).length;
        return scoreB - scoreA;
      })
      .slice(0, request.competitorLimit || 20);

    // Cache the results
    this.setCache(cacheKey, filteredCompetitors, this.CACHE_TTL);

    return filteredCompetitors;
  }

  /**
   * Map scraped data to MarketplaceProduct format
   */
  private mapToMarketplaceProducts(scrapedData: any[]): MarketplaceProduct[] {
    return scrapedData.map(p => ({
      id: p.productId,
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
   * Analyze competitor specifications to identify patterns
   */
  private analyzeCompetitorSpecifications(competitors: MarketplaceProduct[]): SpecificationAnalysis {
    const specFrequency = new Map<string, {
      count: number;
      values: string[];
      ratings: number[];
      products: string[];
    }>();

    const categoryPatterns = new Map<string, number>();

    // Analyze all competitor specifications
    competitors.forEach(competitor => {
      const specs = { ...competitor.specifications, ...competitor.technicalSheet };
      const rating = competitor.verifiedRating || 0;

      Object.entries(specs).forEach(([key, value]) => {
        const normalizedKey = this.normalizeSpecificationKey(key);
        const normalizedValue = this.normalizeSpecificationValue(value);

        if (!specFrequency.has(normalizedKey)) {
          specFrequency.set(normalizedKey, {
            count: 0,
            values: [],
            ratings: [],
            products: []
          });
        }

        const specData = specFrequency.get(normalizedKey)!;
        specData.count++;
        specData.values.push(normalizedValue);
        specData.ratings.push(rating);
        specData.products.push(competitor.title);

        // Track category patterns
        const category = this.categorizeSpecification(normalizedKey);
        categoryPatterns.set(category, (categoryPatterns.get(category) || 0) + 1);
      });
    });

    // Convert to analysis format
    const commonSpecifications: Record<string, any> = {};
    specFrequency.forEach((data, key) => {
      if (data.count >= Math.ceil(competitors.length * 0.3)) { // Appears in at least 30% of products
        commonSpecifications[key] = {
          frequency: data.count,
          values: [...new Set(data.values)], // Unique values
          avgRating: data.ratings.reduce((sum, r) => sum + r, 0) / data.ratings.length,
          topProducts: data.products.slice(0, 3)
        };
      }
    });

    // Identify missing specs and competitor advantages
    const missingSpecs = this.identifyMissingSpecifications(commonSpecifications);
    const competitorAdvantages = this.identifyCompetitorAdvantages(competitors, commonSpecifications);

    return {
      commonSpecifications,
      missingSpecs,
      competitorAdvantages,
      categoryPatterns: Object.fromEntries(categoryPatterns)
    };
  }

  /**
   * Generate AI-powered specification recommendations
   */
  private async generateAIRecommendations(
    request: SpecificationRequest,
    competitors: MarketplaceProduct[],
    analysis: SpecificationAnalysis
  ): Promise<SpecificationRecommendation[]> {
    const prompt = this.buildSpecificationPrompt(request, competitors, analysis);
    
    try {
      const aiResponse = await aiService.callGemini(prompt);
      const parsedResponse = this.parseAIResponse(aiResponse);
      
      // Enhance AI recommendations with database insights
      return this.enhanceRecommendationsWithData(parsedResponse, analysis);
    } catch (error) {
      console.error('[SpecificationEngine] AI generation failed, using fallback:', error);
      return this.generateFallbackRecommendations(analysis);
    }
  }

  /**
   * Build AI prompt for specification recommendations
   */
  private buildSpecificationPrompt(
    request: SpecificationRequest,
    competitors: MarketplaceProduct[],
    analysis: SpecificationAnalysis
  ): string {
    const topCompetitors = competitors.slice(0, 5);
    const commonSpecs = Object.entries(analysis.commonSpecifications)
      .sort(([,a], [,b]) => b.frequency - a.frequency)
      .slice(0, 10);

    return `
Generate intelligent product specifications using competitor analysis:

Current Product:
- Name: ${request.userProduct.name}
- Category: ${request.userProduct.category || 'Unknown'}
- Brand: ${request.userProduct.brand || 'Unknown'}
- Model: ${request.userProduct.model || 'Unknown'}
- Region: ${request.region}

Current Specifications:
${JSON.stringify(request.userProduct.currentSpecifications || {}, null, 2)}

Top Performing Competitors:
${topCompetitors.map((c, i) => `
${i + 1}. ${c.title}
   Rating: ${c.verifiedRating}/5 (${c.reviewCount} reviews)
   Key Specifications: ${JSON.stringify(Object.entries(c.specifications || {}).slice(0, 5).reduce((obj, [k, v]) => ({ ...obj, [k]: v }), {}), null, 2)}
`).join('')}

Most Common Specifications (found in competitor products):
${commonSpecs.map(([key, data]) => `
- ${key}: Found in ${data.frequency}/${competitors.length} products (${Math.round(data.frequency/competitors.length*100)}%)
  Average rating of products with this spec: ${data.avgRating.toFixed(1)}/5
  Common values: ${data.values.slice(0, 3).join(', ')}
`).join('')}

Missing Specifications: ${analysis.missingSpecs.join(', ')}

Generate specification recommendations that:
1. Include high-impact specifications found in top-performing competitors
2. Address missing specifications that could improve competitiveness
3. Categorize specifications by type (feature, benefit, technical)
4. Prioritize based on frequency in successful products and market relevance
5. Provide clear reasoning for each recommendation

Return JSON format:
{
  "recommendations": [
    {
      "specification": "Display Size",
      "value": "6.1 inches",
      "category": "technical",
      "priority": "high",
      "reasoning": "Found in 85% of top-rated products in this category",
      "confidence": 90
    }
  ]
}
`;
  }

  /**
   * Parse AI response into recommendations
   */
  private parseAIResponse(response: any): SpecificationRecommendation[] {
    try {
      const parsed = typeof response === 'string' ? JSON.parse(response) : response;
      return parsed.recommendations || [];
    } catch (error) {
      console.error('[SpecificationEngine] Failed to parse AI response:', error);
      return [];
    }
  }

  /**
   * Enhance AI recommendations with database insights
   */
  private enhanceRecommendationsWithData(
    aiRecommendations: any[],
    analysis: SpecificationAnalysis
  ): SpecificationRecommendation[] {
    return aiRecommendations.map(rec => {
      const specKey = this.normalizeSpecificationKey(rec.specification);
      const commonSpec = analysis.commonSpecifications[specKey];
      
      return {
        specification: rec.specification,
        value: rec.value || '',
        category: rec.category || 'feature',
        priority: rec.priority || 'medium',
        reasoning: rec.reasoning || 'AI-generated recommendation',
        confidence: rec.confidence || 50,
        competitorFrequency: commonSpec ? commonSpec.frequency : 0,
        successScore: commonSpec ? commonSpec.avgRating * 20 : 50 // Convert rating to 0-100 scale
      };
    });
  }

  /**
   * Generate fallback recommendations when AI fails
   */
  private generateFallbackRecommendations(analysis: SpecificationAnalysis): SpecificationRecommendation[] {
    const recommendations: SpecificationRecommendation[] = [];

    // Use most common specifications as fallback
    Object.entries(analysis.commonSpecifications)
      .sort(([,a], [,b]) => b.frequency - a.frequency)
      .slice(0, 10)
      .forEach(([key, data]) => {
        recommendations.push({
          specification: key,
          value: data.values[0] || '',
          category: this.categorizeSpecification(key) as any,
          priority: data.frequency > 5 ? 'high' : 'medium',
          reasoning: `Found in ${data.frequency} competitor products with average rating ${data.avgRating.toFixed(1)}/5`,
          confidence: Math.min(data.frequency * 10, 100),
          competitorFrequency: data.frequency,
          successScore: data.avgRating * 20
        });
      });

    return recommendations;
  }

  /**
   * Normalize specification key for consistent comparison
   */
  private normalizeSpecificationKey(key: string): string {
    return key.toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  /**
   * Normalize specification value
   */
  private normalizeSpecificationValue(value: string): string {
    return value.toString().trim();
  }

  /**
   * Categorize specification by type
   */
  private categorizeSpecification(key: string): string {
    const technicalKeywords = ['size', 'weight', 'dimension', 'capacity', 'memory', 'storage', 'processor', 'battery', 'resolution', 'frequency'];
    const featureKeywords = ['feature', 'function', 'capability', 'support', 'compatible', 'wireless', 'bluetooth', 'wifi'];
    const benefitKeywords = ['benefit', 'advantage', 'quality', 'performance', 'efficiency', 'durability'];

    const normalizedKey = key.toLowerCase();

    if (technicalKeywords.some(keyword => normalizedKey.includes(keyword))) {
      return 'technical';
    }
    if (featureKeywords.some(keyword => normalizedKey.includes(keyword))) {
      return 'feature';
    }
    if (benefitKeywords.some(keyword => normalizedKey.includes(keyword))) {
      return 'benefit';
    }

    return 'feature'; // Default category
  }

  /**
   * Identify missing specifications that could improve competitiveness
   */
  private identifyMissingSpecifications(commonSpecs: Record<string, any>): string[] {
    // Essential specifications that should be present
    const essentialSpecs = [
      'brand', 'model', 'color', 'size', 'weight', 'material', 'warranty',
      'country of origin', 'power consumption', 'dimensions'
    ];

    return essentialSpecs.filter(spec => 
      !Object.keys(commonSpecs).some(key => 
        key.includes(spec.replace(/\s+/g, ''))
      )
    );
  }

  /**
   * Identify competitor advantages in specifications
   */
  private identifyCompetitorAdvantages(
    competitors: MarketplaceProduct[],
    commonSpecs: Record<string, any>
  ): string[] {
    const advantages: string[] = [];

    // Find specifications that correlate with high ratings
    Object.entries(commonSpecs).forEach(([key, data]) => {
      if (data.avgRating > 4.0 && data.frequency >= 3) {
        advantages.push(`${key}: High-rated products (${data.avgRating.toFixed(1)}/5) commonly include this specification`);
      }
    });

    return advantages.slice(0, 5); // Top 5 advantages
  }

  /**
   * Calculate overall confidence score
   */
  private calculateOverallConfidence(
    competitors: MarketplaceProduct[],
    analysis: SpecificationAnalysis,
    recommendations: SpecificationRecommendation[]
  ): number {
    let confidence = 0;

    // Base confidence on competitor count
    confidence += Math.min(competitors.length * 5, 40);

    // Add confidence based on data quality
    const avgRating = competitors.reduce((sum, c) => sum + (c.verifiedRating || 0), 0) / competitors.length;
    confidence += avgRating * 10;

    // Add confidence based on specification coverage
    const specCoverage = Object.keys(analysis.commonSpecifications).length;
    confidence += Math.min(specCoverage * 2, 20);

    // Add confidence based on recommendation quality
    const avgRecConfidence = recommendations.reduce((sum, r) => sum + r.confidence, 0) / recommendations.length;
    confidence += avgRecConfidence * 0.3;

    return Math.min(Math.round(confidence), 100);
  }

  /**
   * Assess data quality metrics
   */
  private assessDataQuality(competitors: MarketplaceProduct[]) {
    const avgRating = competitors.reduce((sum, c) => sum + (c.verifiedRating || 0), 0) / competitors.length;
    const now = new Date();
    const avgAge = competitors.reduce((sum, c) => {
      // Assuming scrapedAt is available in the data
      const scrapedAt = (c as any).scrapedAt || now;
      return sum + (now.getTime() - new Date(scrapedAt).getTime());
    }, 0) / competitors.length;

    const dataFreshness = Math.max(0, 100 - (avgAge / (24 * 60 * 60 * 1000))); // Days to percentage

    return {
      competitorCount: competitors.length,
      avgRating: Math.round(avgRating * 10) / 10,
      dataFreshness: Math.round(dataFreshness)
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

export const specificationRecommendationEngine = new SpecificationRecommendationEngine();