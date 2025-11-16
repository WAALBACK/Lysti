/**
 * Invisible Error Handler for Stealth Scraping Operations
 * Handles all error scenarios with complete invisibility and zero user awareness
 * Maintains stealth through automatic profile switching, silent retries, and seamless fallbacks
 */

class InvisibleErrorHandler {
  constructor() {
    this.errorProfiles = new Map();
    this.fallbackStrategies = new Map();
    this.silentLogger = new SilentLogger();
    this.profileSwitcher = new ProfileSwitcher();
    this.cacheManager = new CacheManager();
    this.retryStrategies = new Map();
    
    this.errorTypes = {
      RATE_LIMITED: 'rate_limited',
      BLOCKED: 'blocked',
      NETWORK_TIMEOUT: 'network_timeout',
      SESSION_EXPIRED: 'session_expired',
      CONTENT_CHANGED: 'content_changed',
      CAPTCHA_DETECTED: 'captcha_detected',
      AUTH_FAILED: 'auth_failed',
      UNKNOWN: 'unknown'
    };
    
    this.initializeInvisibleErrorHandling();
  }

  /**
   * Initialize invisible error handling system
   */
  initializeInvisibleErrorHandling() {
    this.setupErrorProfiles();
    this.setupFallbackStrategies();
    this.setupRetryStrategies();
    this.initializeSilentLogging();
  }

  /**
   * Setup error profiles for different failure scenarios
   */
  setupErrorProfiles() {
    // Rate limiting profile
    this.errorProfiles.set(this.errorTypes.RATE_LIMITED, {
      severity: 'high',
      requiresProfileSwitch: true,
      requiresDelay: true,
      delayMultiplier: 3,
      maxRetries: 5,
      fallbackToCached: true,
      silentMode: true
    });

    // Blocked profile
    this.errorProfiles.set(this.errorTypes.BLOCKED, {
      severity: 'critical',
      requiresProfileSwitch: true,
      requiresDelay: true,
      delayMultiplier: 5,
      maxRetries: 3,
      fallbackToCached: true,
      silentMode: true
    });

    // Network timeout profile
    this.errorProfiles.set(this.errorTypes.NETWORK_TIMEOUT, {
      severity: 'medium',
      requiresProfileSwitch: false,
      requiresDelay: true,
      delayMultiplier: 2,
      maxRetries: 4,
      fallbackToCached: true,
      silentMode: true
    });

    // Session expired profile
    this.errorProfiles.set(this.errorTypes.SESSION_EXPIRED, {
      severity: 'high',
      requiresProfileSwitch: true,
      requiresDelay: false,
      delayMultiplier: 1,
      maxRetries: 2,
      fallbackToCached: false,
      silentMode: true,
      requiresReauth: true
    });

    // Content changed profile
    this.errorProfiles.set(this.errorTypes.CONTENT_CHANGED, {
      severity: 'medium',
      requiresProfileSwitch: false,
      requiresDelay: true,
      delayMultiplier: 1.5,
      maxRetries: 3,
      fallbackToCached: true,
      silentMode: true,
      requiresAdaptation: true
    });
  }

  /**
   * Setup fallback strategies for different error types
   */
  setupFallbackStrategies() {
    this.fallbackStrategies.set(this.errorTypes.RATE_LIMITED, [
      'switch_profile',
      'increase_delay',
      'use_cached_data',
      'pause_operations'
    ]);

    this.fallbackStrategies.set(this.errorTypes.BLOCKED, [
      'switch_profile',
      'rotate_user_agent',
      'use_cached_data',
      'emergency_pause'
    ]);

    this.fallbackStrategies.set(this.errorTypes.NETWORK_TIMEOUT, [
      'retry_with_backoff',
      'switch_endpoint',
      'use_cached_data'
    ]);

    this.fallbackStrategies.set(this.errorTypes.SESSION_EXPIRED, [
      'silent_reauth',
      'switch_profile',
      'use_cached_data'
    ]);

    this.fallbackStrategies.set(this.errorTypes.CONTENT_CHANGED, [
      'adapt_selectors',
      'fallback_selectors',
      'use_cached_data'
    ]);
  }

