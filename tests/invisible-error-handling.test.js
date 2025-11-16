/**
 * Tests for Invisible Error Handling System
 * Validates error handling maintains complete invisibility during various failure scenarios
 */

const { InvisibleErrorHandler, SilentLogger, ProfileSwitcher, CacheManager } = require('../src/extension/services/invisibleErrorHandler');

describe('Invisible Error Handling System', () => {
  let errorHandler;
  let mockContext;

  beforeEach(() => {
    errorHandler = new InvisibleErrorHandler();
    mockContext = {
      url: 'https://jumia.com.ng/test',
      retryCount: 0,
      currentDelay: 5000,
      originalSelector: '.product-price'
    };

    // Mock localStorage with proper jest mocks
    global.localStorage = {
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn()
    };

    // Mock document with proper jest mocks
    global.document = {
      querySelector: jest.fn(),
      querySelectorAll: jest.fn(() => [])
    };

    // Mock btoa for base64 encoding
    global.btoa = jest.fn(str => Buffer.from(str).toString('base64'));
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Error Classification', () => {
    test('should correctly classify rate limiting errors', () => {
      const rateLimitError = new Error('Rate limit exceeded');
      rateLimitError.status = 429;
      
      const errorType = errorHandler.classifyError(rateLimitError);
      expect(errorType).toBe('rate_limited');
    });

    test('should correctly classify blocking errors', () => {
      const blockError = new Error('Access denied');
      blockError.status = 403;
      
      const errorType = errorHandler.classifyError(blockError);
      expect(errorType).toBe('blocked');
    });

    test('should correctly classify network timeout errors', () => {
      const timeoutError = new Error('Network timeout');
      timeoutError.code = 'TIMEOUT';
      
      const errorType = errorHandler.classifyError(timeoutError);
      expect(errorType).toBe('network_timeout');
    });

    test('should correctly classify session expiration errors', () => {
      const sessionError = new Error('Session expired');
      sessionError.status = 401;
      
      const errorType = errorHandler.classifyError(sessionError);
      expect(errorType).toBe('session_expired');
    });

    test('should correctly classify content change errors', () => {
      const contentError = new Error('Element not found');
      
      const errorType = errorHandler.classifyError(contentError);
      expect(errorType).toBe('content_changed');
    });
  });

  describe('Invisible Error Handling', () => {
    test('should handle rate limiting with profile switching', async () => {
      const rateLimitError = new Error('Too many requests');
      rateLimitError.status = 429;

      const result = await errorHandler.handleInvisibleError(rateLimitError, mockContext);
      
      expect(result).toBeDefined();
      expect(result.silentFailure).not.toBe(true); // Should attempt recovery
    });

    test('should handle blocking with emergency measures', async () => {
      const blockError = new Error('Access denied');
      blockError.status = 403;

      const result = await errorHandler.handleInvisibleError(blockError, mockContext);
      
      expect(result).toBeDefined();
      // Should trigger emergency measures
    });

    test('should handle network timeouts with retry strategy', async () => {
      const timeoutError = new Error('Network timeout');
      timeoutError.code = 'TIMEOUT';

      const result = await errorHandler.handleInvisibleError(timeoutError, mockContext);
      
      expect(result).toBeDefined();
    }, 10000); // Increase timeout to 10 seconds

    test('should handle session expiration with silent reauth', async () => {
      const sessionError = new Error('Unauthorized');
      sessionError.status = 401;

      const result = await errorHandler.handleInvisibleError(sessionError, mockContext);
      
      expect(result).toBeDefined();
    });

    test('should handle content changes with selector adaptation', async () => {
      const contentError = new Error('Element not found');
      
      // Mock DOM elements for adaptation
      global.document.querySelectorAll = jest.fn().mockReturnValue([
        {
          textContent: 'Similar content',
          attributes: [{ name: 'class' }],
          tagName: 'DIV',
          className: 'similar-class',
          parentNode: {
            children: [{ tagName: 'DIV' }]
          }
        }
      ]);

      const result = await errorHandler.handleInvisibleError(contentError, mockContext);
      
      expect(result).toBeDefined();
    });
  });

  describe('Recovery Strategies', () => {
    test('should execute profile switching strategy', async () => {
      const profile = { delayMultiplier: 2, maxRetries: 3 };
      
      const result = await errorHandler.executeStrategy('switch_profile', profile, null, mockContext);
      
      expect(result.success).toBe(true);
      expect(result.strategy).toBe('switch_profile');
    });

    test('should execute delay increase strategy', async () => {
      const profile = { delayMultiplier: 2 };
      
      const result = await errorHandler.executeStrategy('increase_delay', profile, null, mockContext);
      
      expect(result.success).toBe(true);
      expect(result.strategy).toBe('increase_delay');
      expect(result.newDelay).toBe(mockContext.currentDelay * profile.delayMultiplier);
    }, 10000); // Increase timeout

    test('should execute cached data strategy', async () => {
      // Mock cached data
      global.localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify({
        data: 'cached content',
        timestamp: Date.now() - 1000 // 1 second ago
      }));

      const result = await errorHandler.executeStrategy('use_cached_data', {}, null, mockContext);
      
      expect(result.success).toBe(true);
      expect(result.strategy).toBe('use_cached_data');
      expect(result.fromCache).toBe(true);
    });

    test('should execute pause operations strategy', async () => {
      const profile = {};
      global.localStorage.setItem = jest.fn();
      
      const result = await errorHandler.executeStrategy('pause_operations', profile, null, mockContext);
      
      expect(result.success).toBe(true);
      expect(result.strategy).toBe('pause_operations');
      expect(global.localStorage.setItem).toHaveBeenCalledWith(
        'invisible_pause',
        expect.stringContaining('standard')
      );
    });

    test('should execute retry with backoff strategy', async () => {
      const profile = { maxRetries: 5 };
      
      const result = await errorHandler.executeStrategy('retry_with_backoff', profile, null, mockContext);
      
      expect(result.success).toBe(true);
      expect(result.strategy).toBe('retry_with_backoff');
      expect(result.retryCount).toBe(1);
    }, 10000); // Increase timeout

    test('should fail retry strategy when max retries exceeded', async () => {
      const profile = { maxRetries: 2 };
      const contextWithRetries = { ...mockContext, retryCount: 3 };
      
      const result = await errorHandler.executeStrategy('retry_with_backoff', profile, null, contextWithRetries);
      
      expect(result.success).toBe(false);
      expect(result.reason).toBe('Max retries exceeded');
    });
  });

  describe('Selector Adaptation', () => {
    test('should generate fallback selectors', () => {
      const originalSelector = '.product-price#main';
      
      const fallbacks = errorHandler.getFallbackSelectors(originalSelector);
      
      expect(fallbacks).toContain('.product-price');
      expect(fallbacks).toContain('[data-testid]');
      expect(fallbacks).toContain('[data-qa]');
      expect(fallbacks).toContain('[role]');
    });

    test('should adapt to content changes', async () => {
      const mockElement = {
        textContent: 'Product Price: $99.99',
        attributes: [{ name: 'class' }],
        tagName: 'SPAN',
        className: 'price-display',
        parentNode: {
          children: [{ tagName: 'SPAN' }]
        }
      };

      global.document.querySelectorAll = jest.fn().mockReturnValue([mockElement]);

      const contextWithExpected = {
        ...mockContext,
        expectedElement: {
          textContent: 'Product Price: $89.99',
          attributes: ['class']
        }
      };

      const adaptedSelectors = await errorHandler.adaptToContentChanges(contextWithExpected);
      
      expect(adaptedSelectors).toHaveLength(1);
      expect(adaptedSelectors[0]).toBe('.price-display');
    });

    test('should calculate text similarity correctly', () => {
      const text1 = 'Product Price: $99.99';
      const text2 = 'Product Price: $89.99';
      
      const similarity = errorHandler.calculateTextSimilarity(text1, text2);
      
      expect(similarity).toBeGreaterThan(0.5);
    });

    test('should generate selector for element', () => {
      const elementWithId = {
        id: 'product-price',
        tagName: 'DIV'
      };

      const selector = errorHandler.generateSelectorForElement(elementWithId);
      expect(selector).toBe('#product-price');

      const elementWithClass = {
        className: 'price display',
        tagName: 'SPAN'
      };

      const classSelector = errorHandler.generateSelectorForElement(elementWithClass);
      expect(classSelector).toBe('.price.display');
    });
  });

  describe('Backoff Calculation', () => {
    test('should calculate exponential backoff correctly', () => {
      const strategy = {
        baseDelay: 1000,
        backoffMultiplier: 2,
        maxDelay: 10000,
        jitterFactor: 0.1
      };

      const delay0 = errorHandler.calculateBackoffDelay(0, strategy);
      const delay1 = errorHandler.calculateBackoffDelay(1, strategy);
      const delay2 = errorHandler.calculateBackoffDelay(2, strategy);

      expect(delay0).toBeGreaterThanOrEqual(900); // 1000 - 10% jitter
      expect(delay0).toBeLessThanOrEqual(1100); // 1000 + 10% jitter
      
      expect(delay1).toBeGreaterThan(delay0);
      expect(delay2).toBeGreaterThan(delay1);
      
      // Should not exceed max delay
      const delayHigh = errorHandler.calculateBackoffDelay(10, strategy);
      expect(delayHigh).toBeLessThanOrEqual(strategy.maxDelay);
    });
  });

  describe('Cache Validation', () => {
    test('should validate fresh cached data', () => {
      const freshData = {
        timestamp: Date.now() - 1000 // 1 second ago
      };

      const isValid = errorHandler.isCacheValid(freshData);
      expect(isValid).toBe(true);
    });

    test('should invalidate old cached data', () => {
      const oldData = {
        timestamp: Date.now() - 7200000 // 2 hours ago
      };

      const isValid = errorHandler.isCacheValid(oldData);
      expect(isValid).toBe(false);
    });
  });

  describe('Operations Pause Management', () => {
    test('should set invisible pause correctly', () => {
      const duration = 300000; // 5 minutes
      global.localStorage.setItem = jest.fn();
      
      errorHandler.setInvisiblePause(duration);
      
      expect(global.localStorage.setItem).toHaveBeenCalledWith(
        'invisible_pause',
        expect.stringContaining('"type":"standard"')
      );
    });

    test('should set emergency pause correctly', () => {
      const duration = 900000; // 15 minutes
      global.localStorage.setItem = jest.fn();
      
      errorHandler.setEmergencyPause(duration);
      
      expect(global.localStorage.setItem).toHaveBeenCalledWith(
        'invisible_pause',
        expect.stringContaining('"type":"emergency"')
      );
    });

    test('should detect active pause', () => {
      const pauseData = {
        startTime: Date.now() - 60000, // 1 minute ago
        duration: 300000, // 5 minutes
        type: 'standard'
      };

      global.localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(pauseData));
      
      const isPaused = errorHandler.isOperationsPaused();
      expect(isPaused).toBe(true);
    });

    test('should detect expired pause', () => {
      const pauseData = {
        startTime: Date.now() - 400000, // 6.67 minutes ago
        duration: 300000, // 5 minutes
        type: 'standard'
      };

      global.localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(pauseData));
      global.localStorage.removeItem = jest.fn();
      
      const isPaused = errorHandler.isOperationsPaused();
      expect(isPaused).toBe(false);
      expect(global.localStorage.removeItem).toHaveBeenCalledWith('invisible_pause');
    });
  });
});

