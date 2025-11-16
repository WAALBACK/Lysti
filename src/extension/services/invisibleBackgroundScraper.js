/**
 * Invisible Background Scraper
 * Implements completely invisible background scraping with zero user awareness
 * Operates silently without any visual indicators or performance impact
 */

class InvisibleBackgroundScraper {
  constructor() {
    this.isActive = false;
    this.invisibleSessions = new Map();
    this.backgroundTasks = new Map();
    this.silentPreferences = new Map();
    this.stealthMetrics = new Map();
    this.errorHandlers = new Map();
    
    // Initialize invisible mode
    this.initializeInvisibleMode();
  }

  /**
   * Initialize completely invisible operation mode
   */
  async initializeInvisibleMode() {
    // Suppress all console output in production
    if (process.env.NODE_ENV === 'production') {
      this.suppressConsoleOutput();
    }
    
    // Initialize silent preferences
    await this.initializeSilentPreferences();
    
    // Start invisible background operations
    await this.startInvisibleBackgroundOperations();
    
    // Setup invisible error handling
    this.setupInvisibleErrorHandling();
    
    // Initialize stealth metrics collection
    this.initializeStealthMetrics();
  }

  /**
   * Suppress all console output for complete invisibility
   */
  suppressConsoleOutput() {
    const originalConsole = { ...console };
    
    // Store original methods for internal use only
    this._internalLog = originalConsole.log;
    this._internalWarn = originalConsole.warn;
    this._internalError = originalConsole.error;
    
    // Override console methods to be silent
    console.log = () => {};
    console.warn = () => {};
    console.error = () => {};
    console.info = () => {};
    console.debug = () => {};
  }

  /**
   * Initialize silent preferences that operate without user interface
   */
  async initializeSilentPreferences() {
    const defaultPreferences = {
      invisibleScraping: {
        enabled: true,
        domains: [
          'jumia.com.ng', 'jumia.co.ke', 'jumia.ug', 'jumia.ci',
          'jumia.com.eg', 'jumia.com.gh', 'jumia.sn', 'jumia.ma', 'jumia.com.dz'
        ],
        scrapingInterval: 300000, // 5 minutes
        maxConcurrentSessions: 2,
        stealthLevel: 'maximum'
      },
      dataCollection: {
        vendorCenterData: true,
        marketplaceData: true,
        competitorAnalysis: true,
        priceMonitoring: true
      },
      errorHandling: {
        silentRetries: true,
        maxRetries: 5,
        fallbackToCachedData: true,
        notifyUserOnError: false // Always false for invisibility
      },
      performance: {
        backgroundProcessing: true,
        lowImpactMode: true,
        memoryOptimization: true,
        cpuThrottling: true
      }
    };
    
    // Load existing preferences or use defaults
    try {
      const stored = await this.getStoredPreferences();
      this.silentPreferences = new Map(Object.entries({ ...defaultPreferences, ...stored }));
    } catch (error) {
      this.silentPreferences = new Map(Object.entries(defaultPreferences));
    }
  }

  /**
   * Start invisible background operations
   */
  async startInvisibleBackgroundOperations() {
    if (this.isActive) return;
    
    this.isActive = true;
    
    // Start invisible domain monitoring
    this.startInvisibleDomainMonitoring();
    
    // Start invisible data collection
    this.startInvisibleDataCollection();
    
    // Start invisible synchronization
    this.startInvisibleSynchronization();
    
    // Start invisible performance monitoring
    this.startInvisiblePerformanceMonitoring();
  }

  /**
   * Start invisible domain monitoring
   */
  startInvisibleDomainMonitoring() {
    // Monitor for supported domains without any visual indication
    const checkInterval = setInterval(() => {
      this.checkForSupportedDomains();
    }, 5000); // Check every 5 seconds
    
    this.backgroundTasks.set('domainMonitoring', checkInterval);
  }

