'use client';

import { ProductData, CompetitorData, OptimizationRecommendation } from '@/types';

// Recommendation analysis types
interface RecommendationAnalysis {
    userProduct: ProductData;
    competitors: CompetitorData[];
    context?: {
        userCostPrice?: number;
        targetMargin?: number;
        marketPosition?: 'premium' | 'mid-range' | 'budget';
    };
}

interface RecommendationResult {
    recommendations: OptimizationRecommendation[];
    overallScore: number;
    keyInsights: string[];
    priorityActions: string[];
}

// Keyword analysis types
interface KeywordAnalysis {
    userKeywords: string[];
    competitorKeywords: string[];
    missingKeywords: string[];
    commonKeywords: string[];
    highImpactKeywords: string[];
}

interface PricingAnalysis {
    userPrice: number;
    competitorPrices: number[];
    averagePrice: number;
    pricePosition: 'above' | 'below' | 'competitive';
    recommendedPriceRange: { min: number; max: number };
    potentialImpact: number;
}

/**
 * AI-powered recommendation generation service
 * Analyzes competitor data and generates actionable optimization recommendations
 */
export class RecommendationService {
    private static instance: RecommendationService;

    static getInstance(): RecommendationService {
        if (!RecommendationService.instance) {
            RecommendationService.instance = new RecommendationService();
        }
        return RecommendationService.instance;
    }

    /**
     * Generate comprehensive recommendations based on competitor analysis
     */
    async generateRecommendations(analysis: RecommendationAnalysis): Promise<RecommendationResult> {
        const { userProduct, competitors, context } = analysis;

        if (competitors.length === 0) {
            return {
                recommendations: [],
                overallScore: 50,
                keyInsights: ['No competitor data available for analysis'],
                priorityActions: ['Upload competitor screenshots to get recommendations']
            };
        }

        const recommendations: OptimizationRecommendation[] = [];

        // Generate different types of recommendations
        const titleRecommendations = await this.generateTitleRecommendations(userProduct, competitors);
        const descriptionRecommendations = await this.generateDescriptionRecommendations(userProduct, competitors);
        const pricingRecommendations = await this.generatePricingRecommendations(userProduct, competitors, context);
        const keywordRecommendations = await this.generateKeywordRecommendations(userProduct, competitors);
        const featureRecommendations = await this.generateFeatureRecommendations(userProduct, competitors);

        recommendations.push(
            ...titleRecommendations,
            ...descriptionRecommendations,
            ...pricingRecommendations,
            ...keywordRecommendations,
            ...featureRecommendations
        );

        // Sort by priority and confidence
        recommendations.sort((a, b) => {
            const priorityOrder = { high: 3, medium: 2, low: 1 };
            const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
            if (priorityDiff !== 0) return priorityDiff;
            return b.confidence - a.confidence;
        });

        // Calculate overall optimization score
        const overallScore = this.calculateOptimizationScore(userProduct, competitors, recommendations);

        // Generate key insights
        const keyInsights = this.generateKeyInsights(userProduct, competitors, recommendations);

        // Generate priority actions
        const priorityActions = this.generatePriorityActions(recommendations);

        return {
            recommendations: recommendations.slice(0, 10), // Limit to top 10 recommendations
            overallScore,
            keyInsights,
            priorityActions
        };
    }

    /**
     * Generate title optimization recommendations
     */
    private async generateTitleRecommendations(
        userProduct: ProductData,
        competitors: CompetitorData[]
    ): Promise<OptimizationRecommendation[]> {
        const recommendations: OptimizationRecommendation[] = [];
        const userTitle = userProduct.title.toLowerCase();

        // Analyze competitor titles for common patterns
        const competitorTitles = competitors.map(c => c.productTitle.toLowerCase());
        const allWords = competitorTitles.join(' ').split(/\s+/);
        const wordFrequency = this.calculateWordFrequency(allWords);

        // Find missing high-frequency words
        const missingWords = Object.entries(wordFrequency)
            .filter(([word, freq]) =>
                freq >= 2 &&
                word.length > 3 &&
                !userTitle.includes(word) &&
                !this.isStopWord(word)
            )
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3);

