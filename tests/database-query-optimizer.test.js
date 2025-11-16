/**
 * Tests for Database Query Optimizer and Caching System
 * Tests the caching, query optimization, and AI content storage functionality
 */

// Mock fetch globally
global.fetch = jest.fn();

// Mock localStorage
const mockLocalStorage = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn(),
    clear: jest.fn()
};
global.localStorage = mockLocalStorage;

// Mock AbortController
global.AbortController = class {
    constructor() {
        this.signal = { aborted: false };
    }
    abort() {
        this.signal.aborted = true;
    }
};

const { DatabaseQueryOptimizer } = require('../src/extension/services/databaseQueryOptimizer');

describe('DatabaseQueryOptimizer', () => {
    let optimizer;

    beforeEach(() => {
        // Clear all mocks
        jest.clearAllMocks();

        // Reset fetch mock
        global.fetch.mockReset();

        // Create optimizer instance
        optimizer = new DatabaseQueryOptimizer();
    });

    afterEach(() => {
        optimizer.clearAllCaches();
        jest.clearAllTimers();
    });

    describe('Constructor and Initialization', () => {
        test('should initialize with correct default configuration', () => {
            expect(optimizer.cache).toBeInstanceOf(Map);
            expect(optimizer.queryCache).toBeInstanceOf(Map);
            expect(optimizer.processingCache).toBeInstanceOf(Map);

            expect(optimizer.config.scrapedDataTTL).toBe(15 * 60 * 1000); // 15 minutes
            expect(optimizer.config.competitorInsightsTTL).toBe(30 * 60 * 1000); // 30 minutes
            expect(optimizer.config.aiContentTTL).toBe(60 * 60 * 1000); // 1 hour
            expect(optimizer.config.maxCacheSize).toBe(1000);
            expect(optimizer.config.maxQueryCacheSize).toBe(500);
        });

        test('should initialize cache cleanup intervals', () => {
            jest.useFakeTimers();
            const setIntervalSpy = jest.spyOn(global, 'setInterval');

            // Create new instance to trigger initialization
            new DatabaseQueryOptimizer();

            expect(setIntervalSpy).toHaveBeenCalledTimes(2); // cleanup and maintenance intervals
            jest.useRealTimers();
        });
    });

    describe('queryScrapedDataOptimized - Main Query Method', () => {
        const mockQueryParams = {
            category: 'electronics',
            region: 'nigeria',
            limit: 10,
            sortBy: 'rating'
        };

        test('should return cached results when available', async () => {
            const mockData = [{ title: 'Cached Product' }];
            const cacheKey = optimizer.generateQueryCacheKey(mockQueryParams);
            optimizer.setQueryCache(cacheKey, mockData);

            const result = await optimizer.queryScrapedDataOptimized(mockQueryParams);

            expect(result).toEqual(mockData);
            expect(global.fetch).not.toHaveBeenCalled();
        });

        test('should handle concurrent queries with processing cache', async () => {
            const mockData = [{ title: 'Processing Result' }];
            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve({ data: mockData })
            });

            // Start two concurrent queries
            const promise1 = optimizer.queryScrapedDataOptimized(mockQueryParams);
            const promise2 = optimizer.queryScrapedDataOptimized(mockQueryParams);

            const [result1, result2] = await Promise.all([promise1, promise2]);

            expect(result1).toEqual(result2);
            expect(global.fetch).toHaveBeenCalledTimes(1); // Only one actual API call
        });

        test('should execute new query when not cached', async () => {
            const mockData = [{ title: 'Fresh Product' }];
            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve({ data: mockData })
            });

            const result = await optimizer.queryScrapedDataOptimized(mockQueryParams);

            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/scraped-data'),
                expect.any(Object)
            );
            expect(result).toEqual(mockData);
        });

        test('should handle query errors gracefully', async () => {
            global.fetch.mockRejectedValue(new Error('Network error'));

            await expect(optimizer.queryScrapedDataOptimized(mockQueryParams))
                .rejects.toThrow('Network error');

            // Should clean up processing cache on error
            expect(optimizer.processingCache.size).toBe(0);
        });
    });

    describe('executeOptimizedQuery', () => {
        const mockQueryParams = {
            category: 'electronics',
            region: 'nigeria',
            limit: 5
        };

        test('should build optimized query parameters', async () => {
            const mockData = [{ products: [{ title: 'Product 1' }] }];
            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve({ data: mockData })
            });

            await optimizer.executeOptimizedQuery(mockQueryParams);

            const fetchCall = global.fetch.mock.calls[0][0];
            expect(fetchCall).toContain('/api/scraped-data');
            expect(fetchCall).toContain('type=marketplace');
            expect(fetchCall).toContain('region=nigeria');
        });

        test('should handle query timeout', async () => {
            // Mock a slow response that exceeds timeout
            global.fetch.mockImplementation(() => new Promise(resolve => {
                setTimeout(() => resolve({
                    ok: true,
                    json: () => Promise.resolve({ data: [] })
                }), 35000); // Longer than 30 second timeout
            }));

            await expect(optimizer.executeOptimizedQuery(mockQueryParams))
                .rejects.toThrow('Query timeout exceeded');
        });

        test('should post-process query results', async () => {
            const mockRawData = [{
                products: [
                    { title: 'Product 1', category: 'electronics', verifiedRating: 4.5 },
                    { title: 'Product 2', category: 'electronics', verifiedRating: 3.0 }
                ]
            }];

            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve({ data: mockRawData })
            });

            const result = await optimizer.executeOptimizedQuery({
                ...mockQueryParams,
                sortBy: 'rating'
            });

            expect(result.length).toBeGreaterThan(0);
            expect(result[0].verifiedRating).toBeGreaterThan(result[1].verifiedRating);
        });
    });

    describe('Query Filtering and Sorting', () => {
        const mockProducts = [
            { title: 'Samsung Phone', category: 'electronics', seller: 'Samsung', discountedPrice: 200000, verifiedRating: 4.5, reviewCount: 100 },
            { title: 'iPhone', category: 'electronics', seller: 'Apple', discountedPrice: 500000, verifiedRating: 4.8, reviewCount: 50 },
            { title: 'Nike Shoes', category: 'fashion', seller: 'Nike', discountedPrice: 25000, verifiedRating: 4.2, reviewCount: 200 },
            { title: 'Low Quality Product', category: 'electronics', verifiedRating: 2.0, reviewCount: 2 }
        ];

        test('should filter by category', () => {
            const filtered = optimizer.applyQueryFilters(mockProducts, { category: 'electronics' });
            expect(filtered.length).toBe(3);
            expect(filtered.every(p => p.category === 'electronics')).toBe(true);
        });

        test('should filter by price range', () => {
            const filtered = optimizer.applyQueryFilters(mockProducts, {
                priceRange: { min: 100000, max: 400000 }
            });
            expect(filtered.length).toBe(2);
            expect(filtered.every(p => {
                const price = p.discountedPrice;
                return price >= 100000 && price <= 400000;
            })).toBe(true);
        });

        test('should filter by brand', () => {
            const filtered = optimizer.applyQueryFilters(mockProducts, { brand: 'Samsung' });
            expect(filtered.length).toBe(1);
            expect(filtered[0].seller).toBe('Samsung');
        });

        test('should filter by keywords', () => {
            const filtered = optimizer.applyQueryFilters(mockProducts, {
                keywords: ['phone', 'smartphone']
            });
            expect(filtered.length).toBe(2);
            expect(filtered.some(p => p.title.includes('Phone'))).toBe(true);
        });

        test('should apply quality filters', () => {
            const filtered = optimizer.applyQueryFilters(mockProducts, {});
            // Should exclude low quality product
            expect(filtered.length).toBe(3);
            expect(filtered.every(p => p.verifiedRating >= 3.0)).toBe(true);
            expect(filtered.every(p => p.reviewCount >= 5)).toBe(true);
            expect(filtered.every(p => p.title && p.title.length >= 10)).toBe(true);
        });

        test('should sort by rating', () => {
            const sorted = optimizer.sortQueryResults(mockProducts, 'rating');
            expect(sorted[0].verifiedRating).toBeGreaterThanOrEqual(sorted[1].verifiedRating);
        });

        test('should sort by popularity', () => {
            const sorted = optimizer.sortQueryResults(mockProducts, 'popularity');
            // Should consider both rating and review count
            expect(sorted[0].verifiedRating * Math.log(sorted[0].reviewCount))
                .toBeGreaterThanOrEqual(sorted[1].verifiedRating * Math.log(sorted[1].reviewCount));
        });

        test('should sort by price', () => {
            const sortedLow = optimizer.sortQueryResults(mockProducts, 'price_low');
            expect(sortedLow[0].discountedPrice).toBeLessThanOrEqual(sortedLow[1].discountedPrice);

            const sortedHigh = optimizer.sortQueryResults(mockProducts, 'price_high');
            expect(sortedHigh[0].discountedPrice).toBeGreaterThanOrEqual(sortedHigh[1].discountedPrice);
        });

        test('should sort by recency', () => {
            const productsWithDates = mockProducts.map((p, i) => ({
                ...p,
                scrapedAt: new Date(Date.now() - (i * 24 * 60 * 60 * 1000)).toISOString() // Different days
            }));

            const sorted = optimizer.sortQueryResults(productsWithDates, 'recent');
            expect(new Date(sorted[0].scrapedAt)).toBeAfter(new Date(sorted[1].scrapedAt));
        });
    });

    describe('Cache Management', () => {
        test('should cache and retrieve competitor insights', async () => {
            const cacheKey = 'test_insights';
            const insights = { competitors: 5, avgPrice: 250000 };

            await optimizer.cacheCompetitorInsights(cacheKey, insights);

            expect(optimizer.cache.has(cacheKey)).toBe(true);
            expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
                `competitor_insights_${cacheKey}`,
                expect.any(String)
            );

            const retrieved = optimizer.getCachedCompetitorInsights(cacheKey);
            expect(retrieved).toEqual(insights);
        });

        test('should retrieve from localStorage when not in memory', () => {
            const cacheKey = 'storage_only';
            const insights = { data: 'from storage' };
            const cacheData = {
                data: insights,
                timestamp: Date.now(),
                ttl: 3600000
            };

            mockLocalStorage.getItem.mockReturnValue(JSON.stringify(cacheData));

            const retrieved = optimizer.getCachedCompetitorInsights(cacheKey);
            expect(retrieved).toEqual(insights);
            expect(optimizer.cache.has(cacheKey)).toBe(true); // Should restore to memory
        });

        test('should return null for expired cache', () => {
            const cacheKey = 'expired';
            const expiredData = {
                data: 'expired',
                timestamp: Date.now() - optimizer.config.competitorInsightsTTL - 1000,
                ttl: optimizer.config.competitorInsightsTTL
            };

            optimizer.cache.set(cacheKey, expiredData);

            const retrieved = optimizer.getCachedCompetitorInsights(cacheKey);
            expect(retrieved).toBeNull();
            expect(optimizer.cache.has(cacheKey)).toBe(false);
        });

        test('should manage query cache', () => {
            const cacheKey = 'query_test';
            const data = [{ title: 'Query Result' }];

            optimizer.setQueryCache(cacheKey, data);
            expect(optimizer.queryCache.has(cacheKey)).toBe(true);

            const retrieved = optimizer.getFromQueryCache(cacheKey);
            expect(retrieved).toEqual(data);
        });

        test('should enforce cache size limits', () => {
            // Temporarily reduce cache size for testing
            optimizer.config.maxQueryCacheSize = 2;

            // Add items beyond limit
            for (let i = 0; i < 5; i++) {
                optimizer.setQueryCache(`key_${i}`, `data_${i}`);
            }

            expect(optimizer.queryCache.size).toBeLessThanOrEqual(2);
        });
    });

    describe('AI Content Storage', () => {
        const mockContentData = {
            contentType: 'title',
            productName: 'Test Product',
            productCategory: 'electronics',
            generatedContent: ['AI Generated Title'],
            confidence: 85,
            metadata: {
                productBrand: 'TestBrand',
                productPrice: 100000,
                region: 'nigeria'
            }
        };

        test('should store AI content with categorization', async () => {
            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve({ success: true, contentId: 'content_123' })
            });

            const result = await optimizer.storeAIGeneratedContent(mockContentData);

            expect(global.fetch).toHaveBeenCalledWith('/api/ai-content-storage', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: expect.stringContaining('Test Product')
            });

            expect(result.success).toBe(true);
        });

        test('should categorize AI content correctly', () => {
            const categorization = optimizer.categorizeAIContent(mockContentData);

            expect(categorization.productCategory).toBe('electronics');
            expect(categorization.contentType).toBe('title');
            expect(categorization.region).toBe('nigeria');
            expect(categorization.priceRange).toBe('mid-range');
            expect(categorization.qualityTier).toBe('high');
        });

        test('should calculate content quality score', () => {
            const score = optimizer.calculateContentQualityScore(mockContentData);
            expect(score).toBeGreaterThan(0);
            expect(score).toBeLessThanOrEqual(100);
        });

        test('should cache AI content locally', () => {
            const cacheKey = optimizer.generateContentCacheKey(mockContentData);
            optimizer.cacheAIContent(cacheKey, mockContentData);

            expect(optimizer.cache.has(cacheKey)).toBe(true);
            expect(mockLocalStorage.setItem).toHaveBeenCalledWith(
                `ai_content_${cacheKey}`,
                expect.any(String)
            );
        });
    });

    describe('Cache Key Generation', () => {
        test('should generate query cache keys', () => {
            const params = {
                category: 'electronics',
                region: 'nigeria',
                brand: 'Samsung',
                keywords: ['phone', 'android'],
                limit: 10,
                sortBy: 'rating'
            };

            const key = optimizer.generateQueryCacheKey(params);
            expect(key).toContain('electronics');
            expect(key).toContain('nigeria');
            expect(key).toContain('Samsung');
            expect(key).toMatch(/^[a-zA-Z0-9_]+$/); // Only alphanumeric and underscores
        });

        test('should generate content cache keys', () => {
            const contentData = {
                contentType: 'title',
                productCategory: 'electronics',
                metadata: { region: 'nigeria' },
                productName: 'Samsung Galaxy'
            };

            const key = optimizer.generateContentCacheKey(contentData);
            expect(key).toContain('title');
            expect(key).toContain('electronics');
            expect(key).toContain('nigeria');
        });
    });

    describe('Cache Maintenance', () => {
        test('should clean expired cache entries', () => {
            // Add valid and expired entries
            const validKey = 'valid';
            const expiredKey = 'expired';

            optimizer.cache.set(validKey, {
                data: 'valid',
                timestamp: Date.now(),
                ttl: 3600000
            });

            optimizer.cache.set(expiredKey, {
                data: 'expired',
                timestamp: Date.now() - 7200000, // 2 hours ago
                ttl: 3600000 // 1 hour TTL
            });

            optimizer.cleanExpiredCache();

            expect(optimizer.cache.has(validKey)).toBe(true);
            expect(optimizer.cache.has(expiredKey)).toBe(false);
        });

        test('should perform cache maintenance', () => {
            // Fill cache beyond limits
            optimizer.config.maxCacheSize = 2;
            for (let i = 0; i < 5; i++) {
                optimizer.cache.set(`key_${i}`, {
                    data: `data_${i}`,
                    timestamp: Date.now(),
                    ttl: 3600000
                });
            }

            optimizer.performCacheMaintenance();

            expect(optimizer.cache.size).toBeLessThanOrEqual(2);
        });

        test('should clean localStorage cache', () => {
            const mockKeys = ['competitor_insights_valid', 'competitor_insights_expired', 'other_key'];
            const mockStorage = {
                'competitor_insights_valid': JSON.stringify({
                    data: 'valid',
                    timestamp: Date.now(),
                    ttl: 3600000
                }),
                'competitor_insights_expired': JSON.stringify({
                    data: 'expired',
                    timestamp: Date.now() - 7200000,
                    ttl: 3600000
                })
            };

            // Mock Object.keys and localStorage methods
            global.Object.keys = jest.fn(() => mockKeys);
            mockLocalStorage.getItem.mockImplementation(key => mockStorage[key]);
            mockLocalStorage.removeItem.mockImplementation(key => {
                delete mockStorage[key];
            });

            optimizer.cleanLocalStorageCache();

            expect(mockLocalStorage.removeItem).toHaveBeenCalledWith('competitor_insights_expired');
            expect(mockLocalStorage.removeItem).not.toHaveBeenCalledWith('competitor_insights_valid');
        });
    });

    describe('Categorization Helpers', () => {
        test('should categorize price ranges', () => {
            expect(optimizer.categorizePriceRange(25)).toBe('budget');
            expect(optimizer.categorizePriceRange(150)).toBe('mid-range');
            expect(optimizer.categorizePriceRange(300)).toBe('premium');
            expect(optimizer.categorizePriceRange(1000)).toBe('luxury');
            expect(optimizer.categorizePriceRange(null)).toBe('unknown');
        });

        test('should categorize brand types', () => {
            expect(optimizer.categorizeBrandType('Samsung')).toBe('premium');
            expect(optimizer.categorizeBrandType('Apple')).toBe('premium');
            expect(optimizer.categorizeBrandType('Unknown Brand')).toBe('standard');
            expect(optimizer.categorizeBrandType(null)).toBe('unknown');
        });

        test('should categorize quality tiers', () => {
            expect(optimizer.categorizeQualityTier(95)).toBe('high');
            expect(optimizer.categorizeQualityTier(80)).toBe('medium');
            expect(optimizer.categorizeQualityTier(60)).toBe('low');
            expect(optimizer.categorizeQualityTier(null)).toBe('unknown');
        });
    });

    describe('Statistics and Monitoring', () => {
        test('should provide cache statistics', () => {
            // Add some cache entries
            optimizer.cache.set('test1', { data: 'data1', timestamp: Date.now(), ttl: 3600000 });
            optimizer.queryCache.set('query1', { data: 'qdata1', timestamp: Date.now(), ttl: 600000 });
            optimizer.processingCache.set('proc1', Promise.resolve('processing'));

            const stats = optimizer.getCacheStats();

            expect(stats.mainCache.size).toBe(1);
            expect(stats.queryCache.size).toBe(1);
            expect(stats.processingCache.size).toBe(1);
            expect(stats.mainCache.utilization).toMatch(/\d+\.\d+%/);
        });
    });

    describe('Cache Clearing', () => {
        test('should clear all caches', () => {
            // Add entries to all caches
            optimizer.cache.set('main', 'data');
            optimizer.queryCache.set('query', 'data');
            optimizer.processingCache.set('proc', Promise.resolve('data'));

            optimizer.clearAllCaches();

            expect(optimizer.cache.size).toBe(0);
            expect(optimizer.queryCache.size).toBe(0);
            expect(optimizer.processingCache.size).toBe(0);

            expect(mockLocalStorage.removeItem).toHaveBeenCalled();
        });
    });

    describe('Error Handling', () => {
        test('should handle fetch errors in executeQueryWithTimeout', async () => {
            global.fetch.mockRejectedValue(new Error('Network error'));

            await expect(optimizer.executeQueryWithTimeout('params'))
                .rejects.toThrow('Network error');
        });

        test('should handle invalid response data', async () => {
            global.fetch.mockResolvedValue({
                ok: false,
                status: 500,
                statusText: 'Internal Server Error'
            });

            await expect(optimizer.executeQueryWithTimeout('params'))
                .rejects.toThrow('Query failed: 500 Internal Server Error');
        });

        test('should handle localStorage errors gracefully', () => {
            mockLocalStorage.getItem.mockImplementation(() => {
                throw new Error('Storage error');
            });

            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            const result = optimizer.getCachedCompetitorInsights('test');
            expect(result).toBeNull();

            consoleSpy.mockRestore();
        });
    });
});