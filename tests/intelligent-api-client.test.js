/**
 * Tests for Intelligent API Client
 * Tests the data-first approach with competitor data querying and AI fallback
 */

// Mock dependencies
const mockSecureDataHandler = {
    sanitizeInput: jest.fn(input => input),
    makeSecureRequest: jest.fn()
};

const mockSecurityMonitor = {
    detectAbuse: jest.fn().mockResolvedValue({ blocked: false }),
    logSecurityEvent: jest.fn().mockResolvedValue(),
    logAPICall: jest.fn().mockResolvedValue()
};

const mockAPIErrorHandler = {
    handleRecommendationError: jest.fn()
};

// Mock the classes
jest.mock('../src/extension/services/secureDataHandler.js', () => ({
    SecureDataHandler: jest.fn(() => mockSecureDataHandler)
}));

jest.mock('../src/extension/services/securityMonitor.js', () => ({
    SecurityMonitor: jest.fn(() => mockSecurityMonitor)
}));

// Mock fetch globally
global.fetch = jest.fn();

// Import after mocking
const { IntelligentAPIClient, APIErrorHandler } = require('../src/extension/services/intelligentAPIClient');

describe('IntelligentAPIClient', () => {
    let client;

    beforeEach(() => {
        // Clear all mocks
        jest.clearAllMocks();

        // Reset fetch mock
        global.fetch.mockReset();

        // Create client instance
        client = new IntelligentAPIClient();
    });

    afterEach(() => {
        client.clearCache();
    });

    describe('Constructor and Initialization', () => {
        test('should initialize with correct default values', () => {
            expect(client.cache).toBeInstanceOf(Map);
            expect(client.cacheTimeout).toBe(300000); // 5 minutes
            expect(client.retryAttempts).toBe(3);
            expect(client.retryDelay).toBe(1000);
            expect(client.secureHandler).toBeDefined();
            expect(client.securityMonitor).toBeDefined();
            expect(client.errorHandler).toBeDefined();
        });

        test('should set correct base URL for localhost', () => {
            // Mock window.location for localhost
            global.window = { location: { hostname: 'localhost' } };
            const testClient = new IntelligentAPIClient();
            expect(testClient.baseURL).toBe('http://localhost:3000');
        });

        test('should set correct base URL for production', () => {
            // Mock window.location for production
            global.window = { location: { hostname: 'example.com' } };
            const testClient = new IntelligentAPIClient();
            expect(testClient.baseURL).toBe('https://your-dashboard-domain.com');
        });
    });

    describe('getContentRecommendations - Main Flow', () => {
        const mockProductData = {
            name: 'Samsung Galaxy A54',
            category: 'electronics',
            brand: 'Samsung',
            salePrice: 250000
        };

        test('should use competitor data when sufficient', async () => {
            // Mock sufficient competitor data
            const mockCompetitorData = [
                { title: 'Samsung Galaxy A55', category: 'electronics', similarityScore: 0.8 },
                { title: 'Samsung Galaxy A53', category: 'electronics', similarityScore: 0.7 }
            ];

            // Mock queryScrapedData to return sufficient data
            jest.spyOn(client, 'queryScrapedData').mockResolvedValue(mockCompetitorData);
            jest.spyOn(client, 'hassufficientData').mockReturnValue(true);
            jest.spyOn(client, 'generateFromCompetitorData').mockResolvedValue({
                success: true,
                contentType: 'title',
                suggestions: ['Optimized Title'],
                dataSource: 'competitor_analysis'
            });

            const result = await client.getContentRecommendations(mockProductData, 'title');

            expect(client.queryScrapedData).toHaveBeenCalledWith(mockProductData, {});
            expect(client.hassufficientData).toHaveBeenCalledWith(mockCompetitorData, 'title');
            expect(client.generateFromCompetitorData).toHaveBeenCalled();
            expect(result.dataSource).toBe('competitor_analysis');
        });

        test('should fallback to AI when competitor data is insufficient', async () => {
            // Mock insufficient competitor data
            const mockCompetitorData = [{ title: 'Unrelated Product', similarityScore: 0.1 }];

            jest.spyOn(client, 'queryScrapedData').mockResolvedValue(mockCompetitorData);
            jest.spyOn(client, 'hassufficientData').mockReturnValue(false);
            jest.spyOn(client, 'generateWithAI').mockResolvedValue({
                success: true,
                contentType: 'title',
                suggestions: ['AI Generated Title'],
                dataSource: 'ai_generation'
            });
            jest.spyOn(client, 'storeAIContentToFirebase').mockResolvedValue();

            const result = await client.getContentRecommendations(mockProductData, 'title');

            expect(client.generateWithAI).toHaveBeenCalledWith(mockProductData, 'title', {});
            expect(client.storeAIContentToFirebase).toHaveBeenCalled();
            expect(result.dataSource).toBe('ai_generation');
        });

        test('should handle errors gracefully', async () => {
            jest.spyOn(client, 'queryScrapedData').mockRejectedValue(new Error('Network error'));
            mockAPIErrorHandler.handleRecommendationError.mockReturnValue({
                success: false,
                error: 'Service unavailable'
            });

            const result = await client.getContentRecommendations(mockProductData, 'title');

            expect(mockAPIErrorHandler.handleRecommendationError).toHaveBeenCalledWith(
                expect.any(Error),
                'title'
            );
            expect(result.success).toBe(false);
        });
    });

    describe('queryScrapedData', () => {
        test('should return cached data when available', async () => {
            const mockData = [{ title: 'Cached Product' }];
            client.setCache('scraped_electronics_nigeria_Samsung Galaxy A54', mockData);

            const result = await client.queryScrapedData({
                category: 'electronics',
                name: 'Samsung Galaxy A54'
            });

            expect(result).toEqual(mockData);
            expect(global.fetch).not.toHaveBeenCalled();
        });

        test('should fetch and cache new data', async () => {
            const mockResponse = {
                success: true,
                data: {
                    marketplaceData: [{
                        products: [
                            { title: 'Samsung Galaxy A55', category: 'electronics' },
                            { title: 'iPhone 14', category: 'electronics' }
                        ]
                    }]
                }
            };

            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve(mockResponse)
            });

            jest.spyOn(client, 'findSimilarProducts').mockReturnValue([
                { title: 'Samsung Galaxy A55', similarityScore: 0.8 }
            ]);

            const result = await client.queryScrapedData({
                category: 'electronics',
                name: 'Samsung Galaxy A54'
            }, { region: 'nigeria' });

            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/scraped-data'),
                expect.any(Object)
            );
            expect(client.findSimilarProducts).toHaveBeenCalled();
            expect(result).toEqual([{ title: 'Samsung Galaxy A55', similarityScore: 0.8 }]);
        });

        test('should handle API errors gracefully', async () => {
            global.fetch.mockRejectedValue(new Error('Network error'));

            const result = await client.queryScrapedData({
                category: 'electronics',
                name: 'Test Product'
            });

            expect(result).toEqual([]);
        });
    });

    describe('findSimilarProducts and Similarity Calculation', () => {
        const mockScrapedData = [{
            products: [
                { title: 'Samsung Galaxy A55', category: 'electronics', discountedPrice: 260000 },
                { title: 'iPhone 14', category: 'electronics', discountedPrice: 500000 },
                { title: 'Nike Shoes', category: 'fashion', discountedPrice: 25000 }
            ]
        }];

        const targetProduct = {
            name: 'Samsung Galaxy A54',
            category: 'electronics',
            salePrice: 250000
        };

        test('should find and rank similar products', () => {
            const result = client.findSimilarProducts(mockScrapedData, targetProduct);

            expect(result.length).toBeGreaterThan(0);
            expect(result[0].similarityScore).toBeGreaterThan(result[1].similarityScore);
            expect(result[0].title).toContain('Samsung'); // Should rank Samsung higher
        });

        test('should calculate similarity scores correctly', () => {
            const product1 = { title: 'Samsung Galaxy A55', category: 'electronics' };
            const product2 = { title: 'iPhone 14', category: 'electronics' };
            const product3 = { title: 'Nike Shoes', category: 'fashion' };

            const score1 = client.calculateSimilarityScore(product1, targetProduct);
            const score2 = client.calculateSimilarityScore(product2, targetProduct);
            const score3 = client.calculateSimilarityScore(product3, targetProduct);

            expect(score1).toBeGreaterThan(score2); // Same brand/category should score higher
            expect(score3).toBeLessThan(score1); // Different category should score lower
        });

        test('should calculate text similarity', () => {
            const similarity1 = client.calculateTextSimilarity('Samsung Galaxy A54', 'Samsung Galaxy A55');
            const similarity2 = client.calculateTextSimilarity('Samsung Galaxy A54', 'iPhone 14');

            expect(similarity1).toBeGreaterThan(similarity2);
            expect(similarity1).toBeGreaterThan(0);
            expect(similarity1).toBeLessThanOrEqual(1);
        });
    });

    describe('hassufficientData', () => {
        test('should return false for empty or invalid data', () => {
            expect(client.hassufficientData(null, 'title')).toBe(false);
            expect(client.hassufficientData([], 'title')).toBe(false);
            expect(client.hassufficientData('invalid', 'title')).toBe(false);
        });

        test('should check sufficient data by content type', () => {
            const titleData = [
                { title: 'Long enough title for testing purposes' },
                { title: 'Another good title' },
                { title: 'Third title' }
            ];

            const descriptionData = [
                { description: 'This is a sufficiently long description that should pass the minimum length requirement for descriptions.' },
                { description: 'Another long description with enough content to be considered valid.' }
            ];

            const pricingData = [
                { discountedPrice: 100000 }, { originalPrice: 120000 },
                { discountedPrice: 110000 }, { originalPrice: 130000 },
                { discountedPrice: 90000 }, { originalPrice: 100000 }
            ];

            expect(client.hassufficientData(titleData, 'title')).toBe(true);
            expect(client.hassufficientData(descriptionData, 'description')).toBe(true);
            expect(client.hassufficientData(pricingData, 'pricing')).toBe(true);
            expect(client.hassufficientData(titleData.slice(0, 1), 'title')).toBe(false); // Only 1 title
        });
    });

    describe('Content Generation from Competitors', () => {
        const mockCompetitors = [
            { title: 'Samsung Galaxy A55 5G', verifiedRating: 4.5 },
            { title: 'Samsung Galaxy A53 4G', verifiedRating: 4.2 },
            { title: 'Samsung Galaxy A52', verifiedRating: 4.0 }
        ];

        test('should generate title from competitors', () => {
            const result = client.generateTitleFromCompetitors(mockCompetitors, {
                name: 'Samsung Galaxy A54',
                brand: 'Samsung'
            });

            expect(result.success).toBe(true);
            expect(result.contentType).toBe('title');
            expect(result.suggestions).toBeInstanceOf(Array);
            expect(result.suggestions.length).toBe(3);
            expect(result.confidence).toBe(85);
            expect(result.dataSource).toBe('competitor_analysis');
        });

        test('should generate description from competitors', () => {
            const competitorsWithDesc = mockCompetitors.map(c => ({
                ...c,
                description: 'High-quality smartphone with excellent camera and battery life.'
            }));

            const result = client.generateDescriptionFromCompetitors(competitorsWithDesc, {
                name: 'Samsung Galaxy A54'
            });

            expect(result.success).toBe(true);
            expect(result.contentType).toBe('description');
            expect(result.suggestions).toBeInstanceOf(Array);
            expect(result.confidence).toBe(80);
        });

        test('should generate pricing from competitors', () => {
            const competitorsWithPrices = mockCompetitors.map(c => ({
                ...c,
                discountedPrice: 250000 + Math.random() * 50000
            }));

            const result = client.generatePricingFromCompetitors(competitorsWithPrices, {
                name: 'Samsung Galaxy A54',
                salePrice: 250000
            });

            expect(result.success).toBe(true);
            expect(result.contentType).toBe('pricing');
            expect(result.marketAnalysis).toBeDefined();
            expect(result.confidence).toBe(90);
        });

        test('should generate specifications from competitors', () => {
            const competitorsWithSpecs = mockCompetitors.map(c => ({
                ...c,
                specifications: 'Display: 6.4", RAM: 8GB',
                keyFeatures: ['Fast charging', 'High-quality camera']
            }));

            const result = client.generateSpecificationsFromCompetitors(competitorsWithSpecs, {
                name: 'Samsung Galaxy A54'
            });

            expect(result.success).toBe(true);
            expect(result.contentType).toBe('specifications');
            expect(result.suggestions).toBeInstanceOf(Array);
            expect(result.confidence).toBe(75);
        });
    });

    describe('AI Content Generation', () => {
        test('should generate content using AI API', async () => {
            const mockResponse = {
                success: true,
                data: {
                    optimizedTitle: 'AI Generated Title',
                    confidence: 80
                }
            };

            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve(mockResponse)
            });

            const result = await client.generateWithAI({
                name: 'Test Product',
                category: 'electronics'
            }, 'title');

            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/ai-content-generation'),
                expect.objectContaining({
                    method: 'POST',
                    body: expect.stringContaining('optimize-title')
                })
            );

            expect(result.success).toBe(true);
            expect(result.contentType).toBe('title');
            expect(result.suggestions).toEqual(['AI Generated Title']);
            expect(result.confidence).toBe(80);
        });

        test('should handle AI API errors', async () => {
            global.fetch.mockRejectedValue(new Error('AI service unavailable'));

            await expect(client.generateWithAI({
                name: 'Test Product'
            }, 'title')).rejects.toThrow('AI service unavailable');
        });
    });

    describe('Firebase Storage', () => {
        test('should store AI content to Firebase', async () => {
            const mockResponse = { success: true };
            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve(mockResponse)
            });

            const aiContent = {
                suggestions: ['AI Generated Title'],
                confidence: 80
            };

            const productData = {
                name: 'Test Product',
                category: 'electronics',
                brand: 'TestBrand',
                salePrice: 100000
            };

            await client.storeAIContentToFirebase(aiContent, productData, 'title');

            expect(global.fetch).toHaveBeenCalledWith(
                expect.stringContaining('/api/ai-content-storage'),
                expect.objectContaining({
                    method: 'POST',
                    body: expect.stringContaining('Test Product')
                })
            );
        });

        test('should handle Firebase storage errors gracefully', async () => {
            global.fetch.mockRejectedValue(new Error('Firebase error'));

            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            // Should not throw
            await expect(client.storeAIContentToFirebase({}, {}, 'title')).resolves.toBeUndefined();

            expect(consoleSpy).toHaveBeenCalledWith(
                'Error storing AI content to Firebase:',
                expect.any(Error)
            );

            consoleSpy.mockRestore();
        });
    });

    describe('makeRequest - Secure HTTP Requests', () => {
        test('should make secure requests with proper monitoring', async () => {
            const mockResponse = { success: true, data: 'test' };
            mockSecureDataHandler.makeSecureRequest.mockResolvedValue(mockResponse);

            const result = await client.makeRequest('/api/test', {
                method: 'POST',
                body: JSON.stringify({ test: 'data' })
            });

            expect(mockSecurityMonitor.detectAbuse).toHaveBeenCalled();
            expect(mockSecurityMonitor.logSecurityEvent).toHaveBeenCalledWith('api_call_attempt', expect.any(Object));
            expect(mockSecureDataHandler.makeSecureRequest).toHaveBeenCalledWith('/api/test', {
                method: 'POST',
                body: JSON.stringify({ test: 'data' })
            });
            expect(mockSecurityMonitor.logAPICall).toHaveBeenCalled();
            expect(result).toBe(mockResponse);
        });

        test('should block requests flagged by abuse detection', async () => {
            mockSecurityMonitor.detectAbuse.mockResolvedValue({
                blocked: true,
                reasons: ['Rate limit exceeded']
            });

            await expect(client.makeRequest('/api/test')).rejects.toThrow(
                'Request blocked due to security policy: Rate limit exceeded'
            );
        });
    });

    describe('Data Formatting and Sanitization', () => {
        test('should format product data for AI', () => {
            const productData = {
                name: 'Test Product',
                salePrice: 100000,
                category: 'electronics',
                brand: 'TestBrand',
                description: 'Test description',
                specifications: { ram: '8GB' }
            };

            const formatted = client.formatProductForAI(productData);

            expect(formatted).toEqual({
                name: 'Test Product',
                salePrice: 100000,
                currency: 'NGN',
                category: 'electronics',
                brand: 'TestBrand',
                description: 'Test description',
                specifications: { ram: '8GB' }
            });
        });

        test('should format AI responses correctly', () => {
            const aiData = {
                optimizedTitle: 'Test Title',
                optimizedDescription: 'Test Description',
                recommendedPrice: 150000,
                enhancedSpecifications: { ram: '8GB', storage: '128GB' }
            };

            expect(client.formatAIResponse(aiData, 'title')).toEqual(['Test Title']);
            expect(client.formatAIResponse(aiData, 'description')).toEqual(['Test Description']);
            expect(client.formatAIResponse(aiData, 'pricing')).toEqual([{
                price: 150000,
                reasoning: 'AI-generated based on market analysis'
            }]);
            expect(client.formatAIResponse(aiData, 'specifications')).toEqual([
                'ram: 8GB',
                'storage: 128GB'
            ]);
        });

        test('should sanitize product data', () => {
            const unsanitizedData = {
                name: '<script>alert("xss")</script>Test Product',
                brand: 'Test Brand',
                salePrice: 'invalid_price',
                category: 'electronics'
            };

            mockSecureDataHandler.sanitizeInput.mockImplementation(input => input.replace(/<[^>]*>/g, ''));

            const sanitized = client.sanitizeProductData(unsanitizedData);

            expect(sanitized.name).toBe('Test Product');
            expect(sanitized.brand).toBe('Test Brand');
            expect(sanitized.salePrice).toBe(0); // Invalid price becomes 0
            expect(sanitized.category).toBe('electronics');
        });
    });

    describe('Caching', () => {
        test('should cache and retrieve data', () => {
            const testData = { test: 'data' };
            const key = 'test_key';

            client.setCache(key, testData);
            const retrieved = client.getFromCache(key);

            expect(retrieved).toEqual(testData);
        });

        test('should return null for expired cache', () => {
            const testData = { test: 'data' };
            const key = 'test_key';

            // Set cache with old timestamp
            client.cache.set(key, {
                data: testData,
                timestamp: Date.now() - client.cacheTimeout - 1000
            });

            const retrieved = client.getFromCache(key);
            expect(retrieved).toBeNull();
        });

        test('should clear cache', () => {
            client.setCache('key1', 'data1');
            client.setCache('key2', 'data2');

            expect(client.cache.size).toBe(2);

            client.clearCache();
            expect(client.cache.size).toBe(0);
        });
    });

    describe('Helper Methods', () => {
        test('should extract common keywords', () => {
            const titles = [
                'Samsung Galaxy A54 Smartphone',
                'Samsung Galaxy A55 Phone',
                'Samsung Galaxy A53 Mobile'
            ];

            const keywords = client.extractCommonKeywords(titles);

            expect(keywords).toContain('samsung');
            expect(keywords).toContain('galaxy');
            expect(keywords.length).toBeLessThanOrEqual(10);
        });

        test('should create optimized titles', () => {
            const productData = { name: 'Galaxy A54', brand: 'Samsung' };
            const keywords = ['smartphone', 'android', 'camera'];

            const title1 = client.createOptimizedTitle(productData, keywords, 'feature-focused');
            const title2 = client.createOptimizedTitle(productData, keywords, 'brand-focused');

            expect(title1).toContain('Galaxy A54');
            expect(title1).toContain('smartphone');
            expect(title2).toContain('Samsung');
        });
    });
});

describe('APIErrorHandler', () => {
    let errorHandler;

    beforeEach(() => {
        errorHandler = new APIErrorHandler();
    });

    test('should handle recommendation errors with appropriate fallbacks', () => {
        const error = new Error('Test error');

        const titleResult = errorHandler.handleRecommendationError(error, 'title');
        expect(titleResult.success).toBe(false);
        expect(titleResult.contentType).toBe('title');
        expect(titleResult.suggestions).toEqual(['Optimized Product Title']);
        expect(titleResult.dataSource).toBe('fallback');

        const descriptionResult = errorHandler.handleRecommendationError(error, 'description');
        expect(descriptionResult.contentType).toBe('description');
        expect(descriptionResult.suggestions[0]).toContain('High-quality product');

        const pricingResult = errorHandler.handleRecommendationError(error, 'pricing');
        expect(pricingResult.contentType).toBe('pricing');
        expect(pricingResult.suggestions[0].price).toBe(0);
    });
});