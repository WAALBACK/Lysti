/**
 * Invisible Scraping Integration
 * Integrates invisible background scraping with existing content scripts
 * Operates completely silently without any user awareness
 */

class InvisibleScrapingIntegration {
  constructor() {
    this.invisibleScraper = null;
    this.orchestrator = null;
    this.sessionManager = null;
    this.antiDetection = null;
    this.isInitialized = false;
    this.currentDomain = window.location.hostname;
    
    this.initializeInvisibleIntegration();
  }

  /**
   * Initialize invisible integration
   */
  async initializeInvisibleIntegration() {
    if (this.isInitialized) return;
    
    try {
      // Load required services invisibly
      await this.loadInvisibleServices();
      
      // Initialize invisible scraping
      await this.initializeInvisibleScraping();
      
      // Setup invisible monitoring
      this.setupInvisibleMonitoring();
      
      // Register invisible event handlers
      this.registerInvisibleEventHandlers();
      
      this.isInitialized = true;
      
    } catch (error) {
      // Silent error handling - no user notification
      this.recordInvisibleError('initialization', error);
    }
  }

  /**
   * Load invisible services
   */
  async loadInvisibleServices() {
    try {
      // Import invisible background scraper
      if (typeof InvisibleBackgroundScraper === 'undefined') {
        await this.loadScript('invisibleBackgroundScraper.js');
      }
      
      // Import orchestrator if available
      if (typeof InvisibleScrapingOrchestrator === 'undefined') {
        await this.loadScript('invisibleScrapingOrchestrator.js');
      }
      
      // Import session manager if available
      if (typeof StealthSessionManager === 'undefined') {
        await this.loadScript('stealthSessionManager.js');
      }
      
      // Import anti-detection service if available
      if (typeof AntiDetectionService === 'undefined') {
        await this.loadScript('antiDetectionService.js');
      }
      
    } catch (error) {
      this.recordInvisibleError('service_loading', error);
    }
  }