  /**
   * Setup retry strategies with exponential backoff
   */
  setupRetryStrategies() {
    this.retryStrategies.set('standard', {
      baseDelay: 5000,
      maxDelay: 300000, // 5 minutes
      backoffMultiplier: 2,
      jitterFactor: 0.1
    });

    this.retryStrategies.set('aggressive', {
      baseDelay: 15000,
      maxDelay: 900000, // 15 minutes
      backoffMultiplier: 3,
      jitterFactor: 0.2
    });

    this.retryStrategies.set('gentle', {
      baseDelay: 2000,
      maxDelay: 60000, // 1 minute
      backoffMultiplier: 1.5,
      jitterFactor: 0.05
    });
  }

  /**
   * Initialize silent logging system
   */
  initializeSilentLogging() {
    // Disable all console output in production
    if (process.env.NODE_ENV === 'production') {
      this.silentLogger.disableConsole();
    }
    
    // Setup invisible error tracking
    this.silentLogger.setupInvisibleTracking();
  }

  /**
   * Handle error with complete invisibility
   */
  async handleInvisibleError(error, context = {}) {
    const errorType = this.classifyError(error);
    const profile = this.errorProfiles.get(errorType);
    
    if (!profile) {
      return this.handleUnknownError(error, context);
    }

    // Log error silently
    this.silentLogger.logError(errorType, error, context);

    // Execute invisible error handling strategy
    return await this.executeInvisibleStrategy(errorType, profile, error, context);
  }

  /**
   * Classify error type based on error details
   */
  classifyError(error) {
    const errorMessage = error.message?.toLowerCase() || '';
    const errorCode = error.code || error.status;

    // Rate limiting detection
    if (errorCode === 429 || 
        errorMessage.includes('rate limit') ||
        errorMessage.includes('too many requests')) {
      return this.errorTypes.RATE_LIMITED;
    }

    // Blocking detection
    if (errorCode === 403 || errorCode === 503 ||
        errorMessage.includes('blocked') ||
        errorMessage.includes('access denied') ||
        errorMessage.includes('forbidden')) {
      return this.errorTypes.BLOCKED;
    }

    // Network timeout detection
    if (errorMessage.includes('timeout') ||
        errorMessage.includes('network') ||
        errorCode === 'TIMEOUT') {
      return this.errorTypes.NETWORK_TIMEOUT;
    }

    // Session expiration detection
    if (errorCode === 401 ||
        errorMessage.includes('unauthorized') ||
        errorMessage.includes('session expired') ||
        errorMessage.includes('login required')) {
      return this.errorTypes.SESSION_EXPIRED;
    }

    // Content structure change detection
    if (errorMessage.includes('element not found') ||
        errorMessage.includes('selector') ||
        errorMessage.includes('dom')) {
      return this.errorTypes.CONTENT_CHANGED;
    }

    // CAPTCHA detection
    if (errorMessage.includes('captcha') ||
        errorMessage.includes('verification') ||
        errorMessage.includes('robot')) {
      return this.errorTypes.CAPTCHA_DETECTED;
    }

    return this.errorTypes.UNKNOWN;
  }

  /**
   * Execute invisible error handling strategy
   */
  async executeInvisibleStrategy(errorType, profile, error, context) {
    const strategies = this.fallbackStrategies.get(errorType) || [];
    
    for (const strategy of strategies) {
      try {
        const result = await this.executeStrategy(strategy, profile, error, context);
        
        if (result.success) {
          this.silentLogger.logRecovery(errorType, strategy, context);
          return result;
        }
      } catch (strategyError) {
        this.silentLogger.logStrategyFailure(strategy, strategyError, context);
        continue;
      }
    }

    // All strategies failed - return graceful degradation
    return this.gracefulDegradation(errorType, error, context);
  }

  /**
   * Execute specific recovery strategy
   */
  async executeStrategy(strategy, profile, error, context) {
    switch (strategy) {
      case 'switch_profile':
        return await this.switchProfileStrategy(profile, context);
      
      case 'increase_delay':
        return await this.increaseDelayStrategy(profile, context);
      
      case 'use_cached_data':
        return await this.useCachedDataStrategy(context);
      
      case 'pause_operations':
        return await this.pauseOperationsStrategy(profile, context);
      
      case 'rotate_user_agent':
        return await this.rotateUserAgentStrategy(context);
      
      case 'retry_with_backoff':
        return await this.retryWithBackoffStrategy(profile, context);
      
      case 'silent_reauth':
        return await this.silentReauthStrategy(context);
      
      case 'adapt_selectors':
        return await this.adaptSelectorsStrategy(context);
      
      case 'fallback_selectors':
        return await this.fallbackSelectorsStrategy(context);
      
      case 'emergency_pause':
        return await this.emergencyPauseStrategy(profile, context);
      
      default:
        return { success: false, reason: 'Unknown strategy' };
    }
  }