describe('Silent Logger', () => {
  let silentLogger;

  beforeEach(() => {
    silentLogger = new SilentLogger();
    
    // Mock console methods
    global.console = {
      log: jest.fn(),
      warn: jest.fn(),
      error: jest.fn(),
      info: jest.fn()
    };
    
    // Enable tracking for tests
    silentLogger.trackingEnabled = true;
  });

  test('should disable console output in production', () => {
    const originalLog = console.log;
    const originalWarn = console.warn;
    const originalError = console.error;
    
    process.env.NODE_ENV = 'production';
    
    silentLogger.disableConsole();
    
    // Console methods should be replaced with no-ops
    expect(console.log).not.toBe(originalLog);
    expect(console.warn).not.toBe(originalWarn);
    expect(console.error).not.toBe(originalError);
  });

  test('should log errors silently', () => {
    const error = new Error('Test error');
    const context = { url: 'test.com' };
    
    silentLogger.logError('rate_limited', error, context);
    
    expect(silentLogger.errorLog).toHaveLength(1);
    expect(silentLogger.stats.totalErrors).toBe(1);
    expect(silentLogger.stats.errorsByType.rate_limited).toBe(1);
  });

  test('should log recovery events', () => {
    silentLogger.logRecovery('rate_limited', 'switch_profile', {});
    
    expect(silentLogger.errorLog).toHaveLength(1);
    expect(silentLogger.errorLog[0].type).toBe('recovery');
  });

  test('should sanitize sensitive context data', () => {
    const sensitiveContext = {
      url: 'test.com',
      credentials: 'secret',
      tokens: 'token123',
      cookies: 'session=abc'
    };
    
    const sanitized = silentLogger.sanitizeContext(sensitiveContext);
    
    expect(sanitized.url).toBe('test.com');
    expect(sanitized.credentials).toBeUndefined();
    expect(sanitized.tokens).toBeUndefined();
    expect(sanitized.cookies).toBeUndefined();
  });

  test('should maintain error log size limit', () => {
    // Add more than 1000 errors
    for (let i = 0; i < 1200; i++) {
      silentLogger.logError('test', new Error('test'), {});
    }
    
    expect(silentLogger.errorLog.length).toBeLessThanOrEqual(500);
  });

  test('should calculate recovery rate correctly', () => {
    // Log some errors and recoveries
    silentLogger.logError('rate_limited', new Error('test'), {});
    silentLogger.logError('blocked', new Error('test'), {});
    silentLogger.logRecovery('rate_limited', 'switch_profile', {});
    
    silentLogger.updateRecoveryStats();
    
    expect(silentLogger.stats.recoveryRate).toBeGreaterThan(0);
  });
});

