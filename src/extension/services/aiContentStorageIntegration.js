/**
 * AI Content Storage Integration Service
 * 
 * This service integrates with the database query optimizer to provide
 * intelligent storage and retrieval of AI-generated content with Firebase.
 */

class AIContentStorageIntegration {
    constructor(queryOptimizer) {
        this.queryOptimizer = queryOptimizer;
        this.baseURL = this.getBaseURL();
        this.storageCache = new Map();
        this.retrievalCache = new Map();
        
        // Storage configuration
        this.config = {
            batchSize: 10,
            maxRetries: 3,
            retryDelay: 1000,
            cacheTimeout: 30 * 60 * 1000, // 30 minutes
            qualityThreshold: 60,
            maxStorageSize: 1000 // Maximum items to store per content type
        };

        console.log('AIContentStorageIntegration initialized');
    }

    getBaseURL() {
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            return 'http://localhost:3000';
        }
        return 'https://your-dashboard-domain.com';
    }

    /**
     * Store AI-generated content with intelligent categorization and quality scoring
     */
    async storeAIContent(contentData) {
        try {
            console.log('Storing AI content with enhanced categorization:', contentData.contentType);

            // Enhance content data with quality metrics
            const enhancedData = await this.enhanceContentForStorage(contentData);
            
            // Check if similar content already exists
            const existingSimilar = await this.findSimilarStoredContent(enhancedData);
            
            if (existingSimilar && existingSimilar.qualityScore >= enhancedData.qualityScore) {
                console.log('Similar higher-quality content already exists, skipping storage');
                return {
                    success: true,
                    action: 'skipped',
                    reason: 'similar_content_exists',
                    existingContentId: existingSimilar.id
                };
            }

            // Store the content
            const storageResult = await this.executeContentStorage(enhancedData);
            
            // Cache the stored content for immediate reuse
            await this.cacheStoredContent(storageResult.contentId, enhancedData);
            
            // Update storage analytics
            await this.updateStorageAnalytics(enhancedData);

            return {
                success: true,
                action: 'stored',
                contentId: storageResult.contentId,
                qualityScore: enhancedData.qualityScore,
                categorization: enhancedData.categorization
            };

        } catch (error) {
            console.error('Failed to store AI content:', error);
            throw new Error(`Content storage failed: ${error.message}`);
        }
    }

    /**
     * Enhance content data with quality metrics and categorization
     */
    async enhanceContentForStorage(contentData) {
        const enhanced = { ...contentData };

        // Calculate quality score
        enhanced.qualityScore = this.calculateContentQuality(contentData);
        
        // Add intelligent categorization
        enhanced.categorization = await this.categorizeContent(contentData);
        
        // Add storage metadata
        enhanced.storageMetadata = {
            storedAt: new Date().toISOString(),
            version: '1.0',
            source: 'ai_generation_enhanced',
            processingTime: Date.now()
        };

        // Add content analysis
        enhanced.contentAnalysis = this.analyzeContentCharacteristics(contentData);

        return enhanced;
    }

    /**
     * Calculate comprehensive quality score for content
     */
    calculateContentQuality(contentData) {
        let score = 0;
        let factors = 0;

        // Base confidence score (30% weight)
        if (contentData.confidence) {
            score += (contentData.confidence / 100) * 0.3;
            factors++;
        }

        // Content completeness and length (25% weight)
        if (contentData.generatedContent && Array.isArray(contentData.generatedContent)) {
            const avgLength = contentData.generatedContent.reduce((sum, content) => {
                return sum + (typeof content === 'string' ? content.length : 0);
            }, 0) / contentData.generatedContent.length;
            
            const optimalLength = this.getOptimalLength(contentData.contentType);
            const lengthScore = this.calculateLengthScore(avgLength, optimalLength);
            score += lengthScore * 0.25;
            factors++;
        }

        // Competitor data usage (20% weight)
        if (contentData.dataSource === 'competitor_analysis') {
            score += 0.2; // Higher score for competitor-based content
            factors++;
        } else if (contentData.dataSource === 'ai_generation') {
            score += 0.1; // Lower score for pure AI generation
            factors++;
        }

        // Metadata completeness (15% weight)
        const metadataScore = this.calculateMetadataCompleteness(contentData);
        score += metadataScore * 0.15;
        factors++;

        // Content uniqueness (10% weight)
        const uniquenessScore = this.calculateContentUniqueness(contentData);
        score += uniquenessScore * 0.1;
        factors++;

        return Math.round((score / factors) * 100);
    }

    /**
     * Categorize content for better organization and retrieval
     */
    async categorizeContent(contentData) {
        const categorization = {
            // Primary categorization
            contentType: contentData.contentType,
            productCategory: this.normalizeCategory(contentData.productCategory),
            region: contentData.metadata?.region || 'global',
            
            // Quality tier
            qualityTier: this.determineQualityTier(contentData.confidence),
            
            // Price segment
            priceSegment: this.categorizePriceSegment(contentData.metadata?.productPrice),
            
            // Brand tier
            brandTier: this.categorizeBrandTier(contentData.metadata?.productBrand),
            
            // Content characteristics
            contentLength: this.categorizeContentLength(contentData),
            contentStyle: this.determineContentStyle(contentData),
            
            // Usage context
            targetAudience: this.determineTargetAudience(contentData),
            marketPosition: this.determineMarketPosition(contentData),
            
            // Technical metadata
            generationMethod: contentData.dataSource || 'unknown',
            hasCompetitorInsights: !!(contentData.competitorInsights && contentData.competitorInsights.length > 0)
        };

        return categorization;
    }

    /**
     * Find similar stored content to avoid duplicates
     */
    async findSimilarStoredContent(contentData) {
        try {
            const searchParams = {
                contentType: contentData.contentType,
                productData: {
                    name: contentData.productName,
                    category: contentData.productCategory,
                    brand: contentData.metadata?.productBrand,
                    region: contentData.metadata?.region
                },
                minQualityScore: 50,
                limit: 5,
                sortBy: 'quality'
            };

            const response = await fetch(`${this.baseURL}/api/ai-content-storage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    action: 'retrieve',
                    ...searchParams
                })
            });

            if (!response.ok) {
                return null;
            }

            const result = await response.json();
            
            if (result.success && result.data.content && result.data.content.length > 0) {
                // Find the most similar content
                return this.findMostSimilarContent(contentData, result.data.content);
            }

            return null;

        } catch (error) {
            console.error('Error finding similar content:', error);
            return null;
        }
    }

    /**
     * Execute the actual content storage via API
     */
    async executeContentStorage(enhancedData) {
        const storagePayload = {
            action: 'store',
            contentType: enhancedData.contentType,
            content: enhancedData.generatedContent,
            productData: {
                name: enhancedData.productName,
                category: enhancedData.productCategory,
                brand: enhancedData.metadata?.productBrand,
                price: enhancedData.metadata?.productPrice,
                region: enhancedData.metadata?.region
            },
            region: enhancedData.metadata?.region || 'global',
            generationMetadata: {
                aiModel: 'gemini-pro',
                confidence: enhancedData.confidence,
                basedOnCompetitorData: enhancedData.dataSource === 'competitor_analysis',
                competitorInsights: enhancedData.competitorInsights || [],
                qualityScore: enhancedData.qualityScore,
                categorization: enhancedData.categorization,
                contentAnalysis: enhancedData.contentAnalysis,
                storageMetadata: enhancedData.storageMetadata
            }
        };

        const response = await fetch(`${this.baseURL}/api/ai-content-storage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(storagePayload)
        });

        if (!response.ok) {
            throw new Error(`Storage API failed: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        
        if (!result.success) {
            throw new Error(`Storage failed: ${result.error}`);
        }

        return result.data;
    }

    /**
     * Retrieve stored AI content for reuse
     */
    async retrieveStoredContent(queryParams) {
        try {
            console.log('Retrieving stored AI content:', queryParams);

            // Check cache first
            const cacheKey = this.generateRetrievalCacheKey(queryParams);
            const cached = this.getFromRetrievalCache(cacheKey);
            
            if (cached) {
                console.log('Returning cached retrieval result');
                return cached;
            }

            // Execute retrieval
            const retrievalResult = await this.executeContentRetrieval(queryParams);
            
            // Cache the result
            this.setRetrievalCache(cacheKey, retrievalResult);
            
            return retrievalResult;

        } catch (error) {
            console.error('Failed to retrieve stored content:', error);
            return {
                success: false,
                content: [],
                error: error.message
            };
        }
    }

    /**
     * Execute content retrieval via API
     */
    async executeContentRetrieval(queryParams) {
        const retrievalPayload = {
            action: 'retrieve',
            contentType: queryParams.contentType,
            productData: queryParams.productData,
            minQualityScore: queryParams.minQualityScore || this.config.qualityThreshold,
            limit: queryParams.limit || 10,
            sortBy: queryParams.sortBy || 'quality'
        };

        const response = await fetch(`${this.baseURL}/api/ai-content-storage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(retrievalPayload)
        });

        if (!response.ok) {
            throw new Error(`Retrieval API failed: ${response.status} ${response.statusText}`);
        }

        const result = await response.json();
        
        if (!result.success) {
            throw new Error(`Retrieval failed: ${result.error}`);
        }

        return {
            success: true,
            content: result.data.content || [],
            totalFound: result.data.totalFound || 0,
            qualityStats: result.data.qualityStats || {}
        };
    }

    /**
     * Record content usage feedback for learning
     */
    async recordContentFeedback(contentId, action, contextData, rating = null) {
        try {
            console.log(`Recording content feedback: ${action} for content ${contentId}`);

            const feedbackPayload = {
                action: 'feedback',
                contentId: contentId,
                action: action, // 'selected', 'applied', 'rejected', 'modified'
                rating: rating,
                contextData: {
                    productName: contextData.productName,
                    category: contextData.category,
                    region: contextData.region,
                    timestamp: new Date().toISOString()
                }
            };

            const response = await fetch(`${this.baseURL}/api/ai-content-storage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(feedbackPayload)
            });

            if (response.ok) {
                console.log('Content feedback recorded successfully');
                return true;
            } else {
                console.warn('Failed to record content feedback:', response.statusText);
                return false;
            }

        } catch (error) {
            console.error('Error recording content feedback:', error);
            return false;
        }
    }

    /**
     * Get content performance analytics
     */
    async getContentAnalytics(contentType, category, days = 30) {
        try {
            const analyticsPayload = {
                action: 'analytics',
                contentType: contentType,
                category: category,
                days: days
            };

            const response = await fetch(`${this.baseURL}/api/ai-content-storage`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(analyticsPayload)
            });

            if (!response.ok) {
                throw new Error(`Analytics API failed: ${response.status}`);
            }

            const result = await response.json();
            return result.success ? result.data : null;

        } catch (error) {
            console.error('Error getting content analytics:', error);
            return null;
        }
    }

    // Helper methods for content analysis
    getOptimalLength(contentType) {
        const optimalLengths = {
            'title': 75,
            'description': 350,
            'specifications': 200,
            'highlights': 150
        };
        return optimalLengths[contentType] || 200;
    }

    calculateLengthScore(actualLength, optimalLength) {
        const ratio = actualLength / optimalLength;
        if (ratio >= 0.8 && ratio <= 1.2) return 1.0; // Perfect range
        if (ratio >= 0.6 && ratio <= 1.5) return 0.8; // Good range
        if (ratio >= 0.4 && ratio <= 2.0) return 0.6; // Acceptable range
        return 0.3; // Poor length
    }

    calculateMetadataCompleteness(contentData) {
        const requiredFields = ['productName', 'productCategory', 'contentType'];
        const optionalFields = ['productBrand', 'productPrice', 'region'];
        
        let score = 0;
        let total = 0;

        // Check required fields (70% weight)
        requiredFields.forEach(field => {
            if (contentData[field] || (contentData.metadata && contentData.metadata[field])) {
                score += 0.7 / requiredFields.length;
            }
            total += 0.7 / requiredFields.length;
        });

        // Check optional fields (30% weight)
        optionalFields.forEach(field => {
            if (contentData.metadata && contentData.metadata[field]) {
                score += 0.3 / optionalFields.length;
            }
            total += 0.3 / optionalFields.length;
        });

        return score / total;
    }

    calculateContentUniqueness(contentData) {
        // Simple uniqueness calculation based on content characteristics
        if (!contentData.generatedContent || !Array.isArray(contentData.generatedContent)) {
            return 0.5;
        }

        const content = contentData.generatedContent.join(' ');
        const words = content.toLowerCase().split(/\s+/);
        const uniqueWords = new Set(words);
        
        // Higher uniqueness for more diverse vocabulary
        return Math.min(uniqueWords.size / words.length * 2, 1.0);
    }

    // Categorization helper methods
    normalizeCategory(category) {
        if (!category) return 'general';
        return category.toLowerCase().replace(/[^a-z0-9]/g, '_');
    }

    determineQualityTier(confidence) {
        if (confidence >= 90) return 'premium';
        if (confidence >= 75) return 'high';
        if (confidence >= 60) return 'medium';
        return 'basic';
    }

    categorizePriceSegment(price) {
        if (!price) return 'unknown';
        if (price < 50) return 'budget';
        if (price < 200) return 'mid_range';
        if (price < 500) return 'premium';
        return 'luxury';
    }

    categorizeBrandTier(brand) {
        if (!brand) return 'unknown';
        // This could be enhanced with a comprehensive brand database
        const premiumBrands = ['samsung', 'apple', 'sony', 'lg', 'nike', 'adidas', 'canon', 'hp'];
        return premiumBrands.some(b => brand.toLowerCase().includes(b)) ? 'premium' : 'standard';
    }

    categorizeContentLength(contentData) {
        if (!contentData.generatedContent) return 'unknown';
        const totalLength = contentData.generatedContent.join(' ').length;
        
        if (totalLength < 50) return 'short';
        if (totalLength < 200) return 'medium';
        if (totalLength < 500) return 'long';
        return 'very_long';
    }

    determineContentStyle(contentData) {
        if (!contentData.generatedContent) return 'unknown';
        const content = contentData.generatedContent.join(' ').toLowerCase();
        
        if (content.includes('premium') || content.includes('luxury')) return 'premium';
        if (content.includes('affordable') || content.includes('budget')) return 'budget';
        if (content.includes('professional') || content.includes('business')) return 'professional';
        return 'standard';
    }

    determineTargetAudience(contentData) {
        const price = contentData.metadata?.productPrice;
        const category = contentData.productCategory?.toLowerCase();
        
        if (category?.includes('gaming') || category?.includes('tech')) return 'tech_enthusiasts';
        if (category?.includes('fashion') || category?.includes('beauty')) return 'lifestyle';
        if (price && price < 100) return 'budget_conscious';
        if (price && price > 500) return 'premium_buyers';
        return 'general';
    }

    determineMarketPosition(contentData) {
        const confidence = contentData.confidence || 0;
        const hasCompetitorData = contentData.dataSource === 'competitor_analysis';
        
        if (hasCompetitorData && confidence > 80) return 'competitive';
        if (confidence > 90) return 'premium';
        if (confidence < 60) return 'budget';
        return 'standard';
    }

    // Cache management
    cacheStoredContent(contentId, contentData) {
        const cacheEntry = {
            contentId: contentId,
            data: contentData,
            timestamp: Date.now()
        };
        
        this.storageCache.set(contentId, cacheEntry);
    }

    generateRetrievalCacheKey(queryParams) {
        const keyParts = [
            queryParams.contentType,
            queryParams.productData?.category || 'any',
            queryParams.productData?.region || 'global',
            queryParams.minQualityScore || 60,
            queryParams.limit || 10
        ];
        
        return keyParts.join('_').replace(/[^a-zA-Z0-9_]/g, '');
    }

    getFromRetrievalCache(key) {
        const cached = this.retrievalCache.get(key);
        if (cached && Date.now() - cached.timestamp < this.config.cacheTimeout) {
            return cached.data;
        }
        this.retrievalCache.delete(key);
        return null;
    }

    setRetrievalCache(key, data) {
        this.retrievalCache.set(key, {
            data: data,
            timestamp: Date.now()
        });
    }

    findMostSimilarContent(targetContent, storedContent) {
        let mostSimilar = null;
        let highestSimilarity = 0;

        storedContent.forEach(stored => {
            const similarity = this.calculateContentSimilarity(targetContent, stored);
            if (similarity > highestSimilarity) {
                highestSimilarity = similarity;
                mostSimilar = stored;
            }
        });

        return highestSimilarity > 0.7 ? mostSimilar : null; // 70% similarity threshold
    }

    calculateContentSimilarity(content1, content2) {
        // Simple similarity calculation based on category, brand, and content type
        let similarity = 0;
        let factors = 0;

        // Content type match (required)
        if (content1.contentType === content2.contentType) {
            similarity += 0.3;
        } else {
            return 0; // Different content types are not similar
        }
        factors++;

        // Category similarity
        if (content1.productCategory === content2.productCategory) {
            similarity += 0.3;
            factors++;
        }

        // Brand similarity
        const brand1 = content1.metadata?.productBrand?.toLowerCase();
        const brand2 = content2.metadata?.productBrand?.toLowerCase();
        if (brand1 && brand2 && brand1 === brand2) {
            similarity += 0.2;
            factors++;
        }

        // Region similarity
        const region1 = content1.metadata?.region;
        const region2 = content2.metadata?.region;
        if (region1 === region2) {
            similarity += 0.2;
            factors++;
        }

        return factors > 0 ? similarity / factors : 0;
    }

    async updateStorageAnalytics(contentData) {
        // Update internal analytics (could be expanded to track storage patterns)
        console.log('Storage analytics updated for:', contentData.contentType);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AIContentStorageIntegration };
} else if (typeof window !== 'undefined') {
    window.AIContentStorageIntegration = AIContentStorageIntegration;
}