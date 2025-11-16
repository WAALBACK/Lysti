import { scrapedDataService } from './scrapedDataService';
import { MarketplaceProduct, JumiaRegion } from '@/types/scraped-data';

export interface ContentAnalysisResult {
  titlePatterns: TitlePattern[];
  descriptionStructures: DescriptionStructure[];
  successfulFeatures: FeatureAnalysis[];
  performanceMetrics: PerformanceMetrics;
}

export interface TitlePattern {
  pattern: string;
  frequency: number;
  avgRating: number;
  avgReviewCount: number;
  examples: string[];
  successScore: number;
}

export interface DescriptionStructure {
  structure: string;
  frequency: number;
  avgLength: number;
  avgRating: number;
  avgReviewCount: number;
  examples: string[];
  successScore: number;
}

export interface FeatureAnalysis {
  feature: string;
  frequency: number;
  avgRating: number;
  avgReviewCount: number;
  categories: string[];
  successScore: number;
}

export interface PerformanceMetrics {
  totalProducts: number;
  avgRating: number;
  avgReviewCount: number;
  topPerformingProducts: MarketplaceProduct[];
  ratingDistribution: { [key: string]: number };
}

export interface ProductSuccessIndicators {
  rating: number;
  reviewCount: number;
  hasDiscount: boolean;
  isFlashSale: boolean;
  priceCompetitiveness: number;
}

export class CompetitorAnalysisService {
  
  /**
   * Analyze competitor product titles for successful patterns
   */
  async analyzeTitlePatterns(
    category?: string, 
    region?: JumiaRegion, 
    minRating = 4.0,
    minReviews = 10
  ): Promise<TitlePattern[]> {
    const products = await this.getQualityProducts(category, region, minRating, minReviews);
    
    const patterns = new Map<string, {
      count: number;
      ratings: number[];
      reviewCounts: number[];
      examples: string[];
    }>();

    products.forEach(product => {
      if (!product.title) return;

      const extractedPatterns = this.extractTitlePatterns(product.title);
      
      extractedPatterns.forEach(pattern => {
        if (!patterns.has(pattern)) {
          patterns.set(pattern, {
            count: 0,
            ratings: [],
            reviewCounts: [],
            examples: []
          });
        }
        
        const patternData = patterns.get(pattern)!;
        patternData.count++;
        if (product.verifiedRating) patternData.ratings.push(product.verifiedRating);
        if (product.reviewCount) patternData.reviewCounts.push(product.reviewCount);
        if (patternData.examples.length < 5) {
          patternData.examples.push(product.title);
        }
      });
    });

    return Array.from(patterns.entries())
      .map(([pattern, data]) => ({
        pattern,
        frequency: data.count,
        avgRating: data.ratings.length > 0 ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : 0,
        avgReviewCount: data.reviewCounts.length > 0 ? data.reviewCounts.reduce((a, b) => a + b, 0) / data.reviewCounts.length : 0,
        examples: data.examples,
        successScore: this.calculateSuccessScore(data.ratings, data.reviewCounts, data.count)
      }))
      .sort((a, b) => b.successScore - a.successScore);
  }

  /**
   * Analyze competitor product descriptions for successful structures
   */
  async analyzeDescriptionStructures(
    category?: string, 
    region?: JumiaRegion, 
    minRating = 4.0,
    minReviews = 10
  ): Promise<DescriptionStructure[]> {
    const products = await this.getQualityProducts(category, region, minRating, minReviews);
    
    const structures = new Map<string, {
      count: number;
      lengths: number[];
      ratings: number[];
      reviewCounts: number[];
      examples: string[];
    }>();

    products.forEach(product => {
      if (!product.description) return;

      const structure = this.analyzeDescriptionStructure(product.description);
      
      if (!structures.has(structure)) {
        structures.set(structure, {
          count: 0,
          lengths: [],
          ratings: [],
          reviewCounts: [],
          examples: []
        });
      }
      
      const structureData = structures.get(structure)!;
      structureData.count++;
      structureData.lengths.push(product.description.length);
      if (product.verifiedRating) structureData.ratings.push(product.verifiedRating);
      if (product.reviewCount) structureData.reviewCounts.push(product.reviewCount);
      if (structureData.examples.length < 3) {
        structureData.examples.push(product.description.substring(0, 200) + '...');
      }
    });

    return Array.from(structures.entries())
      .map(([structure, data]) => ({
        structure,
        frequency: data.count,
        avgLength: data.lengths.reduce((a, b) => a + b, 0) / data.lengths.length,
        avgRating: data.ratings.length > 0 ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : 0,
        avgReviewCount: data.reviewCounts.length > 0 ? data.reviewCounts.reduce((a, b) => a + b, 0) / data.reviewCounts.length : 0,
        examples: data.examples,
        successScore: this.calculateSuccessScore(data.ratings, data.reviewCounts, data.count)
      }))
      .sort((a, b) => b.successScore - a.successScore);
  }