describe('Profile Switcher', () => {
  let profileSwitcher;

  beforeEach(() => {
    profileSwitcher = new ProfileSwitcher();
  });

  test('should generate new profile with all required fields', async () => {
    const profile = await profileSwitcher.generateNewProfile();
    
    expect(profile.id).toBeDefined();
    expect(profile.userAgent).toBeDefined();
    expect(profile.viewport).toBeDefined();
    expect(profile.timezone).toBeDefined();
    expect(profile.language).toBeDefined();
    expect(profile.fingerprint).toBeDefined();
  });

  test('should generate different profiles', async () => {
    const profile1 = await profileSwitcher.generateNewProfile();
    const profile2 = await profileSwitcher.generateNewProfile();
    
    expect(profile1.id).not.toBe(profile2.id);
  });

  test('should apply profile invisibly', async () => {
    const profile = await profileSwitcher.generateNewProfile();
    
    await profileSwitcher.applyProfileInvisibly(profile);
    
    expect(profileSwitcher.currentProfile).toBe(profile);
  });

  test('should generate valid viewport dimensions', () => {
    const viewport = profileSwitcher.generateViewport();
    
    expect(viewport.width).toBeGreaterThan(0);
    expect(viewport.height).toBeGreaterThan(0);
    expect(typeof viewport.width).toBe('number');
    expect(typeof viewport.height).toBe('number');
  });

  test('should generate valid user agent', () => {
    const userAgent = profileSwitcher.generateUserAgent();
    
    expect(userAgent).toContain('Mozilla');
    expect(userAgent).toContain('Chrome');
  });
});

