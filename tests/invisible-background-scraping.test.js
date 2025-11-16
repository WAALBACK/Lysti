/**
 * Tests for Invisible Background Scraping functionality
 * Verifies that scraping operates completely invisibly without user awareness
 */

const { InvisibleBackgroundScraper } = require('../src/extension/services/invisibleBackgroundScraper.js');
const { InvisibleScrapingIntegration } = require('../src/extension/content/invisibleScrapingIntegration.js');
const { InvisibleBackgroundHandler } = require('../src/extension/background/invisibleBackgroundHandler.js');

// Mock DOM and Chrome APIs
global.document = {
  createElement: jest.fn(() => ({
    addEventListener: jest.fn(),
    appendChild: jest.fn(),
    removeChild: jest.fn(),
    parentNode: { removeChild: jest.fn() }
  })),
  head: { appendChild: jest.fn() },
  body: { appendChild: jest.fn() },
  addEventListener: jest.fn(),
  querySelector: jest.fn(),
  querySelectorAll: jest.fn(() => []),
  readyState: 'complete',
  cookie: '',
  hidden: false
};

global.window = {
  location: {
    hostname: 'jumia.com.ng',
    href: 'https://jumia.com.ng/test-product',
    pathname: '/test-product'
  },
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  setTimeout: jest.fn((fn, delay) => setTimeout(fn, delay)),
  setInterval: jest.fn((fn, delay) => setInterval(fn, delay)),
  clearInterval: jest.fn(clearInterval),
  innerWidth: 1920,
  innerHeight: 1080,
  scrollBy: jest.fn(),
  performance: {
    memory: {
      usedJSHeapSize: 50 * 1024 * 1024 // 50MB
    }
  }
};

global.chrome = {
  runtime: {
    getURL: jest.fn((path) => `chrome-extension://test/${path}`),
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn()
    },
    onConnect: {
      addListener: jest.fn()
    }
  },
  storage: {
    local: {
      get: jest.fn(() => Promise.resolve({})),
      set: jest.fn(() => Promise.resolve()),
      remove: jest.fn(() => Promise.resolve())
    }
  }
};

global.localStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn()
};

global.sessionStorage = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn()
};

global.console = {
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn(),
  info: jest.fn(),
  debug: jest.fn()
};

global.Intl = {
  DateTimeFormat: jest.fn(() => ({
    resolvedOptions: () => ({ timeZone: 'America/New_York' })
  }))
};

global.navigator = {
  language: 'en-US',
  platform: 'Win32',
  cookieEnabled: true,
  hardwareConcurrency: 4,
  deviceMemory: 8
};

