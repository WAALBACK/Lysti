/**
 * Simplified Tests for Invisible Error Handling System
 * Focuses on core functionality validation
 */

const { InvisibleErrorHandler, SilentLogger, ProfileSwitcher, CacheManager } = require('../src/extension/services/invisibleErrorHandler');

describe('Invisible Error Handling System - Core Tests', () => {
  let errorHandler;

  beforeEach(() => {
    errorHandler = new InvisibleErrorHandler();
    
    // Mock localStorage
    global.localStorage = {
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn()
    };

    // Mock btoa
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

    test('should classify unknown errors', () => {
      const unknownError = new Error('Some completely unrelated issue');
      
      const errorType = errorHandler.classifyError(unknownError);
      expect(errorType).toBe('unknown');
    });
  });

  describe('Error Profiles', () => {
    test('should have correct profile for rate limiting', () => {
      const profile = errorHandler.errorProfiles.get('rate_limited');
      
      expect(profile).toBeDefined();
      expect(profile.severity).toBe('high');
      expect(profile.requiresProfileSwitch).toBe(true);
      expect(profile.silentMode).toBe(true);
    });

    test('should have correct profile for blocking', () => {
      const profile = errorHandler.errorProfiles.get('blocked');
      
      expect(profile).toBeDefined();
      expect(profile.severity).toBe('critical');
      expect(profile.requiresProfileSwitch).toBe(true);
      expect(profile.silentMode).toBe(true);
    });
  });

  describe('Fallback Strategies', () => {
    test('should have fallback strategies for rate limiting', () => {
      const strategies = errorHandler.fallbackStrategies.get('rate_limited');
      
      expect(strategies).toBeDefined();
      expect(strategies).toContain('switch_profile');
      expect(strategies).toContain('use_cached_data');
    });

    test('should have fallback strategies for blocking', () => {
      const strategies = errorHandler.fallbackStrategies.get('blocked');
      
      expect(strategies).toBeDefined();
      expect(strategies).toContain('switch_profile');
      expect(strategies).toContain('emergency_pause');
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

      expect(delay0).toBeGreaterThanOrEqual(900);
      expect(delay0).toBeLessThanOrEqual(1100);
      expect(delay1).toBeGreaterThan(delay0);
      expect(delay2).toBeGreaterThan(delay1);
      
      const delayHigh = errorHandler.calculateBackoffDelay(10, strategy);
      expect(delayHigh).toBeLessThanOrEqual(strategy.maxDelay);
    });
  });

  describe('Cache Validation', () => {
    test('should validate fresh cached data', () => {
      const freshData = {
        timestamp: Date.now() - 1000
      };

      const isValid = errorHandler.isCacheValid(freshData);
      expect(isValid).toBe(true);
    });

    test('should invalidate old cached data', () => {
      const oldData = {
        timestamp: Date.now() - 7200000
      };

      const isValid = errorHandler.isCacheValid(oldData);
      expect(isValid).toBe(false);
    });
  });

  describe('Text Similarity', () => {
    test('should calculate text similarity correctly', () => {
      const text1 = 'Product Price: $99.99';
      const text2 = 'Product Price: $89.99';
      
      const similarity = errorHandler.calculateTextSimilarity(text1, text2);
      
      expect(similarity).toBeGreaterThanOrEqual(0.5);
    });

    test('should handle empty text similarity', () => {
      const similarity = errorHandler.calculateTextSimilarity('', '');
      expect(similarity).toBe(0);
    });
  });

  describe('Selector Generation', () => {
    test('should generate fallback selectors', () => {
      const originalSelector = '.product-price#main';
      
      const fallbacks = errorHandler.getFallbackSelectors(originalSelector);
      
      expect(fallbacks).toContain('.product-price');
      expect(fallbacks).toContain('[data-testid]');
      expect(fallbacks).toContain('[data-qa]');
      expect(fallbacks).toContain('[role]');
    });

    test('should generate selector for element with ID', () => {
      const elementWithId = {
        id: 'product-price',
        tagName: 'DIV'
      };

      const selector = errorHandler.generateSelectorForElement(elementWithId);
      expect(selector).toBe('#product-price');
    });

    test('should generate selector for element with class', () => {
      const elementWithClass = {
        className: 'price display',
        tagName: 'SPAN'
      };

      const classSelector = errorHandler.generateSelectorForElement(elementWithClass);
      expect(classSelector).toBe('.price.display');
    });
  });
});

