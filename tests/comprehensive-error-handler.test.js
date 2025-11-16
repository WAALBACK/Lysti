/**
 * Tests for Comprehensive Error Handler
 * Tests error classification, fallback strategies, circuit breakers, and user notifications
 */

// Mock localStorage
const mockLocalStorage = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn()
};
global.localStorage = mockLocalStorage;

// Mock DOM for UI error display
global.document = {
    createElement: jest.fn(() => ({
        className: '',
        textContent: '',
        style: {},
        appendChild: jest.fn(),
        parentNode: { removeChild: jest.fn() }
    })),
    body: {
        appendChild: jest.fn()
    }
};

// Mock window for user agent and location
global.window = {
    location: { hostname: 'localhost' },
    navigator: { userAgent: 'Test User Agent' }
};

// Mock setTimeout and clearTimeout
jest.useFakeTimers();

const { ComprehensiveErrorHandler } = require('../src/extension/services/comprehensiveErrorHandler');

describe('ComprehensiveErrorHandler', () => {
    let errorHandler;

    beforeEach(() => {
        // Clear all mocks
        jest.clearAllMocks();

        // Create error handler instance
        errorHandler = new ComprehensiveErrorHandler();
    });

    afterEach(() => {
        errorHandler.clearErrorLog();
        jest.clearAllTimers();
    });

    describe('Constructor and Initialization', () => {
        test('should initialize with correct default configuration', () => {
            expect(errorHandler.errorLog).toEqual([]);
            expect(errorHandler.errorCounts).toBeInstanceOf(Map);
            expect(errorHandler.fallbackStrategies).toBeInstanceOf(Map);
            expect(errorHandler.circuitBreakers).toBeInstanceOf(Map);

            expect(errorHandler.config.maxErrorLogSize).toBe(1000);
            expect(errorHandler.config.maxRetryAttempts).toBe(3);
            expect(errorHandler.config.circuitBreakerThreshold).toBe(5);
        });

        test('should initialize error types correctly', () => {
            expect(errorHandler.errorTypes.NETWORK).toEqual({
                name: 'Network Error',
                severity: 'high',
                retryable: true,
                userVisible: true,
                fallbackAvailable: true
            });

            expect(errorHandler.errorTypes.AUTHENTICATION).toEqual({
                name: 'Authentication Error',
                severity: 'critical',
                retryable: false,
                userVisible: true,
                fallbackAvailable: false
            });
        });

        test('should initialize fallback strategies', () => {
            expect(errorHandler.fallbackStrategies.get('NETWORK')).toEqual({
                primary: 'cached_data',
                secondary: 'offline_mode',
                tertiary: 'basic_functionality'
            });

            expect(errorHandler.fallbackStrategies.get('UI')).toEqual({
                primary: 'alternative_ui',
                secondary: 'simplified_ui',
                tertiary: 'text_only_mode'
            });
        });
    });

    describe('Error Classification', () => {
        test('should classify network errors', () => {
            const networkError = new Error('Failed to fetch');
            networkError.name = 'TypeError';

            const result = errorHandler.classifyError(networkError, {});
            expect(result.type.name).toBe('Network Error');
            expect(result.type.retryable).toBe(true);
        });

        test('should classify HTTP errors', () => {
            const authError = new Error('Unauthorized');
            authError.status = 401;

            const rateLimitError = new Error('Too many requests');
            rateLimitError.status = 429;

            const serverError = new Error('Internal server error');
            serverError.status = 500;

            expect(errorHandler.classifyError(authError, {}).type.name).toBe('Authentication Error');
            expect(errorHandler.classifyError(rateLimitError, {}).type.name).toBe('Rate Limit Error');
            expect(errorHandler.classifyError(serverError, {}).type.name).toBe('API Error');
        });

        test('should classify timeout errors', () => {
            const timeoutError = new Error('Request timeout');
            timeoutError.name = 'AbortError';

            const result = errorHandler.classifyError(timeoutError, {});
            expect(result.type.name).toBe('Timeout Error');
        });

        test('should classify parsing errors', () => {
            const parseError = new Error('Unexpected token');
            parseError.name = 'SyntaxError';

            const result = errorHandler.classifyError(parseError, {});
            expect(result.type.name).toBe('Data Parsing Error');
        });

        test('should classify UI errors', () => {
            const uiError = new Error('Element not found');

            const result = errorHandler.classifyError(uiError, { component: 'dropdown' });
            expect(result.type.name).toBe('UI Error');
        });

        test('should handle unknown errors', () => {
            const unknownError = new Error('Something went wrong');

            const result = errorHandler.classifyError(unknownError, {});
            expect(result.type).toBeDefined();
            expect(result.message).toBe('Something went wrong');
        });
    });

    describe('Error Handling and Logging', () => {
        test('should handle errors with retry logic', async () => {
            const networkError = new Error('Network failed');
            networkError.name = 'TypeError';

            const mockRetryFunction = jest.fn().mockResolvedValue({ success: true });
            const context = {
                service: 'api',
                operation: 'fetch_data',
                retryFunction: mockRetryFunction
            };

            const result = await errorHandler.handleError(networkError, context);

            expect(mockRetryFunction).toHaveBeenCalled();
            expect(result.success).toBe(true);
        });

        test('should apply fallback strategies for non-retryable errors', async () => {
            const authError = new Error('Unauthorized');
            authError.status = 401;

            const context = { service: 'api', operation: 'fetch_data' };

            const result = await errorHandler.handleError(authError, context);

            expect(result.success).toBe(false);
            expect(result.fallback).toBe(true);
            expect(result.data.message).toBe('Basic fallback active');
        });

        test('should log errors with structured information', async () => {
            const testError = new Error('Test error');
            const context = {
                service: 'test_service',
                operation: 'test_operation',
                component: 'test_component',
                userId: 'test_user'
            };

            await errorHandler.handleError(testError, context);

            expect(errorHandler.errorLog.length).toBe(1);
            const logEntry = errorHandler.errorLog[0];
            expect(logEntry.type).toBe('Network Error'); // Default classification
            expect(logEntry.context.service).toBe('test_service');
            expect(logEntry.context.operation).toBe('test_operation');
            expect(logEntry.context.userId).toBe('test_user');
        });

        test('should maintain error log size limit', async () => {
            // Temporarily reduce log size for testing
            errorHandler.config.maxErrorLogSize = 2;

            // Add multiple errors
            for (let i = 0; i = 5; i++) {
                await errorHandler.handleError(new Error(`Error ${i}`), {});
            }

            expect(errorHandler.errorLog.length).toBe(2);
        });

        test('should update error statistics', async () => {
            const error = new Error('Test error');
            const context = { service: 'test_service' };

            await errorHandler.handleError(error, context);

            const stats = errorHandler.getErrorStatistics();
            expect(stats.totalErrors).toBe(1);
            expect(stats.errorsByType.length).toBe(1);
            expect(stats.errorsByType[0].type).toContain('Network Error');
        });
    });

    describe('Retry Mechanisms', () => {
        test('should retry retryable errors', async () => {
            const networkError = new Error('Network failed');
            networkError.name = 'TypeError';

            let retryCount = 0;
            const mockRetryFunction = jest.fn()
                .mockImplementation((context) => {
                    retryCount = context.retryCount;
                    if (context.retryCount < 2) {
                        throw networkError;
                    }
                    return { success: true };
                });

            const context = {
                service: 'api',
                retryFunction: mockRetryFunction
            };

            const result = await errorHandler.handleError(networkError, context);

            expect(mockRetryFunction).toHaveBeenCalledTimes(3); // Initial + 2 retries
            expect(retryCount).toBe(2);
            expect(result.success).toBe(true);
        });

        test('should not retry non-retryable errors', async () => {
            const authError = new Error('Unauthorized');
            authError.status = 401;

            const mockRetryFunction = jest.fn();
            const context = {
                service: 'api',
                retryFunction: mockRetryFunction
            };

            await errorHandler.handleError(authError, context);

            expect(mockRetryFunction).not.toHaveBeenCalled();
        });

        test('should respect maximum retry attempts', async () => {
            const networkError = new Error('Network failed');
            networkError.name = 'TypeError';

            const mockRetryFunction = jest.fn().mockRejectedValue(networkError);
            const context = {
                service: 'api',
                retryFunction: mockRetryFunction,
                retryCount: 3 // Already at max
            };

            await errorHandler.handleError(networkError, context);

            expect(mockRetryFunction).not.toHaveBeenCalled();
        });

        test('should implement exponential backoff', async () => {
            const networkError = new Error('Network failed');
            networkError.name = 'TypeError';

            const delays = [];
            const mockRetryFunction = jest.fn()
                .mockImplementation(() => {
                    const delay = Math.min(1000 * Math.pow(2, delays.length), 30000);
                    delays.push(delay);
                    throw networkError;
                });

            const context = {
                service: 'api',
                retryFunction: mockRetryFunction
            };

            await errorHandler.handleError(networkError, context);

            expect(delays).toEqual([1000, 2000, 4000]); // Exponential backoff
        });
    });

    describe('Fallback Strategies', () => {
        test('should execute cached data fallback', async () => {
            const cachedData = {
                content: 'cached content',
                timestamp: Date.now()
            };

            mockLocalStorage.getItem.mockReturnValue(JSON.stringify(cachedData));

            const context = { service: 'api', operation: 'fetch_data' };
            const result = await errorHandler.executeFallbackStrategy('cached_data', {}, context);

            expect(result.success).toBe(true);
            expect(result.data).toBe('cached content');
            expect(result.source).toBe('cache');
        });

        test('should execute offline mode fallback', async () => {
            const context = { operation: 'title_suggestions' };
            const result = await errorHandler.executeFallbackStrategy('offline_mode', {}, context);

            expect(result.success).toBe(true);
            expect(result.source).toBe('offline');
            expect(result.data).toEqual(['Optimized Product Title', 'Enhanced Product Name', 'Improved Title']);
        });

        test('should execute mock data fallback', async () => {
            const context = { operation: 'pricing_suggestions' };
            const result = await errorHandler.executeFallbackStrategy('mock_data', {}, context);

            expect(result.success).toBe(true);
            expect(result.source).toBe('mock');
            expect(result.data).toEqual([{ price: 100, reasoning: 'Demo pricing' }]);
        });

        test('should try fallback strategies in order', async () => {
            // Mock primary strategy to fail
            const originalGetCachedDataFallback = errorHandler.getCachedDataFallback;
            errorHandler.getCachedDataFallback = jest.fn().mockRejectedValue(new Error('Cache miss'));

            // Mock secondary strategy to succeed
            const originalGetOfflineModeFallback = errorHandler.getOfflineModeFallback;
            errorHandler.getOfflineModeFallback = jest.fn().mockResolvedValue({
                success: true,
                data: 'offline data',
                source: 'offline'
            });

            const result = await errorHandler.applyFallbackStrategy(
                { type: { name: 'Network Error' } },
                { service: 'api' }
            );

            expect(result.success).toBe(true);
            expect(result.source).toBe('offline');

            // Restore original methods
            errorHandler.getCachedDataFallback = originalGetCachedDataFallback;
            errorHandler.getOfflineModeFallback = originalGetOfflineModeFallback;
        });

        test('should handle unknown fallback strategies', async () => {
            await expect(errorHandler.executeFallbackStrategy('unknown_strategy', {}, {}))
                .rejects.toThrow('Unknown fallback strategy: unknown_strategy');
        });
    });

    describe('Circuit Breaker', () => {
        test('should open circuit breaker after threshold failures', async () => {
            const context = { service: 'test_service' };

            // Trigger failures up to threshold
            for (let i = 0; i < 5; i++) {
                await errorHandler.handleError(new Error('Test error'), context);
            }

            expect(errorHandler.isCircuitBreakerOpen('test_service')).toBe(true);
        });

        test('should handle requests when circuit breaker is open', async () => {
            const context = { service: 'test_service' };

            // Open circuit breaker
            for (let i = 0; i < 5; i++) {
                await errorHandler.handleError(new Error('Test error'), context);
            }

            const result = await errorHandler.handleError(new Error('Another error'), context);

            expect(result.success).toBe(false);
            expect(result.fallback).toBe(true);
        });

        test('should transition to half-open after timeout', async () => {
            const context = { service: 'test_service' };

            // Open circuit breaker
            for (let i = 0; i < 5; i++) {
                await errorHandler.handleError(new Error('Test error'), context);
            }

            // Fast-forward past timeout
            jest.advanceTimersByTime(errorHandler.config.circuitBreakerTimeout + 1000);

            expect(errorHandler.isCircuitBreakerOpen('test_service')).toBe(false);
        });

        test('should reset circuit breaker', () => {
            const context = { service: 'test_service' };

            // Open circuit breaker
            for (let i = 0; i < 5; i++) {
                errorHandler.updateCircuitBreaker('test_service', {
                    timestamp: new Date(),
                    type: { name: 'Network Error' }
                });
            }

            errorHandler.resetCircuitBreaker('test_service');

            expect(errorHandler.isCircuitBreakerOpen('test_service')).toBe(false);
            const breaker = errorHandler.circuitBreakers.get('test_service');
            expect(breaker.failures).toBe(0);
            expect(breaker.state).toBe('closed');
        });
    });

    describe('User-Friendly Error Display', () => {
        test('should display user-friendly error messages', async () => {
            const networkError = new Error('Network failed');
            networkError.name = 'TypeError';

            const context = { service: 'api' };

            await errorHandler.handleError(networkError, context);

            // Fast-forward past notification delay
            jest.advanceTimersByTime(errorHandler.config.userNotificationDelay + 100);

            expect(document.createElement).toHaveBeenCalledWith('div');
            expect(document.body.appendChild).toHaveBeenCalled();
        });

        test('should get appropriate user-friendly messages', () => {
            const networkError = errorHandler.classifyError(new Error('Network failed'), {});
            const authError = errorHandler.classifyError({ status: 401 }, {});

            expect(errorHandler.getUserFriendlyMessage(networkError, {}))
                .toContain('Connection issue detected');
            expect(errorHandler.getUserFriendlyMessage(authError, {}))
                .toContain('Authentication required');
        });

        test('should create error notification with correct styling', () => {
            const mockNotification = {
                className: '',
                textContent: '',
                style: {},
                appendChild: jest.fn(),
                parentNode: { removeChild: jest.fn() }
            };

            document.createElement.mockReturnValue(mockNotification);

            errorHandler.displayErrorMessage('Test message', 'high');

            expect(mockNotification.className).toBe('error-notification severity-high');
            expect(mockNotification.textContent).toBe('Test message');
            expect(mockNotification.style.background).toBe('#fd7e14'); // High severity color
        });

        test('should auto-remove error notifications', () => {
            const mockNotification = {
                className: '',
                textContent: '',
                style: {},
                appendChild: jest.fn(),
                parentNode: { removeChild: jest.fn() }
            };

            document.createElement.mockReturnValue(mockNotification);

            errorHandler.displayErrorMessage('Test message', 'low');

            // Fast-forward past auto-remove timeout
            jest.advanceTimersByTime(5000);

            expect(mockNotification.parentNode.removeChild).toHaveBeenCalledWith(mockNotification);
        });
    });

    describe('Statistics and Monitoring', () => {
        test('should provide error statistics', async () => {
            // Add some errors
            await errorHandler.handleError(new Error('Network 1'), { service: 'api1' });
            await errorHandler.handleError(new Error('Network 2'), { service: 'api1' });
            await errorHandler.handleError(new Error('Auth error'), { service: 'api2' });

            const stats = errorHandler.getErrorStatistics();

            expect(stats.totalErrors).toBe(3);
            expect(stats.errorsByType.length).toBe(2); // Two different error types
            expect(stats.circuitBreakers.length).toBe(2); // Two services
        });

        test('should get recent errors', async () => {
            for (let i = 0; i < 5; i++) {
                await errorHandler.handleError(new Error(`Error ${i}`), {});
            }

            const recent = errorHandler.getRecentErrors(3);
            expect(recent.length).toBe(3);
            expect(recent[2].message).toBe('Error 4'); // Most recent
        });

        test('should clear error log', async () => {
            await errorHandler.handleError(new Error('Test'), {});
            expect(errorHandler.errorLog.length).toBe(1);

            errorHandler.clearErrorLog();
            expect(errorHandler.errorLog.length).toBe(0);
            expect(errorHandler.errorCounts.size).toBe(0);
        });
    });

    describe('Utility Methods', () => {
        test('should generate unique error IDs', () => {
            const id1 = errorHandler.generateErrorId();
            const id2 = errorHandler.generateErrorId();

            expect(id1).toMatch(/^err_\d+_[a-z0-9]+$/);
            expect(id2).toMatch(/^err_\d+_[a-z0-9]+$/);
            expect(id1).not.toBe(id2);
        });

        test('should send error analytics in development', () => {
            const consoleSpy = jest.spyOn(console, 'log').mockImplementation();

            const logEntry = { id: 'test', type: 'Network Error' };
            errorHandler.sendErrorAnalytics(logEntry);

            expect(consoleSpy).toHaveBeenCalledWith('Error analytics:', logEntry);

            consoleSpy.mockRestore();
        });

        test('should generate appropriate fallback data', () => {
            expect(errorHandler.getOfflineModeData({ operation: 'title_suggestions' }))
                .toEqual(['Optimized Product Title', 'Enhanced Product Name', 'Improved Title']);

            expect(errorHandler.getBasicFunctionalityData({}))
                .toEqual({
                    message: 'Basic functionality available',
                    suggestions: ['Basic suggestion available'],
                    confidence: 0
                });

            expect(errorHandler.generateMockData({ operation: 'description_suggestions' }))
                .toEqual(['This is a demo description for testing purposes.']);
        });
    });

    describe('Emergency Fallback', () => {
        test('should handle errors in error handler gracefully', async () => {
            // Mock handleError to throw an error during processing
            const originalClassifyError = errorHandler.classifyError;
            errorHandler.classifyError = jest.fn().mockImplementation(() => {
                throw new Error('Classification failed');
            });

            const result = await errorHandler.handleError(new Error('Original error'), {});

            expect(result.success).toBe(false);
            expect(result.emergency).toBe(true);

            // Restore original method
            errorHandler.classifyError = originalClassifyError;
        });
    });
});