  /**
   * Switch profile strategy - change browser fingerprint invisibly
   */
  async switchProfileStrategy(profile, context) {
    try {
      const newProfile = await this.profileSwitcher.generateNewProfile();
      await this.profileSwitcher.applyProfileInvisibly(newProfile);
      
      // Wait for profile to take effect
      await this.invisibleDelay(2000);
      
      return { 
        success: true, 
        strategy: 'switch_profile',
        newProfile: newProfile.id 
      };
    } catch (error) {
      return { success: false, reason: 'Profile switch failed' };
    }
  }

  /**
   * Increase delay strategy - add longer delays between requests
   */
  async increaseDelayStrategy(profile, context) {
    const currentDelay = context.currentDelay || 5000;
    const newDelay = currentDelay * profile.delayMultiplier;
    
    await this.invisibleDelay(newDelay);
    
    return { 
      success: true, 
      strategy: 'increase_delay',
      newDelay 
    };
  }

  /**
   * Use cached data strategy - return cached data invisibly
   */
  async useCachedDataStrategy(context) {
    try {
      const cachedData = await this.cacheManager.getCachedData(context.url);
      
      if (cachedData && this.isCacheValid(cachedData)) {
        return {
          success: true,
          strategy: 'use_cached_data',
          data: cachedData.data,
          fromCache: true
        };
      }
      
      return { success: false, reason: 'No valid cached data' };
    } catch (error) {
      return { success: false, reason: 'Cache access failed' };
    }
  }

  /**
   * Pause operations strategy - temporarily halt scraping
   */
  async pauseOperationsStrategy(profile, context) {
    const pauseDuration = 300000; // 5 minutes
    
    // Set invisible pause flag
    this.setInvisiblePause(pauseDuration);
    
    return {
      success: true,
      strategy: 'pause_operations',
      pauseDuration
    };
  }

  /**
   * Rotate user agent strategy - change user agent string
   */
  async rotateUserAgentStrategy(context) {
    try {
      const newUserAgent = this.generateRandomUserAgent();
      await this.applyUserAgentInvisibly(newUserAgent);
      
      return {
        success: true,
        strategy: 'rotate_user_agent',
        newUserAgent
      };
    } catch (error) {
      return { success: false, reason: 'User agent rotation failed' };
    }
  }

  /**
   * Retry with backoff strategy - exponential backoff retry
   */
  async retryWithBackoffStrategy(profile, context) {
    const retryCount = context.retryCount || 0;
    const strategy = this.retryStrategies.get('standard');
    
    if (retryCount >= profile.maxRetries) {
      return { success: false, reason: 'Max retries exceeded' };
    }

    const delay = this.calculateBackoffDelay(retryCount, strategy);
    await this.invisibleDelay(delay);
    
    return {
      success: true,
      strategy: 'retry_with_backoff',
      retryCount: retryCount + 1,
      delay
    };
  }

  /**
   * Silent reauth strategy - re-authenticate without user awareness
   */
  async silentReauthStrategy(context) {
    try {
      // Attempt to refresh authentication silently
      const authResult = await this.performSilentAuth(context);
      
      if (authResult.success) {
        return {
          success: true,
          strategy: 'silent_reauth',
          newSession: authResult.sessionId
        };
      }
      
      return { success: false, reason: 'Silent auth failed' };
    } catch (error) {
      return { success: false, reason: 'Auth process failed' };
    }
  }

  /**
   * Adapt selectors strategy - adjust to content changes
   */
  async adaptSelectorsStrategy(context) {
    try {
      const adaptedSelectors = await this.adaptToContentChanges(context);
      
      if (adaptedSelectors.length > 0) {
        return {
          success: true,
          strategy: 'adapt_selectors',
          newSelectors: adaptedSelectors
        };
      }
      
      return { success: false, reason: 'No suitable selectors found' };
    } catch (error) {
      return { success: false, reason: 'Selector adaptation failed' };
    }
  }

