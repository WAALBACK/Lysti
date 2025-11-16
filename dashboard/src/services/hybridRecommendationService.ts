import { scrapedDataService } from './scrapedDataService';
import { aiContentGenerationService } from './aiContentGenerationService';
import { aiContentFallbackService } from './aiContentFallbackService';
import { VendorCenterProduct, JumiaRegion } from '@/types/scraped-data';

export interface HybridRecommendationRequest {
    userProduct: VendorCenterProduct;
    category?: string;
    region: JumiaRegion;
    recommendationType: 'title' | 'description' | 'pricing' | 'specifications' | 'keywords';
}

export interface HybridRecommendationResponse {
    recommendations: any[];
    source: 'competitor_data' | 'ai_generated' | 'hybrid';
    confidence: number;
    dataQuality: {
        competitorDataAvailable: boolean;
        competitorCount: number;
        aiEnhanced: boolean;
    };
}

/**
 * Hybrid recommendation service that combines competitor data analysis with AI generation
 * Uses the new fallback system for intelligent content generation
 */
export class HybridRecommendationService {

    /**
     * Generate hybrid recommendations using both competitor data and AI
     */
    async generateRecommendations(request: HybridRecommendationRequest): Promise<HybridRecommendationResponse> {
        try {
            console.log('Generating hybrid recommendations for:', request.recommendationType);

            switch (request.recommendationType) {
                case 'title':
                    return await this.generateTitleRecommendations(request);

                case 'description':
                    return await this.generateDescriptionRecommendations(request);

                case 'pricing':
                    return await this.generatePricingRecommendations(request);

                case 'specifications':
                    return await this.generateSpecificationRecommendations(request);

                case 'keywords':
                    return await this.generateKeywordRecommendations(request);

                default:
                    throw new Error(`Unknown recommendation type: ${request.recommendationType}`);
            }
        } catch (error) {
            console.error('Hybrid recommendation generation failed:', error);
            throw new Error(`Hybrid recommendation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
        }
    }

    /**
     * Generate title recommendations using fallback system
     */
    private async generateTitleRecommendations(request: HybridRecommendationRequest): Promise<HybridRecommendationResponse> {
        const fallbackResponse = await aiContentFallbackService.generateTitle({
            userProduct: request.userProduct,
            category: request.category,
            region: request.region,
            contentType: 'title'
        });

        return {
            recommendations: [
                {
                    type: 'optimized_title',
                    content: fallbackResponse.content,
                    confidence: fallbackResponse.confidence,
                    source: fallbackResponse.source
                }
            ],
            source: fallbackResponse.source,
            confidence: fallbackResponse.confidence,
            dataQuality: {
                competitorDataAvailable: fallbackResponse.source === 'competitor_data',
                competitorCount: fallbackResponse.competitorInsights?.length || 0,
                aiEnhanced: fallbackResponse.source === 'ai_generated'
            }
        };
    }

    /**
     * Generate description recommendations using fallback system
     */
    private async generateDescriptionRecommendations(request: HybridRecommendationRequest): Promise<HybridRecommendationResponse> {
        const fallbackResponse = await aiContentFallbackService.generateDescription({
            userProduct: request.userProduct,
            category: request.category,
            region: request.region,
            contentType: 'description'
        });

        return {
            recommendations: [
                {
                    type: 'optimized_description',
                    content: fallbackResponse.content,
                    confidence: fallbackResponse.confidence,
                    source: fallbackResponse.source
                }
            ],
            source: fallbackResponse.source,
            confidence: fallbackResponse.confidence,
            dataQuality: {
                competitorDataAvailable: fallbackResponse.source === 'competitor_data',
                competitorCount: fallbackResponse.competitorInsights?.length || 0,
                aiEnhanced: fallbackResponse.source === 'ai_generated'
            }
        };
    }

    /**
     * Generate pricing recommendations using AI service
     */
    private async generatePricingRecommendations(request: HybridRecommendationRequest): Promise<HybridRecommendationResponse> {
        const pricingResponse = await aiContentGenerationService.recommendPricing({
            userProduct: request.userProduct,
            category: request.category,
            region: request.region
        });

        return {
            recommendations: [
                {
                    type: 'recommended_price',
                    content: pricingResponse.recommendedPrice,
                    priceRange: pricingResponse.priceRange,
                    competitorAnalysis: pricingResponse.competitorAnalysis,
                    confidence: pricingResponse.confidence
                }
            ],
            source: 'ai_generated',
            confidence: pricingResponse.confidence,
            dataQuality: {
                competitorDataAvailable: true,
                competitorCount: 0, // Would need to be extracted from pricing response
                aiEnhanced: true
            }
        };
    }

    /**
     * Generate specification recommendations using AI service
     */
    private async generateSpecificationRecommendations(request: HybridRecommendationRequest): Promise<HybridRecommendationResponse> {
        const specResponse = await aiContentGenerationService.enhanceSpecifications({
            userProduct: request.userProduct,
            category: request.category,
            region: request.region
        });

        return {
            recommendations: [
                {
                    type: 'enhanced_specifications',
                    content: specResponse.enhancedSpecifications,
                    missingSpecs: specResponse.missingSpecs,
                    competitorAdvantages: specResponse.competitorAdvantages,
                    confidence: specResponse.confidence
                }
            ],
            source: 'ai_generated',
            confidence: specResponse.confidence,
            dataQuality: {
                competitorDataAvailable: true,
                competitorCount: 0,
                aiEnhanced: true
            }
        };
    }

    /**
     * Generate keyword recommendations using AI service
     */
    private async generateKeywordRecommendations(request: HybridRecommendationRequest): Promise<HybridRecommendationResponse> {
        const keywordResponse = await aiContentGenerationService.extractKeywords({
            userProduct: request.userProduct,
            category: request.category,
            region: request.region
        });

        return {
            recommendations: [
                {
                    type: 'keyword_optimization',
                    primaryKeywords: keywordResponse.primaryKeywords,
                    secondaryKeywords: keywordResponse.secondaryKeywords,
                    missingKeywords: keywordResponse.missingKeywords,
                    keywordGaps: keywordResponse.keywordGaps
                }
            ],
            source: 'ai_generated',
            confidence: 85, // Default confidence for keyword extraction
            dataQuality: {
                competitorDataAvailable: true,
                competitorCount: 0,
                aiEnhanced: true
            }
        };
    }
}

export const hybridRecommendationService = new HybridRecommendationService();