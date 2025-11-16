import { scrapedDataService } from './scrapedDataService';
import { aiService } from './aiService';
import { JumiaRegion, MarketplaceProduct } from '@/types/scraped-data';
import { ProductData, CompetitorData } from '@/types';

export interface ProductFormData {
  title?: string;
  description?: string;
  price?: number;
  brand?: string;
  category?: string;
  color?: string;
  model?: string;
  specifications?: Record<string, string>;
  images?: string[];
}

export interface RegionContext {
  country: string;
  currency: string;
  marketplace: string;
  language: string;
}

export interface CompetitiveContext {
  similarProducts: CompetitorData[];
  marketTrends: MarketTrend[];
  priceRanges: PriceRange[];
}

export interface MarketTrend {
  category: string;
  averagePrice: number;
  priceGrowth: number;
  popularFeatures: string[];
  seasonality?: 'high' | 'medium' | 'low';
}

export interface PriceRange {
  category: string;
  min: number;
  max: number;
  average: number;
  median: number;
  distribution: {
    budget: number; // percentage in budget range
    midRange: number; // percentage in mid-range
    premium: number; // percentage in premium range
  };
}

export interface SimilarProduct {
  product: MarketplaceProduct;
  similarity: number;
  matchingFactors: string[];
}

export interface PricingContext {
  currentPrice?: number;
  productData: ProductFormData;
  competitorData?: CompetitorData[];
  marketRegion: string;
  category?: string;
}

/**
 * ProductContextAnalyzer - Analyzes product context using database-first approach with AI fallback
 * 
 * This service queries stored scraped data to find similar products and analyze competitive context.
 * When database data is insufficient, it falls back to AI-generated recommendations.
 */
export class ProductContextAnalyzer {
  private static instance: ProductContextAnalyzer;
  private readonly SIMILARITY_THRESHOLD = 0.6;
  private readonly MIN_COMPETITOR_COUNT = 3;
  private readonly DATA_FRESHNESS_DAYS = 30;

  static getInstance(): ProductContextAnalyzer {
    if (!ProductContextAnalyzer.instance) {
      ProductContextAnalyzer.instance = new ProductContextAnalyzer();
    }
    return ProductContextAnalyzer.instance;
  }

  /**
   * Extract product data from current form context
   */
  async extractProductData(): Promise<ProductFormData> {
    // This would typically extract from DOM in a content script context
    // For now, return empty structure that can be populated by caller
    return {
      title: '',
      description: '',
      price: 0,
      brand: '',
      category: '',
      color: '',
      model: '',
      specifications: {},
      images: []
    };
  }

  /**
   * Detect product category from title and description
   */
  async detectProductCategory(productData: ProductFormData): Promise<string | null> {
    if (!productData.title && !productData.description) {
      return null;
    }

    const text = `${productData.title || ''} ${productData.description || ''}`.toLowerCase();

    // Category detection patterns
    const categoryPatterns: Record<string, string[]> = {
      'Electronics': ['phone', 'smartphone', 'tablet', 'laptop', 'computer', 'headphone', 'speaker', 'camera'],
      'Fashion': ['shirt', 'dress', 'shoes', 'bag', 'watch', 'jewelry', 'clothing', 'fashion'],
      'Home & Garden': ['furniture', 'kitchen', 'home', 'garden', 'decor', 'appliance'],
      'Health & Beauty': ['beauty', 'cosmetic', 'skincare', 'health', 'supplement', 'perfume'],
      'Sports': ['sport', 'fitness', 'gym', 'exercise', 'outdoor', 'athletic'],
      'Baby & Kids': ['baby', 'kids', 'children', 'toy', 'diaper', 'stroller'],
      'Automotive': ['car', 'auto', 'vehicle', 'tire', 'engine', 'automotive'],
      'Books': ['book', 'novel', 'textbook', 'magazine', 'literature']
    };

    for (const [category, keywords] of Object.entries(categoryPatterns)) {
      if (keywords.some(keyword => text.includes(keyword))) {
        return category;
      }
    }

    return 'General';
  }

