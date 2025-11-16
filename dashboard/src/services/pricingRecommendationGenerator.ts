import { scrapedDataService } from './scrapedDataService';
import { aiService } from './aiService';
import { productContextAnalyzer, ProductFormData, RegionContext, CompetitiveContext } from './productContextAnalyzer';
import { CompetitorData, ProductData } from '@/types';
import { JumiaRegion } from '@/types/scraped-data';
import { db } from '@/lib/firebase-auth';
import { collection, addDoc, Timestamp, query, where, orderBy, limit, getDocs } from 'firebase/firestore';

export interface PricingRecommendation {
  price: number;
  reasoning: string;
  confidence: number;
  priceType: 'recommended' | 'competitive' | 'premium' | 'budget';
  expectedImpact: {
    visibility: number;
    conversion: number;
    profit: number;
  };
  dataSource: 'database' | 'ai' | 'hybrid';
  competitorCount: number;
  marketPosition: string;
}

export interface PricingAnalysisResult {
  recommendations: PricingRecommendation[];
  marketAnalysis: {
    averagePrice: number;
    medianPrice: number;
    priceRange: { min: number; max: number };
    competitorCount: number;
    marketPosition: string;
    priceDistribution: {
      budget: number;
      midRange: number;
      premium: number;
    };
  };
  dataQuality: {
    source: 'database' | 'ai' | 'hybrid';
    freshness: number; // days since last update
    confidence: number;
    sampleSize: number;
  };
  generatedAt: number;
}

export interface PricingContext {
  productData: ProductFormData;
  region: JumiaRegion;
  userId?: string;
  costPrice?: number;
  targetMargin?: number;
  competitorData?: CompetitorData[];
}

export interface StoredPricingInsight {
  id?: string;
  userId?: string;
  productTitle: string;
  category: string;
  region: JumiaRegion;
  recommendedPrice: number;
  reasoning: string;
  confidence: number;
  marketData: {
    averagePrice: number;
    competitorCount: number;
    priceRange: { min: number; max: number };
  };
  source: 'database' | 'ai' | 'hybrid';
  createdAt: Date;
  appliedByUser?: boolean;
  userFeedback?: 'helpful' | 'not_helpful' | 'partially_helpful';
}

/**
 * PricingRecommendationGenerator - Intelligent pricing recommendation system
 * 
 * This service analyzes stored competitor pricing data first, then falls back to AI
 * when database data is insufficient. It also stores new AI-generated insights
 * back to Firebase for future use.
 */
export class PricingRecommendationGenerator {
  private static instance: PricingRecommendationGenerator;
  private readonly MIN_CONFIDENCE_THRESHOLD = 60;
  private readonly PRICE_VARIATION_STRATEGIES = ['competitive', 'premium', 'budget', 'recommended'];

  static getInstance(): PricingRecommendationGenerator {
    if (!PricingRecommendationGenerator.instance) {
      PricingRecommendationGenerator.instance = new PricingRecommendationGenerator();
    }
    return PricingRecommendationGenerator.instance;
  }

