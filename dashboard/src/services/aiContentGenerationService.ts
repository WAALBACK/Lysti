'use client';

import { aiService } from './aiService';
import { scrapedDataService } from './scrapedDataService';
import { aiContentFallbackService } from './aiContentFallbackService';
import { MarketplaceProduct, VendorCenterProduct, JumiaRegion } from '@/types/scraped-data';
import { ProductData } from '@/types';

// Content generation request types
export interface ContentGenerationRequest {
    userProduct: VendorCenterProduct;
    category?: string;
    region: JumiaRegion;
    targetKeywords?: string[];
    competitorLimit?: number;
}

export interface TitleOptimizationRequest extends ContentGenerationRequest {
    currentTitle?: string;
    focusKeywords?: string[];
}

export interface DescriptionGenerationRequest extends ContentGenerationRequest {
    currentDescription?: string;
    includeFeatures?: boolean;
    includeSpecifications?: boolean;
}

export interface SpecificationEnhancementRequest extends ContentGenerationRequest {
    currentSpecifications?: Record<string, string>;
    competitorSpecifications?: Record<string, string>[];
}

export interface PricingRecommendationRequest extends ContentGenerationRequest {
    costPrice?: number;
    targetMargin?: number;
    competitorPrices?: number[];
}

// Content generation response types
export interface TitleOptimizationResponse {
    optimizedTitle: string;
    keywordImprovements: string[];
    competitorInsights: string[];
    seoScore: number;
    confidence: number;
}

export interface DescriptionGenerationResponse {
    optimizedDescription: string;
    keyFeatures: string[];
    technicalSpecs: string[];
    sellingPoints: string[];
    confidence: number;
}

export interface SpecificationEnhancementResponse {
    enhancedSpecifications: Record<string, string>;
    missingSpecs: string[];
    competitorAdvantages: string[];
    confidence: number;
}

export interface PricingRecommendationResponse {
    recommendedPrice: number;
    priceRange: { min: number; max: number };
    competitorAnalysis: {
        averagePrice: number;
        lowestPrice: number;
        highestPrice: number;
        pricePosition: 'below' | 'competitive' | 'premium';
    };
    profitAnalysis: {
        margin: number;
        profit: number;
        roi: number;
    };
    confidence: number;
}

export interface KeywordExtractionResponse {
    primaryKeywords: string[];
    secondaryKeywords: string[];
    missingKeywords: string[];
    keywordGaps: string[];
    searchVolumeEstimates?: Record<string, number>;
}

/**
 * AI-powered content generation service using scraped competitor data
 */
export class AIContentGenerationService {
    private cache = new Map<string, { data: any; timestamp: number; ttl: number }>();

    constructor() {
        // Clean cache every 10 minutes
        if (typeof window !== 'undefined') {
            setInterval(() => this.cleanCache(), 10 * 60 * 1000);
        }
    }

