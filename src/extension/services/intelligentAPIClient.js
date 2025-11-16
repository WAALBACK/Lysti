/**
 * Intelligent API Client with Data-First Approach
 * 
 * This service implements a smart data flow:
 * 1. First queries scraped competitor data from Firebase
 * 2. Uses product similarity matching to find relevant content
 * 3. Falls back to AI content generation when data is insufficient
 * 4. Stores AI-generated results back to Firebase for future use
 */

class IntelligentAPIClient {
    constructor() {
        this.baseURL = this.getBaseURL();
        this.cache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
        this.retryAttempts = 3;
        this.retryDelay = 1000; // 1 second

        // Initialize secure data handler
        this.secureHandler = new SecureDataHandler();

        // Initialize security monitor
        this.securityMonitor = new SecurityMonitor();

        // Initialize error handler
        this.errorHandler = new APIErrorHandler();

        console.log('IntelligentAPIClient initialized with base URL:', this.baseURL);
    }

    /**
     * Get the base URL for API calls
     */
    getBaseURL() {
        // In production, this would be the dashboard URL
        // For development, use localhost
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            return 'http://localhost:3000';
        }
        return 'https://your-dashboard-domain.com'; // Replace with actual domain
    }

    /**
     * Main method to get content recommendations with intelligent fallback
     */
    async getContentRecommendations(productData, contentType, options = {}) {
        try {
            // Sanitize input data for security
            const sanitizedProductData = this.sanitizeProductData(productData);
            console.log(`Getting ${contentType} recommendations for product:`, sanitizedProductData.name);

            // Step 1: Query scraped competitor data first
            const competitorData = await this.queryScrapedData(sanitizedProductData, options);
            
            if (this.hassufficientData(competitorData, contentType)) {
                console.log(`Found sufficient competitor data (${competitorData.length} items)`);
                return await this.generateFromCompetitorData(competitorData, productData, contentType);
            }

            console.log('Insufficient competitor data, falling back to AI generation');
            
            // Step 2: Fallback to AI content generation
            const aiGeneratedContent = await this.generateWithAI(productData, contentType, options);
            
            // Step 3: Store AI results back to Firebase for future use
            await this.storeAIContentToFirebase(aiGeneratedContent, productData, contentType);
            
            return aiGeneratedContent;

        } catch (error) {
            console.error(`Error getting ${contentType} recommendations:`, error);
            return this.errorHandler.handleRecommendationError(error, contentType);
        }
    }

    /**
     * Query scraped competitor data using existing endpoints
     */
    async queryScrapedData(productData, options = {}) {
        const cacheKey = `scraped_${productData.category}_${options.region}_${productData.name}`;
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) {
            console.log('Returning cached scraped data');
            return cached;
        }

        try {
            // Use existing /api/scraped-data endpoint
            const params = new URLSearchParams({
                type: 'marketplace',
                region: options.region || 'nigeria',
                limit: '50'
            });

            const response = await this.makeRequest(`/api/scraped-data?${params}`);
            
            if (!response.success) {
                throw new Error('Failed to fetch scraped data');
            }

            // Filter and match similar products
            const similarProducts = this.findSimilarProducts(
                response.data.marketplaceData || response.data,
                productData
            );

            // Cache the results
            this.setCache(cacheKey, similarProducts);
            
            console.log(`Found ${similarProducts.length} similar products from scraped data`);
            return similarProducts;

        } catch (error) {
            console.error('Error querying scraped data:', error);
            return [];
        }
    }

    /**
     * Find similar products using product similarity matching
     */
    findSimilarProducts(scrapedData, targetProduct) {
        if (!Array.isArray(scrapedData)) {
            return [];
        }

        const allProducts = [];
        
        // Extract products from scraped data structure
        scrapedData.forEach(dataEntry => {
            if (dataEntry.products && Array.isArray(dataEntry.products)) {
                allProducts.push(...dataEntry.products);
            }
        });

        // Calculate similarity scores and filter
        const similarProducts = allProducts
            .map(product => ({
                ...product,
                similarityScore: this.calculateSimilarityScore(product, targetProduct)
            }))
            .filter(product => product.similarityScore > 0.3) // Minimum similarity threshold
            .sort((a, b) => b.similarityScore - a.similarityScore)
            .slice(0, 20); // Top 20 most similar products

        return similarProducts;
    }

    /**
     * Calculate similarity score between products
     */
    calculateSimilarityScore(product, targetProduct) {
        let score = 0;
        let factors = 0;

        // Category match (highest weight)
        if (product.category && targetProduct.category) {
            if (product.category.toLowerCase() === targetProduct.category.toLowerCase()) {
                score += 0.4;
            } else if (product.category.toLowerCase().includes(targetProduct.category.toLowerCase()) ||
                      targetProduct.category.toLowerCase().includes(product.category.toLowerCase())) {
                score += 0.2;
            }
            factors++;
        }

        // Title/name similarity
        if (product.title && targetProduct.name) {
            const titleSimilarity = this.calculateTextSimilarity(product.title, targetProduct.name);
            score += titleSimilarity * 0.3;
            factors++;
        }

        // Price range similarity (if available)
        if (product.discountedPrice && targetProduct.salePrice) {
            const priceDiff = Math.abs(product.discountedPrice - targetProduct.salePrice) / targetProduct.salePrice;
            if (priceDiff < 0.5) { // Within 50% price range
                score += (1 - priceDiff) * 0.2;
            }
            factors++;
        }

        // Brand similarity (if available)
        if (product.seller && targetProduct.brand) {
            const brandSimilarity = this.calculateTextSimilarity(product.seller, targetProduct.brand);
            score += brandSimilarity * 0.1;
            factors++;
        }

        return factors > 0 ? score / factors : 0;
    }

    /**
     * Calculate text similarity using simple word overlap
     */
    calculateTextSimilarity(text1, text2) {
        if (!text1 || !text2) return 0;

        const words1 = text1.toLowerCase().split(/\s+/).filter(w => w.length > 2);
        const words2 = text2.toLowerCase().split(/\s+/).filter(w => w.length > 2);
        
        const intersection = words1.filter(word => words2.includes(word));
        const union = [...new Set([...words1, ...words2])];
        
        return union.length > 0 ? intersection.length / union.length : 0;
    }

    /**
     * Check if we have sufficient competitor data for content generation
     */
    hassufficientData(competitorData, contentType) {
        if (!Array.isArray(competitorData) || competitorData.length === 0) {
            return false;
        }

        // Different thresholds for different content types
        const thresholds = {
            'title': 3,        // Need at least 3 competitor titles
            'description': 2,  // Need at least 2 competitor descriptions
            'pricing': 5,      // Need at least 5 competitor prices
            'specifications': 2 // Need at least 2 competitor specs
        };

        const minRequired = thresholds[contentType] || 2;
        
        // Count products with relevant data for the content type
        let validCount = 0;
        
        competitorData.forEach(product => {
            switch (contentType) {
                case 'title':
                    if (product.title && product.title.length > 10) validCount++;
                    break;
                case 'description':
                    if (product.description && product.description.length > 50) validCount++;
                    break;
                case 'pricing':
                    if (product.discountedPrice || product.originalPrice) validCount++;
                    break;
                case 'specifications':
                    if (product.specifications || product.keyFeatures) validCount++;
                    break;
            }
        });

        return validCount >= minRequired;
    }

    /**
     * Generate content from competitor data
     */
    async generateFromCompetitorData(competitorData, productData, contentType) {
        try {
            console.log(`Generating ${contentType} from ${competitorData.length} competitor products`);

            switch (contentType) {
                case 'title':
                    return this.generateTitleFromCompetitors(competitorData, productData);
                case 'description':
                    return this.generateDescriptionFromCompetitors(competitorData, productData);
                case 'pricing':
                    return this.generatePricingFromCompetitors(competitorData, productData);
                case 'specifications':
                    return this.generateSpecificationsFromCompetitors(competitorData, productData);
                default:
                    throw new Error(`Unsupported content type: ${contentType}`);
            }
        } catch (error) {
            console.error('Error generating from competitor data:', error);
            throw error;
        }
    }

    /**
     * Generate title suggestions from competitor data
     */
    generateTitleFromCompetitors(competitors, productData) {
        const titles = competitors
            .filter(c => c.title && c.title.length > 10)
            .sort((a, b) => (b.verifiedRating || 0) - (a.verifiedRating || 0))
            .slice(0, 5);

        // Extract common patterns and keywords
        const keywords = this.extractCommonKeywords(titles.map(c => c.title));
        const patterns = this.analyzeTitlePatterns(titles);

        // Generate optimized titles based on patterns
        const suggestions = [
            this.createOptimizedTitle(productData, keywords, 'feature-focused'),
            this.createOptimizedTitle(productData, keywords, 'benefit-focused'),
            this.createOptimizedTitle(productData, keywords, 'brand-focused')
        ];

        return {
            success: true,
            contentType: 'title',
            suggestions: suggestions,
            competitorInsights: this.extractTitleInsights(titles),
            confidence: 85,
            dataSource: 'competitor_analysis'
        };
    }

    /**
     * Generate description suggestions from competitor data
     */
    generateDescriptionFromCompetitors(competitors, productData) {
        const descriptions = competitors
            .filter(c => c.description && c.description.length > 50)
            .sort((a, b) => (b.verifiedRating || 0) - (a.verifiedRating || 0))
            .slice(0, 3);

        // Analyze successful description patterns
        const patterns = this.analyzeDescriptionPatterns(descriptions);
        const features = this.extractCommonFeatures(descriptions);

        // Generate optimized description
        const optimizedDescription = this.createOptimizedDescription(productData, patterns, features);

        return {
            success: true,
            contentType: 'description',
            suggestions: [optimizedDescription],
            keyFeatures: features,
            competitorInsights: this.extractDescriptionInsights(descriptions),
            confidence: 80,
            dataSource: 'competitor_analysis'
        };
    }

    /**
     * Generate pricing suggestions from competitor data
     */
    generatePricingFromCompetitors(competitors, productData) {
        const prices = competitors
            .map(c => c.discountedPrice || c.originalPrice)
            .filter(price => price && price > 0)
            .sort((a, b) => a - b);

        if (prices.length === 0) {
            throw new Error('No valid competitor prices found');
        }

        const stats = this.calculatePriceStatistics(prices);
        const recommendations = this.generatePriceRecommendations(stats, productData);

        return {
            success: true,
            contentType: 'pricing',
            suggestions: recommendations,
            marketAnalysis: stats,
            competitorInsights: this.extractPricingInsights(competitors),
            confidence: 90,
            dataSource: 'competitor_analysis'
        };
    }

    /**
     * Generate specifications from competitor data
     */
    generateSpecificationsFromCompetitors(competitors, productData) {
        const allSpecs = [];
        const allFeatures = [];

        competitors.forEach(competitor => {
            if (competitor.specifications) {
                allSpecs.push(competitor.specifications);
            }
            if (competitor.keyFeatures) {
                allFeatures.push(...competitor.keyFeatures);
            }
        });

        const commonSpecs = this.extractCommonSpecifications(allSpecs);
        const popularFeatures = this.extractPopularFeatures(allFeatures);

        return {
            success: true,
            contentType: 'specifications',
            suggestions: [...commonSpecs, ...popularFeatures],
            competitorInsights: this.extractSpecificationInsights(allSpecs),
            confidence: 75,
            dataSource: 'competitor_analysis'
        };
    }

    /**
     * Generate content using AI when competitor data is insufficient
     */
    async generateWithAI(productData, contentType, options = {}) {
        try {
            console.log(`Generating ${contentType} using AI for product:`, productData.name);

            const requestData = {
                userProduct: this.formatProductForAI(productData),
                region: options.region || 'nigeria',
                category: productData.category
            };

            let action;
            switch (contentType) {
                case 'title':
                    action = 'optimize-title';
                    break;
                case 'description':
                    action = 'generate-description';
                    break;
                case 'pricing':
                    action = 'recommend-pricing';
                    break;
                case 'specifications':
                    action = 'enhance-specifications';
                    break;
                default:
                    throw new Error(`Unsupported AI content type: ${contentType}`);
            }

            const response = await this.makeRequest('/api/ai-content-generation', {
                method: 'POST',
                body: JSON.stringify({
                    action: action,
                    ...requestData
                })
            });

            if (!response.success) {
                throw new Error(`AI generation failed: ${response.error}`);
            }

            return {
                success: true,
                contentType: contentType,
                suggestions: this.formatAIResponse(response.data, contentType),
                confidence: response.data.confidence || 70,
                dataSource: 'ai_generation'
            };

        } catch (error) {
            console.error('AI content generation failed:', error);
            throw error;
        }
    }

    /**
     * Store AI-generated content back to Firebase for future use
     */
    async storeAIContentToFirebase(aiContent, productData, contentType) {
        try {
            console.log(`Storing AI-generated ${contentType} to Firebase for future reuse`);

            const storageData = {
                contentType: contentType,
                productCategory: productData.category,
                productName: productData.name,
                generatedContent: aiContent.suggestions,
                confidence: aiContent.confidence,
                metadata: {
                    productBrand: productData.brand,
                    productPrice: productData.salePrice,
                    generatedAt: new Date().toISOString(),
                    region: productData.region || 'nigeria'
                }
            };

            const response = await this.makeRequest('/api/ai-content-storage', {
                method: 'POST',
                body: JSON.stringify(storageData)
            });

            if (response.success) {
                console.log('AI content successfully stored to Firebase');
            } else {
                console.warn('Failed to store AI content to Firebase:', response.error);
            }

        } catch (error) {
            console.error('Error storing AI content to Firebase:', error);
            // Don't throw error here as this is not critical for the main flow
        }
    }

    /**
     * Make secure HTTP request with encryption, sanitization, and retry logic
     */
    async makeRequest(endpoint, options = {}) {
        const startTime = Date.now();
        const requestSize = JSON.stringify(options.body || '').length;

        try {
            // Check rate limiting and abuse prevention
            const abuseCheck = await this.securityMonitor.detectAbuse('user', 'api_call', {
                endpoint: endpoint,
                method: options.method || 'GET',
                payloadSize: requestSize
            });

            if (abuseCheck.blocked) {
                throw new Error(`Request blocked due to security policy: ${abuseCheck.reasons.join(', ')}`);
            }

            // Log the API call attempt
            await this.securityMonitor.logSecurityEvent('api_call_attempt', {
                endpoint: endpoint,
                method: options.method || 'GET',
                requestSize: requestSize
            });

            // Make the secure request
            const result = await this.secureHandler.makeSecureRequest(endpoint, options);

            // Log successful API call
            const responseTime = Date.now() - startTime;
            await this.securityMonitor.logAPICall(
                endpoint,
                options.method || 'GET',
                result.success ? 200 : 400,
                responseTime,
                requestSize
            );

            return result;

        } catch (error) {
            // Log failed API call
            const responseTime = Date.now() - startTime;
            await this.securityMonitor.logAPICall(
                endpoint,
                options.method || 'GET',
                500,
                responseTime,
                requestSize
            );

            throw error;
        }
    }

    /**
     * Format product data for AI API
     */
    formatProductForAI(productData) {
        return {
            name: productData.name,
            salePrice: productData.salePrice,
            currency: productData.currency || 'NGN',
            category: productData.category,
            brand: productData.brand,
            description: productData.description,
            specifications: productData.specifications || {}
        };
    }

    /**
     * Format AI response for consistent output
     */
    formatAIResponse(aiData, contentType) {
        switch (contentType) {
            case 'title':
                return [aiData.optimizedTitle || aiData.title];
            case 'description':
                return [aiData.optimizedDescription || aiData.description];
            case 'pricing':
                return [{
                    price: aiData.recommendedPrice,
                    reasoning: 'AI-generated based on market analysis'
                }];
            case 'specifications':
                return Object.entries(aiData.enhancedSpecifications || {})
                    .map(([key, value]) => `${key}: ${value}`);
            default:
                return [aiData];
        }
    }

    // Helper methods for competitor data analysis
    extractCommonKeywords(titles) {
        const allWords = titles.join(' ').toLowerCase().split(/\s+/);
        const wordCount = {};
        
        allWords.forEach(word => {
            if (word.length > 3) {
                wordCount[word] = (wordCount[word] || 0) + 1;
            }
        });

        return Object.entries(wordCount)
            .filter(([word, count]) => count > 1)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([word]) => word);
    }

    analyzeTitlePatterns(titles) {
        return {
            averageLength: titles.reduce((sum, t) => sum + t.title.length, 0) / titles.length,
            commonStructures: this.identifyTitleStructures(titles),
            brandMentions: titles.filter(t => this.hasBrandMention(t.title)).length
        };
    }

    createOptimizedTitle(productData, keywords, style) {
        const baseTitle = productData.name;
        const topKeywords = keywords.slice(0, 3);
        
        switch (style) {
            case 'feature-focused':
                return `${baseTitle} - ${topKeywords.join(', ')} | Premium Quality`;
            case 'benefit-focused':
                return `${baseTitle} | ${topKeywords[0]} for Better Performance`;
            case 'brand-focused':
                return `${productData.brand || 'Premium'} ${baseTitle} - ${topKeywords[0]}`;
            default:
                return baseTitle;
        }
    }

    // Cache management
    getFromCache(key) {
        const cached = this.cache.get(key);
        if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
            return cached.data;
        }
        this.cache.delete(key);
        return null;
    }

    setCache(key, data) {
        this.cache.set(key, {
            data: data,
            timestamp: Date.now()
        });
    }

    clearCache() {
        this.cache.clear();
    }

    /**
     * Sanitize product data input for security
     */
    sanitizeProductData(productData) {
        const sanitized = { ...productData };

        // Sanitize string fields
        const stringFields = ['name', 'brand', 'category', 'description', 'color', 'model'];
        stringFields.forEach(field => {
            if (sanitized[field] && typeof sanitized[field] === 'string') {
                sanitized[field] = this.secureHandler.sanitizeInput(sanitized[field]);
            }
        });

        // Validate and sanitize numeric fields
        if (sanitized.salePrice) {
            const price = parseFloat(sanitized.salePrice);
            sanitized.salePrice = isNaN(price) ? 0 : Math.max(0, price);
        }

        return sanitized;
    }
}