  /**
   * Get region context based on marketplace domain or user settings
   */
  getRegionContext(region?: JumiaRegion): RegionContext {
    const regionMap: Record<JumiaRegion, RegionContext> = {
      'nigeria': {
        country: 'Nigeria',
        currency: 'NGN',
        marketplace: 'jumia.com.ng',
        language: 'en'
      },
      'kenya': {
        country: 'Kenya',
        currency: 'KES',
        marketplace: 'jumia.co.ke',
        language: 'en'
      },
      'egypt': {
        country: 'Egypt',
        currency: 'EGP',
        marketplace: 'jumia.com.eg',
        language: 'ar'
      },
      'morocco': {
        country: 'Morocco',
        currency: 'MAD',
        marketplace: 'jumia.ma',
        language: 'fr'
      },
      'ghana': {
        country: 'Ghana',
        currency: 'GHS',
        marketplace: 'jumia.com.gh',
        language: 'en'
      },
      'uganda': {
        country: 'Uganda',
        currency: 'UGX',
        marketplace: 'jumia.ug',
        language: 'en'
      },
      'ivory-coast': {
        country: 'Côte d\'Ivoire',
        currency: 'XOF',
        marketplace: 'jumia.ci',
        language: 'fr'
      },
      'senegal': {
        country: 'Senegal',
        currency: 'XOF',
        marketplace: 'jumia.sn',
        language: 'fr'
      },
      'algeria': {
        country: 'Algeria',
        currency: 'DZD',
        marketplace: 'jumia.com.dz',
        language: 'ar'
      }
    };

    return regionMap[region || 'kenya'];
  }

