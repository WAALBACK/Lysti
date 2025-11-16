import { scrapedDataService } from './scrapedDataService';
import { aiContentGenerationService } from './aiContentGenerationService';
import { JumiaRegion, VendorCenterProduct } from '@/types/scraped-data';

export interface ContentFallbackRequest {
  userProduct: VendorCenterProduct;
  category?: string;
  region: JumiaRegion;
  contentType: 'title' | 'description';
  minCompetitorData?: number;
}

export interface ContentFallbackResponse {
  content: string;
  source: 'competitor_data' | 'ai_generated';
  confidence: number;
  competitorInsights?: string[];
  storedToDatabase?: boolean;
}

export interface CompetitorContentAnalysis {
  titles: string[];
  descriptions: string[];
  patterns: {
    commonKeywords: string[];
    averageLength: number;
    successfulFormats: string[];
  };
  hasEnoughData: boolean;
}

/**
 * AI-powered content generation fallback service
 * Implements data flow: Query Firebase → Analyze competitor data → AI fallback → Store results
 */
export class AIContentFallbackService {
  private readonly MIN_COMPETITOR_TITLES = 5;
  private readonly MIN_COMPETITOR_DESCRIPTIONS = 3;
  private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();

  constructor() {
    // Clean cache every 15 minutes
    if (typeof window !== 'undefined') {
      setInterval(() => this.cleanCache(), 15 * 60 * 1000);
    }
  }

