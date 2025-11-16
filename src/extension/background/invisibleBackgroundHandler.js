/**
 * Invisible Background Handler
 * Handles invisible background operations, data synchronization, and coordination
 * Operates completely silently without any user notifications
 */

class InvisibleBackgroundHandler {
  constructor() {
    this.invisibleSessions = new Map();
    this.dataQueue = [];
    this.syncInProgress = false;
    this.preferences = new Map();
    this.errorLog = [];
    this.performanceMetrics = new Map();
    
    this.initializeInvisibleHandler();
  }

  /**
   * Initialize invisible background handler
   */
  async initializeInvisibleHandler() {
    try {
      // Load invisible preferences
      await this.loadInvisiblePreferences();
      
      // Setup invisible message handling
      this.setupInvisibleMessageHandling();
      
      // Start invisible background operations
      this.startInvisibleBackgroundOperations();
      
      // Setup invisible data synchronization
      this.setupInvisibleDataSync();
      
      // Initialize invisible monitoring
      this.initializeInvisibleMonitoring();
      
    } catch (error) {
      this.recordInvisibleError('initialization', error);
    }
  }

  /**
   * Load invisible preferences
   */
  async loadInvisiblePreferences() {
    try {
      const defaultPreferences = {
        invisibleScraping: {
          enabled: true,
          syncInterval: 300000, // 5 minutes
          maxDataQueueSize: 1000,
          compressionEnabled: true,
          encryptionEnabled: false
        },
        dashboard: {
          syncEndpoint: '/api/invisible-sync',
          authRequired: true,
          retryAttempts: 3,
          timeoutMs: 30000
        },
        performance: {
          maxMemoryUsage: 100, // MB
          maxCpuUsage: 10, // %
          throttleOnHighUsage: true,
          cleanupInterval: 3600000 // 1 hour
        },
        stealth: {
          randomizeSync: true,
          maxSyncDelay: 60000, // 1 minute
          userAgentRotation: true,
          sessionRotation: true
        }
      };
      
      const stored = await chrome.storage.local.get('invisiblePreferences');
      const preferences = { ...defaultPreferences, ...(stored.invisiblePreferences || {}) };
      
      this.preferences = new Map(Object.entries(preferences));
      
    } catch (error) {
      this.recordInvisibleError('preferences_loading', error);
    }
  }