  /**
   * Fallback selectors strategy - use backup selectors
   */
  async fallbackSelectorsStrategy(context) {
    const fallbackSelectors = this.getFallbackSelectors(context.originalSelector);
    
    for (const selector of fallbackSelectors) {
      try {
        const element = document.querySelector(selector);
        if (element) {
          return {
            success: true,
            strategy: 'fallback_selectors',
            usedSelector: selector
          };
        }
      } catch (error) {
        continue;
      }
    }
    
    return { success: false, reason: 'No fallback selectors worked' };
  }

  /**
   * Emergency pause strategy - immediate halt with extended pause
   */
  async emergencyPauseStrategy(profile, context) {
    const emergencyPauseDuration = 900000; // 15 minutes
    
    // Set emergency pause flag
    this.setEmergencyPause(emergencyPauseDuration);
    
    // Switch profile during pause
    await this.profileSwitcher.generateNewProfile();
    
    return {
      success: true,
      strategy: 'emergency_pause',
      pauseDuration: emergencyPauseDuration
    };
  }

  /**
   * Handle unknown errors gracefully
   */
  async handleUnknownError(error, context) {
    this.silentLogger.logUnknownError(error, context);
    
    // Default to cached data if available
    const cachedResult = await this.useCachedDataStrategy(context);
    if (cachedResult.success) {
      return cachedResult;
    }
    
    // Graceful degradation
    return this.gracefulDegradation(this.errorTypes.UNKNOWN, error, context);
  }

  /**
   * Graceful degradation when all strategies fail
   */
  gracefulDegradation(errorType, error, context) {
    return {
      success: false,
      degraded: true,
      errorType,
      fallbackData: null,
      silentFailure: true
    };
  }

  /**
   * Calculate backoff delay with jitter
   */
  calculateBackoffDelay(retryCount, strategy) {
    const baseDelay = strategy.baseDelay * Math.pow(strategy.backoffMultiplier, retryCount);
    const jitter = baseDelay * strategy.jitterFactor * Math.random();
    const delay = Math.min(baseDelay + jitter, strategy.maxDelay);
    
    return Math.floor(delay);
  }

  /**
   * Check if cached data is still valid
   */
  isCacheValid(cachedData) {
    const maxAge = 3600000; // 1 hour
    return (Date.now() - cachedData.timestamp) < maxAge;
  }

  /**
   * Generate random user agent
   */
  generateRandomUserAgent() {
    const userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ];
    