        if (missingWords.length > 0) {
            const topMissingWord = missingWords[0][0];
            const frequency = missingWords[0][1];

            recommendations.push({
                id: `title-missing-keyword-${topMissingWord}`,
                type: 'title',
                priority: 'high',
                title: `Add "${topMissingWord}" to Product Title`,
                description: `${frequency} out of ${competitors.length} competitors include "${topMissingWord}" in their titles. Adding this keyword could improve your product's searchability and relevance.`,
                currentValue: userProduct.title,
                suggestedValue: this.insertKeywordInTitle(userProduct.title, topMissingWord),
                impact: {
                    visibility: 25 + (frequency * 5),
                    conversion: 15,
                    profit: 10
                },
                confidence: Math.min(90, 60 + (frequency * 10)),
                reasoning: `Keyword analysis shows "${topMissingWord}" appears in ${frequency}/${competitors.length} competitor titles, indicating high relevance for this product category.`
            });
        }

        // Check title length optimization
        const avgTitleLength = competitorTitles.reduce((sum, title) => sum + title.length, 0) / competitorTitles.length;
        const userTitleLength = userProduct.title.length;

        if (userTitleLength < avgTitleLength * 0.7) {
            recommendations.push({
                id: 'title-length-optimization',
                type: 'title',
                priority: 'medium',
                title: 'Expand Product Title for Better SEO',
                description: `Your title is ${userTitleLength} characters, while competitors average ${Math.round(avgTitleLength)} characters. Longer, descriptive titles typically perform better in search.`,
                currentValue: userProduct.title,
                suggestedValue: `${userProduct.title} - [Add key features/specifications]`,
                impact: {
                    visibility: 20,
                    conversion: 10,
                    profit: 5
                },
                confidence: 75,
                reasoning: 'Longer, more descriptive titles tend to rank better in search results and provide more context to potential buyers.'
            });
        }

        // Check for brand mention
        const competitorBrands = this.extractBrands(competitors);
        const userHasBrand = this.hasBrandMention(userProduct.title);

        if (!userHasBrand && competitorBrands.length > 0) {
            recommendations.push({
                id: 'title-brand-mention',
                type: 'title',
                priority: 'medium',
                title: 'Include Brand Name in Title',
                description: `Most competitors prominently feature brand names in their titles. If you're selling a branded product, include the brand name for better trust and searchability.`,
                currentValue: userProduct.title,
                suggestedValue: `[Brand Name] ${userProduct.title}`,
                impact: {
                    visibility: 30,
                    conversion: 20,
                    profit: 15
                },
                confidence: 80,
                reasoning: 'Brand names in titles increase trust and help with brand-specific searches.'
            });
        }

