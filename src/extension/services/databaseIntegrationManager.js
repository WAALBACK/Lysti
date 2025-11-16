/**
 * Database Integration Manager
 * 
 * This service coordinates all database integration components:
 * - IntelligentAPIClient for data-first approach
 * - DatabaseQueryOptimizer for caching and optimization
 * - AIContentStorageIntegration for content storage
 * - ComprehensiveErrorHandler for error handling
 */

class DatabaseIntegrationManager {
    constructor() {
        this.isInitialized = false;
        this.components = {};
        this.config = {
            enableCaching: true,
            enableErrorHandling: true,
            enableAnalytics: true,
            maxConcurrentRequests: 5,
            requestTimeout: 30000
        };

        console.log('DatabaseIntegrationManager created');
    }

    /**
     * Initialize all integration components
     */
    async initialize() {
        try {
            console.log('Initializing Database Integration Manager...');

            // Initialize error handler first
            this.components.errorHandler = new ComprehensiveErrorHandler();

            // Initialize query optimizer
            this.components.queryOptimizer = new DatabaseQueryOptimizer();

            // Initialize storage integration
            this.components.storageIntegration = new AIContentStorageIntegration(
                this.components.queryOptimizer
            );

            // Initialize API client
            this.components.apiClient = new IntelligentAPIClient();

            // Set up error handling for all components
            this.setupErrorHandling();

            // Set up component interactions
            this.setupComponentInteractions();

            this.isInitialized = true;
            console.log('Database Integration Manager initialized successfully');

            return {
                success: true,
                message: 'All database integration components initialized'
            };

        } catch (error) {
            console.error('Failed to initialize Database Integration Manager:', error);
            
            // Initialize with minimal functionality
            await this.initializeMinimal();
            
            throw new Error(`Initialization failed: ${error.message}`);
        }
    }

    /**
     * Initialize with minimal functionality as fallback
     */
    async initializeMinimal() {
        console.log('Initializing minimal functionality...');
        
        this.components.errorHandler = new ComprehensiveErrorHandler();
        this.components.apiClient = new IntelligentAPIClient();
        
        this.isInitialized = true;
        console.log('Minimal functionality initialized');
    }

    /**
     * Set up error handling for all components
     */
    setupErrorHandling() {
        const errorHandler = this.components.errorHandler;

        // Wrap API client methods with error handling
        const originalApiMethods = ['getContentRecommendations', 'queryScrapedData'];
        originalApiMethods.forEach(methodName => {
            if (this.components.apiClient[methodName]) {
                const originalMethod = this.components.apiClient[methodName].bind(this.components.apiClient);
                this.components.apiClient[methodName] = async (...args) => {
                    try {
                        return await originalMethod(...args);
                    } catch (error) {
                        return await errorHandler.handleError(error, {
                            service: 'api_client',
                            operation: methodName,
                            retryFunction: () => originalMethod(...args)
                        });
                    }
                };
            }
        });

        // Wrap query optimizer methods
        if (this.components.queryOptimizer) {
            const originalQueryMethod = this.components.queryOptimizer.queryScrapedDataOptimized.bind(this.components.queryOptimizer);
            this.components.queryOptimizer.queryScrapedDataOptimized = async (...args) => {
                try {
                    return await originalQueryMethod(...args);
                } catch (error) {
                    return await errorHandler.handleError(error, {
                        service: 'query_optimizer',
                        operation: 'queryScrapedDataOptimized',
                        retryFunction: () => originalQueryMethod(...args)
                    });
                }
            };
        }

        // Wrap storage integration methods
        if (this.components.storageIntegration) {
            const originalStoreMethods = ['storeAIContent', 'retrieveStoredContent'];
            originalStoreMethods.forEach(methodName => {
                if (this.components.storageIntegration[methodName]) {
                    const originalMethod = this.components.storageIntegration[methodName].bind(this.components.storageIntegration);
                    this.components.storageIntegration[methodName] = async (...args) => {
                        try {
                            return await originalMethod(...args);
                        } catch (error) {
                            return await errorHandler.handleError(error, {
                                service: 'storage_integration',
                                operation: methodName,
                                retryFunction: () => originalMethod(...args)
                            });
                        }
                    };
                }
            });
        }
    }

    /**
     * Set up interactions between components
     */
    setupComponentInteractions() {
        // Connect API client with query optimizer
        if (this.components.apiClient && this.components.queryOptimizer) {
            this.components.apiClient.queryOptimizer = this.components.queryOptimizer;
        }

        // Connect storage integration with error handler
        if (this.components.storageIntegration && this.components.errorHandler) {
            this.components.storageIntegration.errorHandler = this.components.errorHandler;
        }
    }