  /**
   * Load script invisibly
   */
  loadScript(filename) {
    return new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL(`services/${filename}`);
      script.onload = resolve;
      script.onerror = reject;
      
      // Add to head invisibly
      document.head.appendChild(script);
      
      // Remove script element after loading to maintain invisibility
      setTimeout(() => {
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      }, 1000);
    });
  }

  /**
   * Initialize invisible scraping
   */
  async initializeInvisibleScraping() {
    try {
      // Initialize invisible background scraper
      this.invisibleScraper = new InvisibleBackgroundScraper();
      
      // Initialize orchestrator if available
      if (typeof InvisibleScrapingOrchestrator !== 'undefined') {
        this.orchestrator = new InvisibleScrapingOrchestrator();
      }
      
      // Initialize session manager if available
      if (typeof StealthSessionManager !== 'undefined') {
        this.sessionManager = new StealthSessionManager();
      }
      
      // Initialize anti-detection service if available
      if (typeof AntiDetectionService !== 'undefined') {
        this.antiDetection = new AntiDetectionService();
      }
      
      // Start invisible operations
      await this.startInvisibleOperations();
      
    } catch (error) {
      this.recordInvisibleError('scraping_initialization', error);
    }
  }

  /**
   * Start invisible operations
   */
  async startInvisibleOperations() {
    try {
      // Check if current domain is supported
      if (await this.isSupportedDomain(this.currentDomain)) {
        
        // Start invisible scraping for current domain
        await this.startInvisibleScrapingForCurrentDomain();
        
        // Setup invisible data synchronization
        this.setupInvisibleDataSync();
        
        // Start invisible monitoring
        this.startInvisibleMonitoring();
      }
      
    } catch (error) {
      this.recordInvisibleError('operations_start', error);
    }
  }

  /**
   * Check if domain is supported for invisible scraping
   */
  async isSupportedDomain(domain) {
    const supportedDomains = [
      'jumia.com.ng', 'jumia.co.ke', 'jumia.ug', 'jumia.ci',
      'jumia.com.eg', 'jumia.com.gh', 'jumia.sn', 'jumia.ma', 'jumia.com.dz'
    ];
    
    return supportedDomains.some(supportedDomain => 
      domain.includes(supportedDomain) || supportedDomain.includes(domain)
    );
  }

  /**
   * Start invisible scraping for current domain
   */
  async startInvisibleScrapingForCurrentDomain() {
    try {
      if (this.invisibleScraper) {
        // Activate invisible scraping
        await this.invisibleScraper.activateInvisibleScrapingForDomain(this.currentDomain);
      }
      
      if (this.orchestrator) {
        // Create invisible session in orchestrator
        const sessionConfig = {
          domain: this.currentDomain,
          type: this.determineDomainType(this.currentDomain),
          priority: 'high'
        };
        
        const sessionId = this.orchestrator.createInvisibleSession(sessionConfig);
        await this.orchestrator.executeInvisibleSession(sessionId);
      }
      
    } catch (error) {
      this.recordInvisibleError('domain_scraping_start', error);
    }
  }

  /**
   * Determine domain type for scraping
   */
  determineDomainType(domain) {
    if (domain.includes('vendor') || domain.includes('seller') || 
        window.location.pathname.includes('vendor') || 
        window.location.pathname.includes('seller')) {
      return 'vendorcenter';
    }
    return 'marketplace';
  }

  /**
   * Setup invisible monitoring
   */
  setupInvisibleMonitoring() {
    // Monitor for page changes invisibly
    this.setupInvisiblePageChangeMonitoring();
    
    // Monitor for authentication changes invisibly
    this.setupInvisibleAuthMonitoring();
    
    // Monitor for content changes invisibly
    this.setupInvisibleContentMonitoring();
  }

  /**
   * Setup invisible page change monitoring
   */
  setupInvisiblePageChangeMonitoring() {
    // Monitor URL changes without any visual indication
    let lastUrl = window.location.href;
    
    const checkUrlChange = () => {
      const currentUrl = window.location.href;
      if (currentUrl !== lastUrl) {
        lastUrl = currentUrl;
        this.handleInvisiblePageChange(currentUrl);
      }
    };
    
    // Check every 2 seconds invisibly
    setInterval(checkUrlChange, 2000);
    
    // Also monitor popstate events
    window.addEventListener('popstate', () => {
      setTimeout(() => checkUrlChange(), 100);
    }, true);
  }

  /**
   * Handle invisible page change
   */
  async handleInvisiblePageChange(newUrl) {
    try {
      const newDomain = new URL(newUrl).hostname;
      
      if (newDomain !== this.currentDomain) {
        this.currentDomain = newDomain;
        
        // Check if new domain is supported
        if (await this.isSupportedDomain(newDomain)) {
          await this.startInvisibleScrapingForCurrentDomain();
        }
      } else {
        // Same domain, different page - trigger scraping update
        await this.updateInvisibleScrapingForPageChange(newUrl);
      }
      
    } catch (error) {
      this.recordInvisibleError('page_change_handling', error);
    }
  }

  /**
   * Update invisible scraping for page change
   */
  async updateInvisibleScrapingForPageChange(newUrl) {
    try {
      if (this.invisibleScraper) {
        // Trigger new scraping session for the new page
        await this.invisibleScraper.checkForSupportedDomains();
      }
      
    } catch (error) {
      this.recordInvisibleError('page_change_update', error);
    }
  }

  /**
   * Setup invisible authentication monitoring
   */
  setupInvisibleAuthMonitoring() {
    // Monitor for login/logout events invisibly
    const checkAuthState = () => {
      this.checkInvisibleAuthState();
    };
    
    // Check every 30 seconds
    setInterval(checkAuthState, 30000);
    
    // Monitor for storage changes that might indicate auth changes
    window.addEventListener('storage', (event) => {
      if (event.key && (event.key.includes('auth') || event.key.includes('session') || event.key.includes('token'))) {
        setTimeout(checkAuthState, 1000);
      }
    });
  }

  /**
   * Check invisible authentication state
   */
  async checkInvisibleAuthState() {
    try {
      const authIndicators = [
        'session_token', 'auth_token', 'user_id', 'logged_in',
        'access_token', 'refresh_token', 'jwt_token'
      ];
      
      let isAuthenticated = false;
      
      // Check localStorage
      for (const indicator of authIndicators) {
        if (localStorage.getItem(indicator)) {
          isAuthenticated = true;
          break;
        }
      }
      
      // Check sessionStorage
      if (!isAuthenticated) {
        for (const indicator of authIndicators) {
          if (sessionStorage.getItem(indicator)) {
            isAuthenticated = true;
            break;
          }
        }
      }
      
      // Check cookies
      if (!isAuthenticated) {
        const cookies = document.cookie.split(';');
        for (const cookie of cookies) {
          const [name] = cookie.trim().split('=');
          if (authIndicators.some(indicator => name.toLowerCase().includes(indicator))) {
            isAuthenticated = true;
            break;
          }
        }
      }
      
      // Handle auth state change invisibly
      await this.handleInvisibleAuthStateChange(isAuthenticated);
      
    } catch (error) {
      this.recordInvisibleError('auth_state_check', error);
    }
  }

  /**
   * Handle invisible authentication state change
   */
  async handleInvisibleAuthStateChange(isAuthenticated) {
    try {
      if (this.sessionManager) {
        // Update session manager with auth state
        const currentSession = this.sessionManager.getCurrentSession();
        if (currentSession) {
          currentSession.authState = isAuthenticated;
        }
        
        // If logged out, rotate session for stealth
        if (!isAuthenticated) {
          await this.sessionManager.forceRotation();
        }
      }
      
      // Adjust scraping behavior based on auth state
      if (isAuthenticated && this.invisibleScraper) {
        // Authenticated - can scrape VendorCenter data
        await this.invisibleScraper.activateInvisibleScrapingForDomain(this.currentDomain);
      }
      
    } catch (error) {
      this.recordInvisibleError('auth_state_change', error);
    }
  }

  /**
   * Setup invisible content monitoring
   */
  setupInvisibleContentMonitoring() {
    // Monitor for dynamic content changes
    const observer = new MutationObserver((mutations) => {
      this.handleInvisibleContentChanges(mutations);
    });
    
    // Observe document changes invisibly
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: false,
      characterData: false
    });
    
    // Store observer for cleanup
    this.contentObserver = observer;
  }

  /**
   * Handle invisible content changes
   */
  handleInvisibleContentChanges(mutations) {
    try {
      let hasRelevantChanges = false;
      
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          // Check if added nodes contain scrapable content
          for (const node of mutation.addedNodes) {
            if (node.nodeType === Node.ELEMENT_NODE) {
              if (this.containsScrapableContent(node)) {
                hasRelevantChanges = true;
                break;
              }
            }
          }
        }
        
        if (hasRelevantChanges) break;
      }
      
      if (hasRelevantChanges) {
        // Trigger invisible scraping update with delay
        setTimeout(() => {
          this.triggerInvisibleContentScraping();
        }, 2000 + Math.random() * 3000); // 2-5 second delay
      }
      
    } catch (error) {
      this.recordInvisibleError('content_change_handling', error);
    }
  }

  /**
   * Check if element contains scrapable content
   */
  containsScrapableContent(element) {
    const scrapableSelectors = [
      '[data-product]', '.product-item', '.product-row',
      '[data-order]', '.order-item', '.order-row',
      '.price', '.product-name', '.product-title',
      '.rating', '.review', '.discount'
    ];
    
    for (const selector of scrapableSelectors) {
      if (element.matches && element.matches(selector)) {
        return true;
      }
      if (element.querySelector && element.querySelector(selector)) {
        return true;
      }
    }
    
    return false;
  }

  /**
   * Trigger invisible content scraping
   */
  async triggerInvisibleContentScraping() {
    try {
      if (this.invisibleScraper) {
        await this.invisibleScraper.checkForSupportedDomains();
      }
      
    } catch (error) {
      this.recordInvisibleError('content_scraping_trigger', error);
    }
  }

  /**
   * Setup invisible data synchronization
   */
  setupInvisibleDataSync() {
    // Sync data with dashboard invisibly every 5 minutes
    setInterval(() => {
      this.syncInvisibleDataWithDashboard();
    }, 300000);
    
    // Also sync on page unload (invisibly)
    window.addEventListener('beforeunload', () => {
      this.syncInvisibleDataWithDashboard();
    });
  }

  /**
   * Sync invisible data with dashboard
   */
  async syncInvisibleDataWithDashboard() {
    try {
      if (this.invisibleScraper) {
        // Trigger synchronization
        await this.invisibleScraper.synchronizeInvisibly();
      }
      
    } catch (error) {
      this.recordInvisibleError('data_sync', error);
    }
  }

  /**
   * Start invisible monitoring
   */
  startInvisibleMonitoring() {
    // Monitor performance invisibly
    setInterval(() => {
      this.monitorInvisiblePerformance();
    }, 60000); // Every minute
    
    // Monitor errors invisibly
    setInterval(() => {
      this.monitorInvisibleErrors();
    }, 120000); // Every 2 minutes
  }

  /**
   * Monitor invisible performance
   */
  monitorInvisiblePerformance() {
    try {
      const performance = {
        memoryUsage: this.getMemoryUsage(),
        activeSessions: this.getActiveSessionCount(),
        errorRate: this.getErrorRate(),
        timestamp: Date.now()
      };
      
      // Optimize if performance is degraded
      if (performance.memoryUsage > 100 || performance.errorRate > 0.1) {
        this.optimizeInvisiblePerformance();
      }
      
    } catch (error) {
      this.recordInvisibleError('performance_monitoring', error);
    }
  }

  /**
   * Get memory usage estimate
   */
  getMemoryUsage() {
    try {
      if (performance.memory) {
        return Math.round(performance.memory.usedJSHeapSize / 1024 / 1024);
      }
      return 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Get active session count
   */
  getActiveSessionCount() {
    let count = 0;
    
    if (this.invisibleScraper) {
      const status = this.invisibleScraper.getInvisibleStatus();
      count += status.activeSessions || 0;
    }
    
    if (this.orchestrator) {
      const status = this.orchestrator.getInvisibleHealthStatus();
      count += status.activeSessions || 0;
    }
    
    return count;
  }

  /**
   * Get error rate
   */
  getErrorRate() {
    // Simple error rate calculation
    const totalOperations = this.totalOperations || 1;
    const totalErrors = this.totalErrors || 0;
    
    return totalErrors / totalOperations;
  }

  /**
   * Optimize invisible performance
   */
  optimizeInvisiblePerformance() {
    try {
      // Reduce scraping frequency
      if (this.invisibleScraper) {
        // Trigger performance optimization
        this.invisibleScraper.optimizePerformanceInvisibly();
      }
      
      // Clear old data
      this.clearOldInvisibleData();
      
    } catch (error) {
      this.recordInvisibleError('performance_optimization', error);
    }
  }

  /**
   * Clear old invisible data
   */
  clearOldInvisibleData() {
    try {
      const keys = Object.keys(localStorage);
      const oldDataKeys = keys.filter(key => 
        key.startsWith('invisible_') && 
        this.isOldData(key)
      );
      
      oldDataKeys.forEach(key => {
        localStorage.removeItem(key);
      });
      
    } catch (error) {
      this.recordInvisibleError('data_cleanup', error);
    }
  }

  /**
   * Check if data is old
   */
  isOldData(key) {
    try {
      const data = localStorage.getItem(key);
      if (data) {
        const parsed = JSON.parse(data);
        const age = Date.now() - (parsed.timestamp || 0);
        return age > 86400000; // 24 hours
      }
    } catch (error) {
      return true; // Consider corrupted data as old
    }
    return false;
  }

  /**
   * Monitor invisible errors
   */
  monitorInvisibleErrors() {
    try {
      // Check error rates and patterns
      const errorCount = this.totalErrors || 0;
      const recentErrors = this.getRecentErrors();
      
      if (recentErrors.length > 10) {
        // Too many recent errors - trigger recovery
        this.triggerInvisibleRecovery();
      }
      
    } catch (error) {
      this.recordInvisibleError('error_monitoring', error);
    }
  }

  /**
   * Get recent errors
   */
  getRecentErrors() {
    const recentErrors = [];
    const oneHourAgo = Date.now() - 3600000;
    
    try {
      const errorLog = localStorage.getItem('invisible_error_log');
      if (errorLog) {
        const errors = JSON.parse(errorLog);
        return errors.filter(error => error.timestamp > oneHourAgo);
      }
    } catch (error) {
      // Silent error handling
    }
    
    return recentErrors;
  }

  /**
   * Trigger invisible recovery
   */
  async triggerInvisibleRecovery() {
    try {
      // Reset all services
      if (this.sessionManager) {
        await this.sessionManager.forceRotation();
      }
      
      if (this.antiDetection) {
        await this.antiDetection.resetSession();
      }
      
      // Clear error state
      this.totalErrors = 0;
      localStorage.removeItem('invisible_error_log');
      
    } catch (error) {
      this.recordInvisibleError('recovery', error);
    }
  }

  /**
   * Register invisible event handlers
   */
  registerInvisibleEventHandlers() {
    // Handle messages from background script invisibly
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleInvisibleMessage(message, sender, sendResponse);
    });
    
    // Handle visibility changes invisibly
    document.addEventListener('visibilitychange', () => {
      this.handleInvisibleVisibilityChange();
    });
    
    // Handle focus changes invisibly
    window.addEventListener('focus', () => {
      this.handleInvisibleFocusChange(true);
    });
    
    window.addEventListener('blur', () => {
      this.handleInvisibleFocusChange(false);
    });
  }

  /**
   * Handle invisible messages
   */
  handleInvisibleMessage(message, sender, sendResponse) {
    try {
      if (message.type === 'INVISIBLE_SCRAPING_STATUS') {
        const status = this.getInvisibleIntegrationStatus();
        sendResponse({ status });
      } else if (message.type === 'INVISIBLE_SCRAPING_STOP') {
        this.stopInvisibleOperations();
        sendResponse({ success: true });
      } else if (message.type === 'INVISIBLE_SCRAPING_START') {
        this.startInvisibleOperations();
        sendResponse({ success: true });
      }
    } catch (error) {
      this.recordInvisibleError('message_handling', error);
      sendResponse({ error: error.message });
    }
  }

  /**
   * Handle invisible visibility change
   */
  handleInvisibleVisibilityChange() {
    try {
      if (document.hidden) {
        // Page is hidden - reduce activity
        this.reduceInvisibleActivity();
      } else {
        // Page is visible - resume normal activity
        this.resumeInvisibleActivity();
      }
    } catch (error) {
      this.recordInvisibleError('visibility_change', error);
    }
  }

  /**
   * Handle invisible focus change
   */
  handleInvisibleFocusChange(hasFocus) {
    try {
      if (hasFocus) {
        // Window has focus - normal operation
        this.resumeInvisibleActivity();
      } else {
        // Window lost focus - reduce activity
        this.reduceInvisibleActivity();
      }
    } catch (error) {
      this.recordInvisibleError('focus_change', error);
    }
  }

  /**
   * Reduce invisible activity
   */
  reduceInvisibleActivity() {
    // Reduce scraping frequency when not visible/focused
    this.activityReduced = true;
  }

  /**
   * Resume invisible activity
   */
  resumeInvisibleActivity() {
    // Resume normal scraping frequency
    this.activityReduced = false;
  }

  /**
   * Record invisible error
   */
  recordInvisibleError(type, error) {
    try {
      this.totalErrors = (this.totalErrors || 0) + 1;
      
      const errorEntry = {
        type,
        message: error.message || error,
        timestamp: Date.now(),
        stack: error.stack
      };
      
      // Store in localStorage invisibly
      const errorLog = localStorage.getItem('invisible_error_log');
      const errors = errorLog ? JSON.parse(errorLog) : [];
      errors.push(errorEntry);
      
      // Keep only recent errors
      const recentErrors = errors.filter(e => Date.now() - e.timestamp < 86400000);
      localStorage.setItem('invisible_error_log', JSON.stringify(recentErrors));
      
    } catch (storageError) {
      // Silent error handling for storage errors
    }
  }

  /**
   * Get invisible integration status
   */
  getInvisibleIntegrationStatus() {
    return {
      isInitialized: this.isInitialized,
      currentDomain: this.currentDomain,
      activeSessions: this.getActiveSessionCount(),
      totalErrors: this.totalErrors || 0,
      activityReduced: this.activityReduced || false,
      services: {
        invisibleScraper: !!this.invisibleScraper,
        orchestrator: !!this.orchestrator,
        sessionManager: !!this.sessionManager,
        antiDetection: !!this.antiDetection
      }
    };
  }

  /**
   * Stop invisible operations
   */
  stopInvisibleOperations() {
    try {
      if (this.invisibleScraper) {
        this.invisibleScraper.stopInvisibleOperations();
      }
      
      if (this.orchestrator) {
        this.orchestrator.stopInvisibleOperations();
      }
      
      if (this.sessionManager) {
        this.sessionManager.destroy();
      }
      
      if (this.contentObserver) {
        this.contentObserver.disconnect();
      }
      
      this.isInitialized = false;
      
    } catch (error) {
      this.recordInvisibleError('operations_stop', error);
    }
  }
}

// Initialize invisible scraping integration when script loads
if (typeof window !== 'undefined') {
  // Initialize with delay to ensure page is ready
  setTimeout(() => {
    window.invisibleScrapingIntegration = new InvisibleScrapingIntegration();
  }, 2000 + Math.random() * 3000); // 2-5 second delay
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { InvisibleScrapingIntegration };
}