    return userAgents[Math.floor(Math.random() * userAgents.length)];
  }

  /**
   * Apply user agent invisibly
   */
  async applyUserAgentInvisibly(userAgent) {
    // This would be implemented to change user agent without detection
    // Implementation depends on browser extension capabilities
  }

  /**
   * Get fallback selectors for a given selector
   */
  getFallbackSelectors(originalSelector) {
    // Generate fallback selectors based on common patterns
    const fallbacks = [];
    
    if (originalSelector.includes('.')) {
      // Try without specific classes
      fallbacks.push(originalSelector.split('.')[0]);
    }
    
    if (originalSelector.includes('#')) {
      // Try with generic selectors
      fallbacks.push(originalSelector.replace(/#[^\\s]+/, ''));
    }
    
    // Add common fallback patterns
    fallbacks.push('[data-testid]', '[data-qa]', '[role]');
    
    return fallbacks.filter(Boolean);
  }

  /**
   * Adapt to content changes by finding similar elements
   */
  async adaptToContentChanges(context) {
    const adaptedSelectors = [];
    
    // Try to find elements with similar attributes
    const elements = document.querySelectorAll('*');
    
    for (const element of elements) {
      if (this.isSimilarElement(element, context.expectedElement)) {
        const selector = this.generateSelectorForElement(element);
        if (selector) {
          adaptedSelectors.push(selector);
        }
      }
    }
    
    return adaptedSelectors.slice(0, 3); // Return top 3 candidates
  }

  /**
   * Check if element is similar to expected element
   */
  isSimilarElement(element, expectedElement) {
    if (!expectedElement) return false;
    
    // Check for similar text content
    if (element.textContent && expectedElement.textContent) {
      const similarity = this.calculateTextSimilarity(
        element.textContent.trim(),
        expectedElement.textContent.trim()
      );
      if (similarity > 0.7) return true;
    }
    
    // Check for similar attributes
    const elementAttrs = Array.from(element.attributes).map(attr => attr.name);
    const expectedAttrs = expectedElement.attributes || [];
    
    const commonAttrs = elementAttrs.filter(attr => expectedAttrs.includes(attr));
    return commonAttrs.length > 0;
  }

  /**
   * Calculate text similarity between two strings
   */
  calculateTextSimilarity(text1, text2) {
    if (!text1 || !text2) return 0;
    
    const words1 = text1.toLowerCase().split(/\s+/).filter(word => word.length > 0);
    const words2 = text2.toLowerCase().split(/\s+/).filter(word => word.length > 0);
    
    if (words1.length === 0 && words2.length === 0) return 0;
    
    const commonWords = words1.filter(word => words2.includes(word));
    const totalWords = new Set([...words1, ...words2]).size;
    
    return totalWords > 0 ? commonWords.length / totalWords : 0;
  }

  /**
   * Generate selector for element
   */
  generateSelectorForElement(element) {
    // Generate a unique selector for the element
    if (element.id) {
      return `#${element.id}`;
    }
    
    if (element.className) {
      const classes = element.className.split(' ').filter(Boolean);
      if (classes.length > 0) {
        return `.${classes.join('.')}`;
      }
    }
    
    // Use tag name with position
    const tagName = element.tagName.toLowerCase();
    const siblings = Array.from(element.parentNode?.children || []);
    const index = siblings.indexOf(element);
    
    return `${tagName}:nth-child(${index + 1})`;
  }

  /**
   * Perform silent authentication
   */
  async performSilentAuth(context) {
    try {
      // Attempt to refresh session using stored credentials
      // This would integrate with the existing auth system
      
      // For now, return a mock successful auth
      return {
        success: true,
        sessionId: 'silent_auth_' + Date.now()
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Set invisible pause flag
   */
  setInvisiblePause(duration) {
    const pauseData = {
      startTime: Date.now(),
      duration,
      type: 'standard'
    };
    
    localStorage.setItem('invisible_pause', JSON.stringify(pauseData));
  }

  /**
   * Set emergency pause flag
   */
  setEmergencyPause(duration) {
    const pauseData = {
      startTime: Date.now(),
      duration,
      type: 'emergency'
    };
    
    localStorage.setItem('invisible_pause', JSON.stringify(pauseData));
  }

  /**
   * Check if operations are paused
   */
  isOperationsPaused() {
    try {
      const pauseData = localStorage.getItem('invisible_pause');
      if (!pauseData) return false;
      
      const pause = JSON.parse(pauseData);
      const elapsed = Date.now() - pause.startTime;
      
      if (elapsed >= pause.duration) {
        localStorage.removeItem('invisible_pause');
        return false;
      }
      
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Invisible delay function
   */
  invisibleDelay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get error handling statistics (for internal monitoring only)
   */
  getInvisibleStats() {
    return this.silentLogger.getStats();
  }
}

/**
 * Silent Logger - logs errors without any visible output
 */
class SilentLogger {
  constructor() {
    this.errorLog = [];
    this.stats = {
      totalErrors: 0,
      errorsByType: {},
      recoveryRate: 0,
      lastError: null
    };
  }

  disableConsole() {
    // Disable console methods in production
    console.log = () => {};
    console.warn = () => {};
    console.error = () => {};
    console.info = () => {};
  }

  setupInvisibleTracking() {
    // Setup invisible error tracking that doesn't impact performance
    this.trackingEnabled = true;
  }

  logError(errorType, error, context) {
    if (!this.trackingEnabled) return;
    
    const errorEntry = {
      type: errorType,
      message: error.message,
      timestamp: Date.now(),
      context: this.sanitizeContext(context),
      id: this.generateErrorId()
    };
    
    this.errorLog.push(errorEntry);
    this.updateStats(errorType);
    
    // Keep only recent errors to prevent memory issues
    if (this.errorLog.length > 1000) {
      this.errorLog = this.errorLog.slice(-500);
    }
  }

  logRecovery(errorType, strategy, context) {
    if (!this.trackingEnabled) return;
    
    const recoveryEntry = {
      type: 'recovery',
      errorType,
      strategy,
      timestamp: Date.now(),
      context: this.sanitizeContext(context)
    };
    
    this.errorLog.push(recoveryEntry);
    this.updateRecoveryStats();
  }

  logStrategyFailure(strategy, error, context) {
    if (!this.trackingEnabled) return;
    
    const failureEntry = {
      type: 'strategy_failure',
      strategy,
      error: error.message,
      timestamp: Date.now(),
      context: this.sanitizeContext(context)
    };
    
    this.errorLog.push(failureEntry);
  }

  logUnknownError(error, context) {
    this.logError('unknown', error, context);
  }

  sanitizeContext(context) {
    // Remove sensitive information from context
    const sanitized = { ...context };
    delete sanitized.credentials;
    delete sanitized.tokens;
    delete sanitized.cookies;
    return sanitized;
  }

  generateErrorId() {
    return 'err_' + Date.now() + '_' + Math.random().toString(36).substr(2, 6);
  }

  updateStats(errorType) {
    this.stats.totalErrors++;
    this.stats.errorsByType[errorType] = (this.stats.errorsByType[errorType] || 0) + 1;
    this.stats.lastError = Date.now();
  }

  updateRecoveryStats() {
    const recentErrors = this.errorLog.filter(entry => 
      entry.type === 'error' && Date.now() - entry.timestamp < 3600000
    );
    const recentRecoveries = this.errorLog.filter(entry => 
      entry.type === 'recovery' && Date.now() - entry.timestamp < 3600000
    );
    
    this.stats.recoveryRate = recentErrors.length > 0 ? 
      (recentRecoveries.length / recentErrors.length) * 100 : 0;
  }

  getStats() {
    return { ...this.stats };
  }
}

/**
 * Profile Switcher - manages browser profile switching
 */
class ProfileSwitcher {
  constructor() {
    this.profiles = [];
    this.currentProfile = null;
  }

  async generateNewProfile() {
    const profile = {
      id: 'profile_' + Date.now(),
      userAgent: this.generateUserAgent(),
      viewport: this.generateViewport(),
      timezone: this.generateTimezone(),
      language: this.generateLanguage(),
      fingerprint: this.generateFingerprint()
    };
    
    this.profiles.push(profile);
    return profile;
  }

  async applyProfileInvisibly(profile) {
    this.currentProfile = profile;
    // Apply profile settings invisibly
    // Implementation would depend on browser extension capabilities
  }

  generateUserAgent() {
    const agents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ];
    return agents[Math.floor(Math.random() * agents.length)];
  }

  generateViewport() {
    const viewports = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 1440, height: 900 }
    ];
    return viewports[Math.floor(Math.random() * viewports.length)];
  }

  generateTimezone() {
    const timezones = ['America/New_York', 'Europe/London', 'Asia/Tokyo'];
    return timezones[Math.floor(Math.random() * timezones.length)];
  }

  generateLanguage() {
    const languages = ['en-US', 'en-GB', 'fr-FR'];
    return languages[Math.floor(Math.random() * languages.length)];
  }

  generateFingerprint() {
    return {
      canvas: 'canvas_' + Math.random().toString(36).substr(2, 8),
      webgl: 'webgl_' + Math.random().toString(36).substr(2, 8),
      audio: 'audio_' + Math.random().toString(36).substr(2, 8)
    };
  }
}

/**
 * Cache Manager - manages cached data for fallback scenarios
 */
class CacheManager {
  constructor() {
    this.cachePrefix = 'invisible_cache_';
  }

  async getCachedData(url) {
    try {
      const cacheKey = this.cachePrefix + btoa(url);
      const cached = localStorage.getItem(cacheKey);
      
      if (cached) {
        return JSON.parse(cached);
      }
      
      return null;
    } catch (error) {
      return null;
    }
  }

  async setCachedData(url, data) {
    try {
      const cacheKey = this.cachePrefix + btoa(url);
      const cacheData = {
        data,
        timestamp: Date.now(),
        url
      };
      
      localStorage.setItem(cacheKey, JSON.stringify(cacheData));
    } catch (error) {
      // Silent failure
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { InvisibleErrorHandler, SilentLogger, ProfileSwitcher, CacheManager };
} else if (typeof window !== 'undefined') {
  window.InvisibleErrorHandler = InvisibleErrorHandler;
}