/**
 * Advanced Stealth Anti-Detection Service
 * Provides intelligent rate limiting, browser fingerprint consistency,
 * behavioral simulation, and graceful degradation for scraping operations
 */

class AntiDetectionService {
  constructor() {
    this.sessionId = this.generateSessionId();
    this.requestHistory = new Map();
    this.behaviorPatterns = new Map();
    this.fingerprint = null;
    this.rateLimitConfig = {
      minDelay: 3000,  // 3 seconds minimum
      maxDelay: 12000, // 12 seconds maximum
      burstLimit: 3,   // Max requests in burst
      burstWindow: 30000, // 30 second window
      backoffMultiplier: 2
    };
    this.detectionFlags = {
      rateLimited: false,
      blocked: false,
      captchaDetected: false,
      lastDetectionTime: null
    };
    
    this.initializeFingerprint();
    this.setupBehaviorPatterns();
  }

  /**
   * Generate unique session identifier
   */
  generateSessionId() {
    return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Initialize consistent browser fingerprint for session
   */
  async initializeFingerprint() {
    this.fingerprint = {
      userAgent: this.generateConsistentUserAgent(),
      viewport: this.generateRealisticViewport(),
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language,
      platform: navigator.platform,
      cookiesEnabled: navigator.cookieEnabled,
      sessionStorage: typeof(Storage) !== "undefined",
      localStorage: typeof(Storage) !== "undefined"
    };
  }

  /**
   * Generate consistent user agent for session
   */
  generateConsistentUserAgent() {
    const userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/119.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:121.0) Gecko/20100101 Firefox/121.0'
    ];
    