  /**
   * Extract features from product descriptions and specifications
   */
  async analyzeSuccessfulFeatures(
    category?: string, 
    region?: JumiaRegion, 
    minRating = 4.0,
    minReviews = 10
  ): Promise<FeatureAnalysis[]> {
    const products = await this.getQualityProducts(category, region, minRating, minReviews);
    
    const features = new Map<string, {
      count: number;
      ratings: number[];
      reviewCounts: number[];
      categories: Set<string>;
    }>();

    products.forEach(product => {
      const extractedFeatures = this.extractProductFeatures(product);
      
      extractedFeatures.forEach(feature => {
        if (!features.has(feature)) {
          features.set(feature, {
            count: 0,
            ratings: [],
            reviewCounts: [],
            categories: new Set()
          });
        }
        
        const featureData = features.get(feature)!;
        featureData.count++;
        if (product.verifiedRating) featureData.ratings.push(product.verifiedRating);
        if (product.reviewCount) featureData.reviewCounts.push(product.reviewCount);
        if (product.category) featureData.categories.add(product.category);
      });
    });

    return Array.from(features.entries())
      .map(([feature, data]) => ({
        feature,
        frequency: data.count,
        avgRating: data.ratings.length > 0 ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : 0,
        avgReviewCount: data.reviewCounts.length > 0 ? data.reviewCounts.reduce((a, b) => a + b, 0) / data.reviewCounts.length : 0,
        categories: Array.from(data.categories),
        successScore: this.calculateSuccessScore(data.ratings, data.reviewCounts, data.count)
      }))
      .sort((a, b) => b.successScore - a.successScore);
  }

  /**
   * Analyze content success patterns based on ratings, reviews, and sales indicators
   */
  async analyzeContentSuccessPatterns(
    category?: string, 
    region?: JumiaRegion
  ): Promise<ContentAnalysisResult> {
    const [titlePatterns, descriptionStructures, successfulFeatures] = await Promise.all([
      this.analyzeTitlePatterns(category, region),
      this.analyzeDescriptionStructures(category, region),
      this.analyzeSuccessfulFeatures(category, region)
    ]);

    const performanceMetrics = await this.calculatePerformanceMetrics(category, region);

    return {
      titlePatterns,
      descriptionStructures,
      successfulFeatures,
      performanceMetrics
    };
  }

  /**
   * Get high-performing products based on quality criteria
   */
  private async getQualityProducts(
    category?: string, 
    region?: JumiaRegion, 
    minRating = 4.0,
    minReviews = 10
  ): Promise<MarketplaceProduct[]> {
    let products: MarketplaceProduct[] = [];

    if (category) {
      products = await scrapedDataService.getScrapedProductsByCategory(category, 100);
    } else if (region) {
      const marketplaceData = await scrapedDataService.getMarketplaceDataByRegion(region, 20);
      products = marketplaceData.flatMap(data => data.products);
    } else {
      // Get recent products from all regions
      const marketplaceData = await scrapedDataService.getMarketplaceDataByUserId('', undefined, 20);
      products = marketplaceData.flatMap(data => data.products);
    }

    return products.filter(product => {
      const rating = product.verifiedRating || 0;
      const reviews = product.reviewCount || 0;
      return rating >= minRating && reviews >= minReviews;
    });
  }