    /**
     * Main method to get content recommendations with full integration
     */
    async getContentRecommendations(productData, contentType, options = {}) {
        if (!this.isInitialized) {
            await this.initialize();
        }

        try {
            console.log(`Getting ${contentType} recommendations with full database integration`);

            // Step 1: Try to get from stored AI content first
            const storedContent = await this.tryGetStoredContent(productData, contentType, options);
            if (storedContent && storedContent.success && storedContent.content.length > 0) {
                console.log('Found high-quality stored content');
                return this.formatStoredContentResponse(storedContent, contentType);
            }

            // Step 2: Use intelligent API client for data-first approach
            const recommendations = await this.components.apiClient.getContentRecommendations(
                productData, 
                contentType, 
                options
            );

            // Step 3: Store AI-generated content for future use if it was generated
            if (recommendations.success && recommendations.dataSource === 'ai_generation') {
                await this.storeGeneratedContent(recommendations, productData, contentType);
            }

            // Step 4: Record usage analytics
            await this.recordUsageAnalytics(productData, contentType, recommendations);

            return recommendations;

        } catch (error) {
            console.error('Error in integrated content recommendations:', error);
            
            // Use error handler for comprehensive fallback
            return await this.components.errorHandler.handleError(error, {
                service: 'database_integration_manager',
                operation: 'getContentRecommendations',
                contentType: contentType,
                productData: productData
            });
        }
    }

    /**
     * Try to get content from stored AI content
     */
    async tryGetStoredContent(productData, contentType, options) {
        if (!this.components.storageIntegration) {
            return null;
        }

        try {
            const queryParams = {
                contentType: contentType,
                productData: {
                    name: productData.name,
                    category: productData.category,
                    brand: productData.brand,
                    region: options.region || 'nigeria'
                },
                minQualityScore: 70, // Higher threshold for stored content
                limit: 5,
                sortBy: 'quality'
            };

            const result = await this.components.storageIntegration.retrieveStoredContent(queryParams);
            
            // Check if we have high-quality content
            if (result.success && result.content.length > 0) {
                const highQualityContent = result.content.filter(item => 
                    item.qualityScore >= 70 && 
                    this.isContentRelevant(item, productData)
                );

                if (highQualityContent.length > 0) {
                    return {
                        success: true,
                        content: highQualityContent
                    };
                }
            }

            return null;

        } catch (error) {
            console.warn('Error retrieving stored content:', error);
            return null;
        }
    }

    /**
     * Check if stored content is relevant to current product
     */
    isContentRelevant(storedContent, productData) {
        // Category match
        if (storedContent.productCategory !== productData.category) {
            return false;
        }

        // Brand similarity (if available)
        if (productData.brand && storedContent.productBrand) {
            if (storedContent.productBrand.toLowerCase() !== productData.brand.toLowerCase()) {
                // Allow different brands in same category if quality is very high
                return storedContent.qualityScore >= 85;
            }
        }

        // Content freshness (prefer content generated within last 30 days)
        if (storedContent.generatedAt) {
            const ageInDays = (Date.now() - new Date(storedContent.generatedAt).getTime()) / (1000 * 60 * 60 * 24);
            if (ageInDays > 30) {
                return storedContent.qualityScore >= 80; // Higher threshold for older content
            }
        }

        return true;
    }

    /**
     * Format stored content response
     */
    formatStoredContentResponse(storedContent, contentType) {
        const content = storedContent.content[0]; // Use the highest quality content
        
        return {
            success: true,
            contentType: contentType,
            suggestions: Array.isArray(content.content) ? content.content : [content.content],
            confidence: content.qualityScore || 70,
            dataSource: 'stored_ai_content',
            metadata: {
                originallyGenerated: content.generatedAt,
                qualityScore: content.qualityScore,
                basedOnCompetitorData: content.basedOnCompetitorData
            }
        };
    }

    /**
     * Store generated content for future use
     */
    async storeGeneratedContent(recommendations, productData, contentType) {
        if (!this.components.storageIntegration) {
            return;
        }

        try {
            const contentData = {
                contentType: contentType,
                productName: productData.name,
                productCategory: productData.category,
                generatedContent: recommendations.suggestions,
                confidence: recommendations.confidence,
                dataSource: recommendations.dataSource,
                competitorInsights: recommendations.competitorInsights || [],
                metadata: {
                    productBrand: productData.brand,
                    productPrice: productData.salePrice,
                    region: productData.region || 'nigeria',
                    generatedAt: new Date().toISOString()
                }
            };

            await this.components.storageIntegration.storeAIContent(contentData);
            console.log('Generated content stored for future reuse');

        } catch (error) {
            console.warn('Failed to store generated content:', error);
            // Don't throw error as this is not critical for the main flow
        }
    }

