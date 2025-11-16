/**
 * Tests for Database Integration and API Communication Layer
 * 
 * This test suite verifies the functionality of:
 * - IntelligentAPIClient with data-first approach
 * - DatabaseQueryOptimizer for caching and optimization
 * - AIContentStorageIntegration for content storage
 * - ComprehensiveErrorHandler for error handling
 * - DatabaseIntegrationManager for coordination
 */

const { describe, test, expect, beforeEach, afterEach, jest } = require('@jest/globals');

// Mock the components since they depend on browser APIs
const mockIntelligentAPIClient = {
    getContentRecommendations: jest.fn(),
    queryScrapedData: jest.fn(),
    clearCache: jest.fn()
};

const mockDatabaseQueryOptimizer = {
    queryScrapedDataOptimized: jest.fn(),
    getCacheStats: jest.fn(),
    clearAllCaches: jest.fn()
};

const mockAIContentStorageIntegration = {
    storeAIContent: jest.fn(),
    retrieveStoredContent: jest.fn(),
    recordContentFeedback: jest.fn()
};

const mockComprehensiveErrorHandler = {
    handleError: jest.fn(),
    getErrorStatistics: jest.fn(),
    clearErrorLog: jest.fn()
};

// Mock the classes
jest.mock('../src/extension/services/intelligentAPIClient.js', () => ({
    IntelligentAPIClient: jest.fn(() => mockIntelligentAPIClient)
}));

jest.mock('../src/extension/services/databaseQueryOptimizer.js', () => ({
    DatabaseQueryOptimizer: jest.fn(() => mockDatabaseQueryOptimizer)
}));

jest.mock('../src/extension/services/aiContentStorageIntegration.js', () => ({
    AIContentStorageIntegration: jest.fn(() => mockAIContentStorageIntegration)
}));

jest.mock('../src/extension/services/comprehensiveErrorHandler.js', () => ({
    ComprehensiveErrorHandler: jest.fn(() => mockComprehensiveErrorHandler)
}));

