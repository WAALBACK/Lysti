/**
 * Comprehensive Error Handler and Fallback System
 * 
 * This service provides robust error handling for different error types (network, parsing, UI)
 * and implements graceful degradation when APIs are unavailable.
 */

class ComprehensiveErrorHandler {
    constructor() {
        this.errorLog = [];
        this.errorCounts = new Map();
        this.fallbackStrategies = new Map();
        this.retryQueues = new Map();
        this.circuitBreakers = new Map();
        
        // Error handling configuration
        this.config = {
            maxErrorLogSize: 1000,
            maxRetryAttempts: 3,
            retryDelayBase: 1000, // 1 second
            retryDelayMax: 30000, // 30 seconds
            circuitBreakerThreshold: 5, // failures before opening circuit
            circuitBreakerTimeout: 60000, // 1 minute
            fallbackCacheTimeout: 5 * 60 * 1000, // 5 minutes
            userNotificationDelay: 2000 // 2 seconds
        };

        // Initialize error types and their handling strategies
        this.initializeErrorTypes();
        this.initializeFallbackStrategies();
        
        console.log('ComprehensiveErrorHandler initialized');
    }

    /**
     * Initialize error type definitions and classifications
     */
    initializeErrorTypes() {
        this.errorTypes = {
            NETWORK: {
                name: 'Network Error',
                severity: 'high',
                retryable: true,
                userVisible: true,
                fallbackAvailable: true
            },
            PARSING: {
                name: 'Data Parsing Error',
                severity: 'medium',
                retryable: false,
                userVisible: false,
                fallbackAvailable: true
            },
            UI: {
                name: 'UI Error',
                severity: 'low',
                retryable: true,
                userVisible: true,
                fallbackAvailable: true
            },
            API: {
                name: 'API Error',
                severity: 'high',
                retryable: true,
                userVisible: true,
                fallbackAvailable: true
            },
            AUTHENTICATION: {
                name: 'Authentication Error',
                severity: 'critical',
                retryable: false,
                userVisible: true,
                fallbackAvailable: false
            },
            RATE_LIMIT: {
                name: 'Rate Limit Error',
                severity: 'medium',
                retryable: true,
                userVisible: true,
                fallbackAvailable: true
            },
            TIMEOUT: {
                name: 'Timeout Error',
                severity: 'medium',
                retryable: true,
                userVisible: true,
                fallbackAvailable: true
            },
            VALIDATION: {
                name: 'Validation Error',
                severity: 'low',
                retryable: false,
                userVisible: true,
                fallbackAvailable: true
            }
        };
    }

    /**
     * Initialize fallback strategies for different scenarios
     */
    initializeFallbackStrategies() {
        // Network error fallbacks
        this.fallbackStrategies.set('NETWORK', {
            primary: 'cached_data',
            secondary: 'offline_mode',
            tertiary: 'basic_functionality'
        });

        // API error fallbacks
        this.fallbackStrategies.set('API', {
            primary: 'alternative_endpoint',
            secondary: 'cached_response',
            tertiary: 'mock_data'
        });

        // UI error fallbacks
        this.fallbackStrategies.set('UI', {
            primary: 'alternative_ui',
            secondary: 'simplified_ui',
            tertiary: 'text_only_mode'
        });

        // Parsing error fallbacks
        this.fallbackStrategies.set('PARSING', {
            primary: 'alternative_parser',
            secondary: 'simplified_parsing',
            tertiary: 'raw_data_display'
        });
    }

    /**
     * Main error handling entry point
     */
    async handleError(error, context = {}) {
        try {
            console.error('Handling error:', error, 'Context:', context);

            // Classify the error
            const errorInfo = this.classifyError(error, context);
            
            // Log the error
            this.logError(errorInfo, context);
            
            // Update error statistics
            this.updateErrorStatistics(errorInfo);
            
            // Check circuit breaker
            if (this.isCircuitBreakerOpen(context.service)) {
                return this.handleCircuitBreakerOpen(errorInfo, context);
            }
            
            // Determine if retry is appropriate
            if (this.shouldRetry(errorInfo, context)) {
                return await this.handleRetryableError(errorInfo, context);
            }
            
            // Apply fallback strategy
            const fallbackResult = await this.applyFallbackStrategy(errorInfo, context);
            
            // Show user-friendly error message if needed
            if (errorInfo.type.userVisible) {
                this.showUserFriendlyError(errorInfo, context);
            }
            
            return fallbackResult;

        } catch (handlingError) {
            console.error('Error in error handler:', handlingError);
            return this.getEmergencyFallback(context);
        }
    }