    // Use session ID to consistently select same user agent
    const index = parseInt(this.sessionId.slice(-2), 36) % userAgents.length;
    return userAgents[index];
  }

  /**
   * Generate realistic viewport dimensions
   */
  generateRealisticViewport() {
    const commonViewports = [
      { width: 1920, height: 1080 },
      { width: 1366, height: 768 },
      { width: 1536, height: 864 },
      { width: 1440, height: 900 },
      { width: 1280, height: 720 }
    ];
    
    const index = parseInt(this.sessionId.slice(-3), 36) % commonViewports.length;
    return commonViewports[index];
  }

  /**
   * Setup behavioral patterns for human-like interaction
   */
  setupBehaviorPatterns() {
    this.behaviorPatterns.set('reading', {
      minTime: 2000,
      maxTime: 8000,
      scrollProbability: 0.7,
      clickProbability: 0.3
    });
    
    this.behaviorPatterns.set('browsing', {
      minTime: 1000,
      maxTime: 5000,
      scrollProbability: 0.9,
      clickProbability: 0.6
    });
    
    this.behaviorPatterns.set('searching', {
      minTime: 500,
      maxTime: 3000,
      scrollProbability: 0.5,
      clickProbability: 0.8
    });
  }

  /**
   * Calculate intelligent delay based on request history and patterns
   */
  calculateIntelligentDelay(domain, requestType = 'default') {
    const now = Date.now();
    const domainHistory = this.requestHistory.get(domain) || [];
    
    // Clean old history (older than 5 minutes)
    const recentHistory = domainHistory.filter(req => now - req.timestamp < 300000);
    this.requestHistory.set(domain, recentHistory);
    
    // Check for burst requests
    const recentRequests = recentHistory.filter(req => now - req.timestamp < this.rateLimitConfig.burstWindow);
    
    let baseDelay = this.rateLimitConfig.minDelay;
    
    // Increase delay if too many recent requests
    if (recentRequests.length >= this.rateLimitConfig.burstLimit) {
      baseDelay = this.rateLimitConfig.maxDelay;
    }
    
    // Add detection-based backoff
    if (this.detectionFlags.rateLimited || this.detectionFlags.blocked) {
      const timeSinceDetection = now - (this.detectionFlags.lastDetectionTime || 0);
      if (timeSinceDetection < 300000) { // 5 minutes
        baseDelay *= this.rateLimitConfig.backoffMultiplier;
      }
    }
    
    // Add randomization to appear more human
    const randomFactor = 0.5 + Math.random(); // 0.5 to 1.5 multiplier
    const finalDelay = Math.min(baseDelay * randomFactor, this.rateLimitConfig.maxDelay);
    
    return Math.floor(finalDelay);
  }

  /**
   * Simulate human-like mouse movements and scrolling
   */
  async simulateHumanBehavior(behaviorType = 'reading') {
    const pattern = this.behaviorPatterns.get(behaviorType);
    if (!pattern) return;
    
    const dwellTime = pattern.minTime + Math.random() * (pattern.maxTime - pattern.minTime);
    
    // Simulate scrolling
    if (Math.random() < pattern.scrollProbability) {
      await this.simulateScrolling();
    }
    
    // Simulate mouse movements
    await this.simulateMouseMovements();
    
    // Wait for dwell time
    await this.sleep(dwellTime);
  }

  /**
   * Simulate realistic scrolling patterns
   */
  async simulateScrolling() {
    const scrollSteps = 2 + Math.floor(Math.random() * 4); // 2-5 scroll steps
    
    for (let i = 0; i < scrollSteps; i++) {
      const scrollAmount = 100 + Math.random() * 300; // 100-400px
      window.scrollBy(0, scrollAmount);
      
      // Random pause between scrolls
      await this.sleep(200 + Math.random() * 800);
    }
  }

  /**
   * Simulate mouse movements (visual only, no actual cursor movement)
   */
  async simulateMouseMovements() {
    // Create invisible tracking for mouse simulation
    const movements = 3 + Math.floor(Math.random() * 5); // 3-7 movements
    
    for (let i = 0; i < movements; i++) {
      // Simulate mouse position tracking
      const x = Math.random() * window.innerWidth;
      const y = Math.random() * window.innerHeight;
      
      // Store movement data for behavioral consistency
      this.recordMouseMovement(x, y);
      
      await this.sleep(100 + Math.random() * 300);
    }
  }

  /**
   * Record mouse movement for behavioral analysis
   */
  recordMouseMovement(x, y) {
    // Store movement patterns for consistency
    if (!this.mouseHistory) {
      this.mouseHistory = [];
    }
    
    this.mouseHistory.push({
      x, y,
      timestamp: Date.now()
    });
    
    // Keep only recent movements
    if (this.mouseHistory.length > 50) {
      this.mouseHistory = this.mouseHistory.slice(-25);
    }
  }

  /**
   * Detect rate limiting or blocking responses
   */
  detectRateLimit(response, responseText) {
    const rateLimitIndicators = [
      'rate limit',
      'too many requests',
      'please wait',
      'temporarily blocked',
      'access denied',
      'captcha',
      'verification required',
      'suspicious activity'
    ];
    
    const statusIndicators = [429, 403, 503, 502];
    
    // Check status code
    if (statusIndicators.includes(response?.status)) {
      this.handleDetection('rateLimited', response.status);
      return true;
    }
    
    // Check response text
    if (responseText) {
      const lowerText = responseText.toLowerCase();
      for (const indicator of rateLimitIndicators) {
        if (lowerText.includes(indicator)) {
          this.handleDetection('blocked', indicator);
          return true;
        }
      }
    }
    
    return false;
  }

  /**
   * Handle detection of anti-bot measures
   */
  handleDetection(type, details) {
    this.detectionFlags[type] = true;
    this.detectionFlags.lastDetectionTime = Date.now();
    
    console.log(`[AntiDetection] ${type} detected:`, details);
    
    // Trigger enhanced stealth mode
    this.activateEnhancedStealth();
  }

  /**
   * Activate enhanced stealth mode with increased delays
   */
  activateEnhancedStealth() {
    // Increase all delays by 3x
    this.rateLimitConfig.minDelay *= 3;
    this.rateLimitConfig.maxDelay *= 3;
    this.rateLimitConfig.burstLimit = Math.max(1, Math.floor(this.rateLimitConfig.burstLimit / 2));
    
    // Reset after 10 minutes
    setTimeout(() => {
      this.resetStealthMode();
    }, 600000);
  }

  /**
   * Reset stealth mode to normal operation
   */
  resetStealthMode() {
    this.rateLimitConfig = {
      minDelay: 3000,
      maxDelay: 12000,
      burstLimit: 3,
      burstWindow: 30000,
      backoffMultiplier: 2
    };
    
    this.detectionFlags = {
      rateLimited: false,
      blocked: false,
      captchaDetected: false,
      lastDetectionTime: null
    };
  }

  /**
   * Execute request with anti-detection measures
   */
  async executeStealthRequest(url, options = {}) {
    const domain = new URL(url).hostname;
    
    // Calculate delay before request
    const delay = this.calculateIntelligentDelay(domain, options.requestType);
    await this.sleep(delay);
    
    // Simulate human behavior before request
    await this.simulateHumanBehavior(options.behaviorType || 'browsing');
    
    // Record request
    const domainHistory = this.requestHistory.get(domain) || [];
    domainHistory.push({
      timestamp: Date.now(),
      url,
      type: options.requestType || 'default'
    });
    this.requestHistory.set(domain, domainHistory);
    
    try {
      // Execute request with stealth headers
      const stealthOptions = {
        ...options,
        headers: {
          ...this.getStealthHeaders(),
          ...options.headers
        }
      };
      
      const response = await fetch(url, stealthOptions);
      const responseText = await response.text();
      
      // Check for detection
      if (this.detectRateLimit(response, responseText)) {
        throw new Error('Rate limit detected');
      }
      
      return { response, responseText };
      
    } catch (error) {
      console.error('[AntiDetection] Request failed:', error);
      
      // Handle graceful degradation
      return this.handleRequestFailure(url, options, error);
    }
  }

  /**
   * Get stealth headers for requests
   */
  getStealthHeaders() {
    return {
      'User-Agent': this.fingerprint.userAgent,
      'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
      'Accept-Language': 'en-US,en;q=0.5',
      'Accept-Encoding': 'gzip, deflate, br',
      'DNT': '1',
      'Connection': 'keep-alive',
      'Upgrade-Insecure-Requests': '1',
      'Sec-Fetch-Dest': 'document',
      'Sec-Fetch-Mode': 'navigate',
      'Sec-Fetch-Site': 'none',
      'Cache-Control': 'max-age=0'
    };
  }

  /**
   * Handle request failure with graceful degradation
   */
  async handleRequestFailure(url, options, error) {
    // Check if we have cached data
    const cachedData = await this.getCachedData(url);
    if (cachedData) {
      console.log('[AntiDetection] Using cached data for:', url);
      return { response: null, responseText: cachedData, fromCache: true };
    }
    
    // Implement exponential backoff
    const retryDelay = this.calculateRetryDelay(options.retryCount || 0);
    if ((options.retryCount || 0) < 3) {
      console.log(`[AntiDetection] Retrying in ${retryDelay}ms...`);
      await this.sleep(retryDelay);
      
      return this.executeStealthRequest(url, {
        ...options,
        retryCount: (options.retryCount || 0) + 1
      });
    }
    
    throw error;
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  calculateRetryDelay(retryCount) {
    return Math.min(1000 * Math.pow(2, retryCount), 30000); // Max 30 seconds
  }

  /**
   * Get cached data for URL
   */
  async getCachedData(url) {
    try {
      const cacheKey = 'stealth_cache_' + btoa(url);
      const cached = localStorage.getItem(cacheKey);
      
      if (cached) {
        const data = JSON.parse(cached);
        const age = Date.now() - data.timestamp;
        
        // Use cache if less than 1 hour old
        if (age < 3600000) {
          return data.content;
        }
      }
    } catch (error) {
      console.error('[AntiDetection] Cache retrieval failed:', error);
    }
    
    return null;
  }

  /**
   * Cache data for URL
   */
  async setCachedData(url, data) {
    try {
      const cacheKey = 'stealth_cache_' + btoa(url);
      const cacheData = {
        content: data,
        timestamp: Date.now()
      };
      
      localStorage.setItem(cacheKey, JSON.stringify(cacheData));
    } catch (error) {
      console.error('[AntiDetection] Cache storage failed:', error);
    }
  }

  /**
   * Sleep utility function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get current stealth status
   */
  getStealthStatus() {
    return {
      sessionId: this.sessionId,
      detectionFlags: { ...this.detectionFlags },
      rateLimitConfig: { ...this.rateLimitConfig },
      requestCounts: Array.from(this.requestHistory.entries()).map(([domain, history]) => ({
        domain,
        count: history.length,
        lastRequest: history[history.length - 1]?.timestamp
      }))
    };
  }

  /**
   * Reset session and generate new fingerprint
   */
  async resetSession() {
    this.sessionId = this.generateSessionId();
    this.requestHistory.clear();
    this.behaviorPatterns.clear();
    this.mouseHistory = [];
    
    await this.initializeFingerprint();
    this.setupBehaviorPatterns();
    this.resetStealthMode();
    
    console.log('[AntiDetection] Session reset with new fingerprint');
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = AntiDetectionService;
} else {
  window.AntiDetectionService = AntiDetectionService;
}