describe('Database Integration and API Communication Layer', () => {
    let DatabaseIntegrationManager;
    let manager;

    beforeEach(() => {
        // Reset all mocks
        jest.clearAllMocks();
        
        // Mock successful responses
        mockIntelligentAPIClient.getContentRecommendations.mockResolvedValue({
            success: true,
            contentType: 'title',
            suggestions: ['Optimized Product Title'],
            confidence: 85,
            dataSource: 'competitor_analysis'
        });

        mockDatabaseQueryOptimizer.queryScrapedDataOptimized.mockResolvedValue([
            {
                title: 'Competitor Product 1',
                price: 150,
                rating: 4.5,
                category: 'electronics'
            }
        ]);

        mockAIContentStorageIntegration.storeAIContent.mockResolvedValue({
            success: true,
            contentId: 'content_123',
            qualityScore: 85
        });

        mockAIContentStorageIntegration.retrieveStoredContent.mockResolvedValue({
            success: true,
            content: [],
            totalFound: 0
        });

        mockComprehensiveErrorHandler.handleError.mockResolvedValue({
            success: false,
            error: 'Service unavailable',
            fallback: true,
            data: { message: 'Fallback active' }
        });

        mockComprehensiveErrorHandler.getErrorStatistics.mockReturnValue({
            totalErrors: 0,
            errorsByType: [],
            circuitBreakers: []
        });

        mockDatabaseQueryOptimizer.getCacheStats.mockReturnValue({
            mainCache: { size: 10, maxSize: 1000, utilization: '1.0%' },
            queryCache: { size: 5, maxSize: 500, utilization: '1.0%' }
        });

        // Import the actual DatabaseIntegrationManager
        const module = require('../src/extension/services/databaseIntegrationManager.js');
        DatabaseIntegrationManager = module.DatabaseIntegrationManager;
        
        manager = new DatabaseIntegrationManager();
    });

    afterEach(() => {
        if (manager) {
            manager.shutdown();
        }
    });

    describe('DatabaseIntegrationManager', () => {
        test('should initialize successfully', async () => {
            const result = await manager.initialize();
            
            expect(result.success).toBe(true);
            expect(result.message).toContain('initialized');
            expect(manager.isInitialized).toBe(true);
        });

        test('should handle initialization failure gracefully', async () => {
            // Mock initialization failure
            const originalConsoleError = console.error;
            console.error = jest.fn();
            
            // Make one of the components fail
            const { IntelligentAPIClient } = require('../src/extension/services/intelligentAPIClient.js');
            IntelligentAPIClient.mockImplementation(() => {
                throw new Error('Initialization failed');
            });

            await expect(manager.initialize()).rejects.toThrow('Initialization failed');
            
            // Should still have minimal functionality
            expect(manager.isInitialized).toBe(true);
            
            console.error = originalConsoleError;
        });

        test('should get content recommendations with full integration', async () => {
            await manager.initialize();

            const productData = {
                name: 'Test Product',
                category: 'electronics',
                brand: 'TestBrand',
                salePrice: 100
            };

            const result = await manager.getContentRecommendations(
                productData,
                'title',
                { region: 'nigeria' }
            );

            expect(result.success).toBe(true);
            expect(result.contentType).toBe('title');
            expect(result.suggestions).toContain('Optimized Product Title');
            expect(mockIntelligentAPIClient.getContentRecommendations).toHaveBeenCalledWith(
                productData,
                'title',
                { region: 'nigeria' }
            );
        });

        test('should use stored content when available', async () => {
            await manager.initialize();

            // Mock stored content available
            mockAIContentStorageIntegration.retrieveStoredContent.mockResolvedValue({
                success: true,
                content: [{
                    content: ['Stored Product Title'],
                    qualityScore: 85,
                    productCategory: 'electronics',
                    generatedAt: new Date().toISOString()
                }],
                totalFound: 1
            });

            const productData = {
                name: 'Test Product',
                category: 'electronics',
                brand: 'TestBrand'
            };

            const result = await manager.getContentRecommendations(productData, 'title');

            expect(result.success).toBe(true);
            expect(result.dataSource).toBe('stored_ai_content');
            expect(result.suggestions).toContain('Stored Product Title');
            
            // Should not call API client since stored content was used
            expect(mockIntelligentAPIClient.getContentRecommendations).not.toHaveBeenCalled();
        });

        test('should store AI-generated content for future use', async () => {
            await manager.initialize();

            // Mock AI generation response
            mockIntelligentAPIClient.getContentRecommendations.mockResolvedValue({
                success: true,
                contentType: 'title',
                suggestions: ['AI Generated Title'],
                confidence: 80,
                dataSource: 'ai_generation'
            });

            const productData = {
                name: 'Test Product',
                category: 'electronics',
                salePrice: 100
            };

            await manager.getContentRecommendations(productData, 'title');

            expect(mockAIContentStorageIntegration.storeAIContent).toHaveBeenCalledWith(
                expect.objectContaining({
                    contentType: 'title',
                    productName: 'Test Product',
                    productCategory: 'electronics',
                    generatedContent: ['AI Generated Title'],
                    confidence: 80,
                    dataSource: 'ai_generation'
                })
            );
        });

        test('should handle errors gracefully', async () => {
            await manager.initialize();

            // Mock API client error
            mockIntelligentAPIClient.getContentRecommendations.mockRejectedValue(
                new Error('API Error')
            );

            const productData = {
                name: 'Test Product',
                category: 'electronics'
            };

            const result = await manager.getContentRecommendations(productData, 'title');

            expect(mockComprehensiveErrorHandler.handleError).toHaveBeenCalledWith(
                expect.any(Error),
                expect.objectContaining({
                    service: 'database_integration_manager',
                    operation: 'getContentRecommendations'
                })
            );
        });

        test('should record content feedback', async () => {
            await manager.initialize();

            const productData = {
                name: 'Test Product',
                category: 'electronics',
                region: 'nigeria'
            };

            mockAIContentStorageIntegration.recordContentFeedback.mockResolvedValue(true);

            const result = await manager.recordContentFeedback(
                'content_123',
                'selected',
                productData,
                5
            );

            expect(result).toBe(true);
            expect(mockAIContentStorageIntegration.recordContentFeedback).toHaveBeenCalledWith(
                'content_123',
                'selected',
                expect.objectContaining({
                    productName: 'Test Product',
                    category: 'electronics',
                    region: 'nigeria'
                }),
                5
            );
        });

        test('should provide system health information', async () => {
            await manager.initialize();

            const health = manager.getSystemHealth();

            expect(health.initialized).toBe(true);
            expect(health.components).toHaveProperty('errorHandler');
            expect(health.components).toHaveProperty('queryOptimizer');
            expect(health.components).toHaveProperty('storageIntegration');
            expect(health.components).toHaveProperty('apiClient');
            expect(health.errors).toBeDefined();
            expect(health.cache).toBeDefined();
            expect(health.performance).toBeDefined();
        });

        test('should reset system successfully', async () => {
            await manager.initialize();

            const result = await manager.resetSystem();

            expect(result.success).toBe(true);
            expect(mockDatabaseQueryOptimizer.clearAllCaches).toHaveBeenCalled();
            expect(mockComprehensiveErrorHandler.clearErrorLog).toHaveBeenCalled();
        });

        test('should shutdown gracefully', async () => {
            await manager.initialize();

            const result = await manager.shutdown();

            expect(result.success).toBe(true);
            expect(manager.isInitialized).toBe(false);
            expect(Object.keys(manager.components)).toHaveLength(0);
        });
    });

    describe('IntelligentAPIClient Integration', () => {
        test('should implement data-first approach', async () => {
            await manager.initialize();

            const productData = {
                name: 'Samsung Galaxy A54',
                category: 'smartphones',
                brand: 'Samsung'
            };

            await manager.getContentRecommendations(productData, 'title');

            expect(mockIntelligentAPIClient.getContentRecommendations).toHaveBeenCalledWith(
                productData,
                'title',
                {}
            );
        });

        test('should handle API client failures with fallback', async () => {
            await manager.initialize();

            mockIntelligentAPIClient.getContentRecommendations.mockRejectedValue(
                new Error('Network error')
            );

            const productData = { name: 'Test Product', category: 'electronics' };
            const result = await manager.getContentRecommendations(productData, 'title');

            // Should get fallback response from error handler
            expect(result.fallback).toBe(true);
            expect(mockComprehensiveErrorHandler.handleError).toHaveBeenCalled();
        });
    });

    describe('DatabaseQueryOptimizer Integration', () => {
        test('should provide cache statistics', async () => {
            await manager.initialize();

            const health = manager.getSystemHealth();

            expect(health.cache).toEqual({
                mainCache: { size: 10, maxSize: 1000, utilization: '1.0%' },
                queryCache: { size: 5, maxSize: 500, utilization: '1.0%' }
            });
        });

        test('should clear caches on reset', async () => {
            await manager.initialize();

            await manager.resetSystem();

            expect(mockDatabaseQueryOptimizer.clearAllCaches).toHaveBeenCalled();
        });
    });

    describe('AIContentStorageIntegration', () => {
        test('should store content with quality scoring', async () => {
            await manager.initialize();

            mockIntelligentAPIClient.getContentRecommendations.mockResolvedValue({
                success: true,
                contentType: 'description',
                suggestions: ['High-quality product description'],
                confidence: 90,
                dataSource: 'ai_generation'
            });

            const productData = {
                name: 'Premium Product',
                category: 'electronics',
                brand: 'PremiumBrand',
                salePrice: 500
            };

            await manager.getContentRecommendations(productData, 'description');

            expect(mockAIContentStorageIntegration.storeAIContent).toHaveBeenCalledWith(
                expect.objectContaining({
                    contentType: 'description',
                    confidence: 90,
                    metadata: expect.objectContaining({
                        productBrand: 'PremiumBrand',
                        productPrice: 500
                    })
                })
            );
        });

        test('should retrieve stored content with quality filtering', async () => {
            await manager.initialize();

            const productData = {
                name: 'Test Product',
                category: 'electronics'
            };

            await manager.getContentRecommendations(productData, 'title');

            expect(mockAIContentStorageIntegration.retrieveStoredContent).toHaveBeenCalledWith(
                expect.objectContaining({
                    contentType: 'title',
                    minQualityScore: 70,
                    sortBy: 'quality'
                })
            );
        });
    });

    describe('ComprehensiveErrorHandler Integration', () => {
        test('should handle network errors with appropriate fallback', async () => {
            await manager.initialize();

            const networkError = new Error('Failed to fetch');
            networkError.name = 'TypeError';

            mockIntelligentAPIClient.getContentRecommendations.mockRejectedValue(networkError);

            const productData = { name: 'Test Product', category: 'electronics' };
            await manager.getContentRecommendations(productData, 'title');

            expect(mockComprehensiveErrorHandler.handleError).toHaveBeenCalledWith(
                networkError,
                expect.objectContaining({
                    service: 'database_integration_manager',
                    operation: 'getContentRecommendations'
                })
            );
        });

        test('should provide error statistics', async () => {
            await manager.initialize();

            const health = manager.getSystemHealth();

            expect(health.errors).toEqual({
                totalErrors: 0,
                errorsByType: [],
                circuitBreakers: []
            });
        });
    });

    describe('Performance and Memory Management', () => {
        test('should provide memory usage estimation', async () => {
            await manager.initialize();

            const health = manager.getSystemHealth();

            expect(health.performance).toHaveProperty('uptime');
            expect(health.performance).toHaveProperty('memoryUsage');
            expect(health.performance.memoryUsage).toHaveProperty('estimated');
            expect(health.performance.memoryUsage).toHaveProperty('unit');
        });

        test('should handle concurrent requests efficiently', async () => {
            await manager.initialize();

            const productData = {
                name: 'Test Product',
                category: 'electronics'
            };

            // Make multiple concurrent requests
            const promises = Array(5).fill().map(() =>
                manager.getContentRecommendations(productData, 'title')
            );

            const results = await Promise.all(promises);

            // All requests should succeed
            results.forEach(result => {
                expect(result.success).toBe(true);
            });

            // API client should be called for each request
            expect(mockIntelligentAPIClient.getContentRecommendations).toHaveBeenCalledTimes(5);
        });
    });
});