    /**
     * Record usage analytics
     */
    async recordUsageAnalytics(productData, contentType, recommendations) {
        try {
            const analyticsData = {
                timestamp: new Date().toISOString(),
                contentType: contentType,
                productCategory: productData.category,
                dataSource: recommendations.dataSource,
                confidence: recommendations.confidence,
                suggestionsCount: recommendations.suggestions ? recommendations.suggestions.length : 0,
                success: recommendations.success
            };

            // Store analytics locally for now
            if (typeof localStorage !== 'undefined') {
                const key = 'db_integration_analytics';
                const existing = JSON.parse(localStorage.getItem(key) || '[]');
                existing.push(analyticsData);
                
                // Keep only last 1000 entries
                if (existing.length > 1000) {
                    existing.splice(0, existing.length - 1000);
                }
                
                localStorage.setItem(key, JSON.stringify(existing));
            }

        } catch (error) {
            console.warn('Failed to record analytics:', error);
        }
    }

    /**
     * Record user feedback for content
     */
    async recordContentFeedback(contentId, action, productData, rating = null) {
        if (!this.components.storageIntegration) {
            return false;
        }

        try {
            const contextData = {
                productName: productData.name,
                category: productData.category,
                region: productData.region || 'nigeria'
            };

            return await this.components.storageIntegration.recordContentFeedback(
                contentId, 
                action, 
                contextData, 
                rating
            );

        } catch (error) {
            console.error('Failed to record content feedback:', error);
            return false;
        }
    }

    /**
     * Get system health and statistics
     */
    getSystemHealth() {
        const health = {
            initialized: this.isInitialized,
            components: {},
            errors: null,
            cache: null,
            performance: {}
        };

        // Component status
        Object.keys(this.components).forEach(componentName => {
            health.components[componentName] = {
                available: !!this.components[componentName],
                type: this.components[componentName]?.constructor?.name || 'unknown'
            };
        });

        // Error statistics
        if (this.components.errorHandler) {
            health.errors = this.components.errorHandler.getErrorStatistics();
        }

        // Cache statistics
        if (this.components.queryOptimizer) {
            health.cache = this.components.queryOptimizer.getCacheStats();
        }

        // Performance metrics (basic)
        health.performance = {
            uptime: Date.now() - (this.initializationTime || Date.now()),
            memoryUsage: this.getMemoryUsage()
        };

        return health;
    }

    /**
     * Get memory usage estimation
     */
    getMemoryUsage() {
        let estimatedUsage = 0;

        // Estimate cache sizes
        if (this.components.queryOptimizer) {
            const cacheStats = this.components.queryOptimizer.getCacheStats();
            estimatedUsage += (cacheStats.mainCache.size + cacheStats.queryCache.size) * 1024; // Rough estimate
        }

        // Estimate error log size
        if (this.components.errorHandler) {
            const errorStats = this.components.errorHandler.getErrorStatistics();
            estimatedUsage += errorStats.totalErrors * 512; // Rough estimate per error
        }

        return {
            estimated: estimatedUsage,
            unit: 'bytes'
        };
    }

    /**
     * Clear all caches and reset system
     */
    async resetSystem() {
        try {
            console.log('Resetting Database Integration Manager...');

            // Clear caches
            if (this.components.queryOptimizer) {
                this.components.queryOptimizer.clearAllCaches();
            }

            // Clear error logs
            if (this.components.errorHandler) {
                this.components.errorHandler.clearErrorLog();
            }

            // Clear API client cache
            if (this.components.apiClient && this.components.apiClient.clearCache) {
                this.components.apiClient.clearCache();
            }

            console.log('System reset completed');
            return { success: true, message: 'System reset completed' };

        } catch (error) {
            console.error('Error during system reset:', error);
            return { success: false, error: error.message };
        }
    }

    /**
     * Graceful shutdown
     */
    async shutdown() {
        try {
            console.log('Shutting down Database Integration Manager...');

            // Perform cleanup operations
            await this.resetSystem();

            // Clear component references
            this.components = {};
            this.isInitialized = false;

            console.log('Database Integration Manager shut down successfully');
            return { success: true, message: 'Shutdown completed' };

        } catch (error) {
            console.error('Error during shutdown:', error);
            return { success: false, error: error.message };
        }
    }
}

// Create singleton instance
let databaseIntegrationManager = null;

/**
 * Get singleton instance of DatabaseIntegrationManager
 */
function getDatabaseIntegrationManager() {
    if (!databaseIntegrationManager) {
        databaseIntegrationManager = new DatabaseIntegrationManager();
    }
    return databaseIntegrationManager;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { 
        DatabaseIntegrationManager, 
        getDatabaseIntegrationManager 
    };
} else if (typeof window !== 'undefined') {
    window.DatabaseIntegrationManager = DatabaseIntegrationManager;
    window.getDatabaseIntegrationManager = getDatabaseIntegrationManager;
}