  /**
   * Generate comprehensive pricing recommendations
   */
  async generatePricingRecommendations(context: PricingContext): Promise<PricingAnalysisResult> {
    try {
      console.log('Generating pricing recommendations...');

      // Step 1: Check stored pricing insights first
      const storedInsights = await this.getStoredPricingInsights(
        context.productData,
        context.region,
        5
      );

      // Step 2: Check if we have sufficient database data
      const dataCheck = await productContextAnalyzer.hassufficientData(
        context.productData,
        context.region
      );

      let competitiveContext: CompetitiveContext;
      let dataSource: 'database' | 'ai' | 'hybrid' = 'database';

      if (dataCheck.sufficient) {
        console.log(`Using database data (${dataCheck.dataCount} competitors found)`);
        competitiveContext = await productContextAnalyzer.analyzeCompetitiveContext(
          context.productData,
          context.region
        );
      } else {
        console.log(`Insufficient database data (${dataCheck.dataCount} competitors), using AI fallback`);
        dataSource = 'ai';

        // Use AI fallback
        competitiveContext = await productContextAnalyzer.generateAIFallback(
          context.productData,
          {
            currentPrice: context.productData.price,
            productData: context.productData,
            competitorData: context.competitorData,
            marketRegion: context.region,
            category: context.productData.category
          }
        );

        // If we have some database data, combine it (hybrid approach)
        if (dataCheck.dataCount > 0) {
          const partialContext = await productContextAnalyzer.analyzeCompetitiveContext(
            context.productData,
            context.region
          );

          // Merge database and AI data
          competitiveContext.similarProducts = [
            ...partialContext.similarProducts,
            ...competitiveContext.similarProducts
          ];
          dataSource = 'hybrid';
        }
      }

      // Step 3: Analyze competitor pricing data
      const marketAnalysis = this.analyzeMarketPricing(competitiveContext.similarProducts);

      // Step 4: Generate pricing recommendations (enhanced with stored insights)
      const recommendations = await this.generateEnhancedPricingStrategies(
        context,
        competitiveContext,
        marketAnalysis,
        storedInsights
      );

      // Step 5: Store insights back to database if AI was used
      if (dataSource === 'ai' || dataSource === 'hybrid') {
        await this.storePricingInsights(context, recommendations, dataSource);
      }

      // Step 6: Calculate data quality metrics
      const dataQuality = this.calculateDataQuality(
        competitiveContext.similarProducts,
        dataSource,
        storedInsights.length
      );

      return {
        recommendations,
        marketAnalysis,
        dataQuality,
        generatedAt: Date.now()
      };

    } catch (error) {
      console.error('Error generating pricing recommendations:', error);
      throw new Error(`Pricing recommendation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate AI-powered pricing when database lacks sufficient data
   */
  async generateAIPricingRecommendations(
    context: PricingContext,
    competitiveContext: CompetitiveContext
  ): Promise<PricingRecommendation[]> {
    try {
      console.log('Generating AI pricing recommendations...');

      // Create ProductData for AI service
      const aiProductData: ProductData = {
        title: context.productData.title || 'Product',
        price: context.productData.price || 0,
        category: context.productData.category || 'General',
        brand: context.productData.brand,
        description: context.productData.description,
        url: '',
        extractedAt: Date.now(),
        country: productContextAnalyzer.getRegionContext(context.region).country as any
      };

      // Use AI service to generate recommendations
      const aiResponse = await aiService.generateRecommendations({
        userProduct: aiProductData,
        competitors: competitiveContext.similarProducts,
        context: {
          profitMargin: context.targetMargin,
          targetROI: context.targetMargin ? context.targetMargin * 1.2 : undefined
        }
      });

      // Convert AI recommendations to pricing recommendations
      const pricingRecommendations: PricingRecommendation[] = [];

      for (const aiRec of aiResponse.recommendations.filter(r => r.type === 'pricing')) {
        const suggestedPrice = this.extractPriceFromSuggestion(aiRec.suggestedValue);

        if (suggestedPrice > 0) {
          pricingRecommendations.push({
            price: suggestedPrice,
            reasoning: aiRec.description,
            confidence: aiRec.confidence,
            priceType: this.determinePriceType(suggestedPrice, competitiveContext.similarProducts),
            expectedImpact: {
              visibility: aiRec.impact.visibility ?? 60,
              conversion: aiRec.impact.conversion ?? 60,
              profit: aiRec.impact.profit ?? 60
            },
            dataSource: 'ai',
            competitorCount: competitiveContext.similarProducts.length,
            marketPosition: this.calculateMarketPosition(suggestedPrice, competitiveContext.similarProducts)
          });
        }
      }

      // If no pricing recommendations from AI, generate based on competitor analysis
      if (pricingRecommendations.length === 0) {
        pricingRecommendations.push(...this.generateFallbackPricingStrategies(context, competitiveContext));
      }

      return pricingRecommendations;

    } catch (error) {
      console.error('Error generating AI pricing recommendations:', error);
      return this.generateFallbackPricingStrategies(context, competitiveContext);
    }
  }

  /**
   * Store new AI-generated pricing insights back to Firebase database
   */
  async storePricingInsights(
    context: PricingContext,
    recommendations: PricingRecommendation[],
    source: 'ai' | 'hybrid'
  ): Promise<void> {
    try {
      if (!db || recommendations.length === 0) return;

      console.log('Storing pricing insights to database...');

      const pricingInsightsCollection = collection(db, 'pricingInsights');

      for (const recommendation of recommendations.slice(0, 3)) { // Store top 3 recommendations
        const insight: Omit<StoredPricingInsight, 'id'> = {
          userId: context.userId,
          productTitle: context.productData.title || 'Unknown Product',
          category: context.productData.category || 'General',
          region: context.region,
          recommendedPrice: recommendation.price,
          reasoning: recommendation.reasoning,
          confidence: recommendation.confidence,
          marketData: {
            averagePrice: this.calculateAveragePrice(recommendations),
            competitorCount: recommendation.competitorCount,
            priceRange: this.calculatePriceRange(recommendations)
          },
          source,
          createdAt: new Date(),
          appliedByUser: false
        };

        await addDoc(pricingInsightsCollection, {
          ...insight,
          createdAt: Timestamp.fromDate(insight.createdAt)
        });
      }

      console.log(`Stored ${recommendations.length} pricing insights to database`);

    } catch (error) {
      console.error('Error storing pricing insights:', error);
      // Don't throw error - this is not critical for the main functionality
    }
  }

  /**
   * Retrieve stored pricing insights for similar products
   */
  async getStoredPricingInsights(
    productData: ProductFormData,
    region: JumiaRegion,
    limitCount: number = 10
  ): Promise<StoredPricingInsight[]> {
    try {
      if (!db) {
        console.warn('Firebase not initialized, cannot retrieve stored insights');
        return [];
      }

      console.log('Retrieving stored pricing insights...');
      const pricingInsightsCollection = collection(db, 'pricingInsights');
      
      // Query for similar products in the same region and category
      const constraints = [
        where('region', '==', region),
        orderBy('createdAt', 'desc'),
        limit(limitCount)
      ];

      // Add category filter if available
      if (productData.category) {
        constraints.unshift(where('category', '==', productData.category));
      }

      const q = query(pricingInsightsCollection, ...constraints);
      const querySnapshot = await getDocs(q);
      
      const insights: StoredPricingInsight[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        insights.push({
          id: doc.id,
          userId: data.userId,
          productTitle: data.productTitle,
          category: data.category,
          region: data.region,
          recommendedPrice: data.recommendedPrice,
          reasoning: data.reasoning,
          confidence: data.confidence,
          marketData: data.marketData,
          source: data.source,
          createdAt: data.createdAt.toDate(),
          appliedByUser: data.appliedByUser,
          userFeedback: data.userFeedback
        });
      });

      console.log(`Retrieved ${insights.length} stored pricing insights`);
      return insights;

    } catch (error) {
      console.error('Error retrieving stored pricing insights:', error);
      return [];
    }
  }

  // Private helper methods

  private analyzeMarketPricing(competitors: CompetitorData[]) {
    if (competitors.length === 0) {
      return {
        averagePrice: 0,
        medianPrice: 0,
        priceRange: { min: 0, max: 0 },
        competitorCount: 0,
        marketPosition: 'unknown',
        priceDistribution: { budget: 0, midRange: 0, premium: 0 }
      };
    }

    const prices = competitors.map(c => c.price).sort((a, b) => a - b);
    const averagePrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const medianPrice = prices.length % 2 === 0
      ? (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2
      : prices[Math.floor(prices.length / 2)];

    const min = prices[0];
    const max = prices[prices.length - 1];

    // Calculate price distribution
    const budgetThreshold = averagePrice * 0.8;
    const premiumThreshold = averagePrice * 1.2;

    const budget = prices.filter(p => p <= budgetThreshold).length / prices.length * 100;
    const premium = prices.filter(p => p >= premiumThreshold).length / prices.length * 100;
    const midRange = 100 - budget - premium;

    return {
      averagePrice,
      medianPrice,
      priceRange: { min, max },
      competitorCount: competitors.length,
      marketPosition: 'competitive',
      priceDistribution: {
        budget: Math.round(budget),
        midRange: Math.round(midRange),
        premium: Math.round(premium)
      }
    };
  }

  private async generatePricingStrategies(
    context: PricingContext,
    competitiveContext: CompetitiveContext,
    marketAnalysis: any
  ): Promise<PricingRecommendation[]> {
    const recommendations: PricingRecommendation[] = [];

    // If we have good database data, use it
    if (competitiveContext.similarProducts.length >= 3) {
      recommendations.push(...this.generateDatabasePricingStrategies(context, competitiveContext, marketAnalysis));
    } else {
      // Use AI fallback
      recommendations.push(...await this.generateAIPricingRecommendations(context, competitiveContext));
    }

    // Sort by confidence and return top recommendations
    return recommendations
      .filter(r => r.confidence >= this.MIN_CONFIDENCE_THRESHOLD)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 4); // Return top 4 recommendations
  }

  /**
   * Generate enhanced pricing strategies incorporating stored insights
   */
  private async generateEnhancedPricingStrategies(
    context: PricingContext,
    competitiveContext: CompetitiveContext,
    marketAnalysis: any,
    storedInsights: StoredPricingInsight[]
  ): Promise<PricingRecommendation[]> {
    // Start with base recommendations
    const baseRecommendations = await this.generatePricingStrategies(
      context,
      competitiveContext,
      marketAnalysis
    );

    // Enhance with stored insights if available
    if (storedInsights.length > 0) {
      console.log(`Enhancing recommendations with ${storedInsights.length} stored insights`);
      
      // Calculate average confidence from stored insights
      const avgStoredConfidence = storedInsights.reduce((sum, insight) => sum + insight.confidence, 0) / storedInsights.length;
      
      // Get successful pricing patterns from stored insights
      const successfulInsights = storedInsights.filter(insight => 
        insight.appliedByUser && insight.userFeedback === 'helpful'
      );

      if (successfulInsights.length > 0) {
        // Create a recommendation based on successful patterns
        const avgSuccessfulPrice = successfulInsights.reduce((sum, insight) => sum + insight.recommendedPrice, 0) / successfulInsights.length;
        
        const insightBasedRecommendation: PricingRecommendation = {
          price: Math.round(avgSuccessfulPrice),
          reasoning: `Based on ${successfulInsights.length} successful pricing decisions by similar sellers in your region. This price has proven effective for similar products.`,
          confidence: Math.min(90, avgStoredConfidence + 10), // Boost confidence for proven patterns
          priceType: 'recommended',
          expectedImpact: {
            visibility: 80,
            conversion: 75,
            profit: context.costPrice ? this.calculateProfitImpact(avgSuccessfulPrice, context.costPrice) : 70
          },
          dataSource: 'database',
          competitorCount: competitiveContext.similarProducts.length,
          marketPosition: this.calculateMarketPosition(avgSuccessfulPrice, competitiveContext.similarProducts)
        };

        // Add to recommendations if it's not too similar to existing ones
        const isDuplicate = baseRecommendations.some(rec => 
          Math.abs(rec.price - insightBasedRecommendation.price) / rec.price < 0.05 // Within 5%
        );

        if (!isDuplicate) {
          baseRecommendations.unshift(insightBasedRecommendation); // Add at the beginning
        }
      }

      // Adjust confidence scores based on stored insights
      baseRecommendations.forEach(rec => {
        const similarInsights = storedInsights.filter(insight => 
          Math.abs(insight.recommendedPrice - rec.price) / rec.price < 0.1 // Within 10%
        );

        if (similarInsights.length > 0) {
          const avgSimilarConfidence = similarInsights.reduce((sum, insight) => sum + insight.confidence, 0) / similarInsights.length;
          // Blend the confidence scores
          rec.confidence = Math.round((rec.confidence + avgSimilarConfidence) / 2);
          rec.reasoning += ` (Validated by ${similarInsights.length} similar pricing decisions)`;
        }
      });
    }

    // Sort by confidence and return top recommendations
    return baseRecommendations
      .filter(r => r.confidence >= this.MIN_CONFIDENCE_THRESHOLD)
      .sort((a, b) => b.confidence - a.confidence)
      .slice(0, 4); // Return top 4 recommendations
  }

  private generateDatabasePricingStrategies(
    context: PricingContext,
    competitiveContext: CompetitiveContext,
    marketAnalysis: any
  ): PricingRecommendation[] {
    const recommendations: PricingRecommendation[] = [];
    const { averagePrice, medianPrice, priceRange } = marketAnalysis;

    // Recommended price (market average)
    recommendations.push({
      price: Math.round(averagePrice),
      reasoning: `Based on analysis of ${competitiveContext.similarProducts.length} similar products, this price aligns with market average and offers good competitiveness.`,
      confidence: 85,
      priceType: 'recommended',
      expectedImpact: {
        visibility: 75,
        conversion: 70,
        profit: context.costPrice ? this.calculateProfitImpact(averagePrice, context.costPrice) : 60
      },
      dataSource: 'database',
      competitorCount: competitiveContext.similarProducts.length,
      marketPosition: 'competitive'
    });

    // Competitive price (slightly below average)
    const competitivePrice = Math.round(averagePrice * 0.95);
    recommendations.push({
      price: competitivePrice,
      reasoning: `Priced 5% below market average to increase competitiveness while maintaining healthy margins.`,
      confidence: 80,
      priceType: 'competitive',
      expectedImpact: {
        visibility: 80,
        conversion: 75,
        profit: context.costPrice ? this.calculateProfitImpact(competitivePrice, context.costPrice) : 55
      },
      dataSource: 'database',
      competitorCount: competitiveContext.similarProducts.length,
      marketPosition: 'competitive'
    });

    // Premium price (above average)
    if (averagePrice > priceRange.min * 1.5) { // Only suggest premium if there's room
      const premiumPrice = Math.round(averagePrice * 1.1);
      recommendations.push({
        price: premiumPrice,
        reasoning: `Premium pricing strategy for higher margins. Ensure your product offers superior value or features.`,
        confidence: 70,
        priceType: 'premium',
        expectedImpact: {
          visibility: 60,
          conversion: 55,
          profit: context.costPrice ? this.calculateProfitImpact(premiumPrice, context.costPrice) : 75
        },
        dataSource: 'database',
        competitorCount: competitiveContext.similarProducts.length,
        marketPosition: 'premium'
      });
    }

    // Budget price (below average)
    const budgetPrice = Math.round(Math.max(medianPrice * 0.9, priceRange.min * 1.05));
    recommendations.push({
      price: budgetPrice,
      reasoning: `Budget-friendly pricing to capture price-sensitive customers and increase market share.`,
      confidence: 75,
      priceType: 'budget',
      expectedImpact: {
        visibility: 85,
        conversion: 80,
        profit: context.costPrice ? this.calculateProfitImpact(budgetPrice, context.costPrice) : 40
      },
      dataSource: 'database',
      competitorCount: competitiveContext.similarProducts.length,
      marketPosition: 'budget'
    });

    return recommendations;
  }

  private generateFallbackPricingStrategies(
    context: PricingContext,
    competitiveContext: CompetitiveContext
  ): PricingRecommendation[] {
    const basePrice = context.productData.price || 100000; // Default base price
    const recommendations: PricingRecommendation[] = [];

    // Generate basic pricing strategies when no other data is available
    recommendations.push({
      price: basePrice,
      reasoning: 'Based on your input price. Consider researching competitor prices for better optimization.',
      confidence: 60,
      priceType: 'recommended',
      expectedImpact: { visibility: 50, conversion: 50, profit: 50 },
      dataSource: 'ai',
      competitorCount: 0,
      marketPosition: 'unknown'
    });

    return recommendations;
  }

  private extractPriceFromSuggestion(suggestion?: string): number {
    if (!suggestion) return 0;

    // Extract numeric value from suggestion string
    const priceMatch = suggestion.match(/[\d,]+/);
    if (priceMatch) {
      return parseInt(priceMatch[0].replace(/,/g, ''));
    }

    return 0;
  }

  private determinePriceType(price: number, competitors: CompetitorData[]): PricingRecommendation['priceType'] {
    if (competitors.length === 0) return 'recommended';

    const averagePrice = competitors.reduce((sum, c) => sum + c.price, 0) / competitors.length;

    if (price > averagePrice * 1.1) return 'premium';
    if (price < averagePrice * 0.9) return 'budget';
    if (price < averagePrice * 0.95) return 'competitive';
    return 'recommended';
  }

  private calculateMarketPosition(price: number, competitors: CompetitorData[]): string {
    if (competitors.length === 0) return 'unknown';

    const prices = competitors.map(c => c.price).sort((a, b) => a - b);
    const position = prices.findIndex(p => p >= price) / prices.length;

    if (position < 0.25) return 'budget';
    if (position < 0.75) return 'competitive';
    return 'premium';
  }

  private calculateProfitImpact(price: number, costPrice: number): number {
    const profit = price - costPrice;
    const margin = (profit / price) * 100;
    return Math.max(0, Math.min(100, margin));
  }

  private calculateDataQuality(
    competitors: CompetitorData[], 
    source: 'database' | 'ai' | 'hybrid',
    storedInsightsCount: number = 0
  ) {
    const sampleSize = competitors.length;
    let confidence = 50;

    if (source === 'database') {
      confidence = Math.min(95, 60 + (sampleSize * 5));
    } else if (source === 'hybrid') {
      confidence = Math.min(85, 50 + (sampleSize * 3));
    } else {
      confidence = 60; // AI fallback
    }

    // Boost confidence if we have stored insights
    if (storedInsightsCount > 0) {
      confidence = Math.min(95, confidence + (storedInsightsCount * 2));
    }

    return {
      source,
      freshness: 1, // Assume recent data for now
      confidence,
      sampleSize: sampleSize + storedInsightsCount
    };
  }

  private calculateAveragePrice(recommendations: PricingRecommendation[]): number {
    if (recommendations.length === 0) return 0;
    return recommendations.reduce((sum, r) => sum + r.price, 0) / recommendations.length;
  }

  private calculatePriceRange(recommendations: PricingRecommendation[]): { min: number; max: number } {
    if (recommendations.length === 0) return { min: 0, max: 0 };

    const prices = recommendations.map(r => r.price);
    return {
      min: Math.min(...prices),
      max: Math.max(...prices)
    };
  }

  /**
   * Update user feedback for a stored pricing insight
   */
  async updatePricingInsightFeedback(
    insightId: string,
    feedback: 'helpful' | 'not_helpful' | 'partially_helpful',
    appliedByUser: boolean = false
  ): Promise<void> {
    try {
      if (!db) {
        console.warn('Firebase not initialized, cannot update feedback');
        return;
      }

      const { doc, updateDoc } = await import('firebase/firestore');
      const insightRef = doc(db, 'pricingInsights', insightId);
      
      await updateDoc(insightRef, {
        userFeedback: feedback,
        appliedByUser,
        updatedAt: Timestamp.now()
      });

      console.log(`Updated pricing insight ${insightId} with feedback: ${feedback}`);

    } catch (error) {
      console.error('Error updating pricing insight feedback:', error);
    }
  }

  /**
   * Get pricing insights analytics for performance monitoring
   */
  async getPricingInsightsAnalytics(
    region?: JumiaRegion,
    category?: string,
    days: number = 30
  ): Promise<{
    totalInsights: number;
    appliedInsights: number;
    averageConfidence: number;
    feedbackDistribution: Record<string, number>;
    sourceDistribution: Record<string, number>;
  }> {
    try {
      if (!db) {
        console.warn('Firebase not initialized, cannot get analytics');
        return {
          totalInsights: 0,
          appliedInsights: 0,
          averageConfidence: 0,
          feedbackDistribution: {},
          sourceDistribution: {}
        };
      }

      const pricingInsightsCollection = collection(db, 'pricingInsights');
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - days);

      const constraints = [
        where('createdAt', '>=', Timestamp.fromDate(cutoffDate)),
        orderBy('createdAt', 'desc')
      ];

      if (region) {
        constraints.unshift(where('region', '==', region));
      }

      if (category) {
        constraints.unshift(where('category', '==', category));
      }

      const q = query(pricingInsightsCollection, ...constraints);
      const querySnapshot = await getDocs(q);
      
      const insights: StoredPricingInsight[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        insights.push({
          id: doc.id,
          userId: data.userId,
          productTitle: data.productTitle,
          category: data.category,
          region: data.region,
          recommendedPrice: data.recommendedPrice,
          reasoning: data.reasoning,
          confidence: data.confidence,
          marketData: data.marketData,
          source: data.source,
          createdAt: data.createdAt.toDate(),
          appliedByUser: data.appliedByUser,
          userFeedback: data.userFeedback
        });
      });

      // Calculate analytics
      const totalInsights = insights.length;
      const appliedInsights = insights.filter(i => i.appliedByUser).length;
      const averageConfidence = insights.length > 0 
        ? insights.reduce((sum, i) => sum + i.confidence, 0) / insights.length 
        : 0;

      const feedbackDistribution: Record<string, number> = {};
      const sourceDistribution: Record<string, number> = {};

      insights.forEach(insight => {
        if (insight.userFeedback) {
          feedbackDistribution[insight.userFeedback] = (feedbackDistribution[insight.userFeedback] || 0) + 1;
        }
        sourceDistribution[insight.source] = (sourceDistribution[insight.source] || 0) + 1;
      });

      return {
        totalInsights,
        appliedInsights,
        averageConfidence: Math.round(averageConfidence),
        feedbackDistribution,
        sourceDistribution
      };

    } catch (error) {
      console.error('Error getting pricing insights analytics:', error);
      return {
        totalInsights: 0,
        appliedInsights: 0,
        averageConfidence: 0,
        feedbackDistribution: {},
        sourceDistribution: {}
      };
    }
  }
}

export const pricingRecommendationGenerator = PricingRecommendationGenerator.getInstance();