describe('Silent Logger - Core Tests', () => {
  let silentLogger;

  beforeEach(() => {
    silentLogger = new SilentLogger();
    silentLogger.trackingEnabled = true;
  });

  test('should initialize with empty error log', () => {
    expect(silentLogger.errorLog).toEqual([]);
    expect(silentLogger.stats.totalErrors).toBe(0);
  });

  test('should log errors when tracking enabled', () => {
    const error = new Error('Test error');
    const context = { url: 'test.com' };
    
    silentLogger.logError('rate_limited', error, context);
    
    expect(silentLogger.errorLog).toHaveLength(1);
    expect(silentLogger.stats.totalErrors).toBe(1);
    expect(silentLogger.stats.errorsByType.rate_limited).toBe(1);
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

  test('should generate unique error IDs', () => {
    const id1 = silentLogger.generateErrorId();
    const id2 = silentLogger.generateErrorId();
    
    expect(id1).not.toBe(id2);
    expect(id1).toMatch(/^err_\d+_[a-z0-9]+$/);
  });
});

describe('Profile Switcher - Core Tests', () => {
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

  test('should generate different fingerprints', () => {
    const fingerprint1 = profileSwitcher.generateFingerprint();
    const fingerprint2 = profileSwitcher.generateFingerprint();
    
    expect(fingerprint1.canvas).not.toBe(fingerprint2.canvas);
    expect(fingerprint1.webgl).not.toBe(fingerprint2.webgl);
    expect(fingerprint1.audio).not.toBe(fingerprint2.audio);
  });
});

describe('Cache Manager - Core Tests', () => {
  let cacheManager;

  beforeEach(() => {
    cacheManager = new CacheManager();
    global.btoa = jest.fn(str => Buffer.from(str).toString('base64'));
  });

  test('should initialize with correct cache prefix', () => {
    expect(cacheManager.cachePrefix).toBe('invisible_cache_');
  });

  test('should handle cache operations gracefully', async () => {
    // Test that methods don't throw errors
    await expect(cacheManager.setCachedData('test', {})).resolves.not.toThrow();
    await expect(cacheManager.getCachedData('test')).resolves.not.toThrow();
  });
});

describe('Integration - Core Tests', () => {
  let errorHandler;

  beforeEach(() => {
    errorHandler = new InvisibleErrorHandler();
    global.localStorage = {
      getItem: jest.fn(),
      setItem: jest.fn(),
      removeItem: jest.fn()
    };
  });

  test('should initialize all components', () => {
    expect(errorHandler.errorProfiles).toBeDefined();
    expect(errorHandler.fallbackStrategies).toBeDefined();
    expect(errorHandler.retryStrategies).toBeDefined();
    expect(errorHandler.silentLogger).toBeDefined();
    expect(errorHandler.profileSwitcher).toBeDefined();
    expect(errorHandler.cacheManager).toBeDefined();
  });

  test('should have all error types defined', () => {
    const expectedTypes = [
      'RATE_LIMITED',
      'BLOCKED', 
      'NETWORK_TIMEOUT',
      'SESSION_EXPIRED',
      'CONTENT_CHANGED',
      'CAPTCHA_DETECTED',
      'AUTH_FAILED',
      'UNKNOWN'
    ];

    expectedTypes.forEach(type => {
      expect(errorHandler.errorTypes[type]).toBeDefined();
    });
  });

  test('should provide graceful degradation for unknown errors', async () => {
    const unknownError = new Error('Completely unknown error');
    
    const result = await errorHandler.handleUnknownError(unknownError, {});
    
    expect(result.success).toBe(false);
    expect(result.degraded).toBe(true);
    expect(result.silentFailure).toBe(true);
  });
});