  /**
   * Extract title patterns using regex and keyword analysis
   */
  private extractTitlePatterns(title: string): string[] {
    const patterns: string[] = [];
    const lowerTitle = title.toLowerCase();

    // Brand patterns
    const brandMatch = lowerTitle.match(/^(\w+)\s+/);
    if (brandMatch) patterns.push(`Brand: ${brandMatch[1]}`);

    // Model/Version patterns
    const modelMatch = lowerTitle.match(/(\w+\s*\d+|\d+\w+)/);
    if (modelMatch) patterns.push(`Model Pattern: ${modelMatch[1]}`);

    // Adjective patterns
    const adjectives = ['premium', 'professional', 'advanced', 'smart', 'wireless', 'portable', 'digital', 'original', 'genuine'];
    adjectives.forEach(adj => {
      if (lowerTitle.includes(adj)) patterns.push(`Adjective: ${adj}`);
    });

    // Size/Capacity patterns
    const sizeMatch = lowerTitle.match(/(\d+(?:gb|tb|inch|"|ml|l|kg|g|mm|cm))/);
    if (sizeMatch) patterns.push(`Size/Capacity: ${sizeMatch[1]}`);

    // Color patterns
    const colors = ['black', 'white', 'red', 'blue', 'green', 'silver', 'gold', 'pink', 'grey', 'gray'];
    colors.forEach(color => {
      if (lowerTitle.includes(color)) patterns.push(`Color: ${color}`);
    });

    // Feature patterns
    const features = ['waterproof', 'bluetooth', 'wifi', 'usb', 'hd', '4k', 'led', 'lcd'];
    features.forEach(feature => {
      if (lowerTitle.includes(feature)) patterns.push(`Feature: ${feature}`);
    });

    return patterns;
  }

  /**
   * Analyze description structure patterns
   */
  private analyzeDescriptionStructure(description: string): string {
    const sentences = description.split(/[.!?]+/).filter(s => s.trim().length > 0);
    const paragraphs = description.split(/\n\s*\n/).filter(p => p.trim().length > 0);
    
    let structure = '';
    
    // Length category
    if (description.length < 100) structure += 'Short ';
    else if (description.length < 300) structure += 'Medium ';
    else structure += 'Long ';

    // Structure type
    if (paragraphs.length > 1) structure += 'Multi-paragraph ';
    else structure += 'Single-paragraph ';

    // Content patterns
    if (description.includes('•') || description.includes('-') || description.includes('*')) {
      structure += 'Bulleted ';
    }
    
    if (description.match(/\d+\s*x\s*\d+/)) {
      structure += 'With-dimensions ';
    }

    if (description.toLowerCase().includes('warranty') || description.toLowerCase().includes('guarantee')) {
      structure += 'With-warranty ';
    }

    return structure.trim() || 'Basic';
  }

  /**
   * Extract features from product data
   */
  private extractProductFeatures(product: MarketplaceProduct): string[] {
    const features: string[] = [];

    // Main features
    if (product.mainFeatures) {
      features.push(...product.mainFeatures);
    }

    // Key features
    if (product.keyFeatures) {
      features.push(...product.keyFeatures);
    }

    // Specifications
    if (product.specifications) {
      features.push(...Object.values(product.specifications));
    }

    // Technical sheet
    if (product.technicalSheet) {
      features.push(...Object.values(product.technicalSheet));
    }

    // Extract features from description
    if (product.description) {
      const descFeatures = this.extractFeaturesFromText(product.description);
      features.push(...descFeatures);
    }

    return features
      .filter(feature => typeof feature === 'string' && feature.trim().length > 0)
      .map(feature => feature.trim().toLowerCase())
      .filter((feature, index, array) => array.indexOf(feature) === index); // Remove duplicates
  }

  /**
   * Extract features from text using pattern matching
   */
  private extractFeaturesFromText(text: string): string[] {
    const features: string[] = [];
    const lowerText = text.toLowerCase();

    // Common feature patterns
    const featurePatterns = [
      /(\d+(?:gb|tb|mb))/g, // Storage
      /(\d+(?:mp|megapixel))/g, // Camera
      /(\d+(?:inch|"))/g, // Screen size
      /(\d+(?:mah|ah))/g, // Battery
      /(waterproof|water resistant)/g,
      /(bluetooth|wifi|wireless)/g,
      /(fast charging|quick charge)/g,
      /(dual sim|dual camera)/g,
      /(fingerprint|face unlock)/g,
      /(android|ios|windows)/g
    ];

    featurePatterns.forEach(pattern => {
      const matches = lowerText.match(pattern);
      if (matches) {
        features.push(...matches);
      }
    });

    return features;
  }

  /**
   * Calculate success score based on ratings, reviews, and frequency
   */
  private calculateSuccessScore(ratings: number[], reviewCounts: number[], frequency: number): number {
    const avgRating = ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 0;
    const avgReviews = reviewCounts.length > 0 ? reviewCounts.reduce((a, b) => a + b, 0) / reviewCounts.length : 0;
    
    // Weighted score: 40% rating, 30% review count, 30% frequency
    const ratingScore = (avgRating / 5) * 40;
    const reviewScore = Math.min(avgReviews / 100, 1) * 30; // Cap at 100 reviews for scoring
    const frequencyScore = Math.min(frequency / 10, 1) * 30; // Cap at 10 occurrences for scoring
    
    return Math.round(ratingScore + reviewScore + frequencyScore);
  }

  /**
   * Calculate overall performance metrics
   */
  private async calculatePerformanceMetrics(
    category?: string, 
    region?: JumiaRegion
  ): Promise<PerformanceMetrics> {
    const products = await this.getQualityProducts(category, region, 0, 0); // Get all products

    const totalProducts = products.length;
    const avgRating = products.reduce((sum, p) => sum + (p.verifiedRating || 0), 0) / totalProducts;
    const avgReviewCount = products.reduce((sum, p) => sum + (p.reviewCount || 0), 0) / totalProducts;

    // Top performing products (top 10% by combined rating and review score)
    const scoredProducts = products.map(product => ({
      ...product,
      performanceScore: ((product.verifiedRating || 0) * 0.7) + (Math.min((product.reviewCount || 0) / 50, 1) * 0.3)
    }));

    const topPerformingProducts = scoredProducts
      .sort((a, b) => b.performanceScore - a.performanceScore)
      .slice(0, Math.max(1, Math.floor(totalProducts * 0.1)));

    // Rating distribution
    const ratingDistribution: { [key: string]: number } = {};
    products.forEach(product => {
      const rating = Math.floor(product.verifiedRating || 0);
      const key = `${rating}-${rating + 1}`;
      ratingDistribution[key] = (ratingDistribution[key] || 0) + 1;
    });

    return {
      totalProducts,
      avgRating,
      avgReviewCount,
      topPerformingProducts,
      ratingDistribution
    };
  }
}

export const competitorAnalysisService = new CompetitorAnalysisService();