describe('Cache Manager', () => {
  let cacheManager;

  beforeEach(() => {
    cacheManager = new CacheManager();
    
    global.localStorage = {
      getItem: jest.fn(),
      setItem: jest.fn()
    };
    
    global.btoa = jest.fn(str => Buffer.from(str).toString('base64'));
  });

  test('should cache data correctly', async () => {
    const url = 'https://test.com';
    const data = { content: 'test data' };
    global.localStorage.setItem = jest.fn();
    
    await cacheManager.setCachedData(url, data);
    
    expect(global.localStorage.setItem).toHaveBeenCalledWith(
      expect.stringContaining('invisible_cache_'),
      expect.stringContaining('"content":"test data"')
    );
  });

  test('should retrieve cached data', async () => {
    const cachedData = {
      data: { content: 'cached content' },
      timestamp: Date.now(),
      url: 'https://test.com'
    };
    
    global.localStorage.getItem = jest.fn().mockReturnValue(JSON.stringify(cachedData));
    
    const result = await cacheManager.getCachedData('https://test.com');
    
    expect(result).toEqual(cachedData);
  });

  test('should handle cache miss gracefully', async () => {
    global.localStorage.getItem = jest.fn().mockReturnValue(null);
    
    const result = await cacheManager.getCachedData('https://nonexistent.com');
    
    expect(result).toBeNull();
  });

  test('should handle cache errors silently', async () => {
    global.localStorage.getItem = jest.fn().mockImplementation(() => {
      throw new Error('Storage error');
    });
    
    const result = await cacheManager.getCachedData('https://test.com');
    
    expect(result).toBeNull();
  });
});

describe('Integration Tests', () => {
  let errorHandler;

  beforeEach(() => {
    errorHandler = new InvisibleErrorHandler();
    
    global.localStorage = {
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn()
    };
  });

  test('should handle complete error recovery flow', async () => {
    const rateLimitError = new Error('Rate limit exceeded');
    rateLimitError.status = 429;
    
    const context = {
      url: 'https://jumia.com.ng/product/123',
      retryCount: 0
    };

    const result = await errorHandler.handleInvisibleError(rateLimitError, context);
    
    expect(result).toBeDefined();
    // Should have attempted recovery strategies
  });

  test('should maintain invisibility throughout error handling', async () => {
    const originalConsoleLog = console.log;
    const originalConsoleError = console.error;
    
    // Set production environment
    process.env.NODE_ENV = 'production';
    
    const blockError = new Error('Access denied');
    blockError.status = 403;
    
    await errorHandler.handleInvisibleError(blockError, {});
    
    // Console should remain silent
    expect(console.log).toBe(originalConsoleLog);
    expect(console.error).toBe(originalConsoleError);
  });

  test('should provide graceful degradation when all strategies fail', async () => {
    const unknownError = new Error('Completely unknown error');
    
    const result = await errorHandler.handleInvisibleError(unknownError, {});
    
    expect(result.degraded).toBe(true);
    expect(result.silentFailure).toBe(true);
  });
});