    /**
     * Classify error based on type and characteristics
     */
    classifyError(error, context) {
        let errorType = 'UNKNOWN';
        let errorCode = null;
        let errorMessage = error.message || 'Unknown error';

        // Network errors
        if (error.name === 'TypeError' && errorMessage.includes('fetch')) {
            errorType = 'NETWORK';
        } else if (error.name === 'AbortError') {
            errorType = 'TIMEOUT';
        } else if (errorMessage.includes('NetworkError') || errorMessage.includes('Failed to fetch')) {
            errorType = 'NETWORK';
        }
        
        // HTTP errors
        else if (error.status) {
            errorCode = error.status;
            if (error.status === 401 || error.status === 403) {
                errorType = 'AUTHENTICATION';
            } else if (error.status === 429) {
                errorType = 'RATE_LIMIT';
            } else if (error.status >= 500) {
                errorType = 'API';
            } else if (error.status >= 400) {
                errorType = 'VALIDATION';
            }
        }
        
        // Parsing errors
        else if (error.name === 'SyntaxError' || errorMessage.includes('JSON')) {
            errorType = 'PARSING';
        }
        
        // UI errors
        else if (errorMessage.includes('DOM') || errorMessage.includes('element') || context.component) {
            errorType = 'UI';
        }

        return {
            type: this.errorTypes[errorType] || this.errorTypes.UNKNOWN,
            originalError: error,
            code: errorCode,
            message: errorMessage,
            timestamp: new Date(),
            context: context
        };
    }

    /**
     * Log error with structured information
     */
    logError(errorInfo, context) {
        const logEntry = {
            id: this.generateErrorId(),
            timestamp: errorInfo.timestamp,
            type: errorInfo.type.name,
            severity: errorInfo.type.severity,
            message: errorInfo.message,
            code: errorInfo.code,
            context: {
                service: context.service,
                operation: context.operation,
                component: context.component,
                userId: context.userId,
                url: typeof window !== 'undefined' ? window.location.href : 'unknown'
            },
            stack: errorInfo.originalError.stack,
            userAgent: typeof navigator !== 'undefined' ? navigator.userAgent : 'unknown'
        };

        // Add to error log
        this.errorLog.push(logEntry);
        
        // Maintain log size limit
        if (this.errorLog.length > this.config.maxErrorLogSize) {
            this.errorLog.shift();
        }

        // Send to analytics if available
        this.sendErrorAnalytics(logEntry);
    }

    /**
     * Update error statistics for monitoring
     */
    updateErrorStatistics(errorInfo) {
        const key = `${errorInfo.type.name}_${errorInfo.context.service || 'unknown'}`;
        const current = this.errorCounts.get(key) || { count: 0, lastOccurrence: null };
        
        this.errorCounts.set(key, {
            count: current.count + 1,
            lastOccurrence: errorInfo.timestamp
        });

        // Update circuit breaker
        this.updateCircuitBreaker(errorInfo.context.service, errorInfo);
    }

    /**
     * Check if operation should be retried
     */
    shouldRetry(errorInfo, context) {
        // Don't retry if error type is not retryable
        if (!errorInfo.type.retryable) {
            return false;
        }

        // Check retry count
        const retryCount = context.retryCount || 0;
        if (retryCount >= this.config.maxRetryAttempts) {
            return false;
        }

        // Don't retry authentication errors
        if (errorInfo.type.name === 'Authentication Error') {
            return false;
        }

        // Don't retry validation errors
        if (errorInfo.type.name === 'Validation Error') {
            return false;
        }

        return true;
    }

