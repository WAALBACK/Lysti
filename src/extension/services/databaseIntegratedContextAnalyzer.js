/**
 * Database-Integrated Product Context Analyzer
 * 
 * This service implements contextual awareness by matching current product data
 * with stored competitor insights from the database. It analyzes category-specific
 * patterns, regional trends, and competitor success metrics to provide intelligent
 * recommendations.
 */

class DatabaseIntegratedContextAnalyzer {
    constructor() {
        this.baseURL = this.getBaseURL();
        this.cache = new Map();
        this.cacheTimeout = 10 * 60 * 1000; // 10 minutes
        this.contextCache = new Map();
        this.similarityThreshold = 0.3;
        
        console.log('DatabaseIntegratedContextAnalyzer initialized');
    }

    /**
     * Get the base URL for API calls
     */
    getBaseURL() {
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            return 'http://localhost:3000';
        }
        return 'https://your-dashboard-domain.com';
    }

    /**
     * Main method to analyze product context with database integration
     */
    async analyzeProductContext(productData, options = {}) {
        try {
            console.log('Analyzing product context for:', productData.name);

            // Extract current product context
            const currentContext = this.extractCurrentProductContext(productData);
            
            // Find similar products in database
            const similarProducts = await this.findSimilarProductsInDatabase(currentContext, options);
            
            // Analyze category-specific insights
            const categoryInsights = await this.analyzeCategorySpecificInsights(currentContext, options);
            
            // Analyze regional patterns
            const regionalPatterns = await this.analyzeRegionalPatterns(currentContext, options);
            
            // Analyze competitor success patterns
            const successPatterns = await this.analyzeCompetitorSuccessPatterns(similarProducts);
            
            // Generate contextual recommendations
            const contextualRecommendations = this.generateContextualRecommendations(
                currentContext,
                similarProducts,
                categoryInsights,
                regionalPatterns,
                successPatterns
            );

            return {
                success: true,
                currentContext,
                similarProducts,
                categoryInsights,
                regionalPatterns,
                successPatterns,
                recommendations: contextualRecommendations,
                confidence: this.calculateContextConfidence(similarProducts, categoryInsights),
                timestamp: new Date().toISOString()
            };

        } catch (error) {
            console.error('Error analyzing product context:', error);
            return this.getContextAnalysisErrorFallback(productData, error);
        }
    }

    /**
     * Extract current product context from form data
     */
    extractCurrentProductContext(productData) {
        const context = {
            // Basic product information
            name: productData.name || '',
            category: productData.category || this.inferCategoryFromName(productData.name),
            brand: productData.brand || this.extractBrandFromName(productData.name),
            price: productData.salePrice || productData.price || 0,
            currency: productData.currency || 'NGN',
            
            // Product attributes
            color: productData.color || this.extractColorFromName(productData.name),
            model: productData.model || this.extractModelFromName(productData.name),
            size: productData.size || this.extractSizeFromName(productData.name),
            
            // Content analysis
            titleKeywords: this.extractKeywords(productData.name || ''),
            descriptionKeywords: this.extractKeywords(productData.description || ''),
            
            // Context metadata
            region: productData.region || 'nigeria',
            marketplace: 'jumia',
            extractedAt: new Date().toISOString(),
            
            // Form completeness
            completeness: this.calculateFormCompleteness(productData),
            
            // Inferred attributes
            priceRange: this.categorizePriceRange(productData.salePrice || productData.price || 0),
            targetAudience: this.inferTargetAudience(productData),
            productType: this.classifyProductType(productData)
        };

        console.log('Extracted product context:', context);
        return context;
    }

    /**
     * Find similar products in database using multiple matching strategies
     */
    async findSimilarProductsInDatabase(currentContext, options = {}) {
        const cacheKey = `similar_${currentContext.category}_${currentContext.brand}_${currentContext.name}`;
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) {
            console.log('Returning cached similar products');
            return cached;
        }

        try {
            // Strategy 1: Category-based matching
            const categoryMatches = await this.findProductsByCategory(currentContext, options);
            
            // Strategy 2: Brand-based matching
            const brandMatches = await this.findProductsByBrand(currentContext, options);
            
            // Strategy 3: Keyword-based matching
            const keywordMatches = await this.findProductsByKeywords(currentContext, options);
            
            // Strategy 4: Price range matching
            const priceMatches = await this.findProductsByPriceRange(currentContext, options);

            // Combine and score all matches
            const allMatches = this.combineAndScoreMatches(
                currentContext,
                categoryMatches,
                brandMatches,
                keywordMatches,
                priceMatches
            );

            // Filter by similarity threshold and sort by score
            const similarProducts = allMatches
                .filter(product => product.similarityScore >= this.similarityThreshold)
                .sort((a, b) => b.similarityScore - a.similarityScore)
                .slice(0, 20); // Top 20 most similar products

            // Cache the results
            this.setCache(cacheKey, similarProducts);
            
            console.log(`Found ${similarProducts.length} similar products in database`);
            return similarProducts;

        } catch (error) {
            console.error('Error finding similar products in database:', error);
            return [];
        }
    }

    /**
     * Find products by category using scraped data API
     */
    async findProductsByCategory(currentContext, options = {}) {
        try {
            const params = new URLSearchParams({
                type: 'marketplace',
                region: options.region || currentContext.region || 'nigeria',
                limit: '50'
            });

            const response = await this.makeRequest(`/api/scraped-data?${params}`);
            
            if (!response.success) {
                return [];
            }

            const allProducts = this.extractProductsFromScrapedData(response.data);
            
            // Filter by category
            return allProducts.filter(product => {
                if (!product.category || !currentContext.category) return false;
                
                const productCategory = product.category.toLowerCase();
                const targetCategory = currentContext.category.toLowerCase();
                
                return productCategory === targetCategory || 
                       productCategory.includes(targetCategory) ||
                       targetCategory.includes(productCategory);
            });

        } catch (error) {
            console.error('Error finding products by category:', error);
            return [];
        }
    }

    /**
     * Find products by brand
     */
    async findProductsByBrand(currentContext, options = {}) {
        if (!currentContext.brand) return [];

        try {
            const params = new URLSearchParams({
                query: currentContext.brand,
                region: options.region || currentContext.region || 'nigeria',
                limit: '30'
            });

            const response = await this.makeRequest(`/api/scraped-data/search?${params}`);
            
            if (!response.success) {
                return [];
            }

            return this.extractProductsFromScrapedData(response.data);

        } catch (error) {
            console.error('Error finding products by brand:', error);
            return [];
        }
    }

    /**
     * Find products by keywords
     */
    async findProductsByKeywords(currentContext, options = {}) {
        const keywords = [...currentContext.titleKeywords, ...currentContext.descriptionKeywords];
        if (keywords.length === 0) return [];

        try {
            // Use top 3 most relevant keywords
            const topKeywords = keywords.slice(0, 3).join(' ');
            
            const params = new URLSearchParams({
                query: topKeywords,
                region: options.region || currentContext.region || 'nigeria',
                limit: '30'
            });

            const response = await this.makeRequest(`/api/scraped-data/search?${params}`);
            
            if (!response.success) {
                return [];
            }

            return this.extractProductsFromScrapedData(response.data);

        } catch (error) {
            console.error('Error finding products by keywords:', error);
            return [];
        }
    }

    /**
     * Find products by price range
     */
    async findProductsByPriceRange(currentContext, options = {}) {
        if (!currentContext.price || currentContext.price <= 0) return [];

        try {
            const priceRange = {
                min: currentContext.price * 0.7, // 30% below
                max: currentContext.price * 1.3  // 30% above
            };

            const params = new URLSearchParams({
                type: 'marketplace',
                region: options.region || currentContext.region || 'nigeria',
                minPrice: priceRange.min.toString(),
                maxPrice: priceRange.max.toString(),
                limit: '40'
            });

            const response = await this.makeRequest(`/api/scraped-data?${params}`);
            
            if (!response.success) {
                return [];
            }

            const allProducts = this.extractProductsFromScrapedData(response.data);
            
            // Filter by price range
            return allProducts.filter(product => {
                const productPrice = product.discountedPrice || product.originalPrice || 0;
                return productPrice >= priceRange.min && productPrice <= priceRange.max;
            });

        } catch (error) {
            console.error('Error finding products by price range:', error);
            return [];
        }
    }

    /**
     * Analyze category-specific insights from database
     */
    async analyzeCategorySpecificInsights(currentContext, options = {}) {
        try {
            console.log(`Analyzing category insights for: ${currentContext.category}`);

            const response = await this.makeRequest('/api/ai-recommendations/competitor-analysis', {
                method: 'POST',
                body: JSON.stringify({
                    category: currentContext.category,
                    region: options.region || currentContext.region,
                    analysisType: 'category_insights'
                })
            });

            if (!response.success) {
                return this.getDefaultCategoryInsights(currentContext.category);
            }

            return {
                category: currentContext.category,
                totalProducts: response.data.totalProducts || 0,
                avgRating: response.data.avgRating || 0,
                avgReviewCount: response.data.avgReviewCount || 0,
                priceRanges: response.data.priceRanges || {},
                popularFeatures: response.data.popularFeatures || [],
                successfulTitlePatterns: response.data.titlePatterns || [],
                commonDescriptionStructures: response.data.descriptionStructures || [],
                topBrands: response.data.topBrands || [],
                seasonalTrends: response.data.seasonalTrends || {},
                competitiveMetrics: response.data.competitiveMetrics || {}
            };

        } catch (error) {
            console.error('Error analyzing category insights:', error);
            return this.getDefaultCategoryInsights(currentContext.category);
        }
    }

    /**
     * Analyze regional patterns and market conditions
     */
    async analyzeRegionalPatterns(currentContext, options = {}) {
        try {
            console.log(`Analyzing regional patterns for: ${currentContext.region}`);

            const response = await this.makeRequest('/api/ai-recommendations/competitor-analysis', {
                method: 'POST',
                body: JSON.stringify({
                    region: options.region || currentContext.region,
                    category: currentContext.category,
                    analysisType: 'regional_patterns'
                })
            });

            if (!response.success) {
                return this.getDefaultRegionalPatterns(currentContext.region);
            }

            return {
                region: currentContext.region,
                marketSize: response.data.marketSize || 'medium',
                competitionLevel: response.data.competitionLevel || 'moderate',
                avgPricing: response.data.avgPricing || {},
                popularCategories: response.data.popularCategories || [],
                consumerPreferences: response.data.consumerPreferences || {},
                seasonalDemand: response.data.seasonalDemand || {},
                currencyTrends: response.data.currencyTrends || {},
                shippingPatterns: response.data.shippingPatterns || {},
                paymentMethods: response.data.paymentMethods || []
            };

        } catch (error) {
            console.error('Error analyzing regional patterns:', error);
            return this.getDefaultRegionalPatterns(currentContext.region);
        }
    }

    /**
     * Analyze competitor success patterns from database metrics
     */
    async analyzeCompetitorSuccessPatterns(similarProducts) {
        try {
            if (!similarProducts || similarProducts.length === 0) {
                return this.getDefaultSuccessPatterns();
            }

            console.log(`Analyzing success patterns from ${similarProducts.length} similar products`);

            // Filter high-performing products (rating >= 4.0, reviews >= 10)
            const highPerformers = similarProducts.filter(product => {
                const rating = product.verifiedRating || 0;
                const reviews = product.reviewCount || 0;
                return rating >= 4.0 && reviews >= 10;
            });

            if (highPerformers.length === 0) {
                return this.getDefaultSuccessPatterns();
            }

            // Analyze patterns from high performers
            const successPatterns = {
                // Title patterns
                titlePatterns: this.extractSuccessfulTitlePatterns(highPerformers),
                
                // Description patterns
                descriptionPatterns: this.extractSuccessfulDescriptionPatterns(highPerformers),
                
                // Pricing patterns
                pricingPatterns: this.extractSuccessfulPricingPatterns(highPerformers),
                
                // Feature patterns
                featurePatterns: this.extractSuccessfulFeaturePatterns(highPerformers),
                
                // Performance metrics
                performanceMetrics: this.calculateSuccessMetrics(highPerformers),
                
                // Success indicators
                successIndicators: this.identifySuccessIndicators(highPerformers)
            };

            console.log('Extracted success patterns:', successPatterns);
            return successPatterns;

        } catch (error) {
            console.error('Error analyzing competitor success patterns:', error);
            return this.getDefaultSuccessPatterns();
        }
    }

    /**
     * Generate contextual recommendations based on analysis
     */
    generateContextualRecommendations(
        currentContext,
        similarProducts,
        categoryInsights,
        regionalPatterns,
        successPatterns
    ) {
        const recommendations = {
            // Title recommendations
            titleRecommendations: this.generateTitleRecommendations(
                currentContext,
                successPatterns.titlePatterns,
                categoryInsights.successfulTitlePatterns
            ),
            
            // Description recommendations
            descriptionRecommendations: this.generateDescriptionRecommendations(
                currentContext,
                successPatterns.descriptionPatterns,
                categoryInsights.commonDescriptionStructures
            ),
            
            // Pricing recommendations
            pricingRecommendations: this.generatePricingRecommendations(
                currentContext,
                successPatterns.pricingPatterns,
                categoryInsights.priceRanges,
                regionalPatterns.avgPricing
            ),
            
            // Feature recommendations
            featureRecommendations: this.generateFeatureRecommendations(
                currentContext,
                successPatterns.featurePatterns,
                categoryInsights.popularFeatures
            ),
            
            // Category optimization
            categoryOptimization: this.generateCategoryOptimization(
                currentContext,
                categoryInsights,
                regionalPatterns
            ),
            
            // Competitive positioning
            competitivePositioning: this.generateCompetitivePositioning(
                currentContext,
                similarProducts,
                successPatterns.performanceMetrics
            )
        };

        return recommendations;
    }

    // Helper methods for data extraction and analysis

    /**
     * Extract products from scraped data response
     */
    extractProductsFromScrapedData(scrapedData) {
        const allProducts = [];
        
        if (Array.isArray(scrapedData)) {
            scrapedData.forEach(dataEntry => {
                if (dataEntry.products && Array.isArray(dataEntry.products)) {
                    allProducts.push(...dataEntry.products);
                }
            });
        } else if (scrapedData.marketplaceData && Array.isArray(scrapedData.marketplaceData)) {
            scrapedData.marketplaceData.forEach(dataEntry => {
                if (dataEntry.products && Array.isArray(dataEntry.products)) {
                    allProducts.push(...dataEntry.products);
                }
            });
        }

        return allProducts;
    }

    /**
     * Combine and score matches from different strategies
     */
    combineAndScoreMatches(currentContext, ...matchArrays) {
        const productMap = new Map();
        
        // Combine all matches
        matchArrays.forEach((matches, strategyIndex) => {
            matches.forEach(product => {
                const productId = product.id || product.title || JSON.stringify(product);
                
                if (!productMap.has(productId)) {
                    productMap.set(productId, {
                        ...product,
                        matchStrategies: [],
                        similarityScore: 0
                    });
                }
                
                const existingProduct = productMap.get(productId);
                existingProduct.matchStrategies.push(strategyIndex);
            });
        });

        // Calculate similarity scores
        return Array.from(productMap.values()).map(product => {
            product.similarityScore = this.calculateSimilarityScore(product, currentContext);
            return product;
        });
    }

    /**
     * Calculate similarity score between products
     */
    calculateSimilarityScore(product, targetContext) {
        let score = 0;
        let factors = 0;

        // Category match (highest weight - 40%)
        if (product.category && targetContext.category) {
            const categoryScore = this.calculateTextSimilarity(
                product.category.toLowerCase(),
                targetContext.category.toLowerCase()
            );
            score += categoryScore * 0.4;
            factors++;
        }

        // Title/name similarity (30%)
        if (product.title && targetContext.name) {
            const titleScore = this.calculateTextSimilarity(
                product.title.toLowerCase(),
                targetContext.name.toLowerCase()
            );
            score += titleScore * 0.3;
            factors++;
        }

        // Price similarity (15%)
        if (product.discountedPrice && targetContext.price) {
            const priceDiff = Math.abs(product.discountedPrice - targetContext.price) / targetContext.price;
            const priceScore = Math.max(0, 1 - priceDiff);
            score += priceScore * 0.15;
            factors++;
        }

        // Brand similarity (10%)
        if (product.seller && targetContext.brand) {
            const brandScore = this.calculateTextSimilarity(
                product.seller.toLowerCase(),
                targetContext.brand.toLowerCase()
            );
            score += brandScore * 0.1;
            factors++;
        }

        // Multiple strategy bonus (5%)
        if (product.matchStrategies && product.matchStrategies.length > 1) {
            score += 0.05;
            factors++;
        }

        return factors > 0 ? score / factors : 0;
    }

    /**
     * Calculate text similarity using Jaccard similarity
     */
    calculateTextSimilarity(text1, text2) {
        if (!text1 || !text2) return 0;

        const words1 = new Set(text1.split(/\s+/).filter(w => w.length > 2));
        const words2 = new Set(text2.split(/\s+/).filter(w => w.length > 2));
        
        const intersection = new Set([...words1].filter(x => words2.has(x)));
        const union = new Set([...words1, ...words2]);
        
        return union.size > 0 ? intersection.size / union.size : 0;
    }

    // Additional helper methods for context extraction

    /**
     * Infer category from product name
     */
    inferCategoryFromName(name) {
        if (!name) return 'General';
        
        const lowerName = name.toLowerCase();
        const categoryKeywords = {
            'Electronics': ['phone', 'laptop', 'tablet', 'camera', 'headphone', 'speaker', 'tv', 'monitor'],
            'Fashion': ['shirt', 'dress', 'shoe', 'bag', 'watch', 'jewelry', 'clothing'],
            'Home & Garden': ['furniture', 'kitchen', 'bed', 'chair', 'table', 'lamp', 'decor'],
            'Health & Beauty': ['cream', 'perfume', 'makeup', 'skincare', 'supplement', 'vitamin'],
            'Sports': ['fitness', 'gym', 'sport', 'exercise', 'outdoor', 'running'],
            'Automotive': ['car', 'auto', 'vehicle', 'tire', 'engine', 'motor']
        };

        for (const [category, keywords] of Object.entries(categoryKeywords)) {
            if (keywords.some(keyword => lowerName.includes(keyword))) {
                return category;
            }
        }

        return 'General';
    }

    /**
     * Extract brand from product name
     */
    extractBrandFromName(name) {
        if (!name) return '';
        
        const commonBrands = [
            'samsung', 'apple', 'nike', 'adidas', 'sony', 'lg', 'hp', 'dell',
            'canon', 'nikon', 'microsoft', 'google', 'amazon', 'xiaomi', 'huawei'
        ];
        
        const lowerName = name.toLowerCase();
        const foundBrand = commonBrands.find(brand => lowerName.includes(brand));
        
        return foundBrand ? foundBrand.charAt(0).toUpperCase() + foundBrand.slice(1) : '';
    }

    /**
     * Extract keywords from text
     */
    extractKeywords(text) {
        if (!text) return [];
        
        const words = text.toLowerCase()
            .replace(/[^\w\s]/g, ' ')
            .split(/\s+/)
            .filter(word => word.length > 3)
            .filter(word => !this.isStopWord(word));
        
        // Count word frequency
        const wordCount = {};
        words.forEach(word => {
            wordCount[word] = (wordCount[word] || 0) + 1;
        });
        
        // Return top keywords
        return Object.entries(wordCount)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([word]) => word);
    }

    /**
     * Check if word is a stop word
     */
    isStopWord(word) {
        const stopWords = [
            'the', 'and', 'for', 'with', 'this', 'that', 'from', 'they', 'have',
            'will', 'been', 'were', 'said', 'each', 'which', 'their', 'time',
            'more', 'very', 'what', 'know', 'just', 'first', 'into', 'over',
            'think', 'also', 'your', 'work', 'life', 'only', 'can', 'still'
        ];
        return stopWords.includes(word);
    }

    /**
     * Calculate form completeness score
     */
    calculateFormCompleteness(productData) {
        const fields = ['name', 'category', 'brand', 'price', 'description'];
        const completedFields = fields.filter(field => productData[field] && productData[field].toString().trim().length > 0);
        return (completedFields.length / fields.length) * 100;
    }

    /**
     * Calculate context confidence based on available data
     */
    calculateContextConfidence(similarProducts, categoryInsights) {
        let confidence = 0;
        
        // Similar products factor (40%)
        if (similarProducts && similarProducts.length > 0) {
            const avgSimilarity = similarProducts.reduce((sum, p) => sum + (p.similarityScore || 0), 0) / similarProducts.length;
            confidence += avgSimilarity * 40;
        }
        
        // Category insights factor (30%)
        if (categoryInsights && categoryInsights.totalProducts > 0) {
            const categoryScore = Math.min(categoryInsights.totalProducts / 100, 1);
            confidence += categoryScore * 30;
        }
        
        // Data freshness factor (20%)
        confidence += 20; // Assume recent data
        
        // Analysis completeness factor (10%)
        confidence += 10; // Assume complete analysis
        
        return Math.min(Math.round(confidence), 100);
    }

    // Cache management methods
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

    /**
     * Make HTTP request with error handling
     */
    async makeRequest(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const defaultOptions = {
            method: 'GET',
            headers: {
                'Content-Type': 'application/json',
            },
            ...options
        };

        try {
            const response = await fetch(url, defaultOptions);
            
            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            return await response.json();
        } catch (error) {
            console.error(`Request to ${url} failed:`, error);
            throw error;
        }
    }

    // Default/fallback methods
    getContextAnalysisErrorFallback(productData, error) {
        return {
            success: false,
            error: error.message,
            currentContext: this.extractCurrentProductContext(productData),
            similarProducts: [],
            categoryInsights: this.getDefaultCategoryInsights(productData.category),
            regionalPatterns: this.getDefaultRegionalPatterns(productData.region),
            successPatterns: this.getDefaultSuccessPatterns(),
            recommendations: {},
            confidence: 0,
            timestamp: new Date().toISOString()
        };
    }

    getDefaultCategoryInsights(category) {
        return {
            category: category || 'General',
            totalProducts: 0,
            avgRating: 4.0,
            avgReviewCount: 25,
            priceRanges: {},
            popularFeatures: [],
            successfulTitlePatterns: [],
            commonDescriptionStructures: [],
            topBrands: [],
            seasonalTrends: {},
            competitiveMetrics: {}
        };
    }

    getDefaultRegionalPatterns(region) {
        return {
            region: region || 'nigeria',
            marketSize: 'medium',
            competitionLevel: 'moderate',
            avgPricing: {},
            popularCategories: [],
            consumerPreferences: {},
            seasonalDemand: {},
            currencyTrends: {},
            shippingPatterns: {},
            paymentMethods: []
        };
    }

    getDefaultSuccessPatterns() {
        return {
            titlePatterns: [],
            descriptionPatterns: [],
            pricingPatterns: [],
            featurePatterns: [],
            performanceMetrics: {
                avgRating: 4.0,
                avgReviews: 25,
                successRate: 0.7
            },
            successIndicators: []
        };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DatabaseIntegratedContextAnalyzer };
} else if (typeof window !== 'undefined') {
    window.DatabaseIntegratedContextAnalyzer = DatabaseIntegratedContextAnalyzer;
}    // Reco
mmendation generation methods

    /**
     * Generate title recommendations based on success patterns
     */
    generateTitleRecommendations(currentContext, successPatterns, categoryPatterns) {
        const recommendations = [];
        
        try {
            // Extract successful title elements
            const successfulElements = this.extractTitleElements(successPatterns);
            const categoryElements = this.extractTitleElements(categoryPatterns);
            
            // Generate optimized titles
            recommendations.push({
                type: 'brand_focused',
                title: this.createBrandFocusedTitle(currentContext, successfulElements),
                reasoning: 'Emphasizes brand recognition and trust',
                confidence: 85
            });
            
            recommendations.push({
                type: 'feature_focused',
                title: this.createFeatureFocusedTitle(currentContext, successfulElements),
                reasoning: 'Highlights key product features',
                confidence: 80
            });
            
            recommendations.push({
                type: 'benefit_focused',
                title: this.createBenefitFocusedTitle(currentContext, categoryElements),
                reasoning: 'Focuses on customer benefits',
                confidence: 75
            });
            
        } catch (error) {
            console.error('Error generating title recommendations:', error);
        }
        
        return recommendations;
    }

    /**
     * Generate description recommendations
     */
    generateDescriptionRecommendations(currentContext, successPatterns, categoryStructures) {
        const recommendations = [];
        
        try {
            const successfulStructures = this.analyzeDescriptionStructures(successPatterns);
            
            recommendations.push({
                type: 'structured',
                description: this.createStructuredDescription(currentContext, successfulStructures),
                reasoning: 'Uses proven successful structure',
                confidence: 85
            });
            
            recommendations.push({
                type: 'feature_rich',
                description: this.createFeatureRichDescription(currentContext, categoryStructures),
                reasoning: 'Comprehensive feature listing',
                confidence: 80
            });
            
        } catch (error) {
            console.error('Error generating description recommendations:', error);
        }
        
        return recommendations;
    }

    /**
     * Generate pricing recommendations
     */
    generatePricingRecommendations(currentContext, pricingPatterns, categoryPricing, regionalPricing) {
        const recommendations = [];
        
        try {
            const competitorPrices = this.extractCompetitorPrices(pricingPatterns);
            const categoryAvg = categoryPricing.average || 0;
            const regionalAvg = regionalPricing.average || 0;
            
            if (competitorPrices.length > 0) {
                const stats = this.calculatePriceStatistics(competitorPrices);
                
                recommendations.push({
                    type: 'competitive',
                    price: stats.median,
                    reasoning: 'Competitive market positioning',
                    confidence: 90
                });
                
                recommendations.push({
                    type: 'premium',
                    price: stats.percentile75,
                    reasoning: 'Premium positioning for higher margins',
                    confidence: 75
                });
                
                recommendations.push({
                    type: 'value',
                    price: stats.percentile25,
                    reasoning: 'Value positioning for market penetration',
                    confidence: 80
                });
            }
            
        } catch (error) {
            console.error('Error generating pricing recommendations:', error);
        }
        
        return recommendations;
    }

    /**
     * Generate feature recommendations
     */
    generateFeatureRecommendations(currentContext, featurePatterns, popularFeatures) {
        const recommendations = [];
        
        try {
            const successfulFeatures = this.extractSuccessfulFeatures(featurePatterns);
            const categoryFeatures = popularFeatures || [];
            
            // Combine and prioritize features
            const allFeatures = [...successfulFeatures, ...categoryFeatures];
            const prioritizedFeatures = this.prioritizeFeatures(allFeatures, currentContext);
            
            recommendations.push(...prioritizedFeatures.slice(0, 10).map(feature => ({
                feature: feature.name,
                reasoning: feature.reasoning,
                confidence: feature.confidence,
                category: feature.category
            })));
            
        } catch (error) {
            console.error('Error generating feature recommendations:', error);
        }
        
        return recommendations;
    }

    /**
     * Generate category optimization suggestions
     */
    generateCategoryOptimization(currentContext, categoryInsights, regionalPatterns) {
        const optimization = {
            currentCategory: currentContext.category,
            suggestedCategories: [],
            reasoning: '',
            confidence: 0
        };
        
        try {
            // Analyze if current category is optimal
            const categoryPerformance = this.analyzeCategoryPerformance(
                currentContext.category,
                categoryInsights,
                regionalPatterns
            );
            
            if (categoryPerformance.score < 0.7) {
                // Suggest better categories
                const betterCategories = this.findBetterCategories(currentContext, regionalPatterns);
                optimization.suggestedCategories = betterCategories;
                optimization.reasoning = 'Current category may not be optimal for your product';
                optimization.confidence = 75;
            } else {
                optimization.reasoning = 'Current category appears to be well-suited';
                optimization.confidence = 85;
            }
            
        } catch (error) {
            console.error('Error generating category optimization:', error);
        }
        
        return optimization;
    }

    /**
     * Generate competitive positioning recommendations
     */
    generateCompetitivePositioning(currentContext, similarProducts, performanceMetrics) {
        const positioning = {
            marketPosition: 'unknown',
            competitiveAdvantages: [],
            improvementAreas: [],
            recommendations: [],
            confidence: 0
        };
        
        try {
            if (similarProducts.length === 0) {
                positioning.marketPosition = 'unique';
                positioning.recommendations.push('Leverage unique market position');
                positioning.confidence = 60;
                return positioning;
            }
            
            // Analyze competitive landscape
            const competitiveAnalysis = this.analyzeCompetitiveLandscape(
                currentContext,
                similarProducts,
                performanceMetrics
            );
            
            positioning.marketPosition = competitiveAnalysis.position;
            positioning.competitiveAdvantages = competitiveAnalysis.advantages;
            positioning.improvementAreas = competitiveAnalysis.improvements;
            positioning.recommendations = competitiveAnalysis.recommendations;
            positioning.confidence = competitiveAnalysis.confidence;
            
        } catch (error) {
            console.error('Error generating competitive positioning:', error);
        }
        
        return positioning;
    }

    // Helper methods for pattern extraction and analysis

    /**
     * Extract successful title patterns from high-performing products
     */
    extractSuccessfulTitlePatterns(highPerformers) {
        const patterns = [];
        
        highPerformers.forEach(product => {
            if (product.title) {
                const titleAnalysis = this.analyzeTitleStructure(product.title);
                patterns.push({
                    title: product.title,
                    structure: titleAnalysis.structure,
                    keywords: titleAnalysis.keywords,
                    length: product.title.length,
                    rating: product.verifiedRating || 0,
                    reviews: product.reviewCount || 0
                });
            }
        });
        
        return patterns;
    }

    /**
     * Extract successful description patterns
     */
    extractSuccessfulDescriptionPatterns(highPerformers) {
        const patterns = [];
        
        highPerformers.forEach(product => {
            if (product.description) {
                const descAnalysis = this.analyzeDescriptionStructure(product.description);
                patterns.push({
                    description: product.description,
                    structure: descAnalysis.structure,
                    length: product.description.length,
                    paragraphs: descAnalysis.paragraphs,
                    features: descAnalysis.features,
                    rating: product.verifiedRating || 0,
                    reviews: product.reviewCount || 0
                });
            }
        });
        
        return patterns;
    }

    /**
     * Extract successful pricing patterns
     */
    extractSuccessfulPricingPatterns(highPerformers) {
        const patterns = [];
        
        highPerformers.forEach(product => {
            const price = product.discountedPrice || product.originalPrice;
            if (price) {
                patterns.push({
                    price: price,
                    originalPrice: product.originalPrice,
                    discountedPrice: product.discountedPrice,
                    hasDiscount: !!(product.originalPrice && product.discountedPrice),
                    discountPercentage: this.calculateDiscountPercentage(product),
                    rating: product.verifiedRating || 0,
                    reviews: product.reviewCount || 0
                });
            }
        });
        
        return patterns;
    }

    /**
     * Extract successful feature patterns
     */
    extractSuccessfulFeaturePatterns(highPerformers) {
        const featureMap = new Map();
        
        highPerformers.forEach(product => {
            const features = this.extractProductFeatures(product);
            
            features.forEach(feature => {
                if (!featureMap.has(feature)) {
                    featureMap.set(feature, {
                        feature: feature,
                        count: 0,
                        ratings: [],
                        reviews: []
                    });
                }
                
                const featureData = featureMap.get(feature);
                featureData.count++;
                if (product.verifiedRating) featureData.ratings.push(product.verifiedRating);
                if (product.reviewCount) featureData.reviews.push(product.reviewCount);
            });
        });
        
        return Array.from(featureMap.values()).map(data => ({
            feature: data.feature,
            frequency: data.count,
            avgRating: data.ratings.length > 0 ? data.ratings.reduce((a, b) => a + b, 0) / data.ratings.length : 0,
            avgReviews: data.reviews.length > 0 ? data.reviews.reduce((a, b) => a + b, 0) / data.reviews.length : 0,
            successScore: this.calculateFeatureSuccessScore(data)
        }));
    }

    /**
     * Calculate success metrics from high performers
     */
    calculateSuccessMetrics(highPerformers) {
        if (highPerformers.length === 0) {
            return {
                avgRating: 4.0,
                avgReviews: 25,
                successRate: 0.7
            };
        }
        
        const ratings = highPerformers.map(p => p.verifiedRating || 0).filter(r => r > 0);
        const reviews = highPerformers.map(p => p.reviewCount || 0).filter(r => r > 0);
        
        return {
            avgRating: ratings.length > 0 ? ratings.reduce((a, b) => a + b, 0) / ratings.length : 4.0,
            avgReviews: reviews.length > 0 ? reviews.reduce((a, b) => a + b, 0) / reviews.length : 25,
            successRate: highPerformers.length / Math.max(highPerformers.length * 1.5, 10),
            totalProducts: highPerformers.length,
            priceRange: this.calculatePriceRange(highPerformers)
        };
    }

    /**
     * Identify success indicators from high performers
     */
    identifySuccessIndicators(highPerformers) {
        const indicators = [];
        
        // Analyze common characteristics
        const hasDiscountCount = highPerformers.filter(p => p.discountedPrice && p.originalPrice).length;
        const hasImageCount = highPerformers.filter(p => p.images && p.images.length > 0).length;
        const hasSpecsCount = highPerformers.filter(p => p.specifications || p.technicalSheet).length;
        
        const total = highPerformers.length;
        
        if (hasDiscountCount / total > 0.6) {
            indicators.push({
                indicator: 'pricing_discount',
                description: 'Most successful products offer discounts',
                frequency: hasDiscountCount / total,
                recommendation: 'Consider offering competitive pricing with discounts'
            });
        }
        
        if (hasImageCount / total > 0.8) {
            indicators.push({
                indicator: 'multiple_images',
                description: 'Successful products have multiple product images',
                frequency: hasImageCount / total,
                recommendation: 'Include multiple high-quality product images'
            });
        }
        
        if (hasSpecsCount / total > 0.7) {
            indicators.push({
                indicator: 'detailed_specifications',
                description: 'Detailed specifications correlate with success',
                frequency: hasSpecsCount / total,
                recommendation: 'Provide comprehensive product specifications'
            });
        }
        
        return indicators;
    }

    // Additional utility methods

    /**
     * Calculate price statistics
     */
    calculatePriceStatistics(prices) {
        const sortedPrices = prices.sort((a, b) => a - b);
        const length = sortedPrices.length;
        
        return {
            min: sortedPrices[0],
            max: sortedPrices[length - 1],
            median: length % 2 === 0 
                ? (sortedPrices[length / 2 - 1] + sortedPrices[length / 2]) / 2
                : sortedPrices[Math.floor(length / 2)],
            average: sortedPrices.reduce((a, b) => a + b, 0) / length,
            percentile25: sortedPrices[Math.floor(length * 0.25)],
            percentile75: sortedPrices[Math.floor(length * 0.75)]
        };
    }

    /**
     * Extract product features from various sources
     */
    extractProductFeatures(product) {
        const features = [];
        
        // From main features
        if (product.mainFeatures && Array.isArray(product.mainFeatures)) {
            features.push(...product.mainFeatures);
        }
        
        // From key features
        if (product.keyFeatures && Array.isArray(product.keyFeatures)) {
            features.push(...product.keyFeatures);
        }
        
        // From specifications
        if (product.specifications && typeof product.specifications === 'object') {
            features.push(...Object.values(product.specifications));
        }
        
        // From technical sheet
        if (product.technicalSheet && typeof product.technicalSheet === 'object') {
            features.push(...Object.values(product.technicalSheet));
        }
        
        // From description
        if (product.description) {
            const descFeatures = this.extractFeaturesFromDescription(product.description);
            features.push(...descFeatures);
        }
        
        return features
            .filter(feature => typeof feature === 'string' && feature.trim().length > 0)
            .map(feature => feature.trim().toLowerCase())
            .filter((feature, index, array) => array.indexOf(feature) === index); // Remove duplicates
    }

    /**
     * Extract features from description text
     */
    extractFeaturesFromDescription(description) {
        const features = [];
        const lowerDesc = description.toLowerCase();
        
        // Common feature patterns
        const patterns = [
            /(\d+(?:gb|tb|mb))/g, // Storage
            /(\d+(?:mp|megapixel))/g, // Camera
            /(\d+(?:inch|"))/g, // Screen size
            /(\d+(?:mah|ah))/g, // Battery
            /(waterproof|water resistant)/g,
            /(bluetooth|wifi|wireless)/g,
            /(fast charging|quick charge)/g,
            /(dual sim|dual camera)/g,
            /(fingerprint|face unlock)/g
        ];
        
        patterns.forEach(pattern => {
            const matches = lowerDesc.match(pattern);
            if (matches) {
                features.push(...matches);
            }
        });
        
        return features;
    }

    /**
     * Calculate discount percentage
     */
    calculateDiscountPercentage(product) {
        if (!product.originalPrice || !product.discountedPrice) return 0;
        
        return Math.round(((product.originalPrice - product.discountedPrice) / product.originalPrice) * 100);
    }

    /**
     * Calculate feature success score
     */
    calculateFeatureSuccessScore(featureData) {
        const frequencyScore = Math.min(featureData.count / 5, 1) * 40; // Max at 5 occurrences
        const ratingScore = (featureData.avgRating / 5) * 40;
        const reviewScore = Math.min(featureData.avgReviews / 50, 1) * 20; // Max at 50 reviews
        
        return Math.round(frequencyScore + ratingScore + reviewScore);
    }

    /**
     * Analyze title structure
     */
    analyzeTitleStructure(title) {
        const words = title.split(/\s+/);
        const keywords = this.extractKeywords(title);
        
        return {
            structure: this.identifyTitleStructure(title),
            keywords: keywords,
            wordCount: words.length,
            hasNumbers: /\d/.test(title),
            hasBrand: this.detectBrandInTitle(title),
            hasModel: this.detectModelInTitle(title)
        };
    }

    /**
     * Identify title structure pattern
     */
    identifyTitleStructure(title) {
        const lowerTitle = title.toLowerCase();
        
        if (lowerTitle.match(/^[a-z]+\s+[a-z0-9]+/)) {
            return 'brand_model';
        } else if (lowerTitle.includes(' - ')) {
            return 'descriptive_dash';
        } else if (lowerTitle.includes(' | ')) {
            return 'descriptive_pipe';
        } else if (lowerTitle.split(' ').length > 8) {
            return 'long_descriptive';
        } else {
            return 'simple';
        }
    }

    /**
     * Detect brand in title
     */
    detectBrandInTitle(title) {
        const commonBrands = [
            'samsung', 'apple', 'nike', 'adidas', 'sony', 'lg', 'hp', 'dell',
            'canon', 'nikon', 'microsoft', 'google', 'xiaomi', 'huawei'
        ];
        
        const lowerTitle = title.toLowerCase();
        return commonBrands.some(brand => lowerTitle.includes(brand));
    }

    /**
     * Detect model in title
     */
    detectModelInTitle(title) {
        return /[a-z]+\d+|[a-z]+\s+\d+/i.test(title);
    }

    /**
     * Create brand-focused title
     */
    createBrandFocusedTitle(context, elements) {
        const brand = context.brand || 'Premium';
        const name = context.name || 'Product';
        const topKeywords = context.titleKeywords.slice(0, 2);
        
        return `${brand} ${name} - ${topKeywords.join(' ')} | Authentic Quality`;
    }

    /**
     * Create feature-focused title
     */
    createFeatureFocusedTitle(context, elements) {
        const name = context.name || 'Product';
        const topKeywords = context.titleKeywords.slice(0, 3);
        
        return `${name} with ${topKeywords.join(', ')} - Advanced Features`;
    }

    /**
     * Create benefit-focused title
     */
    createBenefitFocusedTitle(context, elements) {
        const name = context.name || 'Product';
        const category = context.category || 'Quality';
        
        return `${name} | Professional ${category} for Better Performance`;
    }
}