describe('Invisible Background Scraping', () => {
  let invisibleScraper;
  let scrapingIntegration;
  let backgroundHandler;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Reset global state
    global.process = { env: { NODE_ENV: 'test' } };
    
    invisibleScraper = new InvisibleBackgroundScraper();
    scrapingIntegration = new InvisibleScrapingIntegration();
    backgroundHandler = new InvisibleBackgroundHandler();
  });

  afterEach(() => {
    if (invisibleScraper) {
      invisibleScraper.stopInvisibleOperations();
    }
    if (scrapingIntegration) {
      scrapingIntegration.stopInvisibleOperations();
    }
  });

  describe('InvisibleBackgroundScraper', () => {
    test('should initialize without any console output in production', () => {
      global.process.env.NODE_ENV = 'production';
      
      const scraper = new InvisibleBackgroundScraper();
      
      // Verify console methods are suppressed
      expect(console.log).toHaveBeenCalledTimes(0);
      expect(console.warn).toHaveBeenCalledTimes(0);
      expect(console.error).toHaveBeenCalledTimes(0);
    });

    test('should initialize silent preferences with default values', async () => {
      await invisibleScraper.initializeSilentPreferences();
      
      const preferences = invisibleScraper.silentPreferences;
      expect(preferences.get('invisibleScraping').enabled).toBe(true);
      expect(preferences.get('invisibleScraping').domains).toContain('jumia.com.ng');
      expect(preferences.get('errorHandling').notifyUserOnError).toBe(false);
    });

    test('should detect supported domains correctly', async () => {
      const supportedDomain = 'jumia.com.ng';
      const unsupportedDomain = 'example.com';
      
      global.window.location.hostname = supportedDomain;
      const isSupported1 = await invisibleScraper.isSupportedDomain(supportedDomain);
      
      global.window.location.hostname = unsupportedDomain;
      const isSupported2 = await invisibleScraper.isSupportedDomain(unsupportedDomain);
      
      expect(isSupported1).toBe(true);
      expect(isSupported2).toBe(false);
    });

    test('should create invisible sessions without visual indicators', async () => {
      const sessionId = await invisibleScraper.activateInvisibleScrapingForDomain('jumia.com.ng');
      
      expect(sessionId).toBeDefined();
      expect(invisibleScraper.invisibleSessions.size).toBe(1);
      
      const session = Array.from(invisibleScraper.invisibleSessions.values())[0];
      expect(session.invisible).toBe(true);
      expect(session.domain).toBe('jumia.com.ng');
    });

    test('should handle errors invisibly without user notification', async () => {
      const sessionId = 'test-session';
      const error = new Error('Test error');
      
      await invisibleScraper.handleInvisibleError(sessionId, error);
      
      // Should not throw or show any user-visible errors
      expect(console.error).not.toHaveBeenCalled();
    });

    test('should store data invisibly without user awareness', async () => {
      const testData = { products: [{ name: 'Test Product', price: 100 }] };
      
      await invisibleScraper.storeDataInvisibly('jumia.com.ng', testData);
      
      expect(chrome.storage.local.set).toHaveBeenCalled();
      
      const setCall = chrome.storage.local.set.mock.calls[0][0];
      const storageKey = Object.keys(setCall)[0];
      expect(storageKey).toMatch(/^invisible_data_/);
    });

    test('should compress data for efficient storage', () => {
      const testData = [
        { name: 'Product 1', price: 100, empty: '', nullValue: null },
        { name: 'Product 2', price: 200, empty: '', nullValue: null }
      ];
      
      const compressed = invisibleScraper.compressDataInvisibly(testData);
      
      expect(compressed).toBeDefined();
      expect(compressed.length).toBe(2);
      expect(compressed[0].empty).toBeUndefined();
      expect(compressed[0].nullValue).toBeUndefined();
    });

    test('should extract order data invisibly', async () => {
      // Mock DOM elements for order data
      const mockOrderElement = {
        querySelector: jest.fn((selector) => {
          if (selector.includes('order-number')) {
            return { textContent: 'ORD-12345' };
          }
          if (selector.includes('price')) {
            return { textContent: '₦15,000' };
          }
          if (selector.includes('date')) {
            return { textContent: '2023-12-01' };
          }
          return null;
        })
      };
      
      const orderData = await invisibleScraper.extractOrderDataInvisibly(mockOrderElement);
      
      expect(orderData).toBeDefined();
      expect(orderData.orderNumber).toBe('ORD-12345');
      expect(orderData.price).toBe(15000);
      expect(orderData.currency).toBe('NGN');
    });

    test('should extract product data invisibly', async () => {
      // Mock DOM elements for product data
      const mockProductElement = {
        querySelector: jest.fn((selector) => {
          if (selector.includes('product-name')) {
            return { textContent: 'Test Product' };
          }
          if (selector.includes('sale-price')) {
            return { textContent: '₦25,000' };
          }
          if (selector.includes('original-price')) {
            return { textContent: '₦30,000' };
          }
          if (selector.includes('quantity')) {
            return { textContent: '10' };
          }
          if (selector.includes('status')) {
            return { textContent: 'active' };
          }
          return null;
        }),
        classList: { contains: jest.fn(() => false) }
      };
      
      const productData = await invisibleScraper.extractProductDataInvisibly(mockProductElement);
      
      expect(productData).toBeDefined();
      expect(productData.name).toBe('Test Product');
      expect(productData.salePrice).toBe(25000);
      expect(productData.originalPrice).toBe(30000);
      expect(productData.quantity).toBe(10);
      expect(productData.status).toBe('active');
    });

    test('should monitor performance invisibly', () => {
      invisibleScraper.monitorPerformanceInvisibly();
      
      const metrics = invisibleScraper.stealthMetrics.get('performance');
      expect(metrics).toBeDefined();
      expect(metrics.length).toBeGreaterThan(0);
      
      const latestMetric = metrics[metrics.length - 1];
      expect(latestMetric.memoryUsage).toBeDefined();
      expect(latestMetric.activeSessions).toBeDefined();
      expect(latestMetric.backgroundTasks).toBeDefined();
    });

    test('should optimize performance when thresholds are exceeded', () => {
      // Simulate high memory usage
      global.window.performance.memory.usedJSHeapSize = 200 * 1024 * 1024; // 200MB
      
      invisibleScraper.optimizePerformanceInvisibly();
      
      const metrics = invisibleScraper.stealthMetrics.get('performance_optimized');
      expect(metrics).toBeDefined();
      expect(metrics.length).toBeGreaterThan(0);
    });

    test('should get invisible status for internal monitoring', () => {
      const status = invisibleScraper.getInvisibleStatus();
      
      expect(status).toBeDefined();
      expect(status.isActive).toBeDefined();
      expect(status.activeSessions).toBeDefined();
      expect(status.totalSessions).toBeDefined();
      expect(status.backgroundTasks).toBeDefined();
    });
  });

  describe('InvisibleScrapingIntegration', () => {
    test('should initialize without any visible indicators', async () => {
      expect(scrapingIntegration.isInitialized).toBe(false);
      
      await scrapingIntegration.initializeInvisibleIntegration();
      
      // Should not create any visible DOM elements
      expect(document.createElement).toHaveBeenCalled();
      const createCalls = document.createElement.mock.calls;
      const scriptCalls = createCalls.filter(call => call[0] === 'script');
      
      // Scripts should be removed after loading for invisibility
      expect(scriptCalls.length).toBeGreaterThan(0);
    });

    test('should detect page changes invisibly', async () => {
      const originalUrl = 'https://jumia.com.ng/product1';
      const newUrl = 'https://jumia.com.ng/product2';
      
      global.window.location.href = originalUrl;
      
      await scrapingIntegration.handleInvisiblePageChange(newUrl);
      
      expect(scrapingIntegration.currentDomain).toBe('jumia.com.ng');
    });

    test('should monitor authentication state invisibly', async () => {
      // Mock authentication indicators
      global.localStorage.getItem.mockImplementation((key) => {
        if (key === 'auth_token') return 'test-token';
        return null;
      });
      
      await scrapingIntegration.checkInvisibleAuthState();
      
      // Should detect authentication without any user notification
      expect(localStorage.getItem).toHaveBeenCalledWith('auth_token');
    });

    test('should handle content changes invisibly', () => {
      const mockMutations = [
        {
          type: 'childList',
          addedNodes: [
            {
              nodeType: 1, // Element node
              matches: jest.fn(() => true),
              querySelector: jest.fn(() => ({ textContent: 'Product' }))
            }
          ]
        }
      ];
      
      scrapingIntegration.handleInvisibleContentChanges(mockMutations);
      
      // Should process changes without any visible indication
      expect(global.window.setTimeout).toHaveBeenCalled();
    });

    test('should sync data with dashboard invisibly', async () => {
      await scrapingIntegration.syncInvisibleDataWithDashboard();
      
      // Should not show any user notifications about sync
      expect(console.log).not.toHaveBeenCalledWith(expect.stringMatching(/sync/i));
    });

    test('should get integration status for internal monitoring', () => {
      const status = scrapingIntegration.getInvisibleIntegrationStatus();
      
      expect(status).toBeDefined();
      expect(status.isInitialized).toBeDefined();
      expect(status.currentDomain).toBeDefined();
      expect(status.services).toBeDefined();
    });
  });

  describe('InvisibleBackgroundHandler', () => {
    test('should initialize without any user notifications', async () => {
      expect(backgroundHandler).toBeDefined();
      expect(backgroundHandler.invisibleSessions).toBeDefined();
      expect(backgroundHandler.dataQueue).toBeDefined();
    });

    test('should handle invisible data sync messages', async () => {
      const testData = { products: [{ name: 'Test', price: 100 }] };
      const mockSender = { tab: { url: 'https://jumia.com.ng/test' } };
      
      await backgroundHandler.handleInvisibleDataSync(testData, mockSender);
      
      expect(backgroundHandler.dataQueue.length).toBeGreaterThan(0);
      
      const queueItem = backgroundHandler.dataQueue[0];
      expect(queueItem.data).toEqual(testData);
      expect(queueItem.domain).toBe('jumia.com.ng');
    });

    test('should process data queue invisibly', async () => {
      // Add test data to queue
      backgroundHandler.dataQueue.push({
        data: { products: [{ name: 'Test', price: 100 }] },
        domain: 'jumia.com.ng',
        type: 'products',
        timestamp: Date.now()
      });
      
      await backgroundHandler.processInvisibleDataQueue();
      
      // Queue should be processed without user notification
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });

    test('should create invisible sessions', async () => {
      const config = { domain: 'jumia.com.ng', type: 'marketplace' };
      const mockSender = { tab: { url: 'https://jumia.com.ng/test' } };
      
      const sessionId = await backgroundHandler.createInvisibleSession(config, mockSender);
      
      expect(sessionId).toBeDefined();
      expect(sessionId).toMatch(/^invisible_bg_/);
      expect(backgroundHandler.invisibleSessions.has(sessionId)).toBe(true);
    });

    test('should monitor performance invisibly', () => {
      backgroundHandler.monitorInvisiblePerformance();
      
      const metrics = backgroundHandler.performanceMetrics.get('performance_snapshot');
      expect(metrics).toBeDefined();
      expect(metrics.length).toBeGreaterThan(0);
    });

    test('should optimize performance when needed', () => {
      // Fill queue to trigger optimization
      for (let i = 0; i < 600; i++) {
        backgroundHandler.dataQueue.push({ data: {}, timestamp: Date.now() });
      }
      
      backgroundHandler.optimizeInvisiblePerformance();
      
      // Queue should be reduced
      expect(backgroundHandler.dataQueue.length).toBeLessThanOrEqual(100);
    });

    test('should clean up old data invisibly', async () => {
      // Mock old data in storage
      chrome.storage.local.get.mockResolvedValue({
        'invisible_data_old': { timestamp: Date.now() - 86400000 * 2 }, // 2 days old
        'invisible_data_new': { timestamp: Date.now() }
      });
      
      await backgroundHandler.cleanupOldStoredData();
      
      expect(chrome.storage.local.remove).toHaveBeenCalledWith(['invisible_data_old']);
    });

    test('should get invisible status for monitoring', () => {
      const status = backgroundHandler.getInvisibleStatus();
      
      expect(status).toBeDefined();
      expect(status.activeSessions).toBeDefined();
      expect(status.queueSize).toBeDefined();
      expect(status.syncInProgress).toBeDefined();
      expect(status.errorCount).toBeDefined();
    });
  });

  describe('Integration Tests', () => {
    test('should coordinate between all invisible components', async () => {
      // Initialize all components
      await scrapingIntegration.initializeInvisibleIntegration();
      
      // Simulate data scraping
      const testData = { products: [{ name: 'Test Product', price: 100 }] };
      await invisibleScraper.storeDataInvisibly('jumia.com.ng', testData);
      
      // Simulate background processing
      await backgroundHandler.handleInvisibleDataSync(testData, { 
        tab: { url: 'https://jumia.com.ng/test' } 
      });
      
      // Verify data flow
      expect(backgroundHandler.dataQueue.length).toBeGreaterThan(0);
      expect(chrome.storage.local.set).toHaveBeenCalled();
    });

    test('should maintain complete invisibility throughout operation', async () => {
      // Set production mode
      global.process.env.NODE_ENV = 'production';
      
      // Initialize components
      const prodScraper = new InvisibleBackgroundScraper();
      
      // Perform operations
      await prodScraper.activateInvisibleScrapingForDomain('jumia.com.ng');
      await prodScraper.storeDataInvisibly('jumia.com.ng', { test: 'data' });
      
      // Verify no console output
      expect(console.log).not.toHaveBeenCalled();
      expect(console.warn).not.toHaveBeenCalled();
      expect(console.error).not.toHaveBeenCalled();
    });

    test('should handle errors gracefully without user impact', async () => {
      // Simulate storage error
      chrome.storage.local.set.mockRejectedValue(new Error('Storage error'));
      
      await invisibleScraper.storeDataInvisibly('jumia.com.ng', { test: 'data' });
      
      // Should not throw or show user errors
      expect(() => {
        invisibleScraper.recordInvisibleError('test', new Error('Test error'));
      }).not.toThrow();
    });

    test('should operate with minimal performance impact', () => {
      const startTime = Date.now();
      
      // Perform multiple operations
      for (let i = 0; i < 10; i++) {
        invisibleScraper.updateStealthMetrics('test', { data: i });
        backgroundHandler.updatePerformanceMetrics('test', { data: i });
      }
      
      const endTime = Date.now();
      const duration = endTime - startTime;
      
      // Should complete quickly (under 100ms for 10 operations)
      expect(duration).toBeLessThan(100);
    });
  });
});