    /**
     * Handle retryable errors with exponential backoff
     */
    async handleRetryableError(errorInfo, context) {
        const retryCount = (context.retryCount || 0) + 1;
        const delay = Math.min(
            this.config.retryDelayBase * Math.pow(2, retryCount - 1),
            this.config.retryDelayMax
        );

        console.log(`Retrying operation (attempt ${retryCount}) after ${delay}ms delay`);

        // Wait before retry
        await new Promise(resolve => setTimeout(resolve, delay));

        // Add retry information to context
        const retryContext = {
            ...context,
            retryCount: retryCount,
            isRetry: true
        };

        // If there's a retry function, call it
        if (context.retryFunction && typeof context.retryFunction === 'function') {
            try {
                return await context.retryFunction(retryContext);
            } catch (retryError) {
                // If retry fails, handle the new error
                return await this.handleError(retryError, retryContext);
            }
        }

        // No retry function available, apply fallback
        return await this.applyFallbackStrategy(errorInfo, retryContext);
    }

    /**
     * Apply appropriate fallback strategy
     */
    async applyFallbackStrategy(errorInfo, context) {
        const errorTypeName = errorInfo.type.name.replace(' Error', '').toUpperCase();
        const strategies = this.fallbackStrategies.get(errorTypeName);

        if (!strategies) {
            console.warn('No fallback strategy found for error type:', errorTypeName);
            return this.getBasicFallback(context);
        }

        // Try primary fallback
        try {
            const primaryResult = await this.executeFallbackStrategy(strategies.primary, errorInfo, context);
            if (primaryResult.success) {
                console.log('Primary fallback strategy succeeded:', strategies.primary);
                return primaryResult;
            }
        } catch (primaryError) {
            console.warn('Primary fallback failed:', primaryError);
        }

        // Try secondary fallback
        try {
            const secondaryResult = await this.executeFallbackStrategy(strategies.secondary, errorInfo, context);
            if (secondaryResult.success) {
                console.log('Secondary fallback strategy succeeded:', strategies.secondary);
                return secondaryResult;
            }
        } catch (secondaryError) {
            console.warn('Secondary fallback failed:', secondaryError);
        }

        // Try tertiary fallback
        try {
            const tertiaryResult = await this.executeFallbackStrategy(strategies.tertiary, errorInfo, context);
            console.log('Tertiary fallback strategy executed:', strategies.tertiary);
            return tertiaryResult;
        } catch (tertiaryError) {
            console.error('All fallback strategies failed:', tertiaryError);
            return this.getBasicFallback(context);
        }
    }

    /**
     * Execute specific fallback strategy
     */
    async executeFallbackStrategy(strategy, errorInfo, context) {
        switch (strategy) {
            case 'cached_data':
                return await this.getCachedDataFallback(context);
            
            case 'offline_mode':
                return await this.getOfflineModeFallback(context);
            
            case 'basic_functionality':
                return await this.getBasicFunctionalityFallback(context);
            
            case 'alternative_endpoint':
                return await this.getAlternativeEndpointFallback(context);
            
            case 'cached_response':
                return await this.getCachedResponseFallback(context);
            
            case 'mock_data':
                return await this.getMockDataFallback(context);
            
            case 'alternative_ui':
                return await this.getAlternativeUIFallback(context);
            
            case 'simplified_ui':
                return await this.getSimplifiedUIFallback(context);
            
            case 'text_only_mode':
                return await this.getTextOnlyModeFallback(context);
            
            case 'alternative_parser':
                return await this.getAlternativeParserFallback(context);
            
            case 'simplified_parsing':
                return await this.getSimplifiedParsingFallback(context);
            
            case 'raw_data_display':
                return await this.getRawDataDisplayFallback(context);
            
            default:
                throw new Error(`Unknown fallback strategy: ${strategy}`);
        }
    }

    /**
     * Fallback strategy implementations
     */
    async getCachedDataFallback(context) {
        // Try to get cached data from localStorage or memory
        const cacheKey = `fallback_${context.service}_${context.operation}`;
        
        if (typeof localStorage !== 'undefined') {
            const cached = localStorage.getItem(cacheKey);
            if (cached) {
                try {
                    const data = JSON.parse(cached);
                    if (Date.now() - data.timestamp < this.config.fallbackCacheTimeout) {
                        return {
                            success: true,
                            data: data.content,
                            source: 'cache',
                            message: 'Using cached data due to service unavailability'
                        };
                    }
                } catch (parseError) {
                    console.warn('Failed to parse cached data:', parseError);
                }
            }
        }

        throw new Error('No valid cached data available');
    }

