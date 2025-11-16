/**
 * Invisible Scraping Coordinator
 * Coordinates between orchestrator, session manager, and scraping services
 * Ensures complete invisibility while managing all scraping operations
 */

class InvisibleScrapingCoordinator {
  constructor() {
    this.orchestrator = null;
    this.sessionManager = null;
    this.isInitialized = false;
    this.activeCoordinations = new Map();
    this.coordinationHistory = [];
    
    this.initializeInvisibleCoordination();
  }

  /**
   * Initialize invisible coordination system
   */
  async initializeInvisibleCoordination() {
    if (this.isInitialized) return;
    
    try {
      // Import and initialize orchestrator
      const { InvisibleScrapingOrchestrator } = await import('./invisibleScrapingOrchestrator.js');
      this.orchestrator = new InvisibleScrapingOrchestrator();
      
      // Import and initialize session manager
      const { InvisibleSessionManager } = await import('./invisibleSessionManager.js');
      this.sessionManager = new InvisibleSessionManager();
      
      this.isInitialized = true;
      
      // Start invisible coordination processes
      this.startInvisibleCoordinationProcesses();
      
    } catch (error) {
      // Silent error handling - no user notification
      this.handleInvisibleInitializationError(error);
    }
  }

  /**
   * Start invisible coordination processes
   */
  startInvisibleCoordinationProcesses() {
    // Start coordination monitoring
    this.startCoordinationMonitoring();
    
    // Start automatic domain detection and scraping
    this.startAutomaticDomainDetection();
    
    // Start health monitoring coordination
    this.startHealthMonitoringCoordination();
  }

  /**
   * Coordinate invisible VendorCenter scraping
   */
  async coordinateInvisibleVendorCenterScraping(config = {}) {
    if (!this.isInitialized) {
      await this.initializeInvisibleCoordination();
    }
    
    const coordinationId = this.generateCoordinationId();
    
    try {
      // Create session through session manager
      const sessionId = this.sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: config.domain || window.location.hostname,
        userId: config.userId,
        priority: config.priority || 'high',
        rateLimit: config.rateLimit || 8
      });
      
      // Schedule through orchestrator
      const scheduleId = this.orchestrator.scheduleInvisibleScraping({
        type: 'vendorcenter',
        domain: config.domain || window.location.hostname,
        priority: config.priority || 'high',
        interval: config.interval || 180000, // 3 minutes
        maxRetries: 3
      });
      
      // Track coordination
      this.activeCoordinations.set(coordinationId, {
        sessionId,
        scheduleId,
        type: 'vendorcenter',
        startTime: Date.now(),
        status: 'active'
      });
      
      // Update session status
      this.sessionManager.updateInvisibleSessionStatus(sessionId, 'active', 'scraping');
      
      // Execute initial scraping
      const result = await this.executeCoordinatedScraping(sessionId, 'vendorcenter');
      
