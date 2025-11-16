/**
 * Database Query Optimizer and Caching System
 * 
 * This service provides intelligent caching for database queries and processed competitor insights.
 * It optimizes query performance and implements storage for AI-generated recommendations.
 */

class DatabaseQueryOptimizer {
    constructor() {
        this.cache = new Map();
        this.queryCache = new Map();
        this.processingCache = new Map();
        
        // Cache configuration
        this.config = {
            // Cache TTL in milliseconds
            scrapedDataTTL: 15 * 60 * 1000,      // 15 minutes for scraped data
            competitorInsightsTTL: 30 * 60 * 1000, // 30 minutes for processed insights
            aiContentTTL: 60 * 60 * 1000,         // 1 hour for AI-generated content
            queryResultsTTL: 10 * 60 * 1000,      // 10 minutes for query results
            
            // Cache size limits
            maxCacheSize: 1000,
            maxQueryCacheSize: 500,
            
            // Query optimization settings
            batchSize: 50,
            maxConcurrentQueries: 5,
            queryTimeout: 30000 // 30 seconds
        };

        // Initialize cleanup intervals
        this.initializeCacheCleanup();
        
        console.log('DatabaseQueryOptimizer initialized with config:', this.config);
    }

    /**
     * Optimized query for scraped competitor data with intelligent caching
     */
    async queryScrapedDataOptimized(queryParams) {
        const cacheKey = this.generateQueryCacheKey(queryParams);
        
        // Check cache first
        const cached = this.getFromQueryCache(cacheKey);
        if (cached) {
            console.log('Returning cached query results for:', cacheKey);
            return cached;
        }

        try {
            // Check if query is already in progress
            if (this.processingCache.has(cacheKey)) {
                console.log('Query already in progress, waiting for result:', cacheKey);
                return await this.processingCache.get(cacheKey);
            }

            // Start new query
            const queryPromise = this.executeOptimizedQuery(queryParams);
            this.processingCache.set(cacheKey, queryPromise);

            const result = await queryPromise;
            
            // Cache the result
            this.setQueryCache(cacheKey, result);
            
            // Remove from processing cache
            this.processingCache.delete(cacheKey);
            
            return result;

        } catch (error) {
            this.processingCache.delete(cacheKey);
            console.error('Optimized query failed:', error);
            throw error;
        }
    }

    /**
     * Execute optimized database query with batching and filtering
     */
    async executeOptimizedQuery(queryParams) {
        const {
            category,
            region,
            priceRange,
            brand,
            keywords,
            limit = 20,
            sortBy = 'rating'
        } = queryParams;

        console.log('Executing optimized query with params:', queryParams);

        // Build optimized query parameters
        const optimizedParams = this.buildOptimizedQueryParams(queryParams);
        
        // Execute query with timeout
        const queryPromise = this.executeQueryWithTimeout(optimizedParams);
        const rawResults = await queryPromise;

        // Apply post-query filtering and optimization
        const optimizedResults = this.postProcessQueryResults(rawResults, queryParams);
        
        console.log(`Query returned ${optimizedResults.length} optimized results`);
        return optimizedResults;
    }

    /**
     * Build optimized query parameters
     */
    buildOptimizedQueryParams(queryParams) {
        const params = new URLSearchParams();
        
        // Always query marketplace data for competitor insights
        params.append('type', 'marketplace');
        
        // Add region filter
        if (queryParams.region) {
            params.append('region', queryParams.region);
        }
        
        // Increase limit for better filtering options
        params.append('limit', Math.min(queryParams.limit * 3, 150).toString());
        
        return params;
    }