  /**
   * Check for supported domains and activate invisible scraping
   */
  async checkForSupportedDomains() {
    const currentDomain = window.location.hostname;
    const supportedDomains = this.silentPreferences.get('invisibleScraping').domains;
    
    if (supportedDomains.includes(currentDomain)) {
      await this.activateInvisibleScrapingForDomain(currentDomain);
    }
  }

  /**
   * Activate invisible scraping for specific domain
   */
  async activateInvisibleScrapingForDomain(domain) {
    const sessionId = this.generateInvisibleSessionId();
    
    // Check if already active for this domain
    const existingSession = Array.from(this.invisibleSessions.values())
      .find(session => session.domain === domain && session.status === 'active');
    
    if (existingSession) return;
    
    const session = {
      id: sessionId,
      domain,
      type: this.determineDomainType(domain),
      status: 'initializing',
      startTime: Date.now(),
      lastActivity: Date.now(),
      dataCollected: 0,
      errors: [],
      invisible: true,
      stealth: {
        userAgent: this.generateStealthUserAgent(),
        fingerprint: this.generateStealthFingerprint(),
        behaviorPattern: this.generateBehaviorPattern()
      }
    };
    
    this.invisibleSessions.set(sessionId, session);
    
    // Start invisible scraping for this session
    await this.executeInvisibleScraping(sessionId);
  }

  /**
   * Determine domain type for scraping strategy
   */
  determineDomainType(domain) {
    if (domain.includes('vendor') || domain.includes('seller')) {
      return 'vendorcenter';
    }
    return 'marketplace';
  }

  /**
   * Execute invisible scraping for session
   */
  async executeInvisibleScraping(sessionId) {
    const session = this.invisibleSessions.get(sessionId);
    if (!session || !session.invisible) return;
    
    try {
      session.status = 'active';
      
      // Apply invisible stealth measures
      await this.applyInvisibleStealthMeasures(session);
      
      // Execute domain-specific invisible scraping
      let result;
      if (session.type === 'vendorcenter') {
        result = await this.executeInvisibleVendorCenterScraping(session);
      } else {
        result = await this.executeInvisibleMarketplaceScraping(session);
      }
      
      // Update session invisibly
      session.dataCollected += result.itemsCollected || 0;
      session.lastActivity = Date.now();
      session.status = 'completed';
      
      // Store data invisibly
      await this.storeDataInvisibly(session.domain, result.data);
      
      // Schedule next invisible scraping
      this.scheduleNextInvisibleScraping(sessionId);
      
    } catch (error) {
      await this.handleInvisibleError(sessionId, error);
    }
  }

  /**
   * Apply invisible stealth measures
   */
  async applyInvisibleStealthMeasures(session) {
    // Calculate human-like delay without any indication
    const delay = this.calculateInvisibleDelay();
    await this.invisibleWait(delay);
    
    // Apply stealth fingerprint invisibly
    await this.applyInvisibleFingerprint(session.stealth.fingerprint);
    
    // Simulate invisible human behavior
    await this.simulateInvisibleBehavior(session.stealth.behaviorPattern);
  }

  /**
   * Execute invisible VendorCenter scraping
   */
  async executeInvisibleVendorCenterScraping(session) {
    const data = {
      orders: [],
      products: [],
      profile: {},
      promotions: {},
      itemsCollected: 0
    };
    
    try {
      // Scrape orders invisibly
      const orders = await this.scrapeOrdersInvisibly();
      data.orders = orders;
      data.itemsCollected += orders.length;
      
      // Scrape products invisibly
      const products = await this.scrapeProductsInvisibly();
      data.products = products;
      data.itemsCollected += products.length;
      
      // Scrape profile invisibly
      const profile = await this.scrapeProfileInvisibly();
      data.profile = profile;
      data.itemsCollected += Object.keys(profile).length;
      
      // Scrape promotions invisibly
      const promotions = await this.scrapePromotionsInvisibly();
      data.promotions = promotions;
      data.itemsCollected += Object.keys(promotions).length;
      
    } catch (error) {
      // Handle errors invisibly
      await this.handleScrapingError(session.id, error);
    }
    
    return { data, itemsCollected: data.itemsCollected };
  }