/**
 * Error Handler for API operations
 */
class APIErrorHandler {
    handleRecommendationError(error, contentType) {
        console.error(`Error in ${contentType} recommendation:`, error);
        
        // Return fallback response based on content type
        switch (contentType) {
            case 'title':
                return {
                    success: false,
                    contentType: 'title',
                    suggestions: ['Optimized Product Title'],
                    error: 'Unable to generate title recommendations',
                    confidence: 0,
                    dataSource: 'fallback'
                };
            case 'description':
                return {
                    success: false,
                    contentType: 'description',
                    suggestions: ['High-quality product with excellent features and competitive pricing.'],
                    error: 'Unable to generate description recommendations',
                    confidence: 0,
                    dataSource: 'fallback'
                };
            case 'pricing':
                return {
                    success: false,
                    contentType: 'pricing',
                    suggestions: [{ price: 0, reasoning: 'Unable to analyze market pricing' }],
                    error: 'Unable to generate pricing recommendations',
                    confidence: 0,
                    dataSource: 'fallback'
                };
            default:
                return {
                    success: false,
                    contentType: contentType,
                    suggestions: [],
                    error: 'Service temporarily unavailable',
                    confidence: 0,
                    dataSource: 'fallback'
                };
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { IntelligentAPIClient, APIErrorHandler };
} else if (typeof window !== 'undefined') {
    window.IntelligentAPIClient = IntelligentAPIClient;
    window.APIErrorHandler = APIErrorHandler;
}