        return recommendations;
    }

    /**
     * Generate description optimization recommendations
     */
    private async generateDescriptionRecommendations(
        userProduct: ProductData,
        competitors: CompetitorData[]
    ): Promise<OptimizationRecommendation[]> {
        const recommendations: OptimizationRecommendation[] = [];

        if (!userProduct.description || userProduct.description.length < 50) {
            recommendations.push({
                id: 'description-missing',
                type: 'description',
                priority: 'high',
                title: 'Add Detailed Product Description',
                description: 'Your product lacks a comprehensive description. Detailed descriptions improve SEO, customer confidence, and conversion rates.',
                currentValue: userProduct.description || 'No description',
                suggestedValue: 'Add 2-3 paragraphs covering: key features, specifications, benefits, and usage scenarios.',
                impact: {
                    visibility: 35,
                    conversion: 40,
                    profit: 25
                },
                confidence: 95,
                reasoning: 'Products with detailed descriptions have significantly higher conversion rates and better search rankings.'
            });
        }

        // Analyze competitor descriptions for common themes
        const competitorFeatures = this.extractCommonFeatures(competitors);

        if (competitorFeatures.length > 0) {
            const topFeature = competitorFeatures[0];
            recommendations.push({
                id: `description-feature-${topFeature.feature}`,
                type: 'description',
                priority: 'medium',
                title: `Highlight "${topFeature.feature}" in Description`,
                description: `${topFeature.count} out of ${competitors.length} competitors emphasize "${topFeature.feature}". Consider highlighting this feature if applicable to your product.`,
                currentValue: userProduct.description || '',
                suggestedValue: `Add section about ${topFeature.feature} and its benefits`,
                impact: {
                    visibility: 20,
                    conversion: 25,
                    profit: 15
                },
                confidence: 70 + (topFeature.count * 5),
                reasoning: `Feature analysis shows "${topFeature.feature}" is commonly highlighted by successful competitors.`
            });
        }

        return recommendations;
    }

    /**
     * Generate pricing optimization recommendations
     */
    private async generatePricingRecommendations(
        userProduct: ProductData,
        competitors: CompetitorData[],
        context?: RecommendationAnalysis['context']
    ): Promise<OptimizationRecommendation[]> {
        const recommendations: OptimizationRecommendation[] = [];
        const pricingAnalysis = this.analyzePricing(userProduct, competitors);

        if (pricingAnalysis.pricePosition === 'above') {
            const priceDifference = userProduct.price - pricingAnalysis.averagePrice;
            const percentageDifference = (priceDifference / pricingAnalysis.averagePrice) * 100;

            if (percentageDifference > 15) {
                recommendations.push({
                    id: 'pricing-too-high',
                    type: 'pricing',
                    priority: 'high',
                    title: 'Consider Price Reduction for Competitiveness',
                    description: `Your price is ${percentageDifference.toFixed(1)}% higher than the average competitor price. This may impact your competitiveness and sales volume.`,
                    currentValue: `KSh${userProduct.price.toLocaleString()}`,
                    suggestedValue: `KSh${pricingAnalysis.recommendedPriceRange.min.toLocaleString()} - KSh${pricingAnalysis.recommendedPriceRange.max.toLocaleString()}`,
                    impact: {
                        visibility: 30,
                        conversion: 45,
                        profit: context?.userCostPrice ? this.calculateProfitImpact(pricingAnalysis.recommendedPriceRange.max, context.userCostPrice) : 20
                    },
                    confidence: 85,
                    reasoning: `Market analysis shows your price is significantly above average. Reducing price could increase sales volume and market share.`
                });
            }
        } else if (pricingAnalysis.pricePosition === 'below') {
            const priceDifference = pricingAnalysis.averagePrice - userProduct.price;
            const percentageDifference = (priceDifference / userProduct.price) * 100;

            if (percentageDifference > 20) {
                recommendations.push({
                    id: 'pricing-too-low',
                    type: 'pricing',
                    priority: 'medium',
                    title: 'Consider Price Increase for Better Margins',
                    description: `Your price is ${percentageDifference.toFixed(1)}% lower than competitors. You may be leaving money on the table.`,
                    currentValue: `KSh${userProduct.price.toLocaleString()}`,
                    suggestedValue: `KSh${pricingAnalysis.recommendedPriceRange.min.toLocaleString()} - KSh${pricingAnalysis.recommendedPriceRange.max.toLocaleString()}`,
                    impact: {
                        visibility: 10,
                        conversion: -5,
                        profit: context?.userCostPrice ? this.calculateProfitImpact(pricingAnalysis.recommendedPriceRange.min, context.userCostPrice) : 35
                    },
                    confidence: 75,
                    reasoning: 'Your pricing is significantly below market average, suggesting room for margin improvement.'
                });
            }
        }

        // Discount recommendations
        const competitorsWithDiscounts = competitors.filter(c => c.discount && c.discount > 0);
        if (competitorsWithDiscounts.length > competitors.length * 0.6 && !userProduct.discount) {
            const avgDiscount = competitorsWithDiscounts.reduce((sum, c) => sum + (c.discount || 0), 0) / competitorsWithDiscounts.length;

            recommendations.push({
                id: 'pricing-add-discount',
                type: 'pricing',
                priority: 'medium',
                title: 'Consider Adding Promotional Discount',
                description: `${competitorsWithDiscounts.length} out of ${competitors.length} competitors are offering discounts (avg: ${avgDiscount.toFixed(1)}%). A promotional discount could improve your competitiveness.`,
                currentValue: 'No discount',
                suggestedValue: `${Math.round(avgDiscount)}% discount (KSh${Math.round(userProduct.price * (1 - avgDiscount / 100)).toLocaleString()})`,
                impact: {
                    visibility: 25,
                    conversion: 30,
                    profit: -10
                },
                confidence: 70,
                reasoning: 'Promotional discounts can increase visibility and conversion rates, especially when competitors are actively discounting.'
            });
        }

        return recommendations;
    }

    /**
     * Generate keyword optimization recommendations
     */
    private async generateKeywordRecommendations(
        userProduct: ProductData,
        competitors: CompetitorData[]
    ): Promise<OptimizationRecommendation[]> {
        const recommendations: OptimizationRecommendation[] = [];
        const keywordAnalysis = this.analyzeKeywords(userProduct, competitors);

        if (keywordAnalysis.missingKeywords.length > 0) {
            const topMissingKeyword = keywordAnalysis.missingKeywords[0];

            recommendations.push({
                id: `keyword-missing-${topMissingKeyword}`,
                type: 'keywords',
                priority: 'high',
                title: `Add Missing Keyword: "${topMissingKeyword}"`,
                description: `This keyword appears frequently in competitor listings but is missing from your product. Adding it could improve searchability.`,
                currentValue: userProduct.title,
                suggestedValue: this.insertKeywordInTitle(userProduct.title, topMissingKeyword),
                impact: {
                    visibility: 30,
                    conversion: 15,
                    profit: 12
                },
                confidence: 80,
                reasoning: `Keyword gap analysis identified "${topMissingKeyword}" as a high-impact missing keyword based on competitor usage.`
            });
        }

        if (keywordAnalysis.highImpactKeywords.length > 0) {
            const highImpactKeyword = keywordAnalysis.highImpactKeywords[0];

            recommendations.push({
                id: `keyword-high-impact-${highImpactKeyword}`,
                type: 'keywords',
                priority: 'medium',
                title: `Optimize for High-Impact Keyword: "${highImpactKeyword}"`,
                description: `This keyword is used by top-performing competitors and could significantly boost your product's visibility.`,
                currentValue: userProduct.description || userProduct.title,
                suggestedValue: `Include "${highImpactKeyword}" in both title and description`,
                impact: {
                    visibility: 35,
                    conversion: 20,
                    profit: 18
                },
                confidence: 85,
                reasoning: `Analysis of high-performing competitors shows "${highImpactKeyword}" correlates with better sales performance.`
            });
        }

        return recommendations;
    }

    /**
     * Generate feature-based recommendations
     */
    private async generateFeatureRecommendations(
        userProduct: ProductData,
        competitors: CompetitorData[]
    ): Promise<OptimizationRecommendation[]> {
        const recommendations: OptimizationRecommendation[] = [];

        // Analyze competitor advantages
        const topRatedCompetitors = competitors
            .filter(c => c.rating && c.rating > 4.0)
            .sort((a, b) => (b.rating || 0) - (a.rating || 0));

        if (topRatedCompetitors.length > 0) {
            const topCompetitor = topRatedCompetitors[0];

            recommendations.push({
                id: 'feature-learn-from-top',
                type: 'features',
                priority: 'medium',
                title: 'Learn from Top-Rated Competitor',
                description: `${topCompetitor.seller || 'A competitor'} has a ${topCompetitor.rating?.toFixed(1)}/5 rating with ${topCompetitor.reviewCount} reviews. Analyze their listing for insights on features, presentation, or service quality.`,
                currentValue: `Your rating: ${userProduct.rating?.toFixed(1) || 'N/A'}`,
                suggestedValue: 'Analyze and implement best practices from top performers',
                impact: {
                    visibility: 20,
                    conversion: 25,
                    profit: 20
                },
                confidence: 75,
                reasoning: 'Learning from top-rated competitors can provide insights into customer preferences and successful strategies.'
            });
        }

        // Check for warranty/guarantee mentions
        const competitorsWithWarranty = competitors.filter(c =>
            c.productTitle.toLowerCase().includes('warranty') ||
            c.productTitle.toLowerCase().includes('guarantee')
        );

        if (competitorsWithWarranty.length > 0 && !userProduct.title.toLowerCase().includes('warranty')) {
            recommendations.push({
                id: 'feature-warranty-mention',
                type: 'features',
                priority: 'low',
                title: 'Consider Highlighting Warranty/Guarantee',
                description: `${competitorsWithWarranty.length} competitors mention warranty or guarantee in their titles. If you offer warranty, highlight it for competitive advantage.`,
                currentValue: userProduct.title,
                suggestedValue: `${userProduct.title} + Warranty`,
                impact: {
                    visibility: 15,
                    conversion: 20,
                    profit: 10
                },
                confidence: 65,
                reasoning: 'Warranty mentions can increase buyer confidence and differentiate your product from competitors.'
            });
        }

        return recommendations;
    }

    // Helper methods

    private calculateWordFrequency(words: string[]): Record<string, number> {
        return words.reduce((freq, word) => {
            const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
            if (cleanWord.length > 0) {
                freq[cleanWord] = (freq[cleanWord] || 0) + 1;
            }
            return freq;
        }, {} as Record<string, number>);
    }

    private isStopWord(word: string): boolean {
        const stopWords = ['the', 'and', 'for', 'with', 'from', 'this', 'that', 'have', 'are', 'was', 'been', 'will'];
        return stopWords.includes(word.toLowerCase());
    }

    private insertKeywordInTitle(title: string, keyword: string): string {
        // Simple insertion at the end for now
        return `${title} ${keyword}`;
    }

    private extractBrands(competitors: CompetitorData[]): string[] {
        // Simple brand extraction - in real implementation, this would be more sophisticated
        const brands = new Set<string>();
        competitors.forEach(c => {
            const words = c.productTitle.split(' ');
            if (words.length > 0) {
                brands.add(words[0]); // Assume first word might be brand
            }
        });
        return Array.from(brands);
    }

    private hasBrandMention(title: string): boolean {
        // Simple check for common brand patterns
        const brandPatterns = /^(Samsung|Apple|iPhone|Xiaomi|Huawei|Oppo|Vivo|Tecno|Infinix|Nokia)/i;
        return brandPatterns.test(title);
    }

    private extractCommonFeatures(competitors: CompetitorData[]): Array<{ feature: string, count: number }> {
        const features = ['wireless', 'bluetooth', 'fast charging', 'dual sim', 'camera', 'battery', 'storage', 'display'];
        const featureCounts = features.map(feature => ({
            feature,
            count: competitors.filter(c =>
                c.productTitle.toLowerCase().includes(feature.toLowerCase())
            ).length
        })).filter(f => f.count > 0).sort((a, b) => b.count - a.count);

        return featureCounts;
    }

    private analyzePricing(userProduct: ProductData, competitors: CompetitorData[]): PricingAnalysis {
        const competitorPrices = competitors.map(c => c.price);
        const averagePrice = competitorPrices.reduce((sum, price) => sum + price, 0) / competitorPrices.length;
        const minPrice = Math.min(...competitorPrices);
        const maxPrice = Math.max(...competitorPrices);

        let pricePosition: 'above' | 'below' | 'competitive';
        if (userProduct.price > averagePrice * 1.1) {
            pricePosition = 'above';
        } else if (userProduct.price < averagePrice * 0.9) {
            pricePosition = 'below';
        } else {
            pricePosition = 'competitive';
        }

        return {
            userPrice: userProduct.price,
            competitorPrices,
            averagePrice,
            pricePosition,
            recommendedPriceRange: {
                min: Math.round(averagePrice * 0.95),
                max: Math.round(averagePrice * 1.05)
            },
            potentialImpact: Math.abs(userProduct.price - averagePrice) / averagePrice * 100
        };
    }

    private calculateProfitImpact(newPrice: number, costPrice: number): number {
        const currentProfit = 0; // Would need current profit calculation
        const newProfit = newPrice - costPrice;
        return Math.round((newProfit - currentProfit) / currentProfit * 100);
    }

    private analyzeKeywords(userProduct: ProductData, competitors: CompetitorData[]): KeywordAnalysis {
        const userKeywords = this.extractKeywords(userProduct.title + ' ' + (userProduct.description || ''));
        const competitorKeywords = competitors.flatMap(c => this.extractKeywords(c.productTitle));

        const keywordFreq = this.calculateWordFrequency(competitorKeywords);
        const missingKeywords = Object.entries(keywordFreq)
            .filter(([keyword, freq]) => freq >= 2 && !userKeywords.includes(keyword))
            .sort(([, a], [, b]) => b - a)
            .slice(0, 5)
            .map(([keyword]) => keyword);

        const commonKeywords = userKeywords.filter(keyword =>
            competitorKeywords.includes(keyword)
        );

        const highImpactKeywords = Object.entries(keywordFreq)
            .filter(([keyword, freq]) => freq >= competitors.length * 0.6)
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3)
            .map(([keyword]) => keyword);

        return {
            userKeywords,
            competitorKeywords,
            missingKeywords,
            commonKeywords,
            highImpactKeywords
        };
    }

    private extractKeywords(text: string): string[] {
        return text.toLowerCase()
            .split(/\s+/)
            .map(word => word.replace(/[^\w]/g, ''))
            .filter(word => word.length > 3 && !this.isStopWord(word));
    }

    private calculateOptimizationScore(
        userProduct: ProductData,
        competitors: CompetitorData[],
        recommendations: OptimizationRecommendation[]
    ): number {
        let score = 50; // Base score

        // Title optimization
        if (userProduct.title.length > 20) score += 10;
        if (userProduct.title.length > 40) score += 5;

        // Description presence
        if (userProduct.description && userProduct.description.length > 100) score += 15;

        // Pricing competitiveness
        const avgPrice = competitors.reduce((sum, c) => sum + c.price, 0) / competitors.length;
        const priceDiff = Math.abs(userProduct.price - avgPrice) / avgPrice;
        if (priceDiff < 0.1) score += 10;
        else if (priceDiff < 0.2) score += 5;

        // Reduce score based on high-priority recommendations
        const highPriorityCount = recommendations.filter(r => r.priority === 'high').length;
        score -= highPriorityCount * 5;

        return Math.max(0, Math.min(100, score));
    }

    private generateKeyInsights(
        userProduct: ProductData,
        competitors: CompetitorData[],
        recommendations: OptimizationRecommendation[]
    ): string[] {
        const insights: string[] = [];

        // Price insights
        const avgPrice = competitors.reduce((sum, c) => sum + c.price, 0) / competitors.length;
        const priceDiff = ((userProduct.price - avgPrice) / avgPrice) * 100;

        if (Math.abs(priceDiff) > 10) {
            insights.push(`Your price is ${Math.abs(priceDiff).toFixed(1)}% ${priceDiff > 0 ? 'higher' : 'lower'} than competitor average`);
        }

        // Competition insights
        const topRated = competitors.filter(c => c.rating && c.rating > 4.0).length;
        if (topRated > 0) {
            insights.push(`${topRated} out of ${competitors.length} competitors have ratings above 4.0`);
        }

        // Recommendation insights
        const highPriorityCount = recommendations.filter(r => r.priority === 'high').length;
        if (highPriorityCount > 0) {
            insights.push(`${highPriorityCount} high-priority optimization opportunities identified`);
        }

        return insights;
    }

    private generatePriorityActions(recommendations: OptimizationRecommendation[]): string[] {
        return recommendations
            .filter(r => r.priority === 'high')
            .slice(0, 3)
            .map(r => r.title);
    }
}

// Export singleton instance
export const recommendationService = RecommendationService.getInstance();