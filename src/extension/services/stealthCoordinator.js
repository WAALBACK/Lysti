/**
 * Stealth Coordinator
 * Main orchestrator for all anti-detection services
 * Coordinates rate limiting, session management, behavioral simulation,
 * and graceful degradation strategies
 */

class StealthCoordinator {
  constructor() {
    this.antiDetectionService = null;
    this.sessionManager = null;
    this.behaviorSimulator = null;
    this.invisibleErrorHandler = null;
    this.isInitialized = false;
    this.isActive = false;
    
    this.stealthConfig = {
      enabled: true,
      invisibleMode: true,
      aggressiveMode: false,
      behaviorSimulation: true,
      sessionRotation: true,
      cacheEnabled: true,
      maxRetries: 3,
      backoffMultiplier: 2
    };
    
    this.operationQueue = [];
    this.activeOperations = new Map();
    this.stealthMetrics = {
      totalRequests: 0,
      successfulRequests: 0,
      detectionEvents: 0,
      sessionRotations: 0,
      cacheHits: 0,
      lastDetection: null
    };
    
    this.initialize();
  }

  /**
   * Initialize all stealth services
   */
  async initialize() {
    try {
      console.log('[StealthCoordinator] Initializing stealth services...');
      
      // Load required services
      await this.loadServices();
      
      // Initialize services
      this.antiDetectionService = new AntiDetectionService();
      this.sessionManager = new StealthSessionManager();
      this.behaviorSimulator = new BehaviorSimulator();
      this.invisibleErrorHandler = new InvisibleErrorHandler();
      
      // Setup event listeners
      this.setupEventListeners();
      
      // Start background monitoring
      this.startMonitoring();
      
      this.isInitialized = true;
      console.log('[StealthCoordinator] Stealth services initialized successfully');
      
    } catch (error) {
      console.error('[StealthCoordinator] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Load required service modules
   */
  async loadServices() {
    // In a real extension, these would be loaded via chrome.runtime.getURL
    // This is a conceptual implementation
    
    if (typeof AntiDetectionService === 'undefined') {
      throw new Error('AntiDetectionService not available');
    }
    
    if (typeof StealthSessionManager === 'undefined') {
      throw new Error('StealthSessionManager not available');
    }
    
    if (typeof BehaviorSimulator === 'undefined') {
      throw new Error('BehaviorSimulator not available');
    }
  }

  /**
   * Setup event listeners for stealth coordination
   */
  setupEventListeners() {
    // Listen for page navigation
    window.addEventListener('beforeunload', () => {
      this.handlePageUnload();
    });
    
    // Listen for visibility changes
    document.addEventListener('visibilitychange', () => {
      this.handleVisibilityChange();
    });
    
    // Listen for network status changes
    window.addEventListener('online', () => {
      this.handleNetworkChange(true);
    });
    
    window.addEventListener('offline', () => {
      this.handleNetworkChange(false);
    });
  }

  /**
   * Start stealth operations
   */
  async startStealth(options = {}) {
    if (!this.isInitialized) {
      await this.initialize();
    }
    
    if (this.isActive) {
      console.log('[StealthCoordinator] Stealth already active');
      return;
    }
    
    this.isActive = true;
    this.stealthConfig = { ...this.stealthConfig, ...options };
    
    console.log('[StealthCoordinator] Starting stealth operations');
    
    // Start behavioral simulation if enabled
    if (this.stealthConfig.behaviorSimulation) {
      await this.behaviorSimulator.startSimulation(options.behaviorType || 'browsing');
    }
    
    // Process any queued operations
    this.processOperationQueue();
  }

  /**
   * Stop stealth operations
   */
  stopStealth() {
    if (!this.isActive) return;
    
    this.isActive = false;
    
    console.log('[StealthCoordinator] Stopping stealth operations');
    
    // Stop behavioral simulation
    if (this.behaviorSimulator) {
      this.behaviorSimulator.stopSimulation();
    }
    
    // Clear operation queue
    this.operationQueue = [];
    this.activeOperations.clear();
  }

  /**
   * Execute stealth request with full anti-detection measures
   */
  async executeStealthRequest(url, options = {}) {
    if (!this.isActive) {
      await this.startStealth();
    }
    
    const operationId = this.generateOperationId();
    
    try {
      console.log(`[StealthCoordinator] Executing stealth request: ${url}`);
      
      // Record operation start
      this.activeOperations.set(operationId, {
        url,
        startTime: Date.now(),
        options
      });
      
      // Check if we should use cached data
      if (this.stealthConfig.cacheEnabled) {
        const cachedResult = await this.checkCache(url);
        if (cachedResult) {
          this.stealthMetrics.cacheHits++;
          return cachedResult;
        }
      }
      
      // Execute request with anti-detection
      const result = await this.antiDetectionService.executeStealthRequest(url, {
        ...options,
        behaviorType: this.getCurrentBehaviorType(),
        sessionId: this.sessionManager.activeSession
      });
      
      // Update metrics
      this.stealthMetrics.totalRequests++;
      this.stealthMetrics.successfulRequests++;
      
      // Cache successful result
      if (this.stealthConfig.cacheEnabled && result && !result.fromCache) {
        await this.cacheResult(url, result);
      }
      
      // Record successful operation
      this.recordOperationSuccess(operationId);
      
      return result;
      
    } catch (error) {
      console.error(`[StealthCoordinator] Request failed: ${url}`, error);
      
      // Use invisible error handler for comprehensive error management
      const errorContext = {
        url,
        options,
        operationId,
        retryCount: options.retryCount || 0,
        currentDelay: this.stealthConfig.baseDelay || 5000
      };
      
      const recoveryResult = await this.invisibleErrorHandler.handleInvisibleError(error, errorContext);
      
      if (recoveryResult.success) {
        // Recovery successful, return recovered data
        this.recordOperationSuccess(operationId);
        return recoveryResult;
      }
      
      // Handle detection
      if (error.message.includes('Rate limit') || error.message.includes('blocked')) {
        await this.handleDetection(error, url);
      }
      
      // Record failed operation
      this.recordOperationFailure(operationId, error);
      
      // Return graceful degradation result
      return recoveryResult.degraded ? recoveryResult : await this.handleGracefulDegradation(url, options, error);
      
    } finally {
      // Clean up operation tracking
      this.activeOperations.delete(operationId);
    }
  }

  /**
   * Handle detection events
   */
  async handleDetection(error, url) {
    console.log('[StealthCoordinator] Detection event:', error.message);
    
    this.stealthMetrics.detectionEvents++;
    this.stealthMetrics.lastDetection = Date.now();
    
    // Rotate session if needed
    if (this.stealthConfig.sessionRotation) {
      await this.sessionManager.forceRotation();
      this.stealthMetrics.sessionRotations++;
    }
    
    // Switch to aggressive mode temporarily
    if (!this.stealthConfig.aggressiveMode) {
      this.enableAggressiveMode();
    }
    
    // Adjust behavior simulation
    if (this.behaviorSimulator.isActive) {
      this.behaviorSimulator.switchBehaviorType('reading'); // More cautious behavior
    }
  }

  /**
   * Handle graceful degradation
   */
  async handleGracefulDegradation(url, options, error) {
    console.log('[StealthCoordinator] Attempting graceful degradation');
    
    // Try cached data first
    const cachedData = await this.antiDetectionService.getCachedData(url);
    if (cachedData) {
      console.log('[StealthCoordinator] Using cached data for degradation');
      return { response: null, responseText: cachedData, fromCache: true, degraded: true };
    }
    
    // Try alternative approach with longer delays
    if ((options.retryCount || 0) < this.stealthConfig.maxRetries) {
      const retryDelay = this.calculateRetryDelay(options.retryCount || 0);
      console.log(`[StealthCoordinator] Retrying with ${retryDelay}ms delay`);
      
      await this.sleep(retryDelay);
      
      return this.executeStealthRequest(url, {
        ...options,
        retryCount: (options.retryCount || 0) + 1,
        aggressiveMode: true
      });
    }
    
    // Final fallback - return error with graceful message
    return {
      response: null,
      responseText: null,
      error: 'Service temporarily unavailable',
      degraded: true,
      originalError: error.message
    };
  }

  /**
   * Calculate retry delay with exponential backoff
   */
  calculateRetryDelay(retryCount) {
    const baseDelay = 5000; // 5 seconds
    return Math.min(baseDelay * Math.pow(this.stealthConfig.backoffMultiplier, retryCount), 60000);
  }

  /**
   * Enable aggressive stealth mode
   */
  enableAggressiveMode() {
    console.log('[StealthCoordinator] Enabling aggressive stealth mode');
    
    this.stealthConfig.aggressiveMode = true;
    
    // Increase delays in anti-detection service
    if (this.antiDetectionService) {
      this.antiDetectionService.activateEnhancedStealth();
    }
    
    // Switch to more cautious behavior
    if (this.behaviorSimulator && this.behaviorSimulator.isActive) {
      this.behaviorSimulator.switchBehaviorType('reading');
    }
    
    // Reset after 15 minutes
    setTimeout(() => {
      this.disableAggressiveMode();
    }, 900000);
  }

  /**
   * Disable aggressive stealth mode
   */
  disableAggressiveMode() {
    console.log('[StealthCoordinator] Disabling aggressive stealth mode');
    
    this.stealthConfig.aggressiveMode = false;
    
    // Reset anti-detection service
    if (this.antiDetectionService) {
      this.antiDetectionService.resetStealthMode();
    }
    
    // Return to normal behavior
    if (this.behaviorSimulator && this.behaviorSimulator.isActive) {
      this.behaviorSimulator.switchBehaviorType('browsing');
    }
  }

  /**
   * Get current behavior type based on page context
   */
  getCurrentBehaviorType() {
    const url = window.location.href.toLowerCase();
    
    if (url.includes('search') || url.includes('category')) {
      return 'browsing';
    } else if (url.includes('product') || url.includes('item')) {
      return 'reading';
    } else if (url.includes('compare') || url.includes('vs')) {
      return 'comparing';
    } else {
      return 'browsing';
    }
  }

  /**
   * Check cache for URL
   */
  async checkCache(url) {
    return await this.antiDetectionService.getCachedData(url);
  }

  /**
   * Cache result for URL
   */
  async cacheResult(url, result) {
    if (result && result.responseText) {
      await this.antiDetectionService.setCachedData(url, result.responseText);
    }
  }

  /**
   * Generate unique operation ID
   */
  generateOperationId() {
    return 'op_' + Date.now() + '_' + Math.random().toString(36).substr(2, 8);
  }

  /**
   * Record successful operation
   */
  recordOperationSuccess(operationId) {
    const operation = this.activeOperations.get(operationId);
    if (operation) {
      const duration = Date.now() - operation.startTime;
      console.log(`[StealthCoordinator] Operation ${operationId} completed in ${duration}ms`);
    }
  }

  /**
   * Record failed operation
   */
  recordOperationFailure(operationId, error) {
    const operation = this.activeOperations.get(operationId);
    if (operation) {
      const duration = Date.now() - operation.startTime;
      console.log(`[StealthCoordinator] Operation ${operationId} failed after ${duration}ms:`, error.message);
    }
  }

  /**
   * Process queued operations
   */
  async processOperationQueue() {
    while (this.operationQueue.length > 0 && this.isActive) {
      const operation = this.operationQueue.shift();
      
      try {
        const result = await this.executeStealthRequest(operation.url, operation.options);
        
        if (operation.callback) {
          operation.callback(null, result);
        }
      } catch (error) {
        if (operation.callback) {
          operation.callback(error, null);
        }
      }
      
      // Small delay between queued operations
      await this.sleep(1000);
    }
  }

  /**
   * Queue operation for later execution
   */
  queueOperation(url, options, callback) {
    this.operationQueue.push({ url, options, callback });
    
    if (this.isActive) {
      this.processOperationQueue();
    }
  }

  /**
   * Start background monitoring
   */
  startMonitoring() {
    // Monitor stealth health every 30 seconds
    setInterval(() => {
      this.monitorStealthHealth();
    }, 30000);
    
    // Monitor session health every 5 minutes
    setInterval(() => {
      this.monitorSessionHealth();
    }, 300000);
  }

  /**
   * Monitor stealth health
   */
  monitorStealthHealth() {
    if (!this.isActive) return;
    
    const successRate = this.stealthMetrics.totalRequests > 0 ? 
                       this.stealthMetrics.successfulRequests / this.stealthMetrics.totalRequests : 1;
    
    // If success rate drops below 70%, enable aggressive mode
    if (successRate < 0.7 && !this.stealthConfig.aggressiveMode) {
      console.log('[StealthCoordinator] Low success rate detected, enabling aggressive mode');
      this.enableAggressiveMode();
    }
    
    // If too many recent detections, rotate session
    const recentDetections = this.stealthMetrics.lastDetection && 
                           (Date.now() - this.stealthMetrics.lastDetection) < 300000; // 5 minutes
    
    if (recentDetections && this.stealthMetrics.detectionEvents > 3) {
      console.log('[StealthCoordinator] Multiple recent detections, rotating session');
      this.sessionManager.forceRotation();
    }
  }

  /**
   * Monitor session health
   */
  monitorSessionHealth() {
    if (!this.sessionManager) return;
    
    const sessionStats = this.sessionManager.getSessionStats();
    
    if (sessionStats) {
      // Rotate session if it's getting old or has high detection score
      if (sessionStats.age > 3600000 || sessionStats.detectionScore > 5) {
        console.log('[StealthCoordinator] Session health check triggered rotation');
        this.sessionManager.forceRotation();
      }
    }
  }

  /**
   * Handle page unload
   */
  handlePageUnload() {
    // Save current state
    this.saveStealthState();
    
    // Stop all operations
    this.stopStealth();
  }

  /**
   * Handle visibility change
   */
  handleVisibilityChange() {
    if (document.hidden) {
      // Page hidden - pause behavioral simulation
      if (this.behaviorSimulator && this.behaviorSimulator.isActive) {
        this.behaviorSimulator.stopSimulation();
      }
    } else {
      // Page visible - resume behavioral simulation
      if (this.isActive && this.stealthConfig.behaviorSimulation) {
        this.behaviorSimulator.startSimulation(this.getCurrentBehaviorType());
      }
    }
  }

  /**
   * Handle network status change
   */
  handleNetworkChange(isOnline) {
    console.log(`[StealthCoordinator] Network status changed: ${isOnline ? 'online' : 'offline'}`);
    
    if (!isOnline) {
      // Switch to cache-only mode
      this.stealthConfig.cacheEnabled = true;
    } else {
      // Resume normal operations
      if (this.operationQueue.length > 0) {
        this.processOperationQueue();
      }
    }
  }

  /**
   * Save stealth state
   */
  saveStealthState() {
    try {
      const state = {
        metrics: this.stealthMetrics,
        config: this.stealthConfig,
        timestamp: Date.now()
      };
      
      localStorage.setItem('stealth_coordinator_state', JSON.stringify(state));
    } catch (error) {
      console.error('[StealthCoordinator] Failed to save state:', error);
    }
  }

  /**
   * Load stealth state
   */
  loadStealthState() {
    try {
      const saved = localStorage.getItem('stealth_coordinator_state');
      if (saved) {
        const state = JSON.parse(saved);
        
        // Only load if recent (less than 1 hour old)
        if (Date.now() - state.timestamp < 3600000) {
          this.stealthMetrics = { ...this.stealthMetrics, ...state.metrics };
          this.stealthConfig = { ...this.stealthConfig, ...state.config };
        }
      }
    } catch (error) {
      console.error('[StealthCoordinator] Failed to load state:', error);
    }
  }

  /**
   * Get comprehensive stealth status
   */
  getStealthStatus() {
    return {
      isInitialized: this.isInitialized,
      isActive: this.isActive,
      config: { ...this.stealthConfig },
      metrics: { ...this.stealthMetrics },
      activeOperations: this.activeOperations.size,
      queuedOperations: this.operationQueue.length,
      antiDetection: this.antiDetectionService ? this.antiDetectionService.getStealthStatus() : null,
      session: this.sessionManager ? this.sessionManager.getSessionStats() : null,
      behavior: this.behaviorSimulator ? this.behaviorSimulator.getBehaviorStats() : null
    };
  }

  /**
   * Update stealth configuration
   */
  updateConfig(newConfig) {
    this.stealthConfig = { ...this.stealthConfig, ...newConfig };
    
    // Apply config changes to services
    if (this.behaviorSimulator && newConfig.behaviorSimulation !== undefined) {
      if (newConfig.behaviorSimulation && this.isActive) {
        this.behaviorSimulator.startSimulation();
      } else if (!newConfig.behaviorSimulation) {
        this.behaviorSimulator.stopSimulation();
      }
    }
    
    console.log('[StealthCoordinator] Configuration updated');
  }

  /**
   * Sleep utility function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Destroy stealth coordinator
   */
  destroy() {
    console.log('[StealthCoordinator] Destroying stealth coordinator');
    
    this.stopStealth();
    
    if (this.antiDetectionService) {
      // Anti-detection service doesn't have destroy method, but we can reset it
      this.antiDetectionService.resetSession();
    }
    
    if (this.sessionManager) {
      this.sessionManager.destroy();
    }
    
    if (this.behaviorSimulator) {
      this.behaviorSimulator.destroy();
    }
    
    this.saveStealthState();
    
    this.isInitialized = false;
    this.isActive = false;
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StealthCoordinator;
} else {
  window.StealthCoordinator = StealthCoordinator;
}