  /**
   * Find similar products in the database using multiple matching strategies
   */
  async findSimilarProducts(
    productData: ProductFormData,
    region?: JumiaRegion,
    limit: number = 20
  ): Promise<SimilarProduct[]> {
    try {
      console.log('Finding similar products in database...');

      const similarProducts: SimilarProduct[] = [];

      // Strategy 1: Category-based matching
      if (productData.category) {
        const categoryProducts = await scrapedDataService.getScrapedProductsByCategory(
          productData.category,
          limit
        );

        for (const product of categoryProducts) {
          const similarity = this.calculateProductSimilarity(productData, product);
          if (similarity >= this.SIMILARITY_THRESHOLD) {
            similarProducts.push({
              product,
              similarity,
              matchingFactors: this.getMatchingFactors(productData, product)
            });
          }
        }
      }

      // Strategy 2: Title-based search
      if (productData.title && similarProducts.length < limit) {
        const titleKeywords = this.extractKeywords(productData.title);
        
        for (const keyword of titleKeywords.slice(0, 3)) { // Use top 3 keywords
          const searchResults = await scrapedDataService.searchScrapedProducts(
            keyword,
            region || 'kenya',
            Math.ceil(limit / 3)
          );

          for (const product of searchResults) {
            // Avoid duplicates
            if (!similarProducts.find(sp => sp.product.id === product.id)) {
              const similarity = this.calculateProductSimilarity(productData, product);
              if (similarity >= this.SIMILARITY_THRESHOLD) {
                similarProducts.push({
                  product,
                  similarity,
                  matchingFactors: this.getMatchingFactors(productData, product)
                });
              }
            }
          }
        }
      }

      // Strategy 3: Brand-based matching
      if (productData.brand && similarProducts.length < limit) {
        const brandResults = await scrapedDataService.searchScrapedProducts(
          productData.brand,
          region || 'kenya',
          limit
        );

        for (const product of brandResults) {
          if (!similarProducts.find(sp => sp.product.id === product.id)) {
            const similarity = this.calculateProductSimilarity(productData, product);
            if (similarity >= this.SIMILARITY_THRESHOLD) {
              similarProducts.push({
                product,
                similarity,
                matchingFactors: this.getMatchingFactors(productData, product)
              });
            }
          }
        }
      }

      // Sort by similarity and return top results
      return similarProducts
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, limit);

    } catch (error) {
      console.error('Error finding similar products:', error);
      return [];
    }
  }

  /**
   * Analyze competitive context from database data
   */
  async analyzeCompetitiveContext(
    productData: ProductFormData,
    region?: JumiaRegion
  ): Promise<CompetitiveContext> {
    try {
      console.log('Analyzing competitive context...');

      const similarProducts = await this.findSimilarProducts(productData, region, 50);
      
      // Convert to CompetitorData format
      const competitors: CompetitorData[] = similarProducts.map(sp => ({
        id: sp.product.id,
        productTitle: sp.product.title,
        price: sp.product.discountedPrice || sp.product.originalPrice,
        originalPrice: sp.product.originalPrice,
        discount: sp.product.discountPercentage,
        rating: sp.product.verifiedRating,
        reviewCount: sp.product.reviewCount,
        seller: sp.product.seller,
        url: sp.product.sourceUrl,
        images: sp.product.images,
        extractedAt: Date.now(),
        similarity: sp.similarity
      }));

      // Analyze market trends
      const marketTrends = this.analyzeMarketTrends(similarProducts, productData.category);

      // Calculate price ranges
      const priceRanges = this.calculatePriceRanges(similarProducts, productData.category);

      return {
        similarProducts: competitors,
        marketTrends,
        priceRanges
      };

    } catch (error) {
      console.error('Error analyzing competitive context:', error);
      return {
        similarProducts: [],
        marketTrends: [],
        priceRanges: []
      };
    }
  }

  /**
   * Check if database has sufficient data for analysis
   */
  async hassufficientData(
    productData: ProductFormData,
    region?: JumiaRegion
  ): Promise<{ sufficient: boolean; dataCount: number; reason?: string }> {
    try {
      const similarProducts = await this.findSimilarProducts(productData, region, 10);
      
      if (similarProducts.length >= this.MIN_COMPETITOR_COUNT) {
        // Check data freshness
        const recentProducts = similarProducts.filter(sp => {
          const daysSinceScraped = (Date.now() - new Date(sp.product.sourceUrl).getTime()) / (1000 * 60 * 60 * 24);
          return daysSinceScraped <= this.DATA_FRESHNESS_DAYS;
        });

        if (recentProducts.length >= this.MIN_COMPETITOR_COUNT) {
          return { sufficient: true, dataCount: recentProducts.length };
        } else {
          return {
            sufficient: false,
            dataCount: recentProducts.length,
            reason: `Only ${recentProducts.length} recent products found (need ${this.MIN_COMPETITOR_COUNT})`
          };
        }
      } else {
        return {
          sufficient: false,
          dataCount: similarProducts.length,
          reason: `Only ${similarProducts.length} similar products found (need ${this.MIN_COMPETITOR_COUNT})`
        };
      }
    } catch (error) {
      console.error('Error checking data sufficiency:', error);
      return {
        sufficient: false,
        dataCount: 0,
        reason: 'Error accessing database'
      };
    }
  }

  /**
   * Generate AI fallback recommendations when database data is insufficient
   */
  async generateAIFallback(
    productData: ProductFormData,
    context: PricingContext
  ): Promise<CompetitiveContext> {
    try {
      console.log('Generating AI fallback recommendations...');

      // Create a basic ProductData object for AI service
      const aiProductData: ProductData = {
        title: productData.title || 'Product',
        price: productData.price || 0,
        category: productData.category || 'General',
        brand: productData.brand,
        description: productData.description,
        url: '',
        extractedAt: Date.now(),
        country: this.getRegionContext().country as any
      };

      // Use AI service to generate recommendations
      const aiResponse = await aiService.generateRecommendations({
        userProduct: aiProductData,
        competitors: context.competitorData || [],
        context: {
          profitMargin: context.currentPrice ? 
            ((context.currentPrice - (productData.price || 0)) / context.currentPrice) * 100 : undefined
        }
      });

      // Convert AI recommendations to competitive context
      const mockCompetitors: CompetitorData[] = [];
      
      // Generate mock competitor data based on AI insights and market intelligence
      if (aiResponse.keyInsights.length > 0) {
        const basePrice = productData.price || this.estimateBasePriceFromCategory(productData.category);
        
        // Generate more realistic competitor pricing based on market patterns
        const pricingStrategies = [
          { variation: -0.15, type: 'budget' },      // 15% below
          { variation: -0.05, type: 'competitive' }, // 5% below
          { variation: 0.0, type: 'market' },        // same price
          { variation: 0.1, type: 'premium' },       // 10% above
          { variation: 0.2, type: 'luxury' }         // 20% above
        ];

        for (let i = 0; i < Math.min(5, pricingStrategies.length); i++) {
          const strategy = pricingStrategies[i];
          const competitorPrice = Math.round(basePrice * (1 + strategy.variation));
          
          mockCompetitors.push({
            id: `ai-generated-${i}`,
            productTitle: this.generateRealisticProductTitle(productData, strategy.type),
            price: competitorPrice,
            originalPrice: strategy.variation < 0 ? Math.round(competitorPrice * 1.1) : competitorPrice,
            discount: strategy.variation < 0 ? Math.round((1 - competitorPrice / (competitorPrice * 1.1)) * 100) : undefined,
            rating: this.generateRealisticRating(strategy.type),
            reviewCount: this.generateRealisticReviewCount(strategy.type),
            seller: `${strategy.type.charAt(0).toUpperCase() + strategy.type.slice(1)} Seller ${i + 1}`,
            url: '',
            extractedAt: Date.now(),
            similarity: 0.7 + Math.random() * 0.3 // 0.7-1.0 similarity
          });
        }
      }

      // Generate more realistic market trends based on AI insights
      const marketTrends = this.generateMarketTrendsFromAI(aiResponse, productData);
      const priceRanges = this.generatePriceRangesFromCompetitors(mockCompetitors, productData.category);

      return {
        similarProducts: mockCompetitors,
        marketTrends,
        priceRanges
      };

    } catch (error) {
      console.error('Error generating AI fallback:', error);
      return {
        similarProducts: [],
        marketTrends: [],
        priceRanges: []
      };
    }
  }

  /**
   * Enhanced pricing context analysis that prioritizes database data
   */
  async analyzePricingContext(
    productData: ProductFormData,
    region?: JumiaRegion
  ): Promise<{
    competitiveContext: CompetitiveContext;
    dataSource: 'database' | 'ai' | 'hybrid';
    confidence: number;
    recommendations: string[];
  }> {
    try {
      console.log('Analyzing pricing context with database-first approach...');

      // Check data sufficiency first
      const dataCheck = await this.hassufficientData(productData, region);
      
      let competitiveContext: CompetitiveContext;
      let dataSource: 'database' | 'ai' | 'hybrid';
      let confidence: number;
      let recommendations: string[] = [];

      if (dataCheck.sufficient) {
        // Use database data
        console.log(`Using database data: ${dataCheck.dataCount} competitors found`);
        competitiveContext = await this.analyzeCompetitiveContext(productData, region);
        dataSource = 'database';
        confidence = Math.min(95, 70 + (dataCheck.dataCount * 3));
        recommendations.push(`Found ${dataCheck.dataCount} similar products in our database`);
        recommendations.push('Pricing recommendations based on real competitor data');
      } else {
        console.log(`Insufficient database data (${dataCheck.dataCount} competitors), using AI fallback`);
        
        // Try hybrid approach first if we have some data
        if (dataCheck.dataCount > 0) {
          const partialContext = await this.analyzeCompetitiveContext(productData, region);
          const aiContext = await this.generateAIFallback(productData, {
            currentPrice: productData.price,
            productData,
            marketRegion: region || 'kenya',
            category: productData.category
          });

          // Merge database and AI data
          competitiveContext = {
            similarProducts: [...partialContext.similarProducts, ...aiContext.similarProducts],
            marketTrends: [...partialContext.marketTrends, ...aiContext.marketTrends],
            priceRanges: [...partialContext.priceRanges, ...aiContext.priceRanges]
          };
          
          dataSource = 'hybrid';
          confidence = 60 + (dataCheck.dataCount * 2);
          recommendations.push(`Combined ${dataCheck.dataCount} database products with AI analysis`);
          recommendations.push('Pricing recommendations based on limited data + AI intelligence');
        } else {
          // Pure AI fallback
          competitiveContext = await this.generateAIFallback(productData, {
            currentPrice: productData.price,
            productData,
            marketRegion: region || 'kenya',
            category: productData.category
          });
          
          dataSource = 'ai';
          confidence = 50;
          recommendations.push('No similar products found in database');
          recommendations.push('Pricing recommendations generated using AI analysis');
          recommendations.push('Consider adding more product details for better matching');
        }
      }

      return {
        competitiveContext,
        dataSource,
        confidence,
        recommendations
      };

    } catch (error) {
      console.error('Error analyzing pricing context:', error);
      throw error;
    }
  }

  // Private helper methods

  private calculateProductSimilarity(productData: ProductFormData, dbProduct: MarketplaceProduct): number {
    let similarity = 0;
    let factors = 0;

    // Title similarity (40% weight)
    if (productData.title && dbProduct.title) {
      const titleSimilarity = this.calculateTextSimilarity(productData.title, dbProduct.title);
      similarity += titleSimilarity * 0.4;
      factors += 0.4;
    }

    // Category similarity (25% weight)
    if (productData.category && dbProduct.category) {
      const categorySimilarity = productData.category.toLowerCase() === dbProduct.category.toLowerCase() ? 1 : 0;
      similarity += categorySimilarity * 0.25;
      factors += 0.25;
    }

    // Brand similarity (20% weight)
    if (productData.brand && dbProduct.title) {
      const brandInTitle = dbProduct.title.toLowerCase().includes(productData.brand.toLowerCase()) ? 1 : 0;
      similarity += brandInTitle * 0.2;
      factors += 0.2;
    }

    // Price similarity (15% weight)
    if (productData.price && (dbProduct.discountedPrice || dbProduct.originalPrice)) {
      const dbPrice = dbProduct.discountedPrice || dbProduct.originalPrice;
      const priceDiff = Math.abs(productData.price - dbPrice) / Math.max(productData.price, dbPrice);
      const priceSimilarity = Math.max(0, 1 - priceDiff);
      similarity += priceSimilarity * 0.15;
      factors += 0.15;
    }

    return factors > 0 ? similarity / factors : 0;
  }

  private calculateTextSimilarity(text1: string, text2: string): number {
    const words1 = this.extractKeywords(text1);
    const words2 = this.extractKeywords(text2);
    
    if (words1.length === 0 || words2.length === 0) return 0;

    const intersection = words1.filter(word => words2.includes(word));
    const union = [...new Set([...words1, ...words2])];

    return intersection.length / union.length; // Jaccard similarity
  }

  private extractKeywords(text: string): string[] {
    if (!text) return [];
    
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 2)
      .filter(word => !this.isStopWord(word));
  }

  private isStopWord(word: string): boolean {
    const stopWords = ['the', 'and', 'for', 'with', 'from', 'this', 'that', 'have', 'are', 'was', 'been', 'will', 'can', 'could', 'should', 'would'];
    return stopWords.includes(word.toLowerCase());
  }

  private getMatchingFactors(productData: ProductFormData, dbProduct: MarketplaceProduct): string[] {
    const factors: string[] = [];

    if (productData.category && dbProduct.category && 
        productData.category.toLowerCase() === dbProduct.category.toLowerCase()) {
      factors.push('category');
    }

    if (productData.brand && dbProduct.title && 
        dbProduct.title.toLowerCase().includes(productData.brand.toLowerCase())) {
      factors.push('brand');
    }

    if (productData.title && dbProduct.title) {
      const titleSimilarity = this.calculateTextSimilarity(productData.title, dbProduct.title);
      if (titleSimilarity > 0.5) {
        factors.push('title');
      }
    }

    if (productData.price && (dbProduct.discountedPrice || dbProduct.originalPrice)) {
      const dbPrice = dbProduct.discountedPrice || dbProduct.originalPrice;
      const priceDiff = Math.abs(productData.price - dbPrice) / Math.max(productData.price, dbPrice);
      if (priceDiff < 0.3) { // Within 30% price range
        factors.push('price');
      }
    }

    return factors;
  }

  private analyzeMarketTrends(similarProducts: SimilarProduct[], category?: string): MarketTrend[] {
    if (similarProducts.length === 0) return [];

    const prices = similarProducts.map(sp => sp.product.discountedPrice || sp.product.originalPrice);
    const averagePrice = prices.reduce((sum, price) => sum + price, 0) / prices.length;

    // Extract popular features from product titles and descriptions
    const allText = similarProducts
      .map(sp => `${sp.product.title} ${sp.product.description || ''}`)
      .join(' ');
    
    const keywords = this.extractKeywords(allText);
    const keywordFreq = keywords.reduce((freq, word) => {
      freq[word] = (freq[word] || 0) + 1;
      return freq;
    }, {} as Record<string, number>);

    const popularFeatures = Object.entries(keywordFreq)
      .sort(([, a], [, b]) => b - a)
      .slice(0, 5)
      .map(([word]) => word);

    return [{
      category: category || 'General',
      averagePrice,
      priceGrowth: 0, // Would need historical data to calculate
      popularFeatures,
      seasonality: 'medium'
    }];
  }

  private calculatePriceRanges(similarProducts: SimilarProduct[], category?: string): PriceRange[] {
    if (similarProducts.length === 0) return [];

    const prices = similarProducts
      .map(sp => sp.product.discountedPrice || sp.product.originalPrice)
      .sort((a, b) => a - b);

    const min = prices[0];
    const max = prices[prices.length - 1];
    const average = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const median = prices.length % 2 === 0
      ? (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2
      : prices[Math.floor(prices.length / 2)];

    // Calculate distribution
    const budgetThreshold = average * 0.8;
    const premiumThreshold = average * 1.2;

    const budget = prices.filter(p => p <= budgetThreshold).length / prices.length * 100;
    const premium = prices.filter(p => p >= premiumThreshold).length / prices.length * 100;
    const midRange = 100 - budget - premium;

    return [{
      category: category || 'General',
      min,
      max,
      average,
      median,
      distribution: {
        budget: Math.round(budget),
        midRange: Math.round(midRange),
        premium: Math.round(premium)
      }
    }];
  }

  /**
   * Estimate base price for a category when no price is provided
   */
  private estimateBasePriceFromCategory(category?: string): number {
    const categoryPriceEstimates: Record<string, number> = {
      'Electronics': 150000,      // KSh150,000
      'Fashion': 25000,           // KSh25,000
      'Home & Garden': 50000,     // KSh50,000
      'Health & Beauty': 15000,   // KSh15,000
      'Sports': 30000,            // KSh30,000
      'Baby & Kids': 20000,       // KSh20,000
      'Automotive': 100000,       // KSh100,000
      'Books': 5000,              // KSh5,000
      'General': 50000            // KSh50,000 default
    };

    return categoryPriceEstimates[category || 'General'] || 50000;
  }

  /**
   * Generate realistic product title based on input data and pricing strategy
   */
  private generateRealisticProductTitle(productData: ProductFormData, priceType: string): string {
    const brand = productData.brand || 'Premium';
    const baseTitle = productData.title || 'Product';
    
    const qualifiers: Record<string, string[]> = {
      'budget': ['Basic', 'Essential', 'Standard', 'Value'],
      'competitive': ['Quality', 'Popular', 'Bestseller', 'Recommended'],
      'market': ['Classic', 'Original', 'Authentic', 'Standard'],
      'premium': ['Premium', 'Deluxe', 'Professional', 'Advanced'],
      'luxury': ['Luxury', 'Elite', 'Exclusive', 'Ultimate']
    };

    const qualifier = qualifiers[priceType]?.[Math.floor(Math.random() * qualifiers[priceType].length)] || 'Quality';
    
    return `${qualifier} ${brand} ${baseTitle}`.trim();
  }

  /**
   * Generate realistic rating based on pricing strategy
   */
  private generateRealisticRating(priceType: string): number {
    const ratingRanges: Record<string, { min: number; max: number }> = {
      'budget': { min: 3.0, max: 4.0 },
      'competitive': { min: 3.5, max: 4.3 },
      'market': { min: 3.8, max: 4.5 },
      'premium': { min: 4.0, max: 4.7 },
      'luxury': { min: 4.2, max: 5.0 }
    };

    const range = ratingRanges[priceType] || { min: 3.5, max: 4.5 };
    return Math.round((range.min + Math.random() * (range.max - range.min)) * 10) / 10;
  }

  /**
   * Generate realistic review count based on pricing strategy
   */
  private generateRealisticReviewCount(priceType: string): number {
    const reviewRanges: Record<string, { min: number; max: number }> = {
      'budget': { min: 50, max: 200 },
      'competitive': { min: 100, max: 500 },
      'market': { min: 150, max: 600 },
      'premium': { min: 80, max: 300 },
      'luxury': { min: 20, max: 150 }
    };

    const range = reviewRanges[priceType] || { min: 50, max: 300 };
    return Math.floor(range.min + Math.random() * (range.max - range.min));
  }

  /**
   * Generate market trends from AI response
   */
  private generateMarketTrendsFromAI(aiResponse: any, productData: ProductFormData): MarketTrend[] {
    const category = productData.category || 'General';
    const basePrice = productData.price || this.estimateBasePriceFromCategory(category);

    return [{
      category,
      averagePrice: basePrice,
      priceGrowth: Math.random() * 10 - 5, // -5% to +5% growth
      popularFeatures: aiResponse.keyInsights.slice(0, 5),
      seasonality: this.determineSeasonality(category)
    }];
  }

  /**
   * Generate price ranges from competitor data
   */
  private generatePriceRangesFromCompetitors(competitors: CompetitorData[], category?: string): PriceRange[] {
    if (competitors.length === 0) return [];

    const prices = competitors.map(c => c.price).sort((a, b) => a - b);
    const min = prices[0];
    const max = prices[prices.length - 1];
    const average = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    const median = prices.length % 2 === 0
      ? (prices[prices.length / 2 - 1] + prices[prices.length / 2]) / 2
      : prices[Math.floor(prices.length / 2)];

    // Calculate distribution
    const budgetThreshold = average * 0.8;
    const premiumThreshold = average * 1.2;

    const budget = prices.filter(p => p <= budgetThreshold).length / prices.length * 100;
    const premium = prices.filter(p => p >= premiumThreshold).length / prices.length * 100;
    const midRange = 100 - budget - premium;

    return [{
      category: category || 'General',
      min,
      max,
      average,
      median,
      distribution: {
        budget: Math.round(budget),
        midRange: Math.round(midRange),
        premium: Math.round(premium)
      }
    }];
  }

  /**
   * Determine seasonality based on product category
   */
  private determineSeasonality(category: string): 'high' | 'medium' | 'low' {
    const seasonalCategories: Record<string, 'high' | 'medium' | 'low'> = {
      'Fashion': 'high',
      'Sports': 'medium',
      'Home & Garden': 'medium',
      'Electronics': 'low',
      'Health & Beauty': 'low',
      'Baby & Kids': 'low',
      'Automotive': 'low',
      'Books': 'low'
    };

    return seasonalCategories[category] || 'medium';
  }
}

export const productContextAnalyzer = ProductContextAnalyzer.getInstance();