    async getOfflineModeFallback(context) {
        return {
            success: true,
            data: this.getOfflineModeData(context),
            source: 'offline',
            message: 'Operating in offline mode with limited functionality'
        };
    }

    async getBasicFunctionalityFallback(context) {
        return {
            success: true,
            data: this.getBasicFunctionalityData(context),
            source: 'basic',
            message: 'Using basic functionality due to service limitations'
        };
    }

    async getAlternativeEndpointFallback(context) {
        // This would implement alternative API endpoints
        throw new Error('Alternative endpoint not implemented');
    }

    async getCachedResponseFallback(context) {
        // Similar to cached data but specifically for API responses
        return await this.getCachedDataFallback(context);
    }

    async getMockDataFallback(context) {
        return {
            success: true,
            data: this.generateMockData(context),
            source: 'mock',
            message: 'Using mock data for demonstration purposes'
        };
    }

    async getAlternativeUIFallback(context) {
        return {
            success: true,
            data: { uiMode: 'alternative' },
            source: 'alternative_ui',
            message: 'Using alternative UI due to rendering issues'
        };
    }

    async getSimplifiedUIFallback(context) {
        return {
            success: true,
            data: { uiMode: 'simplified' },
            source: 'simplified_ui',
            message: 'Using simplified UI for better compatibility'
        };
    }

    async getTextOnlyModeFallback(context) {
        return {
            success: true,
            data: { uiMode: 'text_only' },
            source: 'text_only',
            message: 'Using text-only mode for accessibility'
        };
    }

    async getAlternativeParserFallback(context) {
        // Implement alternative parsing logic
        throw new Error('Alternative parser not implemented');
    }

    async getSimplifiedParsingFallback(context) {
        return {
            success: true,
            data: this.getSimplifiedParsingResult(context),
            source: 'simplified_parser',
            message: 'Using simplified parsing due to data format issues'
        };
    }

    async getRawDataDisplayFallback(context) {
        return {
            success: true,
            data: { displayMode: 'raw' },
            source: 'raw_display',
            message: 'Displaying raw data due to parsing errors'
        };
    }

    /**
     * Show user-friendly error messages
     */
    showUserFriendlyError(errorInfo, context) {
        const message = this.getUserFriendlyMessage(errorInfo, context);
        
        // Delay showing the message to avoid overwhelming the user
        setTimeout(() => {
            this.displayErrorMessage(message, errorInfo.type.severity);
        }, this.config.userNotificationDelay);
    }

    getUserFriendlyMessage(errorInfo, context) {
        const messages = {
            'Network Error': 'Connection issue detected. Please check your internet connection and try again.',
            'API Error': 'Service temporarily unavailable. We\'re working to restore functionality.',
            'Rate Limit Error': 'Too many requests. Please wait a moment before trying again.',
            'Timeout Error': 'Request timed out. Please try again or check your connection.',
            'Authentication Error': 'Authentication required. Please sign in to continue.',
            'Validation Error': 'Please check your input and try again.',
            'UI Error': 'Display issue detected. Refreshing the page may help.',
            'Data Parsing Error': 'Data format issue detected. Using alternative display method.'
        };

        return messages[errorInfo.type.name] || 'An unexpected error occurred. Please try again.';
    }