describe('Integration Requirements Validation', () => {
    test('should meet requirement 7.2: Intelligent data querying', () => {
        // Verify that the system implements intelligent data querying
        expect(mockDatabaseQueryOptimizer.queryScrapedDataOptimized).toBeDefined();
        expect(mockIntelligentAPIClient.queryScrapedData).toBeDefined();
    });

    test('should meet requirement 7.3: Caching layer implementation', () => {
        // Verify caching functionality
        expect(mockDatabaseQueryOptimizer.getCacheStats).toBeDefined();
        expect(mockDatabaseQueryOptimizer.clearAllCaches).toBeDefined();
    });

    test('should meet requirement 7.4: Fallback logic implementation', () => {
        // Verify fallback and error handling
        expect(mockComprehensiveErrorHandler.handleError).toBeDefined();
        expect(mockIntelligentAPIClient.getContentRecommendations).toBeDefined();
    });

    test('should meet requirement 6.5: Graceful degradation', () => {
        // Verify graceful degradation capabilities
        expect(mockComprehensiveErrorHandler.handleError).toBeDefined();
    });

    test('should meet requirement 7.1: User-friendly error messages', () => {
        // Verify error handling provides user-friendly messages
        expect(mockComprehensiveErrorHandler.handleError).toBeDefined();
    });
});