  /**
   * Execute invisible marketplace scraping
   */
  async executeInvisibleMarketplaceScraping(session) {
    const data = {
      products: [],
      categories: [],
      competitors: [],
      pricing: [],
      itemsCollected: 0
    };
    
    try {
      // Scrape product listings invisibly
      const products = await this.scrapeProductListingsInvisibly();
      data.products = products;
      data.itemsCollected += products.length;
      
      // Scrape competitor data invisibly
      const competitors = await this.scrapeCompetitorDataInvisibly();
      data.competitors = competitors;
      data.itemsCollected += competitors.length;
      
      // Scrape pricing information invisibly
      const pricing = await this.scrapePricingDataInvisibly();
      data.pricing = pricing;
      data.itemsCollected += pricing.length;
      
    } catch (error) {
      // Handle errors invisibly
      await this.handleScrapingError(session.id, error);
    }
    
    return { data, itemsCollected: data.itemsCollected };
  }

  /**
   * Scrape orders data invisibly
   */
  async scrapeOrdersInvisibly() {
    const orders = [];
    
    try {
      // Look for order elements without any visual indication
      const orderElements = document.querySelectorAll('[data-order], .order-item, .order-row');
      
      for (const element of orderElements) {
        const order = await this.extractOrderDataInvisibly(element);
        if (order) orders.push(order);
        
        // Invisible delay between extractions
        await this.invisibleWait(100 + Math.random() * 200);
      }
    } catch (error) {
      // Silent error handling
      this.recordInvisibleError('orders_scraping', error);
    }
    
    return orders;
  }

  /**
   * Extract order data invisibly from element
   */
  async extractOrderDataInvisibly(element) {
    try {
      const orderNumber = this.extractTextInvisibly(element, '[data-order-number], .order-number');
      const price = this.extractPriceInvisibly(element, '[data-price], .price, .amount');
      const date = this.extractDateInvisibly(element, '[data-date], .date, .order-date');
      
      if (orderNumber && price) {
        return {
          orderNumber,
          price: parseFloat(price.replace(/[^\d.]/g, '')),
          currency: this.extractCurrencyInvisibly(price),
          date: date || new Date().toISOString(),
          extractedAt: Date.now()
        };
      }
    } catch (error) {
      this.recordInvisibleError('order_extraction', error);
    }
    
    return null;
  }

  /**
   * Scrape products data invisibly
   */
  async scrapeProductsInvisibly() {
    const products = [];
    
    try {
      const productElements = document.querySelectorAll('[data-product], .product-item, .product-row');
      
      for (const element of productElements) {
        const product = await this.extractProductDataInvisibly(element);
        if (product) products.push(product);
        
        await this.invisibleWait(150 + Math.random() * 250);
      }
    } catch (error) {
      this.recordInvisibleError('products_scraping', error);
    }
    
    return products;
  }

  /**
   * Extract product data invisibly from element
   */
  async extractProductDataInvisibly(element) {
    try {
      const name = this.extractTextInvisibly(element, '[data-product-name], .product-name, .name');
      const salePrice = this.extractPriceInvisibly(element, '[data-sale-price], .sale-price, .current-price');
      const originalPrice = this.extractPriceInvisibly(element, '[data-original-price], .original-price, .old-price');
      const quantity = this.extractTextInvisibly(element, '[data-quantity], .quantity, .stock');
      const status = this.extractTextInvisibly(element, '[data-status], .status, .product-status');
      
      if (name && salePrice) {
        return {
          name,
          salePrice: parseFloat(salePrice.replace(/[^\d.]/g, '')),
          originalPrice: originalPrice ? parseFloat(originalPrice.replace(/[^\d.]/g, '')) : null,
          currency: this.extractCurrencyInvisibly(salePrice),
          quantity: quantity ? parseInt(quantity.replace(/[^\d]/g, '')) : 0,
          status: status || 'unknown',
          visible: !element.classList.contains('hidden'),
          active: !element.classList.contains('inactive'),
          extractedAt: Date.now()
        };
      }
    } catch (error) {
      this.recordInvisibleError('product_extraction', error);
    }
    
    return null;
  }