    /**
     * Generate optimized product title using competitor data with fallback system
     */
    async optimizeTitle(request: TitleOptimizationRequest): Promise<TitleOptimizationResponse> {
        try {
            console.log('Starting AI title optimization with fallback system...');

            // Use fallback service for intelligent data flow
            const fallbackResponse = await aiContentFallbackService.generateTitle({
                userProduct: request.userProduct,
                category: request.category,
                region: request.region,
                contentType: 'title'
            });

            // Convert fallback response to expected format
            return {
                optimizedTitle: fallbackResponse.content,
                keywordImprovements: [],
                competitorInsights: fallbackResponse.competitorInsights || [],
                seoScore: Math.round(fallbackResponse.confidence * 0.85), // Convert confidence to SEO score
                confidence: fallbackResponse.confidence
            };

        } catch (error) {
            console.error('Title optimization with fallback failed:', error);
            
            // Final fallback to original method
            try {
                console.log('Attempting original title optimization method...');
                return await this.optimizeTitleOriginal(request);
            } catch (originalError) {
                throw new Error(`Title optimization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        }
    }

    /**
     * Original title optimization method (kept as final fallback)
     */
    private async optimizeTitleOriginal(request: TitleOptimizationRequest): Promise<TitleOptimizationResponse> {
        // Get competitor data
        const competitors = await this.getCompetitorData(request);

        if (competitors.length === 0) {
            throw new Error('No competitor data available for title optimization');
        }

        // Extract successful title patterns
        const titlePatterns = this.extractTitlePatterns(competitors);

        // Generate optimized title using AI
        const prompt = this.buildTitleOptimizationPrompt(request, competitors, titlePatterns);

        const aiResponse = await aiService.callGemini(prompt);

        return this.parseTitleOptimizationResponse(aiResponse);
    }

    /**
     * Generate enhanced product description using competitor insights with fallback system
     */
    async generateDescription(request: DescriptionGenerationRequest): Promise<DescriptionGenerationResponse> {
        try {
            console.log('Starting AI description generation with fallback system...');

            // Use fallback service for intelligent data flow
            const fallbackResponse = await aiContentFallbackService.generateDescription({
                userProduct: request.userProduct,
                category: request.category,
                region: request.region,
                contentType: 'description'
            });

            // Convert fallback response to expected format
            return {
                optimizedDescription: fallbackResponse.content,
                keyFeatures: this.extractKeyFeaturesFromDescription(fallbackResponse.content),
                technicalSpecs: this.extractTechnicalSpecsFromDescription(fallbackResponse.content),
                sellingPoints: this.extractSellingPointsFromDescription(fallbackResponse.content),
                confidence: fallbackResponse.confidence
            };

        } catch (error) {
            console.error('Description generation with fallback failed:', error);
            
            // Final fallback to original method
            try {
                console.log('Attempting original description generation method...');
                return await this.generateDescriptionOriginal(request);
            } catch (originalError) {
                throw new Error(`Description generation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
            }
        }
    }

    /**
     * Original description generation method (kept as final fallback)
     */
    private async generateDescriptionOriginal(request: DescriptionGenerationRequest): Promise<DescriptionGenerationResponse> {
        // Get competitor data
        const competitors = await this.getCompetitorData(request);

        if (competitors.length === 0) {
            throw new Error('No competitor data available for description generation');
        }

        // Analyze competitor descriptions
        const descriptionInsights = this.analyzeCompetitorDescriptions(competitors);

        // Generate optimized description using AI
        const prompt = this.buildDescriptionGenerationPrompt(request, competitors, descriptionInsights);

        const aiResponse = await aiService.callGemini(prompt);

        return this.parseDescriptionGenerationResponse(aiResponse);
    }

    /**
     * Enhance product specifications using competitor data
     */
    async enhanceSpecifications(request: SpecificationEnhancementRequest): Promise<SpecificationEnhancementResponse> {
        try {
            console.log('Starting AI specification enhancement...');

            // Get competitor data
            const competitors = await this.getCompetitorData(request);

            if (competitors.length === 0) {
                throw new Error('No competitor data available for specification enhancement');
            }

            // Analyze competitor specifications
            const specInsights = this.analyzeCompetitorSpecifications(competitors);

            // Generate enhanced specifications using AI
            const prompt = this.buildSpecificationEnhancementPrompt(request, competitors, specInsights);

            const aiResponse = await aiService.callGemini(prompt);

            return this.parseSpecificationEnhancementResponse(aiResponse);
        } catch (error) {
            console.error('Specification enhancement failed:', error);
            throw new Error(`Specification enhancement failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Generate dynamic pricing recommendations based on real-time competitor data
     */
    async recommendPricing(request: PricingRecommendationRequest): Promise<PricingRecommendationResponse> {
        try {
            console.log('Starting AI pricing recommendation...');

            // Get competitor data
            const competitors = await this.getCompetitorData(request);

            if (competitors.length === 0) {
                throw new Error('No competitor data available for pricing recommendation');
            }

            // Analyze competitor pricing patterns
            const pricingInsights = this.analyzeCompetitorPricing(competitors);

            // Generate pricing recommendations using AI
            const prompt = this.buildPricingRecommendationPrompt(request, competitors, pricingInsights);

            const aiResponse = await aiService.callGemini(prompt);

            return this.parsePricingRecommendationResponse(aiResponse, request);

        } catch (error) {
            console.error('Pricing recommendation failed:', error);
            throw new Error(`Pricing recommendation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Extract keywords from competitor success patterns
     */
    async extractKeywords(request: ContentGenerationRequest): Promise<KeywordExtractionResponse> {
        try {
            console.log('Starting AI keyword extraction...');

            // Get competitor data
            const competitors = await this.getCompetitorData(request);

            if (competitors.length === 0) {
                throw new Error('No competitor data available for keyword extraction');
            }

            // Analyze competitor keywords
            const keywordInsights = this.analyzeCompetitorKeywords(competitors);

            // Generate keyword recommendations using AI
            const prompt = this.buildKeywordExtractionPrompt(request, competitors, keywordInsights);

            const aiResponse = await aiService.callGemini(prompt);

            return this.parseKeywordExtractionResponse(aiResponse);

        } catch (error) {
            console.error('Keyword extraction failed:', error);
            throw new Error(`Keyword extraction failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Get relevant competitor data for content generation
     */
    private async getCompetitorData(request: ContentGenerationRequest): Promise<MarketplaceProduct[]> {
        const cacheKey = `competitors_${request.category}_${request.region}_${request.competitorLimit || 20}`;

        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) {
            return cached;
        }

        let competitors: MarketplaceProduct[] = [];

        // Search by category if provided
        if (request.category) {
            const categoryResults = await scrapedDataService.getScrapedProductsByCategory(
                request.category,
                request.competitorLimit || 20
            );
            competitors = categoryResults.map(p => ({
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

        // If no category results, search by product name similarity
        if (competitors.length === 0) {
            const searchQuery = this.extractSearchTerms(request.userProduct.name);
            const searchResults = await scrapedDataService.searchScrapedProducts(
                searchQuery,
                request.region,
                request.competitorLimit || 20
            );
            competitors = searchResults.map(p => ({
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

        // Filter and sort by performance metrics
        const filteredCompetitors = competitors
            .filter(c => c.verifiedRating && c.verifiedRating >= 3.5) // Only high-rated products
            .filter(c => c.reviewCount && c.reviewCount >= 10) // Products with sufficient reviews
            .sort((a, b) => {
                // Sort by rating * review count (popularity score)
                const scoreA = (a.verifiedRating || 0) * Math.log(a.reviewCount || 1);
                const scoreB = (b.verifiedRating || 0) * Math.log(b.reviewCount || 1);
                return scoreB - scoreA;
            })
            .slice(0, request.competitorLimit || 20);

        // Cache the results for 1 hour
        this.setCache(cacheKey, filteredCompetitors, 60);

        return filteredCompetitors;
    }

    /**
     * Extract search terms from product name
     */
    private extractSearchTerms(productName: string): string {
        // Remove common words and extract key terms
        const stopWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by'];
        const words = productName.toLowerCase().split(/\s+/);
        const keyWords = words.filter(word =>
            word.length > 2 &&
            !stopWords.includes(word) &&
            !/^\d+$/.test(word) // Remove pure numbers
        );
        return keyWords.slice(0, 3).join(' '); // Use top 3 keywords
    }

    // Helper methods for analyzing competitor data
    private extractTitlePatterns(competitors: MarketplaceProduct[]) {
        return {
            commonKeywords: this.extractCommonKeywords(competitors.map(c => c.title)),
            titleLengths: competitors.map(c => c.title.length),
            brandMentions: competitors.filter(c => this.hasBrandInTitle(c.title)).length,
            featureMentions: this.extractFeatureMentions(competitors.map(c => c.title))
        };
    }

    private analyzeCompetitorDescriptions(competitors: MarketplaceProduct[]) {
        const descriptions = competitors.filter(c => c.description).map(c => c.description!);

        return {
            averageLength: descriptions.reduce((sum, desc) => sum + desc.length, 0) / descriptions.length,
            commonFeatures: this.extractCommonFeatures(descriptions),
            benefitStatements: this.extractBenefitStatements(descriptions),
            callToActions: this.extractCallToActions(descriptions)
        };
    }

    private analyzeCompetitorSpecifications(competitors: MarketplaceProduct[]) {
        const allSpecs = competitors
            .filter(c => c.specifications)
            .map(c => c.specifications!)
            .reduce((acc, specs) => ({ ...acc, ...specs }), {});

        return {
            commonSpecFields: Object.keys(allSpecs),
            specValuePatterns: this.analyzeSpecValuePatterns(allSpecs),
            missingSpecs: this.identifyMissingSpecs(allSpecs)
        };
    }

    private analyzeCompetitorPricing(competitors: MarketplaceProduct[]) {
        const prices = competitors.map(c => c.discountedPrice || c.originalPrice);
        const sortedPrices = prices.sort((a, b) => a - b);

        return {
            averagePrice: prices.reduce((sum, price) => sum + price, 0) / prices.length,
            medianPrice: sortedPrices[Math.floor(sortedPrices.length / 2)],
            priceRange: { min: Math.min(...prices), max: Math.max(...prices) },
            discountPatterns: this.analyzeDiscountPatterns(competitors)
        };
    }

    private analyzeCompetitorKeywords(competitors: MarketplaceProduct[]) {
        const allText = competitors.map(c => `${c.title} ${c.description || ''}`).join(' ');
        const keywords = this.extractKeywordsFromText(allText);

        return {
            topKeywords: keywords.slice(0, 20),
            keywordFrequency: this.calculateKeywordFrequency(keywords),
            longTailKeywords: this.extractLongTailKeywords(allText)
        };
    }

    // Prompt building methods
    private buildTitleOptimizationPrompt(
        request: TitleOptimizationRequest,
        competitors: MarketplaceProduct[],
        patterns: any
    ): string {
        return `
Optimize this Jumia product title using competitor insights:

Current Product:
- Name: ${request.userProduct.name}
- Price: ${request.userProduct.salePrice} ${request.userProduct.currency}
- Category: ${request.category || 'Unknown'}
- Region: ${request.region}

Current Title: ${request.currentTitle || request.userProduct.name}

Top Performing Competitor Titles:
${competitors.slice(0, 5).map((c, i) => `
${i + 1}. ${c.title}
   Price: ${c.discountedPrice || c.originalPrice} ${c.currency}
   Rating: ${c.verifiedRating}/5 (${c.reviewCount} reviews)
`).join('')}

Title Patterns Analysis:
- Common Keywords: ${patterns.commonKeywords.join(', ')}
- Average Length: ${Math.round(patterns.titleLengths.reduce((a: number, b: number) => a + b, 0) / patterns.titleLengths.length)} characters
- Feature Mentions: ${patterns.featureMentions.join(', ')}

Target Keywords: ${request.focusKeywords?.join(', ') || 'Extract from competitors'}

Generate an optimized title that:
1. Incorporates high-performing keywords from competitors
2. Highlights key product benefits
3. Maintains optimal length (50-80 characters)
4. Appeals to Jumia shoppers in ${request.region}

Return JSON format:
{
  "optimizedTitle": "New optimized title",
  "keywordImprovements": ["list of keyword improvements"],
  "competitorInsights": ["insights from competitor analysis"],
  "seoScore": 85,
  "confidence": 90
}
`;
    }

    private buildDescriptionGenerationPrompt(
        request: DescriptionGenerationRequest,
        competitors: MarketplaceProduct[],
        insights: any
    ): string {
        return `
Generate an optimized product description using competitor insights:

Current Product:
- Name: ${request.userProduct.name}
- Price: ${request.userProduct.salePrice} ${request.userProduct.currency}
- Category: ${request.category || 'Unknown'}
- Region: ${request.region}

Current Description: ${request.currentDescription || 'None provided'}

Top Competitor Descriptions (excerpts):
${competitors.slice(0, 3).map((c, i) => `
${i + 1}. Rating: ${c.verifiedRating}/5 (${c.reviewCount} reviews)
   Description: ${c.description?.substring(0, 200)}...
   Key Features: ${c.keyFeatures?.slice(0, 3).join(', ') || 'N/A'}
`).join('')}

Description Analysis:
- Average Length: ${Math.round(insights.averageLength)} characters
- Common Features: ${insights.commonFeatures.join(', ')}
- Benefit Statements: ${insights.benefitStatements.join(', ')}

Requirements:
- Include Features: ${request.includeFeatures ? 'Yes' : 'No'}
- Include Specifications: ${request.includeSpecifications ? 'Yes' : 'No'}

Generate an optimized description that:
1. Highlights key product benefits and features
2. Addresses common customer concerns
3. Uses persuasive language that converts
4. Incorporates successful patterns from competitors
5. Is optimized for Jumia shoppers in ${request.region}

Return JSON format:
{
  "optimizedDescription": "Full optimized description",
  "keyFeatures": ["list of key features to highlight"],
  "technicalSpecs": ["list of technical specifications"],
  "sellingPoints": ["list of unique selling points"],
  "confidence": 90
}
`;
    }

    private buildSpecificationEnhancementPrompt(
        request: SpecificationEnhancementRequest,
        competitors: MarketplaceProduct[],
        insights: any
    ): string {
        return `
Enhance product specifications using competitor data:

Current Product:
- Name: ${request.userProduct.name}
- Category: ${request.category || 'Unknown'}

Current Specifications:
${JSON.stringify(request.currentSpecifications || {}, null, 2)}

Competitor Specifications Analysis:
Common Spec Fields: ${insights.commonSpecFields.join(', ')}

Top Competitor Specs:
${competitors.slice(0, 3).map((c, i) => `
${i + 1}. ${c.title}
   Specifications: ${JSON.stringify(c.specifications || {}, null, 2)}
   Technical Sheet: ${JSON.stringify(c.technicalSheet || {}, null, 2)}
`).join('')}

Enhance the specifications by:
1. Adding missing important specifications found in competitors
2. Improving existing specification values
3. Ensuring consistency with industry standards
4. Highlighting competitive advantages

Return JSON format:
{
  "enhancedSpecifications": {"field": "value"},
  "missingSpecs": ["list of important missing specifications"],
  "competitorAdvantages": ["specifications where competitors excel"],
  "confidence": 85
}
`;
    }

    private buildPricingRecommendationPrompt(
        request: PricingRecommendationRequest,
        competitors: MarketplaceProduct[],
        insights: any
    ): string {
        return `
Recommend optimal pricing strategy using competitor data:

Current Product:
- Name: ${request.userProduct.name}
- Current Price: ${request.userProduct.salePrice} ${request.userProduct.currency}
- Cost Price: ${request.costPrice || 'Not provided'}
- Target Margin: ${request.targetMargin || 'Not specified'}%

Competitor Pricing Analysis:
- Average Price: ${Math.round(insights.averagePrice)} ${request.userProduct.currency}
- Price Range: ${Math.round(insights.priceRange.min)} - ${Math.round(insights.priceRange.max)} ${request.userProduct.currency}
- Median Price: ${Math.round(insights.medianPrice)} ${request.userProduct.currency}

Top Competitors:
${competitors.slice(0, 5).map((c, i) => `
${i + 1}. ${c.title}
   Price: ${c.discountedPrice || c.originalPrice} ${c.currency}
   ${c.discountPercentage ? `Discount: ${c.discountPercentage}%` : 'No discount'}
   Rating: ${c.verifiedRating}/5 (${c.reviewCount} reviews)
`).join('')}

Recommend optimal pricing that:
1. Maximizes profit while remaining competitive
2. Considers product positioning and quality
3. Accounts for market conditions in ${request.region}
4. Balances margin targets with market competitiveness

Return JSON format:
{
  "recommendedPrice": 150.00,
  "priceRange": {"min": 140.00, "max": 160.00},
  "competitorAnalysis": {
    "averagePrice": 155.00,
    "lowestPrice": 120.00,
    "highestPrice": 200.00,
    "pricePosition": "competitive"
  },
  "profitAnalysis": {
    "margin": 25.5,
    "profit": 38.25,
    "roi": 34.2
  },
  "confidence": 88
}
`;
    }

    private buildKeywordExtractionPrompt(
        request: ContentGenerationRequest,
        competitors: MarketplaceProduct[],
        insights: any
    ): string {
        return `
Extract high-impact keywords from competitor success patterns:

Current Product: ${request.userProduct.name}
Category: ${request.category || 'Unknown'}
Region: ${request.region}

Top Performing Competitors:
${competitors.slice(0, 5).map((c, i) => `
${i + 1}. ${c.title}
   Rating: ${c.verifiedRating}/5 (${c.reviewCount} reviews)
   Key Features: ${c.keyFeatures?.slice(0, 3).join(', ') || 'N/A'}
`).join('')}

Keyword Analysis:
- Top Keywords: ${insights.topKeywords.slice(0, 10).join(', ')}
- Long-tail Keywords: ${insights.longTailKeywords.slice(0, 5).join(', ')}

Extract keywords that:
1. Are frequently used by high-performing competitors
2. Have high search potential for the product category
3. Are missing from the current product listing
4. Can improve search visibility and conversion

Return JSON format:
{
  "primaryKeywords": ["main keywords for title"],
  "secondaryKeywords": ["supporting keywords for description"],
  "missingKeywords": ["important keywords not in current listing"],
  "keywordGaps": ["opportunities based on competitor analysis"],
  "searchVolumeEstimates": {"keyword": estimated_volume}
}
`;
    }

    // Response parsing methods
    private parseTitleOptimizationResponse(response: any): TitleOptimizationResponse {
        try {
            const parsed = typeof response === 'string' ? JSON.parse(response) : response;
            return {
                optimizedTitle: parsed.optimizedTitle || '',
                keywordImprovements: parsed.keywordImprovements || [],
                competitorInsights: parsed.competitorInsights || [],
                seoScore: parsed.seoScore || 50,
                confidence: parsed.confidence || 50
            };
        } catch (error) {
            throw new Error('Invalid title optimization response format');
        }
    }

    private parseDescriptionGenerationResponse(response: any): DescriptionGenerationResponse {
        try {
            const parsed = typeof response === 'string' ? JSON.parse(response) : response;
            return {
                optimizedDescription: parsed.optimizedDescription || '',
                keyFeatures: parsed.keyFeatures || [],
                technicalSpecs: parsed.technicalSpecs || [],
                sellingPoints: parsed.sellingPoints || [],
                confidence: parsed.confidence || 50
            };
        } catch (error) {
            throw new Error('Invalid description generation response format');
        }
    }

    private parseSpecificationEnhancementResponse(response: any): SpecificationEnhancementResponse {
        try {
            const parsed = typeof response === 'string' ? JSON.parse(response) : response;
            return {
                enhancedSpecifications: parsed.enhancedSpecifications || {},
                missingSpecs: parsed.missingSpecs || [],
                competitorAdvantages: parsed.competitorAdvantages || [],
                confidence: parsed.confidence || 50
            };
        } catch (error) {
            throw new Error('Invalid specification enhancement response format');
        }
    }

    private parsePricingRecommendationResponse(response: any, request: PricingRecommendationRequest): PricingRecommendationResponse {
        try {
            const parsed = typeof response === 'string' ? JSON.parse(response) : response;
            return {
                recommendedPrice: parsed.recommendedPrice || request.userProduct.salePrice,
                priceRange: parsed.priceRange || { min: 0, max: 0 },
                competitorAnalysis: parsed.competitorAnalysis || {
                    averagePrice: 0,
                    lowestPrice: 0,
                    highestPrice: 0,
                    pricePosition: 'competitive' as const
                },
                profitAnalysis: parsed.profitAnalysis || {
                    margin: 0,
                    profit: 0,
                    roi: 0
                },
                confidence: parsed.confidence || 50
            };
        } catch (error) {
            throw new Error('Invalid pricing recommendation response format');
        }
    }

    private parseKeywordExtractionResponse(response: any): KeywordExtractionResponse {
        try {
            const parsed = typeof response === 'string' ? JSON.parse(response) : response;
            return {
                primaryKeywords: parsed.primaryKeywords || [],
                secondaryKeywords: parsed.secondaryKeywords || [],
                missingKeywords: parsed.missingKeywords || [],
                keywordGaps: parsed.keywordGaps || [],
                searchVolumeEstimates: parsed.searchVolumeEstimates || {}
            };
        } catch (error) {
            throw new Error('Invalid keyword extraction response format');
        }
    }

    // Utility methods for text analysis
    private extractCommonKeywords(titles: string[]): string[] {
        const wordCount = new Map<string, number>();
        const stopWords = new Set(['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'a', 'an']);

        titles.forEach(title => {
            const words = title.toLowerCase().match(/\b\w+\b/g) || [];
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

    private hasBrandInTitle(title: string): boolean {
        const commonBrands = ['samsung', 'apple', 'nike', 'adidas', 'sony', 'lg', 'hp', 'dell'];
        return commonBrands.some(brand => title.toLowerCase().includes(brand));
    }

    private extractFeatureMentions(titles: string[]): string[] {
        const features = ['wireless', 'bluetooth', 'waterproof', 'hd', '4k', 'smart', 'premium', 'professional'];
        const mentions = new Set<string>();

        titles.forEach(title => {
            features.forEach(feature => {
                if (title.toLowerCase().includes(feature)) {
                    mentions.add(feature);
                }
            });
        });

        return Array.from(mentions);
    }

    // Helper methods for extracting content from descriptions
    private extractKeyFeaturesFromDescription(description: string): string[] {
        const features: string[] = [];
        
        // Look for bullet points or feature lists
        const lines = description.split(/\n|•|·|-/);
        lines.forEach(line => {
            const trimmed = line.trim();
            if (trimmed.length > 10 && trimmed.length < 100 && 
                (trimmed.toLowerCase().includes('feature') || 
                 trimmed.toLowerCase().includes('quality') ||
                 trimmed.toLowerCase().includes('premium'))) {
                features.push(trimmed);
            }
        });
        
        return features.slice(0, 5);
    }

    private extractTechnicalSpecsFromDescription(description: string): string[] {
        const specs: string[] = [];
        
        // Look for specification patterns (key: value)
        const specMatches = description.match(/\w+:\s*[^,\n]+/g);
        if (specMatches) {
            specMatches.forEach(spec => {
                const cleaned = spec.trim();
                if (cleaned.length > 5 && cleaned.length < 80) {
                    specs.push(cleaned);
                }
            });
        }
        
        return specs.slice(0, 5);
    }

    private extractSellingPointsFromDescription(description: string): string[] {
        const sellingPoints: string[] = [];
        const benefitKeywords = ['benefit', 'advantage', 'perfect for', 'ideal for', 'great for'];
        
        benefitKeywords.forEach(keyword => {
            const regex = new RegExp(`${keyword}[^.!?]*[.!?]`, 'gi');
            const matches = description.match(regex);
            if (matches) {
                matches.forEach(match => {
                    const cleaned = match.replace(keyword, '').trim();
                    if (cleaned.length > 10) {
                        sellingPoints.push(cleaned);
                    }
                });
            }
        });
        
        return sellingPoints.slice(0, 3);
    }

    private extractCommonFeatures(descriptions: string[]): string[] {
        // Simple feature extraction - in production, use more sophisticated NLP
        const featurePatterns = [
            /high quality/gi,
            /durable/gi,
            /lightweight/gi,
            /easy to use/gi,
            /long lasting/gi,
            /premium/gi,
            /professional/gi
        ];

        const features = new Set<string>();
        descriptions.forEach(desc => {
            featurePatterns.forEach(pattern => {
                const matches = desc.match(pattern);
                if (matches) {
                    matches.forEach(match => features.add(match.toLowerCase()));
                }
            });
        });

        return Array.from(features);
    }

    private extractBenefitStatements(descriptions: string[]): string[] {
        // Extract benefit-oriented phrases
        const benefitPatterns = [
            /save time/gi,
            /improve/gi,
            /enhance/gi,
            /perfect for/gi,
            /ideal for/gi,
            /great for/gi
        ];

        const benefits = new Set<string>();
        descriptions.forEach(desc => {
            benefitPatterns.forEach(pattern => {
                const matches = desc.match(pattern);
                if (matches) {
                    matches.forEach(match => benefits.add(match.toLowerCase()));
                }
            });
        });

        return Array.from(benefits);
    }

    private extractCallToActions(descriptions: string[]): string[] {
        const ctaPatterns = [
            /buy now/gi,
            /order today/gi,
            /get yours/gi,
            /shop now/gi,
            /limited time/gi
        ];

        const ctas = new Set<string>();
        descriptions.forEach(desc => {
            ctaPatterns.forEach(pattern => {
                const matches = desc.match(pattern);
                if (matches) {
                    matches.forEach(match => ctas.add(match.toLowerCase()));
                }
            });
        });

        return Array.from(ctas);
    }

    private analyzeSpecValuePatterns(specs: Record<string, string>): Record<string, string[]> {
        const patterns: Record<string, string[]> = {};

        Object.entries(specs).forEach(([key, value]) => {
            if (!patterns[key]) patterns[key] = [];
            patterns[key].push(value);
        });

        return patterns;
    }

    private identifyMissingSpecs(specs: Record<string, string>): string[] {
        const commonSpecs = ['brand', 'model', 'color', 'size', 'weight', 'material', 'warranty'];
        return commonSpecs.filter(spec => !specs[spec]);
    }

    private analyzeDiscountPatterns(competitors: MarketplaceProduct[]): any {
        const discounts = competitors
            .filter(c => c.discountPercentage)
            .map(c => c.discountPercentage!);

        if (discounts.length === 0) return { hasDiscounts: false };

        return {
            hasDiscounts: true,
            averageDiscount: discounts.reduce((sum, d) => sum + d, 0) / discounts.length,
            commonDiscounts: this.findCommonValues(discounts),
            discountRange: { min: Math.min(...discounts), max: Math.max(...discounts) }
        };
    }

    private extractKeywordsFromText(text: string): string[] {
        const words = text.toLowerCase().match(/\b\w+\b/g) || [];
        const wordCount = new Map<string, number>();
        const stopWords = new Set(['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'a', 'an']);

        words.forEach(word => {
            if (word.length > 2 && !stopWords.has(word)) {
                wordCount.set(word, (wordCount.get(word) || 0) + 1);
            }
        });

        return Array.from(wordCount.entries())
            .sort((a, b) => b[1] - a[1])
            .map(([word]) => word);
    }

    private calculateKeywordFrequency(keywords: string[]): Record<string, number> {
        const frequency: Record<string, number> = {};
        keywords.forEach(keyword => {
            frequency[keyword] = (frequency[keyword] || 0) + 1;
        });
        return frequency;
    }

    private extractLongTailKeywords(text: string): string[] {
        // Extract 3-4 word phrases
        const phrases = text.match(/\b\w+\s+\w+\s+\w+(?:\s+\w+)?\b/g) || [];
        const phraseCount = new Map<string, number>();

        phrases.forEach(phrase => {
            const normalized = phrase.toLowerCase().trim();
            if (normalized.length > 10) { // Only meaningful phrases
                phraseCount.set(normalized, (phraseCount.get(normalized) || 0) + 1);
            }
        });

        return Array.from(phraseCount.entries())
            .filter(([, count]) => count > 1) // Only phrases that appear multiple times
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([phrase]) => phrase);
    }

    private findCommonValues(values: number[]): number[] {
        const valueCount = new Map<number, number>();
        values.forEach(value => {
            valueCount.set(value, (valueCount.get(value) || 0) + 1);
        });

        return Array.from(valueCount.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([value]) => value);
    }

    // Cache management
    private setCache(key: string, data: any, ttlMinutes: number): void {
        const ttl = ttlMinutes * 60 * 1000;
        this.cache.set(key, { data, timestamp: Date.now(), ttl });
    }

    private getFromCache(key: string): any | null {
        const entry = this.cache.get(key);
        if (!entry) return null;

        const now = Date.now();
        if (now - entry.timestamp > entry.ttl) {
            this.cache.delete(key);
            return null;
        }

        return entry.data;
    }

    private cleanCache(): void {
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

// Export singleton instance
export const aiContentGenerationService = new AIContentGenerationService();