    /**
     * Execute query with timeout protection
     */
    async executeQueryWithTimeout(params) {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), this.config.queryTimeout);

        try {
            const response = await fetch(`/api/scraped-data?${params}`, {
                signal: controller.signal,
                headers: {
                    'Content-Type': 'application/json'
                }
            });

            clearTimeout(timeoutId);

            if (!response.ok) {
                throw new Error(`Query failed: ${response.status} ${response.statusText}`);
            }

            const data = await response.json();
            return data.data || data;

        } catch (error) {
            clearTimeout(timeoutId);
            if (error.name === 'AbortError') {
                throw new Error('Query timeout exceeded');
            }
            throw error;
        }
    }

    /**
     * Post-process query results for optimization
     */
    postProcessQueryResults(rawResults, queryParams) {
        if (!Array.isArray(rawResults)) {
            return [];
        }

        let allProducts = [];
        
        // Extract all products from the results
        rawResults.forEach(dataEntry => {
            if (dataEntry.products && Array.isArray(dataEntry.products)) {
                allProducts.push(...dataEntry.products.map(product => ({
                    ...product,
                    dataEntryId: dataEntry.id,
                    scrapedAt: dataEntry.scrapedAt
                })));
            }
        });

        // Apply filters
        let filteredProducts = this.applyQueryFilters(allProducts, queryParams);
        
        // Sort results
        filteredProducts = this.sortQueryResults(filteredProducts, queryParams.sortBy);
        
        // Limit results
        return filteredProducts.slice(0, queryParams.limit || 20);
    }

    /**
     * Apply intelligent filters to query results
     */
    applyQueryFilters(products, queryParams) {
        let filtered = products;

        // Category filter
        if (queryParams.category) {
            filtered = filtered.filter(product => 
                product.category && 
                product.category.toLowerCase().includes(queryParams.category.toLowerCase())
            );
        }

        // Price range filter
        if (queryParams.priceRange) {
            const { min, max } = queryParams.priceRange;
            filtered = filtered.filter(product => {
                const price = product.discountedPrice || product.originalPrice;
                return price >= min && price <= max;
            });
        }

        // Brand filter
        if (queryParams.brand) {
            filtered = filtered.filter(product =>
                product.seller &&
                product.seller.toLowerCase().includes(queryParams.brand.toLowerCase())
            );
        }

        // Keywords filter
        if (queryParams.keywords && queryParams.keywords.length > 0) {
            filtered = filtered.filter(product => {
                const searchText = `${product.title} ${product.description || ''}`.toLowerCase();
                return queryParams.keywords.some(keyword =>
                    searchText.includes(keyword.toLowerCase())
                );
            });
        }

        // Quality filters
        filtered = filtered.filter(product => {
            // Filter out products with poor ratings
            if (product.verifiedRating && product.verifiedRating < 3.0) {
                return false;
            }
            
            // Filter out products with very few reviews
            if (product.reviewCount && product.reviewCount < 5) {
                return false;
            }
            
            // Filter out products with missing essential data
            if (!product.title || product.title.length < 10) {
                return false;
            }
            
            return true;
        });

        return filtered;
    }

    /**
     * Sort query results by specified criteria
     */
    sortQueryResults(products, sortBy) {
        switch (sortBy) {
            case 'rating':
                return products.sort((a, b) => (b.verifiedRating || 0) - (a.verifiedRating || 0));
            
            case 'popularity':
                return products.sort((a, b) => {
                    const scoreA = (a.verifiedRating || 0) * Math.log(a.reviewCount || 1);
                    const scoreB = (b.verifiedRating || 0) * Math.log(b.reviewCount || 1);
                    return scoreB - scoreA;
                });
            
            case 'price_low':
                return products.sort((a, b) => {
                    const priceA = a.discountedPrice || a.originalPrice || 0;
                    const priceB = b.discountedPrice || b.originalPrice || 0;
                    return priceA - priceB;
                });
            
            case 'price_high':
                return products.sort((a, b) => {
                    const priceA = a.discountedPrice || a.originalPrice || 0;
                    const priceB = b.discountedPrice || b.originalPrice || 0;
                    return priceB - priceA;
                });
            
            case 'recent':
                return products.sort((a, b) => {
                    const dateA = new Date(a.scrapedAt || 0);
                    const dateB = new Date(b.scrapedAt || 0);
                    return dateB - dateA;
                });
            
            default:
                return products;
        }
    }

    /**
     * Cache processed competitor insights
     */
    async cacheCompetitorInsights(cacheKey, insights) {
        try {
            const cacheData = {
                data: insights,
                timestamp: Date.now(),
                ttl: this.config.competitorInsightsTTL,
                type: 'competitor_insights'
            };

            this.cache.set(cacheKey, cacheData);
            
            // Also store in localStorage for persistence
            if (typeof localStorage !== 'undefined') {
                const storageKey = `competitor_insights_${cacheKey}`;
                localStorage.setItem(storageKey, JSON.stringify(cacheData));
            }

            console.log('Cached competitor insights:', cacheKey);
            return true;

        } catch (error) {
            console.error('Failed to cache competitor insights:', error);
            return false;
        }
    }

    /**
     * Get cached competitor insights
     */
    getCachedCompetitorInsights(cacheKey) {
        // Check memory cache first
        const memoryCache = this.cache.get(cacheKey);
        if (memoryCache && this.isCacheValid(memoryCache)) {
            console.log('Retrieved competitor insights from memory cache:', cacheKey);
            return memoryCache.data;
        }

        // Check localStorage
        if (typeof localStorage !== 'undefined') {
            try {
                const storageKey = `competitor_insights_${cacheKey}`;
                const stored = localStorage.getItem(storageKey);
                
                if (stored) {
                    const cacheData = JSON.parse(stored);
                    if (this.isCacheValid(cacheData)) {
                        // Restore to memory cache
                        this.cache.set(cacheKey, cacheData);
                        console.log('Retrieved competitor insights from localStorage:', cacheKey);
                        return cacheData.data;
                    } else {
                        // Remove expired cache
                        localStorage.removeItem(storageKey);
                    }
                }
            } catch (error) {
                console.error('Error reading from localStorage:', error);
            }
        }

        return null;
    }

    /**
     * Store AI-generated content with intelligent categorization
     */
    async storeAIGeneratedContent(contentData) {
        try {
            console.log('Storing AI-generated content with categorization');

            // Prepare storage data with categorization
            const storageData = {
                ...contentData,
                categorization: this.categorizeAIContent(contentData),
                qualityScore: this.calculateContentQualityScore(contentData),
                storageMetadata: {
                    storedAt: new Date().toISOString(),
                    version: '1.0',
                    source: 'ai_generation'
                }
            };

            // Store via API
            const response = await fetch('/api/ai-content-storage', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(storageData)
            });

            if (!response.ok) {
                throw new Error(`Storage failed: ${response.status}`);
            }

            const result = await response.json();
            
            // Cache locally for immediate reuse
            const cacheKey = this.generateContentCacheKey(contentData);
            this.cacheAIContent(cacheKey, storageData);

            console.log('AI content successfully stored and cached');
            return result;

        } catch (error) {
            console.error('Failed to store AI-generated content:', error);
            throw error;
        }
    }

    /**
     * Categorize AI content for better organization and retrieval
     */
    categorizeAIContent(contentData) {
        return {
            productCategory: contentData.productCategory || 'general',
            contentType: contentData.contentType,
            region: contentData.metadata?.region || 'global',
            priceRange: this.categorizePriceRange(contentData.metadata?.productPrice),
            brandType: this.categorizeBrandType(contentData.metadata?.productBrand),
            qualityTier: this.categorizeQualityTier(contentData.confidence)
        };
    }

    /**
     * Calculate quality score for AI-generated content
     */
    calculateContentQualityScore(contentData) {
        let score = 0;
        let factors = 0;

        // Confidence score (40% weight)
        if (contentData.confidence) {
            score += (contentData.confidence / 100) * 0.4;
            factors++;
        }

        // Content length and completeness (30% weight)
        if (contentData.generatedContent && Array.isArray(contentData.generatedContent)) {
            const avgLength = contentData.generatedContent.reduce((sum, content) => {
                return sum + (typeof content === 'string' ? content.length : 0);
            }, 0) / contentData.generatedContent.length;
            
            // Normalize length score (optimal range: 50-200 characters for titles, 200-500 for descriptions)
            const optimalLength = contentData.contentType === 'title' ? 75 : 350;
            const lengthScore = Math.min(avgLength / optimalLength, 1);
            score += lengthScore * 0.3;
            factors++;
        }

        // Metadata completeness (20% weight)
        const metadataFields = ['productBrand', 'productPrice', 'region'];
        const completedFields = metadataFields.filter(field => 
            contentData.metadata && contentData.metadata[field]
        ).length;
        score += (completedFields / metadataFields.length) * 0.2;
        factors++;

        // Recency bonus (10% weight)
        const generatedAt = new Date(contentData.metadata?.generatedAt || Date.now());
        const ageHours = (Date.now() - generatedAt.getTime()) / (1000 * 60 * 60);
        const recencyScore = Math.max(0, 1 - (ageHours / 24)); // Decay over 24 hours
        score += recencyScore * 0.1;
        factors++;

        return Math.round((score / factors) * 100);
    }

    /**
     * Cache AI-generated content locally
     */
    cacheAIContent(cacheKey, contentData) {
        const cacheEntry = {
            data: contentData,
            timestamp: Date.now(),
            ttl: this.config.aiContentTTL,
            type: 'ai_content'
        };

        this.cache.set(cacheKey, cacheEntry);
        
        // Persist to localStorage
        if (typeof localStorage !== 'undefined') {
            try {
                localStorage.setItem(`ai_content_${cacheKey}`, JSON.stringify(cacheEntry));
            } catch (error) {
                console.warn('Failed to persist AI content to localStorage:', error);
            }
        }
    }

    /**
     * Generate cache keys for different data types
     */
    generateQueryCacheKey(queryParams) {
        const keyParts = [
            queryParams.category || 'all',
            queryParams.region || 'global',
            queryParams.brand || 'any',
            (queryParams.keywords || []).sort().join(','),
            queryParams.limit || 20,
            queryParams.sortBy || 'rating'
        ];
        
        return `query_${keyParts.join('_')}`.replace(/[^a-zA-Z0-9_]/g, '');
    }

    generateContentCacheKey(contentData) {
        const keyParts = [
            contentData.contentType,
            contentData.productCategory || 'general',
            contentData.metadata?.region || 'global',
            contentData.productName?.replace(/\s+/g, '_') || 'product'
        ];
        
        return keyParts.join('_').replace(/[^a-zA-Z0-9_]/g, '');
    }

    /**
     * Cache management methods
     */
    getFromQueryCache(key) {
        const cached = this.queryCache.get(key);
        if (cached && this.isCacheValid(cached)) {
            return cached.data;
        }
        this.queryCache.delete(key);
        return null;
    }

    setQueryCache(key, data) {
        const cacheEntry = {
            data: data,
            timestamp: Date.now(),
            ttl: this.config.queryResultsTTL,
            type: 'query_result'
        };
        
        this.queryCache.set(key, cacheEntry);
        
        // Enforce cache size limits
        if (this.queryCache.size > this.config.maxQueryCacheSize) {
            this.evictOldestCacheEntries(this.queryCache, this.config.maxQueryCacheSize * 0.8);
        }
    }

    isCacheValid(cacheEntry) {
        if (!cacheEntry || !cacheEntry.timestamp) {
            return false;
        }
        
        const age = Date.now() - cacheEntry.timestamp;
        return age < (cacheEntry.ttl || this.config.scrapedDataTTL);
    }

    /**
     * Cache cleanup and maintenance
     */
    initializeCacheCleanup() {
        // Clean expired entries every 5 minutes
        setInterval(() => {
            this.cleanExpiredCache();
        }, 5 * 60 * 1000);

        // Full cache maintenance every hour
        setInterval(() => {
            this.performCacheMaintenance();
        }, 60 * 60 * 1000);
    }

    cleanExpiredCache() {
        let cleaned = 0;
        
        // Clean main cache
        for (const [key, entry] of this.cache.entries()) {
            if (!this.isCacheValid(entry)) {
                this.cache.delete(key);
                cleaned++;
            }
        }
        
        // Clean query cache
        for (const [key, entry] of this.queryCache.entries()) {
            if (!this.isCacheValid(entry)) {
                this.queryCache.delete(key);
                cleaned++;
            }
        }
        
        if (cleaned > 0) {
            console.log(`Cleaned ${cleaned} expired cache entries`);
        }
    }

    performCacheMaintenance() {
        console.log('Performing cache maintenance...');
        
        // Enforce size limits
        if (this.cache.size > this.config.maxCacheSize) {
            this.evictOldestCacheEntries(this.cache, this.config.maxCacheSize * 0.8);
        }
        
        if (this.queryCache.size > this.config.maxQueryCacheSize) {
            this.evictOldestCacheEntries(this.queryCache, this.config.maxQueryCacheSize * 0.8);
        }
        
        // Clean localStorage
        this.cleanLocalStorageCache();
        
        console.log(`Cache maintenance complete. Sizes: main=${this.cache.size}, query=${this.queryCache.size}`);
    }

    evictOldestCacheEntries(cache, targetSize) {
        const entries = Array.from(cache.entries())
            .sort((a, b) => a[1].timestamp - b[1].timestamp);
        
        const toRemove = entries.length - targetSize;
        for (let i = 0; i < toRemove; i++) {
            cache.delete(entries[i][0]);
        }
    }

    cleanLocalStorageCache() {
        if (typeof localStorage === 'undefined') return;
        
        try {
            const keys = Object.keys(localStorage);
            const cacheKeys = keys.filter(key => 
                key.startsWith('competitor_insights_') || key.startsWith('ai_content_')
            );
            
            let cleaned = 0;
            cacheKeys.forEach(key => {
                try {
                    const data = JSON.parse(localStorage.getItem(key));
                    if (!this.isCacheValid(data)) {
                        localStorage.removeItem(key);
                        cleaned++;
                    }
                } catch (error) {
                    // Remove corrupted entries
                    localStorage.removeItem(key);
                    cleaned++;
                }
            });
            
            if (cleaned > 0) {
                console.log(`Cleaned ${cleaned} localStorage cache entries`);
            }
        } catch (error) {
            console.error('Error cleaning localStorage cache:', error);
        }
    }

    // Helper methods for categorization
    categorizePriceRange(price) {
        if (!price) return 'unknown';
        if (price < 50) return 'budget';
        if (price < 200) return 'mid-range';
        if (price < 500) return 'premium';
        return 'luxury';
    }

    categorizeBrandType(brand) {
        if (!brand) return 'unknown';
        // This could be enhanced with a brand database
        const premiumBrands = ['samsung', 'apple', 'sony', 'lg', 'nike', 'adidas'];
        return premiumBrands.some(b => brand.toLowerCase().includes(b)) ? 'premium' : 'standard';
    }

    categorizeQualityTier(confidence) {
        if (!confidence) return 'unknown';
        if (confidence >= 90) return 'high';
        if (confidence >= 70) return 'medium';
        return 'low';
    }

    /**
     * Get cache statistics for monitoring
     */
    getCacheStats() {
        return {
            mainCache: {
                size: this.cache.size,
                maxSize: this.config.maxCacheSize,
                utilization: (this.cache.size / this.config.maxCacheSize * 100).toFixed(1) + '%'
            },
            queryCache: {
                size: this.queryCache.size,
                maxSize: this.config.maxQueryCacheSize,
                utilization: (this.queryCache.size / this.config.maxQueryCacheSize * 100).toFixed(1) + '%'
            },
            processingCache: {
                size: this.processingCache.size,
                activeQueries: Array.from(this.processingCache.keys())
            }
        };
    }

    /**
     * Clear all caches
     */
    clearAllCaches() {
        this.cache.clear();
        this.queryCache.clear();
        this.processingCache.clear();
        
        // Clear localStorage caches
        if (typeof localStorage !== 'undefined') {
            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.startsWith('competitor_insights_') || key.startsWith('ai_content_')) {
                    localStorage.removeItem(key);
                }
            });
        }
        
        console.log('All caches cleared');
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DatabaseQueryOptimizer };
} else if (typeof window !== 'undefined') {
    window.DatabaseQueryOptimizer = DatabaseQueryOptimizer;
}