  /**
   * Generate optimized title with fallback system
   */
  async generateTitle(request: ContentFallbackRequest): Promise<ContentFallbackResponse> {
    try {
      console.log('AI Content Fallback: Starting title generation...');

      // Step 1: Query Firebase for competitor titles
      const competitorAnalysis = await this.analyzeCompetitorContent(request);

      // Step 2: Check if we have sufficient competitor data
      if (competitorAnalysis.hasEnoughData && competitorAnalysis.titles.length >= this.MIN_COMPETITOR_TITLES) {
        console.log(`Found ${competitorAnalysis.titles.length} competitor titles, using competitor-based generation`);
        
        // Generate title based on competitor patterns
        const competitorBasedTitle = this.generateTitleFromCompetitorData(
          request.userProduct,
          competitorAnalysis
        );

        return {
          content: competitorBasedTitle,
          source: 'competitor_data',
          confidence: 85,
          competitorInsights: this.extractTitleInsights(competitorAnalysis),
          storedToDatabase: false
        };
      }

      // Step 3: Fallback to AI generation
      console.log('Insufficient competitor data, falling back to AI generation');
      const aiResponse = await aiContentGenerationService.optimizeTitle({
        userProduct: request.userProduct,
        category: request.category,
        region: request.region,
        currentTitle: request.userProduct.name,
        competitorLimit: 10
      });

      // Step 4: Store AI-generated content back to Firebase
      const stored = await this.storeAIGeneratedContent(
        request,
        'title',
        aiResponse.optimizedTitle
      );

      return {
        content: aiResponse.optimizedTitle,
        source: 'ai_generated',
        confidence: aiResponse.confidence,
        competitorInsights: aiResponse.competitorInsights,
        storedToDatabase: stored
      };

    } catch (error) {
      console.error('AI Content Fallback: Title generation failed:', error);
      throw new Error(`Title generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate optimized description with fallback system
   */
  async generateDescription(request: ContentFallbackRequest): Promise<ContentFallbackResponse> {
    try {
      console.log('AI Content Fallback: Starting description generation...');

      // Step 1: Query Firebase for competitor descriptions
      const competitorAnalysis = await this.analyzeCompetitorContent(request);

      // Step 2: Check if we have sufficient competitor data
      if (competitorAnalysis.hasEnoughData && competitorAnalysis.descriptions.length >= this.MIN_COMPETITOR_DESCRIPTIONS) {
        console.log(`Found ${competitorAnalysis.descriptions.length} competitor descriptions, using competitor-based generation`);
        
        // Generate description based on competitor patterns
        const competitorBasedDescription = this.generateDescriptionFromCompetitorData(
          request.userProduct,
          competitorAnalysis
        );

        return {
          content: competitorBasedDescription,
          source: 'competitor_data',
          confidence: 80,
          competitorInsights: this.extractDescriptionInsights(competitorAnalysis),
          storedToDatabase: false
        };
      }

      // Step 3: Fallback to AI generation
      console.log('Insufficient competitor data, falling back to AI generation');
      const aiResponse = await aiContentGenerationService.generateDescription({
        userProduct: request.userProduct,
        category: request.category,
        region: request.region,
        includeFeatures: true,
        includeSpecifications: true,
        competitorLimit: 10
      });

      // Step 4: Store AI-generated content back to Firebase
      const stored = await this.storeAIGeneratedContent(
        request,
        'description',
        aiResponse.optimizedDescription
      );

      return {
        content: aiResponse.optimizedDescription,
        source: 'ai_generated',
        confidence: aiResponse.confidence,
        competitorInsights: [],
        storedToDatabase: stored
      };

    } catch (error) {
      console.error('AI Content Fallback: Description generation failed:', error);
      throw new Error(`Description generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Analyze competitor content from Firebase database
   */
  private async analyzeCompetitorContent(request: ContentFallbackRequest): Promise<CompetitorContentAnalysis> {
    const cacheKey = `competitor_analysis_${request.category}_${request.region}_${request.contentType}`;
    
    // Check cache first
    const cached = this.getFromCache(cacheKey);
    if (cached) {
      return cached;
    }

    let competitorProducts: any[] = [];

    try {
      // Search by category if provided
      if (request.category) {
        competitorProducts = await scrapedDataService.getScrapedProductsByCategory(
          request.category,
          50 // Get more products for better analysis
        );
      }

      // If no category results, search by product name similarity
      if (competitorProducts.length === 0) {
        const searchQuery = this.extractSearchTerms(request.userProduct.name);
        competitorProducts = await scrapedDataService.searchScrapedProducts(
          searchQuery,
          request.region,
          50
        );
      }

      // Filter for high-quality products
      const qualityProducts = competitorProducts
        .filter(p => p.verifiedRating && p.verifiedRating >= 3.5)
        .filter(p => p.reviewCount && p.reviewCount >= 10)
        .filter(p => p.title && p.title.length > 10) // Ensure meaningful titles
        .sort((a, b) => {
          // Sort by popularity score (rating * log(reviews))
          const scoreA = (a.verifiedRating || 0) * Math.log(a.reviewCount || 1);
          const scoreB = (b.verifiedRating || 0) * Math.log(b.reviewCount || 1);
          return scoreB - scoreA;
        });

      // Extract titles and descriptions
      const titles = qualityProducts
        .map(p => p.title)
        .filter(title => title && title.length > 10)
        .slice(0, 20); // Limit to top 20

      const descriptions = qualityProducts
        .map(p => p.description)
        .filter(desc => desc && desc.length > 50)
        .slice(0, 15); // Limit to top 15

      // Analyze patterns
      const patterns = {
        commonKeywords: this.extractCommonKeywords(titles),
        averageLength: this.calculateAverageLength(request.contentType === 'title' ? titles : descriptions),
        successfulFormats: this.identifySuccessfulFormats(titles, descriptions)
      };

      const analysis: CompetitorContentAnalysis = {
        titles,
        descriptions,
        patterns,
        hasEnoughData: titles.length >= this.MIN_COMPETITOR_TITLES || descriptions.length >= this.MIN_COMPETITOR_DESCRIPTIONS
      };

      // Cache for 30 minutes
      this.setCache(cacheKey, analysis, 30);

      console.log(`Competitor analysis complete: ${titles.length} titles, ${descriptions.length} descriptions`);
      return analysis;

    } catch (error) {
      console.error('Failed to analyze competitor content:', error);
      return {
        titles: [],
        descriptions: [],
        patterns: {
          commonKeywords: [],
          averageLength: 0,
          successfulFormats: []
        },
        hasEnoughData: false
      };
    }
  }

  /**
   * Generate title based on competitor data patterns
   */
  private generateTitleFromCompetitorData(
    userProduct: VendorCenterProduct,
    analysis: CompetitorContentAnalysis
  ): string {
    const { patterns } = analysis;
    const productName = userProduct.name;

    // Extract key components from product name
    const brand = this.extractBrand(productName);
    const model = this.extractModel(productName);
    const features = this.extractFeatures(productName, patterns.commonKeywords);

    // Build optimized title using competitor patterns
    let optimizedTitle = '';

    // Start with brand if available
    if (brand) {
      optimizedTitle += brand + ' ';
    }

    // Add model
    if (model) {
      optimizedTitle += model + ' ';
    }

    // Add top keywords from competitors
    const relevantKeywords = patterns.commonKeywords
      .filter(keyword => !productName.toLowerCase().includes(keyword.toLowerCase()))
      .slice(0, 2);

    if (relevantKeywords.length > 0) {
      optimizedTitle += relevantKeywords.join(' ') + ' ';
    }

    // Add features
    if (features.length > 0) {
      optimizedTitle += features.slice(0, 2).join(' ') + ' ';
    }

    // Ensure optimal length (50-80 characters)
    optimizedTitle = optimizedTitle.trim();
    if (optimizedTitle.length > 80) {
      optimizedTitle = optimizedTitle.substring(0, 77) + '...';
    } else if (optimizedTitle.length < 30) {
      // Add descriptive words if too short
      const descriptors = ['Premium', 'High Quality', 'Professional', 'Advanced'];
      optimizedTitle = descriptors[0] + ' ' + optimizedTitle;
    }

    return optimizedTitle;
  }

  /**
   * Generate description based on competitor data patterns
   */
  private generateDescriptionFromCompetitorData(
    userProduct: VendorCenterProduct,
    analysis: CompetitorContentAnalysis
  ): string {
    const { patterns, descriptions } = analysis;

    // Extract common features and benefits from competitor descriptions
    const commonFeatures = this.extractCommonFeatures(descriptions);
    const benefits = this.extractBenefits(descriptions);
    const specifications = this.extractSpecifications(descriptions);

    // Build structured description
    let description = `${userProduct.name} - Premium Quality Product\n\n`;

    // Add key features section
    if (commonFeatures.length > 0) {
      description += 'Key Features:\n';
      commonFeatures.slice(0, 5).forEach(feature => {
        description += `• ${feature}\n`;
      });
      description += '\n';
    }

    // Add benefits section
    if (benefits.length > 0) {
      description += 'Benefits:\n';
      benefits.slice(0, 3).forEach(benefit => {
        description += `• ${benefit}\n`;
      });
      description += '\n';
    }

    // Add specifications if available
    if (specifications.length > 0) {
      description += 'Specifications:\n';
      specifications.slice(0, 4).forEach(spec => {
        description += `• ${spec}\n`;
      });
    }

    // Ensure optimal length (200-500 characters)
    if (description.length > 500) {
      description = description.substring(0, 497) + '...';
    }

    return description.trim();
  }

  /**
   * Store AI-generated content back to Firebase for future use using the enhanced storage system
   */
  private async storeAIGeneratedContent(
    request: ContentFallbackRequest,
    contentType: 'title' | 'description',
    content: string
  ): Promise<boolean> {
    try {
      // Use the enhanced AI content storage service
      const { aiContentStorageService } = await import('./aiContentStorageService');
      
      const contentId = await aiContentStorageService.storeAIGeneratedContent(
        contentType,
        content,
        {
          name: request.userProduct.name,
          category: request.category || 'General',
          brand: this.extractBrand(request.userProduct.name),
          price: request.userProduct.salePrice,
          region: request.region
        },
        {
          aiModel: 'gemini-pro',
          prompt: `Generate ${contentType} for ${request.userProduct.name}`,
          confidence: 75, // Default confidence for fallback content
          basedOnCompetitorData: false, // This is AI fallback, not competitor-based
          competitorInsights: []
        },
        'ai_system' // System user for AI-generated content
      );

      console.log(`AI-generated ${contentType} stored with enhanced system, ID: ${contentId}`);
      return true;

    } catch (error) {
      console.error('Failed to store AI-generated content with enhanced system:', error);
      
      // Fallback to old storage method if new system fails
      try {
        return await this.storeAIGeneratedContentLegacy(request, contentType, content);
      } catch (legacyError) {
        console.error('Legacy storage also failed:', legacyError);
        return false;
      }
    }
  }

  /**
   * Legacy storage method as fallback
   */
  private async storeAIGeneratedContentLegacy(
    request: ContentFallbackRequest,
    contentType: 'title' | 'description',
    content: string
  ): Promise<boolean> {
    try {
      // Create a synthetic product entry to store the AI-generated content
      const syntheticProduct = {
        id: `ai_generated_${Date.now()}`,
        productId: `ai_generated_${Date.now()}`,
        title: contentType === 'title' ? content : request.userProduct.name,
        description: contentType === 'description' ? content : undefined,
        category: request.category || 'General',
        originalPrice: request.userProduct.salePrice,
        discountedPrice: request.userProduct.salePrice,
        currency: request.userProduct.currency,
        verifiedRating: 4.0, // Default rating for AI content
        reviewCount: 1,
        flashSale: false,
        specifications: {},
        technicalSheet: {},
        mainFeatures: [],
        keyFeatures: [],
        whatsInTheBox: [],
        unitsRemaining: null,
        specialOffers: [],
        reviews: [],
        images: [],
        seller: 'AI Generated',
        sourceUrl: 'ai_generated',
        aiGenerated: true, // Mark as AI generated
        generatedAt: new Date(),
        basedOnProduct: request.userProduct.name
      };

      // Store as marketplace data
      await scrapedDataService.createMarketplaceData({
        userId: 'ai_system', // System user for AI-generated content
        region: request.region,
        domain: `jumia.${request.region}`,
        products: [syntheticProduct],
        scrapedAt: new Date()
      });

      console.log(`AI-generated ${contentType} stored to Firebase using legacy method`);
      return true;

    } catch (error) {
      console.error('Failed to store AI-generated content using legacy method:', error);
      return false;
    }
  }

  // Utility methods for text analysis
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

  private extractCommonKeywords(texts: string[]): string[] {
    const wordCount = new Map<string, number>();
    const stopWords = new Set(['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'a', 'an']);

    texts.forEach(text => {
      const words = text.toLowerCase().match(/\b\w+\b/g) || [];
      words.forEach(word => {
        if (word.length > 2 && !stopWords.has(word)) {
          wordCount.set(word, (wordCount.get(word) || 0) + 1);
        }
      });
    });

    return Array.from(wordCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([word]) => word);
  }

  private calculateAverageLength(texts: string[]): number {
    if (texts.length === 0) return 0;
    return texts.reduce((sum, text) => sum + text.length, 0) / texts.length;
  }

  private identifySuccessfulFormats(titles: string[], descriptions: string[]): string[] {
    const formats: string[] = [];

    // Analyze title formats
    const titlePatterns = titles.map(title => {
      if (title.includes(' - ')) return 'brand-model-feature';
      if (title.match(/\d+/)) return 'includes-numbers';
      if (title.split(' ').length > 5) return 'descriptive-long';
      return 'simple-short';
    });

    // Find most common patterns
    const patternCount = new Map<string, number>();
    titlePatterns.forEach(pattern => {
      patternCount.set(pattern, (patternCount.get(pattern) || 0) + 1);
    });

    const topPatterns = Array.from(patternCount.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(([pattern]) => pattern);

    return topPatterns;
  }

  private extractBrand(productName: string): string | null {
    const commonBrands = ['iPhone', 'Samsung', 'Tecno', 'Infinix', 'Huawei', 'Nokia', 'Sony', 'LG', 'Apple', 'Google', 'OnePlus'];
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
    
    return null;
  }

  private extractModel(productName: string): string | null {
    const words = productName.split(' ');
    
    // Look for model patterns (numbers, alphanumeric)
    for (let i = 1; i < words.length; i++) {
      const word = words[i];
      if (/\d/.test(word) || /^[A-Za-z]+\d+$/.test(word)) {
        return word;
      }
    }
    
    return words.length > 1 ? words[1] : null;
  }

  private extractFeatures(productName: string, commonKeywords: string[]): string[] {
    const features: string[] = [];
    const lowerName = productName.toLowerCase();
    
    // Check for common features in product name
    const featureKeywords = ['wireless', 'bluetooth', 'hd', '4k', 'smart', 'premium', 'pro', 'plus', 'max'];
    
    featureKeywords.forEach(feature => {
      if (lowerName.includes(feature)) {
        features.push(feature);
      }
    });
    
    // Add relevant common keywords
    commonKeywords.forEach(keyword => {
      if (lowerName.includes(keyword) && !features.includes(keyword)) {
        features.push(keyword);
      }
    });
    
    return features;
  }

  private extractCommonFeatures(descriptions: string[]): string[] {
    const features = new Set<string>();
    
    descriptions.forEach(desc => {
      // Look for bullet points or feature lists
      const lines = desc.split(/\n|•|·|-/);
      lines.forEach(line => {
        const trimmed = line.trim();
        if (trimmed.length > 10 && trimmed.length < 100) {
          // Likely a feature
          features.add(trimmed);
        }
      });
    });
    
    return Array.from(features).slice(0, 10);
  }

  private extractBenefits(descriptions: string[]): string[] {
    const benefits = new Set<string>();
    const benefitKeywords = ['benefit', 'advantage', 'perfect for', 'ideal for', 'great for'];
    
    descriptions.forEach(desc => {
      benefitKeywords.forEach(keyword => {
        const regex = new RegExp(`${keyword}[^.!?]*[.!?]`, 'gi');
        const matches = desc.match(regex);
        if (matches) {
          matches.forEach(match => {
            const cleaned = match.replace(keyword, '').trim();
            if (cleaned.length > 10) {
              benefits.add(cleaned);
            }
          });
        }
      });
    });
    
    return Array.from(benefits).slice(0, 5);
  }

  private extractSpecifications(descriptions: string[]): string[] {
    const specs = new Set<string>();
    
    descriptions.forEach(desc => {
      // Look for specification patterns (key: value)
      const specMatches = desc.match(/\w+:\s*[^,\n]+/g);
      if (specMatches) {
        specMatches.forEach(spec => {
          const cleaned = spec.trim();
          if (cleaned.length > 5 && cleaned.length < 80) {
            specs.add(cleaned);
          }
        });
      }
    });
    
    return Array.from(specs).slice(0, 8);
  }

  private extractTitleInsights(analysis: CompetitorContentAnalysis): string[] {
    const insights: string[] = [];
    
    if (analysis.patterns.commonKeywords.length > 0) {
      insights.push(`Top keywords: ${analysis.patterns.commonKeywords.slice(0, 5).join(', ')}`);
    }
    
    if (analysis.patterns.averageLength > 0) {
      insights.push(`Optimal length: ${Math.round(analysis.patterns.averageLength)} characters`);
    }
    
    if (analysis.patterns.successfulFormats.length > 0) {
      insights.push(`Successful formats: ${analysis.patterns.successfulFormats.join(', ')}`);
    }
    
    return insights;
  }

  private extractDescriptionInsights(analysis: CompetitorContentAnalysis): string[] {
    const insights: string[] = [];
    
    insights.push(`Based on ${analysis.descriptions.length} competitor descriptions`);
    
    if (analysis.patterns.averageLength > 0) {
      insights.push(`Average length: ${Math.round(analysis.patterns.averageLength)} characters`);
    }
    
    if (analysis.patterns.commonKeywords.length > 0) {
      insights.push(`Key themes: ${analysis.patterns.commonKeywords.slice(0, 3).join(', ')}`);
    }
    
    return insights;
  }

  // Cache management
  private getFromCache(key: string): any {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < cached.ttl * 60 * 1000) {
      return cached.data;
    }
    this.cache.delete(key);
    return null;
  }

  private setCache(key: string, data: any, ttlMinutes: number): void {
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: ttlMinutes
    });
  }

  private cleanCache(): void {
    const now = Date.now();
    for (const [key, cached] of this.cache.entries()) {
      if (now - cached.timestamp >= cached.ttl * 60 * 1000) {
        this.cache.delete(key);
      }
    }
  }
}

export const aiContentFallbackService = new AIContentFallbackService();