    displayErrorMessage(message, severity) {
        // Create and show error notification
        if (typeof document !== 'undefined') {
            const notification = document.createElement('div');
            notification.className = `error-notification severity-${severity}`;
            notification.textContent = message;
            notification.style.cssText = `
                position: fixed;
                top: 20px;
                right: 20px;
                background: ${severity === 'critical' ? '#dc3545' : severity === 'high' ? '#fd7e14' : '#ffc107'};
                color: white;
                padding: 12px 16px;
                border-radius: 4px;
                z-index: 10000;
                max-width: 300px;
                box-shadow: 0 2px 8px rgba(0,0,0,0.2);
            `;

            document.body.appendChild(notification);

            // Auto-remove after 5 seconds
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.parentNode.removeChild(notification);
                }
            }, 5000);
        } else {
            console.error('User-friendly error:', message);
        }
    }

    /**
     * Circuit breaker implementation
     */
    updateCircuitBreaker(service, errorInfo) {
        if (!service) return;

        const breaker = this.circuitBreakers.get(service) || {
            failures: 0,
            lastFailure: null,
            state: 'closed' // closed, open, half-open
        };

        breaker.failures++;
        breaker.lastFailure = errorInfo.timestamp;

        if (breaker.failures >= this.config.circuitBreakerThreshold) {
            breaker.state = 'open';
            console.warn(`Circuit breaker opened for service: ${service}`);
        }

        this.circuitBreakers.set(service, breaker);
    }

    isCircuitBreakerOpen(service) {
        if (!service) return false;

        const breaker = this.circuitBreakers.get(service);
        if (!breaker || breaker.state === 'closed') return false;

        if (breaker.state === 'open') {
            // Check if timeout has passed
            if (Date.now() - breaker.lastFailure.getTime() > this.config.circuitBreakerTimeout) {
                breaker.state = 'half-open';
                this.circuitBreakers.set(service, breaker);
                return false;
            }
            return true;
        }

        return false;
    }

    handleCircuitBreakerOpen(errorInfo, context) {
        console.log('Circuit breaker is open, using cached fallback');
        return {
            success: false,
            error: 'Service temporarily unavailable',
            fallback: true,
            data: this.getBasicFallback(context).data
        };
    }

    /**
     * Utility methods for generating fallback data
     */
    getOfflineModeData(context) {
        switch (context.operation) {
            case 'title_suggestions':
                return ['Optimized Product Title', 'Enhanced Product Name', 'Improved Title'];
            case 'description_suggestions':
                return ['High-quality product with excellent features and competitive pricing.'];
            case 'pricing_suggestions':
                return [{ price: 0, reasoning: 'Offline mode - manual pricing required' }];
            default:
                return { message: 'Offline mode active' };
        }
    }

    getBasicFunctionalityData(context) {
        return {
            message: 'Basic functionality available',
            suggestions: ['Basic suggestion available'],
            confidence: 0
        };
    }

    generateMockData(context) {
        switch (context.operation) {
            case 'title_suggestions':
                return ['Demo Product Title', 'Sample Product Name', 'Example Title'];
            case 'description_suggestions':
                return ['This is a demo description for testing purposes.'];
            case 'pricing_suggestions':
                return [{ price: 100, reasoning: 'Demo pricing' }];
            default:
                return { demo: true, message: 'Mock data for testing' };
        }
    }

    getSimplifiedParsingResult(context) {
        return {
            simplified: true,
            message: 'Simplified parsing result',
            data: context.rawData || {}
        };
    }

    getBasicFallback(context) {
        return {
            success: false,
            error: 'Service unavailable',
            fallback: true,
            data: { message: 'Basic fallback active' }
        };
    }

    getEmergencyFallback(context) {
        return {
            success: false,
            error: 'Critical error in error handler',
            emergency: true,
            data: { message: 'Emergency fallback - please refresh the page' }
        };
    }

    /**
     * Utility methods
     */
    generateErrorId() {
        return `err_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    sendErrorAnalytics(logEntry) {
        // This would send error data to analytics service
        // For now, just log to console in development
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            console.log('Error analytics:', logEntry);
        }
    }

    /**
     * Public methods for monitoring and management
     */
    getErrorStatistics() {
        return {
            totalErrors: this.errorLog.length,
            errorsByType: Array.from(this.errorCounts.entries()).map(([key, value]) => ({
                type: key,
                count: value.count,
                lastOccurrence: value.lastOccurrence
            })),
            circuitBreakers: Array.from(this.circuitBreakers.entries()).map(([service, breaker]) => ({
                service,
                state: breaker.state,
                failures: breaker.failures,
                lastFailure: breaker.lastFailure
            }))
        };
    }

    clearErrorLog() {
        this.errorLog = [];
        this.errorCounts.clear();
        console.log('Error log cleared');
    }

    resetCircuitBreaker(service) {
        if (this.circuitBreakers.has(service)) {
            this.circuitBreakers.set(service, {
                failures: 0,
                lastFailure: null,
                state: 'closed'
            });
            console.log(`Circuit breaker reset for service: ${service}`);
        }
    }

    getRecentErrors(limit = 10) {
        return this.errorLog.slice(-limit);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ComprehensiveErrorHandler };
} else if (typeof window !== 'undefined') {
    window.ComprehensiveErrorHandler = ComprehensiveErrorHandler;
}