      return {
        coordinationId,
        sessionId,
        scheduleId,
        result
      };
      
    } catch (error) {
      this.handleInvisibleCoordinationError(coordinationId, error);
      return null;
    }
  }

  /**
   * Coordinate invisible marketplace scraping
   */
  async coordinateInvisibleMarketplaceScraping(config = {}) {
    if (!this.isInitialized) {
      await this.initializeInvisibleCoordination();
    }
    
    const coordinationId = this.generateCoordinationId();
    
    try {
      // Create session through session manager
      const sessionId = this.sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: config.domain || window.location.hostname,
        userId: config.userId,
        priority: config.priority || 'medium',
        rateLimit: config.rateLimit || 6
      });
      
      // Schedule through orchestrator
      const scheduleId = this.orchestrator.scheduleInvisibleScraping({
        type: 'marketplace',
        domain: config.domain || window.location.hostname,
        priority: config.priority || 'medium',
        interval: config.interval || 300000, // 5 minutes
        maxRetries: 3
      });
      
      // Track coordination
      this.activeCoordinations.set(coordinationId, {
        sessionId,
        scheduleId,
        type: 'marketplace',
        startTime: Date.now(),
        status: 'active'
      });
      
      // Update session status
      this.sessionManager.updateInvisibleSessionStatus(sessionId, 'active', 'scraping');
      
      // Execute initial scraping
      const result = await this.executeCoordinatedScraping(sessionId, 'marketplace');
      
      return {
        coordinationId,
        sessionId,
        scheduleId,
        result
      };
      
    } catch (error) {
      this.handleInvisibleCoordinationError(coordinationId, error);
      return null;
    }
  }

  /**
   * Execute coordinated scraping
   */
  async executeCoordinatedScraping(sessionId, type) {
    const startTime = Date.now();
    
    try {
      let result;
      
      if (type === 'vendorcenter') {
        result = await this.executeVendorCenterScraping(sessionId);
      } else if (type === 'marketplace') {
        result = await this.executeMarketplaceScraping(sessionId);
      }
      
      // Record performance metrics
      const responseTime = Date.now() - startTime;
      this.sessionManager.recordInvisiblePerformanceMetric(sessionId, {
        responseTime,
        itemsScraped: result?.itemsScraped || 0
      });
      
      // Update session progress
      this.sessionManager.updateInvisibleSessionProgress(sessionId, 100, 'Scraping completed');
      this.sessionManager.updateInvisibleSessionStatus(sessionId, 'completed');
      
      return result;
      
    } catch (error) {
      // Handle error through session manager
      this.sessionManager.handleInvisibleSessionError(sessionId, error, 'high');
      throw error;
    }
  }

  /**
   * Execute VendorCenter scraping
   */
  async executeVendorCenterScraping(sessionId) {
    // Import VendorCenter scraper
    const { VendorCenterScraper } = await import('../content/vendorcenter-scraper.js');
    const scraper = new VendorCenterScraper({ invisible: true });
    
    // Update progress
    this.sessionManager.updateInvisibleSessionProgress(sessionId, 10, 'Initializing VendorCenter scraper');
    
    // Execute scraping with stealth measures
    const result = await scraper.scrapeInvisibly({
      onProgress: (progress, details) => {
        this.sessionManager.updateInvisibleSessionProgress(sessionId, 10 + (progress * 0.8), details);
      },
      onError: (error) => {
        this.sessionManager.handleInvisibleSessionError(sessionId, error, 'medium');
      }
    });
    
    return result;
  }

  /**
   * Execute marketplace scraping
   */
  async executeMarketplaceScraping(sessionId) {
    // Import marketplace scraper
    const { MarketplaceScraper } = await import('../content/marketplace-scraper.js');
    const scraper = new MarketplaceScraper({ invisible: true });
    
    // Update progress
    this.sessionManager.updateInvisibleSessionProgress(sessionId, 10, 'Initializing marketplace scraper');
    
    // Execute scraping with stealth measures
    const result = await scraper.scrapeInvisibly({
      onProgress: (progress, details) => {
        this.sessionManager.updateInvisibleSessionProgress(sessionId, 10 + (progress * 0.8), details);
      },
      onError: (error) => {
        this.sessionManager.handleInvisibleSessionError(sessionId, error, 'medium');
      }
    });
    
    return result;
  }

  /**
   * Start coordination monitoring
   */
  startCoordinationMonitoring() {
    setInterval(() => {
      this.monitorActiveCoordinations();
    }, 45000); // Monitor every 45 seconds
  }

  /**
   * Monitor active coordinations
   */
  monitorActiveCoordinations() {
    const now = Date.now();
    
    for (const [coordinationId, coordination] of this.activeCoordinations) {
      // Check session status
      const sessionStatus = this.sessionManager.getInvisibleSessionStatus(coordination.sessionId);
      
      if (sessionStatus) {
        // Update coordination status based on session
        if (sessionStatus.status === 'completed' || sessionStatus.status === 'failed') {
          coordination.status = sessionStatus.status;
          coordination.endTime = now;
          
          // Move to history
          this.moveCoordinationToHistory(coordinationId);
        }
        
        // Check for stalled coordinations
        if (coordination.status === 'active' && 
            now - coordination.startTime > 600000) { // 10 minutes
          this.handleStalledCoordination(coordinationId);
        }
      }
    }
  }

  /**
   * Start automatic domain detection
   */
  startAutomaticDomainDetection() {
    // Monitor for domain changes
    let currentDomain = window.location.hostname;
    
    setInterval(() => {
      const newDomain = window.location.hostname;
      
      if (newDomain !== currentDomain) {
        currentDomain = newDomain;
        this.handleInvisibleDomainChange(newDomain);
      }
    }, 5000); // Check every 5 seconds
    
    // Initial domain detection
    this.handleInvisibleDomainChange(currentDomain);
  }

  /**
   * Handle invisible domain change
   */
  async handleInvisibleDomainChange(domain) {
    // Check if domain is a Jumia domain
    const jumiaRegions = {
      'jumia.com.ng': 'nigeria',
      'jumia.co.ke': 'kenya',
      'jumia.ug': 'uganda',
      'jumia.ci': 'ivory-coast',
      'jumia.com.eg': 'egypt',
      'jumia.com.gh': 'ghana',
      'jumia.sn': 'senegal',
      'jumia.ma': 'morocco',
      'jumia.com.dz': 'algeria'
    };
    
    if (jumiaRegions[domain]) {
      // Start marketplace scraping for this region
      await this.coordinateInvisibleMarketplaceScraping({
        domain,
        priority: 'medium',
        interval: 300000 // 5 minutes
      });
    }
    
    // Check for VendorCenter
    if (domain.includes('jumia') && window.location.pathname.includes('vendor')) {
      // Start VendorCenter scraping
      await this.coordinateInvisibleVendorCenterScraping({
        domain,
        priority: 'high',
        interval: 180000 // 3 minutes
      });
    }
  }

  /**
   * Start health monitoring coordination
   */
  startHealthMonitoringCoordination() {
    setInterval(() => {
      this.coordinateHealthMonitoring();
    }, 120000); // Every 2 minutes
  }

  /**
   * Coordinate health monitoring
   */
  coordinateHealthMonitoring() {
    // Get orchestrator health
    const orchestratorHealth = this.orchestrator?.getInvisibleHealthStatus();
    
    // Get session manager health
    const sessionManagerHealth = this.sessionManager?.getInvisiblePerformanceSummary();
    
    // Combine health metrics
    const combinedHealth = {
      orchestrator: orchestratorHealth,
      sessionManager: sessionManagerHealth,
      coordinator: {
        activeCoordinations: this.activeCoordinations.size,
        historySize: this.coordinationHistory.length,
        isInitialized: this.isInitialized
      },
      timestamp: Date.now()
    };
    
    // Store health data invisibly (no user notification)
    this.storeInvisibleHealthData(combinedHealth);
  }

  /**
   * Store invisible health data
   */
  storeInvisibleHealthData(healthData) {
    // Store in browser storage invisibly
    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.set({
          'invisible_scraping_health': healthData
        });
      }
    } catch (error) {
      // Silent error handling
    }
  }

  /**
   * Handle stalled coordination
   */
  handleStalledCoordination(coordinationId) {
    const coordination = this.activeCoordinations.get(coordinationId);
    if (!coordination) return;
    
    coordination.status = 'stalled';
    
    // Try to recover the session
    this.sessionManager.handleInvisibleSessionError(
      coordination.sessionId,
      new Error('Coordination stalled'),
      'high'
    );
  }

  /**
   * Move coordination to history
   */
  moveCoordinationToHistory(coordinationId) {
    const coordination = this.activeCoordinations.get(coordinationId);
    if (!coordination) return;
    
    this.coordinationHistory.push({
      ...coordination,
      archivedAt: Date.now()
    });
    
    this.activeCoordinations.delete(coordinationId);
    
    // Keep only last 50 history entries
    if (this.coordinationHistory.length > 50) {
      this.coordinationHistory.shift();
    }
  }

  /**
   * Handle invisible coordination error
   */
  handleInvisibleCoordinationError(coordinationId, error) {
    const coordination = this.activeCoordinations.get(coordinationId);
    if (coordination) {
      coordination.status = 'error';
      coordination.error = {
        message: error.message,
        timestamp: Date.now()
      };
    }
    
    // Silent error handling - no user notification
  }

  /**
   * Handle invisible initialization error
   */
  handleInvisibleInitializationError(error) {
    // Silent error handling - no user notification
    // Could store error for debugging purposes
    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        chrome.storage.local.set({
          'invisible_scraping_init_error': {
            message: error.message,
            timestamp: Date.now()
          }
        });
      }
    } catch (storageError) {
      // Even more silent error handling
    }
  }

  /**
   * Generate coordination ID
   */
  generateCoordinationId() {
    return `coord_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get invisible coordination status (internal use only)
   */
  getInvisibleCoordinationStatus() {
    return {
      isInitialized: this.isInitialized,
      activeCoordinations: this.activeCoordinations.size,
      historySize: this.coordinationHistory.length,
      orchestratorActive: this.orchestrator?.isActive || false,
      sessionManagerActive: this.sessionManager?.isMonitoring || false
    };
  }

  /**
   * Shutdown invisible coordination
   */
  shutdownInvisibleCoordination() {
    // Shutdown orchestrator
    if (this.orchestrator) {
      this.orchestrator.stopInvisibleOperations();
    }
    
    // Shutdown session manager
    if (this.sessionManager) {
      this.sessionManager.shutdownInvisible();
    }
    
    // Clear coordination data
    this.activeCoordinations.clear();
    this.coordinationHistory.length = 0;
    this.isInitialized = false;
  }
}

// Auto-initialize when loaded (completely invisible)
let globalInvisibleCoordinator = null;

// Initialize invisibly when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    globalInvisibleCoordinator = new InvisibleScrapingCoordinator();
  });
} else {
  globalInvisibleCoordinator = new InvisibleScrapingCoordinator();
}

// Export for use in extension
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { InvisibleScrapingCoordinator };
} else if (typeof window !== 'undefined') {
  window.InvisibleScrapingCoordinator = InvisibleScrapingCoordinator;
  window.globalInvisibleCoordinator = globalInvisibleCoordinator;
}