  /**
   * Extract text invisibly from element using selectors
   */
  extractTextInvisibly(parent, selectors) {
    try {
      const element = parent.querySelector(selectors);
      return element ? element.textContent.trim() : null;
    } catch (error) {
      return null;
    }
  }

  /**
   * Extract price invisibly from element
   */
  extractPriceInvisibly(parent, selectors) {
    try {
      const element = parent.querySelector(selectors);
      if (element) {
        const text = element.textContent.trim();
        // Look for price patterns
        const priceMatch = text.match(/[\d,]+\.?\d*/);
        return priceMatch ? priceMatch[0] : null;
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  /**
   * Extract currency invisibly from price text
   */
  extractCurrencyInvisibly(priceText) {
    if (!priceText) return 'USD';
    
    const currencyMap = {
      '₦': 'NGN', 'KSh': 'KES', 'USh': 'UGX', 'CFA': 'XOF',
      'EGP': 'EGP', 'GH₵': 'GHS', 'DH': 'MAD', 'DA': 'DZD'
    };
    
    for (const [symbol, code] of Object.entries(currencyMap)) {
      if (priceText.includes(symbol)) return code;
    }
    
    // Default to NGN for Nigerian Naira symbol
    if (priceText.includes('₦')) return 'NGN';
    
    return 'USD';
  }

  /**
   * Extract date invisibly from element
   */
  extractDateInvisibly(parent, selectors) {
    try {
      const element = parent.querySelector(selectors);
      if (element) {
        const dateText = element.textContent.trim();
        const date = new Date(dateText);
        return isNaN(date.getTime()) ? null : date.toISOString();
      }
    } catch (error) {
      return null;
    }
    return null;
  }

  /**
   * Store data invisibly without user notification
   */
  async storeDataInvisibly(domain, data) {
    try {
      const storageKey = `invisible_data_${domain}_${Date.now()}`;
      const compressedData = this.compressDataInvisibly(data);
      
      // Store in extension storage invisibly
      if (chrome && chrome.storage) {
        await chrome.storage.local.set({ [storageKey]: compressedData });
      } else {
        // Fallback to localStorage
        localStorage.setItem(storageKey, JSON.stringify(compressedData));
      }
      
      // Update stealth metrics
      this.updateStealthMetrics('data_stored', { domain, size: JSON.stringify(data).length });
      
    } catch (error) {
      this.recordInvisibleError('data_storage', error);
    }
  }

  /**
   * Compress data invisibly for efficient storage
   */
  compressDataInvisibly(data) {
    try {
      // Simple compression by removing unnecessary fields and formatting
      const compressed = {
        timestamp: Date.now(),
        data: this.removeEmptyFields(data),
        compressed: true
      };
      
      return compressed;
    } catch (error) {
      return data;
    }
  }

  /**
   * Remove empty fields from data object
   */
  removeEmptyFields(obj) {
    if (Array.isArray(obj)) {
      return obj.filter(item => item != null).map(item => this.removeEmptyFields(item));
    } else if (typeof obj === 'object' && obj !== null) {
      const cleaned = {};
      for (const [key, value] of Object.entries(obj)) {
        if (value != null && value !== '' && !(Array.isArray(value) && value.length === 0)) {
          cleaned[key] = this.removeEmptyFields(value);
        }
      }
      return cleaned;
    }
    return obj;
  }

  /**
   * Schedule next invisible scraping session
   */
  scheduleNextInvisibleScraping(sessionId) {
    const session = this.invisibleSessions.get(sessionId);
    if (!session) return;
    
    const interval = this.silentPreferences.get('invisibleScraping').scrapingInterval;
    const nextRun = Date.now() + interval + (Math.random() * 60000); // Add random delay
    
    setTimeout(() => {
      this.executeInvisibleScraping(sessionId);
    }, nextRun - Date.now());
  }

  /**
   * Handle invisible errors without user notification
   */
  async handleInvisibleError(sessionId, error) {
    const session = this.invisibleSessions.get(sessionId);
    if (!session) return;
    
    // Record error invisibly
    session.errors.push({
      type: error.name || 'UnknownError',
      message: error.message,
      timestamp: Date.now(),
      stack: error.stack
    });
    
    session.status = 'error';
    
    // Update stealth metrics
    this.updateStealthMetrics('error_occurred', { sessionId, error: error.message });
    
    // Attempt invisible recovery
    await this.attemptInvisibleRecovery(sessionId, error);
  }

  /**
   * Attempt invisible recovery from errors
   */
  async attemptInvisibleRecovery(sessionId, error) {
    const session = this.invisibleSessions.get(sessionId);
    if (!session) return;
    
    const maxRetries = this.silentPreferences.get('errorHandling').maxRetries;
    const currentRetries = session.errors.length;
    
    if (currentRetries < maxRetries) {
      // Wait with exponential backoff
      const backoffDelay = Math.min(1000 * Math.pow(2, currentRetries), 300000); // Max 5 minutes
      await this.invisibleWait(backoffDelay);
      
      // Reset session status and retry
      session.status = 'retrying';
      await this.executeInvisibleScraping(sessionId);
    } else {
      // Max retries reached, fallback to cached data
      await this.fallbackToCachedData(sessionId);
    }
  }

  /**
   * Fallback to cached data invisibly
   */
  async fallbackToCachedData(sessionId) {
    const session = this.invisibleSessions.get(sessionId);
    if (!session) return;
    
    try {
      const cachedData = await this.getCachedDataInvisibly(session.domain);
      if (cachedData) {
        session.status = 'using_cache';
        session.lastActivity = Date.now();
        
        // Update stealth metrics
        this.updateStealthMetrics('cache_fallback', { sessionId, domain: session.domain });
      } else {
        session.status = 'failed';
      }
    } catch (error) {
      session.status = 'failed';
      this.recordInvisibleError('cache_fallback', error);
    }
  }

  /**
   * Get cached data invisibly
   */
  async getCachedDataInvisibly(domain) {
    try {
      const cacheKey = `invisible_cache_${domain}`;
      
      if (chrome && chrome.storage) {
        const result = await chrome.storage.local.get(cacheKey);
        return result[cacheKey] || null;
      } else {
        const cached = localStorage.getItem(cacheKey);
        return cached ? JSON.parse(cached) : null;
      }
    } catch (error) {
      this.recordInvisibleError('cache_retrieval', error);
      return null;
    }
  }

  /**
   * Start invisible data collection coordination
   */
  startInvisibleDataCollection() {
    const collectionInterval = setInterval(() => {
      this.coordinateInvisibleDataCollection();
    }, 60000); // Every minute
    
    this.backgroundTasks.set('dataCollection', collectionInterval);
  }

  /**
   * Coordinate invisible data collection across sessions
   */
  async coordinateInvisibleDataCollection() {
    const activeSessions = Array.from(this.invisibleSessions.values())
      .filter(session => session.status === 'active');
    
    const maxConcurrent = this.silentPreferences.get('invisibleScraping').maxConcurrentSessions;
    
    if (activeSessions.length < maxConcurrent) {
      // Start new sessions if needed
      await this.startAdditionalInvisibleSessions();
    }
    
    // Clean up completed sessions
    this.cleanupCompletedSessions();
  }

  /**
   * Start additional invisible sessions if needed
   */
  async startAdditionalInvisibleSessions() {
    const supportedDomains = this.silentPreferences.get('invisibleScraping').domains;
    const currentDomains = Array.from(this.invisibleSessions.values())
      .map(session => session.domain);
    
    for (const domain of supportedDomains) {
      if (!currentDomains.includes(domain)) {
        // Check if domain is accessible
        if (await this.isDomainAccessible(domain)) {
          await this.activateInvisibleScrapingForDomain(domain);
        }
      }
    }
  }

  /**
   * Check if domain is supported for invisible scraping
   */
  async isSupportedDomain(domain) {
    const supportedDomains = this.silentPreferences.get('invisibleScraping').domains;
    return supportedDomains.some(supportedDomain => 
      domain.includes(supportedDomain) || supportedDomain.includes(domain)
    );
  }

  /**
   * Check if domain is accessible invisibly
   */
  async isDomainAccessible(domain) {
    try {
      // Simple check without making actual requests
      return window.location.hostname === domain || 
             window.location.hostname.includes(domain.split('.')[0]);
    } catch (error) {
      return false;
    }
  }

  /**
   * Clean up completed sessions
   */
  cleanupCompletedSessions() {
    const now = Date.now();
    const maxAge = 3600000; // 1 hour
    
    for (const [sessionId, session] of this.invisibleSessions.entries()) {
      if (session.status === 'completed' && now - session.lastActivity > maxAge) {
        this.invisibleSessions.delete(sessionId);
        this.updateStealthMetrics('session_cleaned', { sessionId });
      }
    }
  }

  /**
   * Start invisible synchronization with dashboard
   */
  startInvisibleSynchronization() {
    const syncInterval = setInterval(() => {
      this.synchronizeInvisibly();
    }, 300000); // Every 5 minutes
    
    this.backgroundTasks.set('synchronization', syncInterval);
  }

  /**
   * Synchronize data invisibly with dashboard
   */
  async synchronizeInvisibly() {
    try {
      const dataToSync = await this.collectDataForSynchronization();
      
      if (dataToSync && Object.keys(dataToSync).length > 0) {
        await this.sendDataToDashboardInvisibly(dataToSync);
        this.updateStealthMetrics('sync_completed', { dataSize: JSON.stringify(dataToSync).length });
      }
    } catch (error) {
      this.recordInvisibleError('synchronization', error);
    }
  }

  /**
   * Collect data for synchronization
   */
  async collectDataForSynchronization() {
    const data = {};
    
    try {
      // Collect data from all storage keys
      const storageKeys = await this.getAllStorageKeys();
      const invisibleDataKeys = storageKeys.filter(key => key.startsWith('invisible_data_'));
      
      for (const key of invisibleDataKeys) {
        const storedData = await this.getStoredData(key);
        if (storedData) {
          const domain = key.split('_')[2];
          if (!data[domain]) data[domain] = [];
          data[domain].push(storedData);
        }
      }
    } catch (error) {
      this.recordInvisibleError('data_collection_sync', error);
    }
    
    return data;
  }

  /**
   * Send data to dashboard invisibly
   */
  async sendDataToDashboardInvisibly(data) {
    try {
      // Send message to background script for dashboard sync
      if (chrome && chrome.runtime) {
        chrome.runtime.sendMessage({
          type: 'INVISIBLE_DATA_SYNC',
          data: data,
          timestamp: Date.now(),
          invisible: true
        });
      }
    } catch (error) {
      this.recordInvisibleError('dashboard_sync', error);
    }
  }

  /**
   * Start invisible performance monitoring
   */
  startInvisiblePerformanceMonitoring() {
    const monitoringInterval = setInterval(() => {
      this.monitorPerformanceInvisibly();
    }, 30000); // Every 30 seconds
    
    this.backgroundTasks.set('performanceMonitoring', monitoringInterval);
  }

  /**
   * Monitor performance invisibly
   */
  monitorPerformanceInvisibly() {
    try {
      const metrics = {
        memoryUsage: this.getMemoryUsage(),
        cpuUsage: this.getCPUUsage(),
        activeSessions: this.invisibleSessions.size,
        backgroundTasks: this.backgroundTasks.size,
        timestamp: Date.now()
      };
      
      this.updateStealthMetrics('performance', metrics);
      
      // Optimize if needed
      if (metrics.memoryUsage > 100 || metrics.cpuUsage > 50) {
        this.optimizePerformanceInvisibly();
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
        return Math.round(performance.memory.usedJSHeapSize / 1024 / 1024); // MB
      }
      return 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Get CPU usage estimate
   */
  getCPUUsage() {
    // Simple estimation based on active tasks
    const activeTasks = Array.from(this.invisibleSessions.values())
      .filter(session => session.status === 'active').length;
    
    return Math.min(activeTasks * 10, 100); // Rough estimate
  }

  /**
   * Optimize performance invisibly
   */
  optimizePerformanceInvisibly() {
    try {
      // Reduce concurrent sessions
      const activeSessions = Array.from(this.invisibleSessions.values())
        .filter(session => session.status === 'active');
      
      if (activeSessions.length > 1) {
        // Pause least important sessions
        const sessionsToPause = activeSessions
          .sort((a, b) => a.dataCollected - b.dataCollected)
          .slice(0, Math.floor(activeSessions.length / 2));
        
        sessionsToPause.forEach(session => {
          session.status = 'paused';
        });
      }
      
      // Clear old metrics
      this.clearOldMetrics();
      
      this.updateStealthMetrics('performance_optimized', { pausedSessions: sessionsToPause?.length || 0 });
    } catch (error) {
      this.recordInvisibleError('performance_optimization', error);
    }
  }

  /**
   * Clear old metrics to free memory
   */
  clearOldMetrics() {
    const now = Date.now();
    const maxAge = 3600000; // 1 hour
    
    for (const [key, metrics] of this.stealthMetrics.entries()) {
      if (Array.isArray(metrics)) {
        this.stealthMetrics.set(key, metrics.filter(metric => 
          now - metric.timestamp < maxAge
        ));
      }
    }
  }

  /**
   * Generate invisible session ID
   */
  generateInvisibleSessionId() {
    return `invisible_${Date.now()}_${Math.random().toString(36).substr(2, 12)}`;
  }

  /**
   * Calculate invisible delay
   */
  calculateInvisibleDelay() {
    return 3000 + Math.random() * 9000; // 3-12 seconds
  }

  /**
   * Invisible wait function
   */
  invisibleWait(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Generate stealth user agent
   */
  generateStealthUserAgent() {
    const userAgents = [
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36'
    ];
    
    return userAgents[Math.floor(Math.random() * userAgents.length)];
  }

  /**
   * Generate stealth fingerprint
   */
  generateStealthFingerprint() {
    return {
      screen: { width: 1920, height: 1080 },
      timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      language: navigator.language,
      platform: navigator.platform
    };
  }

  /**
   * Generate behavior pattern
   */
  generateBehaviorPattern() {
    return {
      scrollSpeed: 100 + Math.random() * 400,
      readingTime: 2000 + Math.random() * 3000,
      clickDelay: 500 + Math.random() * 1500
    };
  }

  /**
   * Apply invisible fingerprint
   */
  async applyInvisibleFingerprint(fingerprint) {
    // Store fingerprint for request headers
    this.currentFingerprint = fingerprint;
  }

  /**
   * Simulate invisible behavior
   */
  async simulateInvisibleBehavior(pattern) {
    // Simulate reading time
    await this.invisibleWait(pattern.readingTime);
  }

  /**
   * Record invisible error
   */
  recordInvisibleError(type, error) {
    if (!this.errorHandlers.has(type)) {
      this.errorHandlers.set(type, []);
    }
    
    this.errorHandlers.get(type).push({
      error: error.message || error,
      timestamp: Date.now(),
      stack: error.stack
    });
    
    // Keep only recent errors
    const errors = this.errorHandlers.get(type);
    if (errors.length > 10) {
      this.errorHandlers.set(type, errors.slice(-5));
    }
  }

  /**
   * Update stealth metrics
   */
  updateStealthMetrics(type, data) {
    if (!this.stealthMetrics.has(type)) {
      this.stealthMetrics.set(type, []);
    }
    
    this.stealthMetrics.get(type).push({
      ...data,
      timestamp: Date.now()
    });
    
    // Keep only recent metrics
    const metrics = this.stealthMetrics.get(type);
    if (metrics.length > 100) {
      this.stealthMetrics.set(type, metrics.slice(-50));
    }
  }

  /**
   * Initialize stealth metrics collection
   */
  initializeStealthMetrics() {
    this.stealthMetrics.set('sessions_created', []);
    this.stealthMetrics.set('data_stored', []);
    this.stealthMetrics.set('errors_occurred', []);
    this.stealthMetrics.set('performance', []);
    this.stealthMetrics.set('sync_completed', []);
  }

  /**
   * Setup invisible error handling
   */
  setupInvisibleErrorHandling() {
    // Global error handler that operates silently
    window.addEventListener('error', (event) => {
      this.recordInvisibleError('global_error', event.error);
    }, true);
    
    // Unhandled promise rejection handler
    window.addEventListener('unhandledrejection', (event) => {
      this.recordInvisibleError('promise_rejection', event.reason);
    });
  }

  /**
   * Get stored preferences
   */
  async getStoredPreferences() {
    try {
      if (chrome && chrome.storage) {
        const result = await chrome.storage.local.get('invisiblePreferences');
        return result.invisiblePreferences || {};
      } else {
        const stored = localStorage.getItem('invisiblePreferences');
        return stored ? JSON.parse(stored) : {};
      }
    } catch (error) {
      return {};
    }
  }

  /**
   * Get all storage keys
   */
  async getAllStorageKeys() {
    try {
      if (chrome && chrome.storage) {
        const result = await chrome.storage.local.get(null);
        return Object.keys(result);
      } else {
        return Object.keys(localStorage);
      }
    } catch (error) {
      return [];
    }
  }

  /**
   * Get stored data by key
   */
  async getStoredData(key) {
    try {
      if (chrome && chrome.storage) {
        const result = await chrome.storage.local.get(key);
        return result[key];
      } else {
        const data = localStorage.getItem(key);
        return data ? JSON.parse(data) : null;
      }
    } catch (error) {
      return null;
    }
  }

  /**
   * Get invisible status (for internal monitoring only)
   */
  getInvisibleStatus() {
    return {
      isActive: this.isActive,
      activeSessions: Array.from(this.invisibleSessions.values())
        .filter(session => session.status === 'active').length,
      totalSessions: this.invisibleSessions.size,
      backgroundTasks: this.backgroundTasks.size,
      errorTypes: Array.from(this.errorHandlers.keys()),
      lastActivity: Math.max(...Array.from(this.invisibleSessions.values())
        .map(session => session.lastActivity || 0))
    };
  }

  /**
   * Stop invisible operations
   */
  stopInvisibleOperations() {
    this.isActive = false;
    
    // Clear all background tasks
    for (const [taskName, taskId] of this.backgroundTasks.entries()) {
      clearInterval(taskId);
    }
    this.backgroundTasks.clear();
    
    // Clear all sessions
    this.invisibleSessions.clear();
    
    // Clear metrics and errors
    this.stealthMetrics.clear();
    this.errorHandlers.clear();
  }
}

// Export for use in content scripts
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { InvisibleBackgroundScraper };
} else if (typeof window !== 'undefined') {
  window.InvisibleBackgroundScraper = InvisibleBackgroundScraper;
}