  /**
   * Setup invisible message handling
   */
  setupInvisibleMessageHandling() {
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleInvisibleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async responses
    });
    
    // Handle connection from content scripts
    chrome.runtime.onConnect.addListener((port) => {
      this.handleInvisibleConnection(port);
    });
  }

  /**
   * Handle invisible messages
   */
  async handleInvisibleMessage(message, sender, sendResponse) {
    try {
      switch (message.type) {
        case 'INVISIBLE_DATA_SYNC':
          await this.handleInvisibleDataSync(message.data, sender);
          sendResponse({ success: true });
          break;
          
        case 'INVISIBLE_SESSION_CREATE':
          const sessionId = await this.createInvisibleSession(message.config, sender);
          sendResponse({ sessionId });
          break;
          
        case 'INVISIBLE_SESSION_UPDATE':
          await this.updateInvisibleSession(message.sessionId, message.data, sender);
          sendResponse({ success: true });
          break;
          
        case 'INVISIBLE_ERROR_REPORT':
          this.recordInvisibleError(message.errorType, message.error, sender);
          sendResponse({ success: true });
          break;
          
        case 'INVISIBLE_STATUS_REQUEST':
          const status = this.getInvisibleStatus();
          sendResponse({ status });
          break;
          
        case 'INVISIBLE_PREFERENCES_UPDATE':
          await this.updateInvisiblePreferences(message.preferences);
          sendResponse({ success: true });
          break;
          
        default:
          // Ignore unknown message types silently
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      this.recordInvisibleError('message_handling', error);
      sendResponse({ success: false, error: error.message });
    }
  }

  /**
   * Handle invisible connection
   */
  handleInvisibleConnection(port) {
    try {
      if (port.name === 'invisible-scraping') {
        port.onMessage.addListener((message) => {
          this.handleInvisiblePortMessage(message, port);
        });
        
        port.onDisconnect.addListener(() => {
          this.handleInvisiblePortDisconnect(port);
        });
      }
    } catch (error) {
      this.recordInvisibleError('connection_handling', error);
    }
  }

  /**
   * Handle invisible port messages
   */
  async handleInvisiblePortMessage(message, port) {
    try {
      if (message.type === 'INVISIBLE_DATA_STREAM') {
        await this.handleInvisibleDataStream(message.data, port);
      } else if (message.type === 'INVISIBLE_HEARTBEAT') {
        this.handleInvisibleHeartbeat(message.sessionId, port);
      }
    } catch (error) {
      this.recordInvisibleError('port_message_handling', error);
    }
  }

  /**
   * Handle invisible port disconnect
   */
  handleInvisiblePortDisconnect(port) {
    try {
      // Clean up any sessions associated with this port
      for (const [sessionId, session] of this.invisibleSessions.entries()) {
        if (session.port === port) {
          session.status = 'disconnected';
          session.disconnectedAt = Date.now();
        }
      }
    } catch (error) {
      this.recordInvisibleError('port_disconnect_handling', error);
    }
  }

  /**
   * Start invisible background operations
   */
  startInvisibleBackgroundOperations() {
    // Start invisible data processing
    this.startInvisibleDataProcessing();
    
    // Start invisible session management
    this.startInvisibleSessionManagement();
    
    // Start invisible performance monitoring
    this.startInvisiblePerformanceMonitoring();
    
    // Start invisible cleanup operations
    this.startInvisibleCleanupOperations();
  }

  /**
   * Start invisible data processing
   */
  startInvisibleDataProcessing() {
    setInterval(() => {
      this.processInvisibleDataQueue();
    }, 10000); // Process every 10 seconds
  }

  /**
   * Process invisible data queue
   */
  async processInvisibleDataQueue() {
    if (this.dataQueue.length === 0 || this.syncInProgress) return;
    
    try {
      this.syncInProgress = true;
      
      // Get batch of data to process
      const batchSize = Math.min(50, this.dataQueue.length);
      const batch = this.dataQueue.splice(0, batchSize);
      
      // Process batch invisibly
      await this.processBatchInvisibly(batch);
      
      this.syncInProgress = false;
      
    } catch (error) {
      this.syncInProgress = false;
      this.recordInvisibleError('data_processing', error);
    }
  }

  /**
   * Process batch invisibly
   */
  async processBatchInvisibly(batch) {
    try {
      // Group data by domain and type
      const groupedData = this.groupDataByDomainAndType(batch);
      
      // Process each group
      for (const [key, data] of Object.entries(groupedData)) {
        await this.processGroupedDataInvisibly(key, data);
      }
      
    } catch (error) {
      this.recordInvisibleError('batch_processing', error);
    }
  }

  /**
   * Group data by domain and type
   */
  groupDataByDomainAndType(batch) {
    const grouped = {};
    
    for (const item of batch) {
      const key = `${item.domain}_${item.type}`;
      if (!grouped[key]) {
        grouped[key] = [];
      }
      grouped[key].push(item);
    }
    
    return grouped;
  }

  /**
   * Process grouped data invisibly
   */
  async processGroupedDataInvisibly(key, data) {
    try {
      // Compress data if enabled
      const processedData = this.preferences.get('invisibleScraping').compressionEnabled
        ? this.compressDataInvisibly(data)
        : data;
      
      // Store processed data
      await this.storeProcessedDataInvisibly(key, processedData);
      
      // Queue for dashboard sync if needed
      if (this.shouldSyncToDashboard(key, processedData)) {
        await this.queueForDashboardSync(key, processedData);
      }
      
    } catch (error) {
      this.recordInvisibleError('grouped_data_processing', error);
    }
  }

  /**
   * Compress data invisibly
   */
  compressDataInvisibly(data) {
    try {
      // Simple compression by removing empty fields and duplicates
      const compressed = data.map(item => this.removeEmptyFields(item));
      return this.removeDuplicates(compressed);
    } catch (error) {
      this.recordInvisibleError('data_compression', error);
      return data;
    }
  }

  /**
   * Remove empty fields from object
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
   * Remove duplicates from array
   */
  removeDuplicates(array) {
    const seen = new Set();
    return array.filter(item => {
      const key = JSON.stringify(item);
      if (seen.has(key)) {
        return false;
      }
      seen.add(key);
      return true;
    });
  }

  /**
   * Store processed data invisibly
   */
  async storeProcessedDataInvisibly(key, data) {
    try {
      const storageKey = `invisible_processed_${key}_${Date.now()}`;
      await chrome.storage.local.set({
        [storageKey]: {
          data,
          timestamp: Date.now(),
          processed: true
        }
      });
      
      this.updatePerformanceMetrics('data_stored', { key, size: JSON.stringify(data).length });
      
    } catch (error) {
      this.recordInvisibleError('data_storage', error);
    }
  }

  /**
   * Check if data should sync to dashboard
   */
  shouldSyncToDashboard(key, data) {
    // Always sync if dashboard sync is enabled
    return this.preferences.get('dashboard').authRequired && data.length > 0;
  }

  /**
   * Queue data for dashboard sync
   */
  async queueForDashboardSync(key, data) {
    try {
      const syncItem = {
        key,
        data,
        timestamp: Date.now(),
        retryCount: 0,
        maxRetries: this.preferences.get('dashboard').retryAttempts
      };
      
      // Add to sync queue
      const syncQueue = await this.getSyncQueue();
      syncQueue.push(syncItem);
      await this.saveSyncQueue(syncQueue);
      
    } catch (error) {
      this.recordInvisibleError('dashboard_queue', error);
    }
  }

  /**
   * Get sync queue
   */
  async getSyncQueue() {
    try {
      const result = await chrome.storage.local.get('invisible_sync_queue');
      return result.invisible_sync_queue || [];
    } catch (error) {
      return [];
    }
  }

  /**
   * Save sync queue
   */
  async saveSyncQueue(queue) {
    try {
      await chrome.storage.local.set({ invisible_sync_queue: queue });
    } catch (error) {
      this.recordInvisibleError('sync_queue_save', error);
    }
  }

  /**
   * Setup invisible data synchronization
   */
  setupInvisibleDataSync() {
    const syncInterval = this.preferences.get('invisibleScraping').syncInterval;
    
    setInterval(() => {
      this.syncInvisibleDataToDashboard();
    }, syncInterval);
    
    // Also sync on startup with delay
    setTimeout(() => {
      this.syncInvisibleDataToDashboard();
    }, 30000 + Math.random() * 30000); // 30-60 seconds
  }

  /**
   * Sync invisible data to dashboard
   */
  async syncInvisibleDataToDashboard() {
    try {
      const syncQueue = await this.getSyncQueue();
      if (syncQueue.length === 0) return;
      
      // Process sync queue
      const updatedQueue = [];
      
      for (const item of syncQueue) {
        try {
          const success = await this.syncItemToDashboard(item);
          
          if (!success && item.retryCount < item.maxRetries) {
            item.retryCount++;
            item.nextRetry = Date.now() + (1000 * Math.pow(2, item.retryCount));
            updatedQueue.push(item);
          }
          // If successful or max retries reached, don't add back to queue
          
        } catch (error) {
          this.recordInvisibleError('sync_item', error);
          
          if (item.retryCount < item.maxRetries) {
            item.retryCount++;
            item.nextRetry = Date.now() + (1000 * Math.pow(2, item.retryCount));
            updatedQueue.push(item);
          }
        }
      }
      
      // Save updated queue
      await this.saveSyncQueue(updatedQueue);
      
    } catch (error) {
      this.recordInvisibleError('dashboard_sync', error);
    }
  }

  /**
   * Sync individual item to dashboard
   */
  async syncItemToDashboard(item) {
    try {
      // Add randomized delay for stealth
      if (this.preferences.get('stealth').randomizeSync) {
        const delay = Math.random() * this.preferences.get('stealth').maxSyncDelay;
        await this.sleep(delay);
      }
      
      // Prepare sync data
      const syncData = {
        key: item.key,
        data: item.data,
        timestamp: item.timestamp,
        source: 'invisible_scraping'
      };
      
      // Send to dashboard (this would be implemented based on your dashboard API)
      const success = await this.sendToDashboardAPI(syncData);
      
      if (success) {
        this.updatePerformanceMetrics('sync_success', { key: item.key });
        return true;
      } else {
        this.updatePerformanceMetrics('sync_failure', { key: item.key });
        return false;
      }
      
    } catch (error) {
      this.recordInvisibleError('item_sync', error);
      return false;
    }
  }

  /**
   * Send data to dashboard API
   */
  async sendToDashboardAPI(data) {
    try {
      // This would be implemented to send data to your dashboard
      // For now, just simulate the API call
      
      const endpoint = this.preferences.get('dashboard').syncEndpoint;
      const timeout = this.preferences.get('dashboard').timeoutMs;
      
      // Simulate API call with timeout
      const response = await Promise.race([
        this.simulateDashboardAPI(data),
        this.timeoutPromise(timeout)
      ]);
      
      return response.success;
      
    } catch (error) {
      this.recordInvisibleError('dashboard_api', error);
      return false;
    }
  }

  /**
   * Simulate dashboard API call
   */
  async simulateDashboardAPI(data) {
    // Simulate network delay
    await this.sleep(1000 + Math.random() * 2000);
    
    // Simulate success/failure
    const success = Math.random() > 0.1; // 90% success rate
    
    return { success };
  }

  /**
   * Create timeout promise
   */
  timeoutPromise(ms) {
    return new Promise((_, reject) => {
      setTimeout(() => reject(new Error('Timeout')), ms);
    });
  }

  /**
   * Handle invisible data sync from content script
   */
  async handleInvisibleDataSync(data, sender) {
    try {
      // Add data to processing queue
      const queueItem = {
        data,
        sender: sender.tab ? sender.tab.url : 'unknown',
        domain: sender.tab ? new URL(sender.tab.url).hostname : 'unknown',
        type: data.type || 'unknown',
        timestamp: Date.now()
      };
      
      this.dataQueue.push(queueItem);
      
      // Limit queue size
      const maxQueueSize = this.preferences.get('invisibleScraping').maxDataQueueSize;
      if (this.dataQueue.length > maxQueueSize) {
        this.dataQueue = this.dataQueue.slice(-maxQueueSize);
      }
      
      this.updatePerformanceMetrics('data_queued', { domain: queueItem.domain, type: queueItem.type });
      
    } catch (error) {
      this.recordInvisibleError('data_sync_handling', error);
    }
  }

  /**
   * Create invisible session
   */
  async createInvisibleSession(config, sender) {
    try {
      const sessionId = this.generateInvisibleSessionId();
      
      const session = {
        id: sessionId,
        config,
        sender: sender.tab ? sender.tab.url : 'unknown',
        domain: sender.tab ? new URL(sender.tab.url).hostname : 'unknown',
        createdAt: Date.now(),
        lastActivity: Date.now(),
        status: 'active',
        dataCount: 0,
        errors: []
      };
      
      this.invisibleSessions.set(sessionId, session);
      
      this.updatePerformanceMetrics('session_created', { sessionId, domain: session.domain });
      
      return sessionId;
      
    } catch (error) {
      this.recordInvisibleError('session_creation', error);
      return null;
    }
  }

  /**
   * Update invisible session
   */
  async updateInvisibleSession(sessionId, data, sender) {
    try {
      const session = this.invisibleSessions.get(sessionId);
      if (!session) return;
      
      session.lastActivity = Date.now();
      session.dataCount += data.itemCount || 0;
      
      if (data.status) {
        session.status = data.status;
      }
      
      if (data.error) {
        session.errors.push({
          error: data.error,
          timestamp: Date.now()
        });
      }
      
      this.updatePerformanceMetrics('session_updated', { sessionId });
      
    } catch (error) {
      this.recordInvisibleError('session_update', error);
    }
  }

  /**
   * Start invisible session management
   */
  startInvisibleSessionManagement() {
    setInterval(() => {
      this.manageInvisibleSessions();
    }, 60000); // Every minute
  }

  /**
   * Manage invisible sessions
   */
  manageInvisibleSessions() {
    try {
      const now = Date.now();
      const maxAge = 3600000; // 1 hour
      
      for (const [sessionId, session] of this.invisibleSessions.entries()) {
        // Clean up old sessions
        if (now - session.lastActivity > maxAge) {
          this.invisibleSessions.delete(sessionId);
          this.updatePerformanceMetrics('session_cleaned', { sessionId });
        }
        
        // Check for stalled sessions
        else if (session.status === 'active' && now - session.lastActivity > 600000) { // 10 minutes
          session.status = 'stalled';
          this.updatePerformanceMetrics('session_stalled', { sessionId });
        }
      }
      
    } catch (error) {
      this.recordInvisibleError('session_management', error);
    }
  }

  /**
   * Start invisible performance monitoring
   */
  startInvisiblePerformanceMonitoring() {
    setInterval(() => {
      this.monitorInvisiblePerformance();
    }, 60000); // Every minute
  }

  /**
   * Monitor invisible performance
   */
  monitorInvisiblePerformance() {
    try {
      const metrics = {
        activeSessions: Array.from(this.invisibleSessions.values())
          .filter(s => s.status === 'active').length,
        queueSize: this.dataQueue.length,
        errorRate: this.calculateErrorRate(),
        memoryUsage: this.estimateMemoryUsage(),
        timestamp: Date.now()
      };
      
      this.updatePerformanceMetrics('performance_snapshot', metrics);
      
      // Check if performance optimization is needed
      if (this.shouldOptimizePerformance(metrics)) {
        this.optimizeInvisiblePerformance();
      }
      
    } catch (error) {
      this.recordInvisibleError('performance_monitoring', error);
    }
  }

  /**
   * Calculate error rate
   */
  calculateErrorRate() {
    const recentErrors = this.errorLog.filter(error => 
      Date.now() - error.timestamp < 3600000 // Last hour
    );
    
    const totalOperations = this.getTotalOperations();
    return totalOperations > 0 ? recentErrors.length / totalOperations : 0;
  }

  /**
   * Get total operations count
   */
  getTotalOperations() {
    let total = 0;
    
    for (const [type, metrics] of this.performanceMetrics.entries()) {
      if (Array.isArray(metrics)) {
        total += metrics.length;
      }
    }
    
    return total;
  }

  /**
   * Estimate memory usage
   */
  estimateMemoryUsage() {
    try {
      // Rough estimation based on data structures
      const sessionSize = this.invisibleSessions.size * 1000; // ~1KB per session
      const queueSize = this.dataQueue.length * 5000; // ~5KB per queue item
      const metricsSize = this.performanceMetrics.size * 1000; // ~1KB per metric type
      
      return Math.round((sessionSize + queueSize + metricsSize) / 1024); // KB
    } catch (error) {
      return 0;
    }
  }

  /**
   * Check if performance optimization is needed
   */
  shouldOptimizePerformance(metrics) {
    const maxMemory = this.preferences.get('performance').maxMemoryUsage * 1024; // Convert to KB
    const maxErrorRate = 0.1; // 10%
    
    return metrics.memoryUsage > maxMemory || 
           metrics.errorRate > maxErrorRate ||
           metrics.queueSize > 500;
  }

  /**
   * Optimize invisible performance
   */
  optimizeInvisiblePerformance() {
    try {
      // Reduce queue size
      if (this.dataQueue.length > 100) {
        this.dataQueue = this.dataQueue.slice(-100);
      }
      
      // Clean up old metrics
      this.cleanupOldMetrics();
      
      // Pause some sessions if needed
      this.pauseLowPrioritySessions();
      
      this.updatePerformanceMetrics('performance_optimized', { timestamp: Date.now() });
      
    } catch (error) {
      this.recordInvisibleError('performance_optimization', error);
    }
  }

  /**
   * Clean up old metrics
   */
  cleanupOldMetrics() {
    const maxAge = 3600000; // 1 hour
    const now = Date.now();
    
    for (const [type, metrics] of this.performanceMetrics.entries()) {
      if (Array.isArray(metrics)) {
        const filtered = metrics.filter(metric => now - metric.timestamp < maxAge);
        this.performanceMetrics.set(type, filtered);
      }
    }
  }

  /**
   * Pause low priority sessions
   */
  pauseLowPrioritySessions() {
    const activeSessions = Array.from(this.invisibleSessions.values())
      .filter(s => s.status === 'active')
      .sort((a, b) => a.dataCount - b.dataCount); // Sort by data count (ascending)
    
    // Pause bottom 50% of sessions
    const sessionsToPause = activeSessions.slice(0, Math.floor(activeSessions.length / 2));
    
    sessionsToPause.forEach(session => {
      session.status = 'paused';
      session.pausedAt = Date.now();
    });
  }

  /**
   * Start invisible cleanup operations
   */
  startInvisibleCleanupOperations() {
    const cleanupInterval = this.preferences.get('performance').cleanupInterval;
    
    setInterval(() => {
      this.performInvisibleCleanup();
    }, cleanupInterval);
  }

  /**
   * Perform invisible cleanup
   */
  async performInvisibleCleanup() {
    try {
      // Clean up old stored data
      await this.cleanupOldStoredData();
      
      // Clean up error log
      this.cleanupErrorLog();
      
      // Clean up performance metrics
      this.cleanupOldMetrics();
      
      this.updatePerformanceMetrics('cleanup_performed', { timestamp: Date.now() });
      
    } catch (error) {
      this.recordInvisibleError('cleanup', error);
    }
  }

  /**
   * Clean up old stored data
   */
  async cleanupOldStoredData() {
    try {
      const allData = await chrome.storage.local.get(null);
      const keysToRemove = [];
      const maxAge = 86400000; // 24 hours
      const now = Date.now();
      
      for (const [key, value] of Object.entries(allData)) {
        if (key.startsWith('invisible_') && value.timestamp) {
          if (now - value.timestamp > maxAge) {
            keysToRemove.push(key);
          }
        }
      }
      
      if (keysToRemove.length > 0) {
        await chrome.storage.local.remove(keysToRemove);
      }
      
    } catch (error) {
      this.recordInvisibleError('data_cleanup', error);
    }
  }

  /**
   * Clean up error log
   */
  cleanupErrorLog() {
    const maxAge = 86400000; // 24 hours
    const now = Date.now();
    
    this.errorLog = this.errorLog.filter(error => now - error.timestamp < maxAge);
    
    // Keep only last 100 errors
    if (this.errorLog.length > 100) {
      this.errorLog = this.errorLog.slice(-100);
    }
  }

  /**
   * Initialize invisible monitoring
   */
  initializeInvisibleMonitoring() {
    // Initialize performance metrics
    this.performanceMetrics.set('data_queued', []);
    this.performanceMetrics.set('data_stored', []);
    this.performanceMetrics.set('sync_success', []);
    this.performanceMetrics.set('sync_failure', []);
    this.performanceMetrics.set('session_created', []);
    this.performanceMetrics.set('session_updated', []);
    this.performanceMetrics.set('performance_snapshot', []);
  }

  /**
   * Update performance metrics
   */
  updatePerformanceMetrics(type, data) {
    try {
      if (!this.performanceMetrics.has(type)) {
        this.performanceMetrics.set(type, []);
      }
      
      const metrics = this.performanceMetrics.get(type);
      metrics.push({
        ...data,
        timestamp: Date.now()
      });
      
      // Keep only recent metrics
      if (metrics.length > 1000) {
        this.performanceMetrics.set(type, metrics.slice(-500));
      }
      
    } catch (error) {
      // Silent error handling for metrics
    }
  }

  /**
   * Record invisible error
   */
  recordInvisibleError(type, error, sender = null) {
    try {
      const errorEntry = {
        type,
        message: error.message || error,
        stack: error.stack,
        sender: sender ? (sender.tab ? sender.tab.url : 'unknown') : 'background',
        timestamp: Date.now()
      };
      
      this.errorLog.push(errorEntry);
      
      // Keep only recent errors
      if (this.errorLog.length > 1000) {
        this.errorLog = this.errorLog.slice(-500);
      }
      
    } catch (storageError) {
      // Silent error handling for error recording
    }
  }

  /**
   * Generate invisible session ID
   */
  generateInvisibleSessionId() {
    return `invisible_bg_${Date.now()}_${Math.random().toString(36).substr(2, 12)}`;
  }

  /**
   * Update invisible preferences
   */
  async updateInvisiblePreferences(newPreferences) {
    try {
      // Merge with existing preferences
      const current = Object.fromEntries(this.preferences.entries());
      const updated = { ...current, ...newPreferences };
      
      this.preferences = new Map(Object.entries(updated));
      
      // Save to storage
      await chrome.storage.local.set({ invisiblePreferences: updated });
      
    } catch (error) {
      this.recordInvisibleError('preferences_update', error);
    }
  }

  /**
   * Get invisible status
   */
  getInvisibleStatus() {
    return {
      activeSessions: Array.from(this.invisibleSessions.values())
        .filter(s => s.status === 'active').length,
      totalSessions: this.invisibleSessions.size,
      queueSize: this.dataQueue.length,
      syncInProgress: this.syncInProgress,
      errorCount: this.errorLog.length,
      memoryUsage: this.estimateMemoryUsage(),
      lastCleanup: this.getLastCleanupTime(),
      preferences: Object.fromEntries(this.preferences.entries())
    };
  }

  /**
   * Get last cleanup time
   */
  getLastCleanupTime() {
    const cleanupMetrics = this.performanceMetrics.get('cleanup_performed') || [];
    return cleanupMetrics.length > 0 ? cleanupMetrics[cleanupMetrics.length - 1].timestamp : null;
  }

  /**
   * Sleep utility function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Initialize invisible background handler
const invisibleBackgroundHandler = new InvisibleBackgroundHandler();

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { InvisibleBackgroundHandler };
}