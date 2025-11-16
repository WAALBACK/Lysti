// VendorCenter Scraper Tests
// Tests for the VendorCenter auto-scraping functionality

// Add polyfills for Node.js environment
global.TextEncoder = require('util').TextEncoder;
global.TextDecoder = require('util').TextDecoder;

const { JSDOM } = require('jsdom');

// Mock Chrome extension APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn((message, callback) => {
      if (callback) callback({ success: true });
    }),
    onMessage: {
      addListener: jest.fn()
    },
    lastError: null
  }
};

// Mock window and document
const dom = new JSDOM(`
  <!DOCTYPE html>
  <html>
    <head><title>Jumia VendorCenter</title></head>
    <body>
      <div class="vendor-content">
        <!-- Mock VendorCenter content will be added by tests -->
      </div>
    </body>
  </html>
`, {
  url: 'https://vendor.jumia.com.ng/dashboard',
  pretendToBeVisual: true,
  resources: 'usable'
});

global.window = dom.window;
global.document = dom.window.document;
global.MutationObserver = dom.window.MutationObserver;
global.CustomEvent = dom.window.CustomEvent;

// Load the VendorCenter scraper
require('../src/extension/content/vendorcenter-scraper.js');

describe('VendorCenter Scraper', () => {
  let scraper;
  
  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = `
      <div class="vendor-content">
        <!-- Content will be added by individual tests -->
      </div>
    `;
    
    // Create new scraper instance
    scraper = new window.JumiaVendorCenterScraper();
    
    // Reset mocks
    jest.clearAllMocks();
  });
  
  afterEach(() => {
    if (scraper) {
      scraper.stop();
    }
  });

  describe('Initialization', () => {
    test('should initialize successfully on VendorCenter page', async () => {
      // Mock authentication elements and set proper URL
      Object.defineProperty(window, 'location', {
        value: new URL('https://vendor.jumia.com.ng/dashboard'),
        writable: true
      });
      
      document.body.innerHTML = `
        <div class="user-info">
          <span class="shop-name">Test Shop</span>
        </div>
      `;
      
      // Mock the scraping methods to avoid DOM access issues during initialization
      const originalStartStealth = scraper.startStealthScraping;
      const originalSetupPageMonitoring = scraper.setupPageMonitoring;
      scraper.startStealthScraping = jest.fn();
      scraper.setupPageMonitoring = jest.fn();
      
      const result = await scraper.initialize();
      
      // Restore original methods
      scraper.startStealthScraping = originalStartStealth;
      scraper.setupPageMonitoring = originalSetupPageMonitoring;
      
      expect(result).toBe(true);
      expect(scraper.isInitialized).toBe(true);
      expect(scraper.isLoggedIn).toBe(true);
      expect(scraper.sessionData.shopName).toBe('Test Shop');
    });
    
    test('should fail initialization when not logged in', async () => {
      // No authentication elements
      document.body.innerHTML = '<div>Login required</div>';
      
      const result = await scraper.initialize();
      expect(result).toBe(false);
      expect(scraper.isLoggedIn).toBe(false);
    });
    
    test('should detect VendorCenter page correctly', () => {
      // Test various VendorCenter URL patterns
      const vendorUrls = [
        'https://vendor.jumia.com.ng/dashboard',
        'https://seller.jumia.co.ke/products',
        'https://partner.jumia.ug/orders',
        'https://merchant.jumia.com.eg/profile'
      ];
      
      vendorUrls.forEach(url => {
        Object.defineProperty(window, 'location', {
          value: new URL(url),
          writable: true
        });
        
        expect(scraper.isVendorCenterPage()).toBe(true);
      });
    });
  });

  describe('Authentication Detection', () => {
    test('should detect logged in state with shop name', async () => {
      document.body.innerHTML = `
        <div class="seller-info">
          <h1 class="shop-name">My Electronics Store</h1>
          <div data-user-id="12345">User Info</div>
        </div>
      `;
      
      await scraper.checkAuthenticationStatus();
      
      expect(scraper.isLoggedIn).toBe(true);
      expect(scraper.sessionData.shopName).toBe('My Electronics Store');
      expect(scraper.sessionData.userId).toBe('12345');
    });
    
    test('should handle missing authentication elements', async () => {
      document.body.innerHTML = '<div>No auth elements</div>';
      
      await scraper.checkAuthenticationStatus();
      
      expect(scraper.isLoggedIn).toBe(false);
      expect(scraper.sessionData.shopName).toBeNull();
    });
  });

  describe('Section Detection', () => {
    test('should detect different VendorCenter sections', () => {
      const sectionTests = [
        { url: 'https://vendor.jumia.com.ng/orders', expected: 'orders' },
        { url: 'https://vendor.jumia.com.ng/products', expected: 'products' },
        { url: 'https://vendor.jumia.com.ng/manage-products', expected: 'products' },
        { url: 'https://vendor.jumia.com.ng/profile', expected: 'profile' },
        { url: 'https://vendor.jumia.com.ng/promotions', expected: 'promotions' },
        { url: 'https://vendor.jumia.com.ng/dashboard', expected: 'dashboard' },
        { url: 'https://vendor.jumia.com.ng/unknown', expected: 'unknown' }
      ];
      
      sectionTests.forEach(({ url, expected }) => {
        Object.defineProperty(window, 'location', {
          value: new URL(url),
          writable: true
        });
        
        expect(scraper.getCurrentSection()).toBe(expected);
      });
    });
  });

  describe('Orders Section Scraping', () => {
    beforeEach(() => {
      // Mock logged in state
      scraper.isLoggedIn = true;
      scraper.sessionData = {
        userId: '12345',
        shopName: 'Test Shop',
        lastActivity: Date.now()
      };
    });
    
    test('should scrape orders data correctly', async () => {
      document.body.innerHTML = `
        <div class="orders-section">
          <div class="order-row">
            <span class="order-number">ORD-001</span>
            <span class="order-total">₦15,000</span>
            <span class="order-date">2024-01-15</span>
            <span class="order-status">Completed</span>
            <span class="customer-name">John Doe</span>
          </div>
          <div class="order-row">
            <span class="order-number">ORD-002</span>
            <span class="order-total">₦8,500</span>
            <span class="order-date">2024-01-14</span>
            <span class="order-status">Processing</span>
            <span class="customer-name">Jane Smith</span>
          </div>
        </div>
      `;
      
      const result = await scraper.scrapeOrdersSection();
      
      expect(result).toBeTruthy();
      expect(result.type).toBe('vendorcenter_orders');
      expect(result.data.orders).toHaveLength(2);
      
      const firstOrder = result.data.orders[0];
      expect(firstOrder.orderNumber).toBe('ORD-001');
      expect(firstOrder.price).toBe(15000);
      expect(firstOrder.currency).toBe('NGN');
      expect(firstOrder.status).toBe('Completed');
      expect(firstOrder.customer).toBe('John Doe');
    });
    
    test('should handle empty orders section', async () => {
      document.body.innerHTML = '<div class="orders-section">No orders found</div>';
      
      const result = await scraper.scrapeOrdersSection();
      
      expect(result).toBeTruthy();
      expect(result.data.orders).toHaveLength(0);
    });
  });

  describe('Products Section Scraping', () => {
    beforeEach(() => {
      scraper.isLoggedIn = true;
      scraper.sessionData = {
        userId: '12345',
        shopName: 'Test Shop',
        lastActivity: Date.now()
      };
    });
    
    test('should scrape products data correctly', async () => {
      document.body.innerHTML = `
        <div class="products-section">
          <div class="product-row">
            <span class="product-name">Samsung Galaxy S21</span>
            <span class="sale-price">₦250,000</span>
            <span class="original-price">₦300,000</span>
            <span class="currency">NGN</span>
            <span class="quantity">15</span>
            <span class="visibility active">Published</span>
            <span class="active-status enabled">Active</span>
            <span class="sku">SKU-001</span>
          </div>
          <div class="product-row">
            <span class="product-name">iPhone 13</span>
            <span class="sale-price">₦400,000</span>
            <span class="original-price">₦450,000</span>
            <span class="quantity">8</span>
            <span class="visibility inactive">Draft</span>
            <span class="active-status disabled">Inactive</span>
            <span class="sku">SKU-002</span>
          </div>
        </div>
      `;
      
      const result = await scraper.scrapeProductsSection();
      
      expect(result).toBeTruthy();
      expect(result.type).toBe('vendorcenter_products');
      expect(result.data.products).toHaveLength(2);
      
      const firstProduct = result.data.products[0];
      expect(firstProduct.name).toBe('Samsung Galaxy S21');
      expect(firstProduct.salePrice).toBe(250000);
      expect(firstProduct.originalPrice).toBe(300000);
      expect(firstProduct.currency).toBe('NGN');
      expect(firstProduct.quantity).toBe(15);
      expect(firstProduct.visible).toBe(true);
      expect(firstProduct.active).toBe(true);
      expect(firstProduct.sellerSKU).toBe('SKU-001');
      
      const secondProduct = result.data.products[1];
      expect(secondProduct.visible).toBe(false);
      expect(secondProduct.active).toBe(false);
    });
  });

  describe('Profile Section Scraping', () => {
    beforeEach(() => {
      scraper.isLoggedIn = true;
      scraper.sessionData = {
        userId: '12345',
        shopName: 'Test Shop',
        lastActivity: Date.now()
      };
    });
    
    test('should scrape profile data correctly', async () => {
      document.body.innerHTML = `
        <div class="profile-section">
          <h1 class="shop-name">Electronics World</h1>
          <div class="business-info">Electronics retailer since 2010</div>
          <div class="contact-info">
            <div class="phone">+234-123-456-789</div>
            <div class="email">contact@electronicsworld.com</div>
            <div class="address">123 Lagos Street, Lagos, Nigeria</div>
          </div>
          <div class="description">We sell quality electronics at affordable prices</div>
        </div>
      `;
      
      const result = await scraper.scrapeProfileSection();
      
      expect(result).toBeTruthy();
      expect(result.type).toBe('vendorcenter_profile');
      expect(result.data.shopName).toBe('Electronics World');
      expect(result.data.businessInfo).toBe('Electronics retailer since 2010');
      expect(result.data.phone).toBe('+234-123-456-789');
      expect(result.data.email).toBe('contact@electronicsworld.com');
      expect(result.data.address).toBe('123 Lagos Street, Lagos, Nigeria');
      expect(result.data.description).toBe('We sell quality electronics at affordable prices');
    });
  });

  describe('Promotions Section Scraping', () => {
    beforeEach(() => {
      scraper.isLoggedIn = true;
      scraper.sessionData = {
        userId: '12345',
        shopName: 'Test Shop',
        lastActivity: Date.now()
      };
    });
    
    test('should scrape promotions data correctly', async () => {
      document.body.innerHTML = `
        <div class="promotions-section">
          <div class="total-revenue">₦1,250,000</div>
          <div class="top-contributors">
            <div>Samsung Galaxy S21</div>
            <div>iPhone 13</div>
            <div>MacBook Pro</div>
          </div>
          <div class="highlight-products-container">
            <div class="highlight-products">
              <span class="product-name">Samsung Galaxy S21</span>
              <span class="sku">SKU-001</span>
              <span class="page-views">1,250</span>
              <span class="items-sold">45</span>
              <span class="product-revenue">₦450,000</span>
            </div>
            <div class="highlight-products">
              <span class="product-name">iPhone 13</span>
              <span class="sku">SKU-002</span>
              <span class="page-views">980</span>
              <span class="items-sold">32</span>
              <span class="product-revenue">₦320,000</span>
            </div>
          </div>
        </div>
      `;
      
      const result = await scraper.scrapePromotionsSection();
      
      expect(result).toBeTruthy();
      expect(result.type).toBe('vendorcenter_promotions');
      expect(result.data.revenue).toBe(1250000);
      expect(result.data.topContributors).toHaveLength(3);
      expect(result.data.topContributors[0]).toBe('Samsung Galaxy S21');
      expect(result.data.highlightProducts).toHaveLength(2);
      
      const firstProduct = result.data.highlightProducts[0];
      expect(firstProduct.product).toBe('Samsung Galaxy S21');
      expect(firstProduct.sellerSKU).toBe('SKU-001');
      expect(firstProduct.pageViews).toBe(1250);
      expect(firstProduct.itemsSold).toBe(45);
      expect(firstProduct.revenue).toBe(450000);
    });
  });

  describe('Data Parsing Utilities', () => {
    test('should parse prices correctly', () => {
      const testCases = [
        { input: '₦15,000', expected: 15000 },
        { input: 'KSh 2,500.50', expected: 2500.50 },
        { input: '$100.99', expected: 100.99 },
        { input: 'No price', expected: null },
        { input: '', expected: null },
        { input: null, expected: null }
      ];
      
      testCases.forEach(({ input, expected }) => {
        expect(scraper.parsePrice(input)).toBe(expected);
      });
    });
    
    test('should parse numbers correctly', () => {
      const testCases = [
        { input: '1,250 views', expected: 1250 },
        { input: '45 items', expected: 45 },
        { input: 'No number', expected: null },
        { input: '', expected: null }
      ];
      
      testCases.forEach(({ input, expected }) => {
        expect(scraper.parseNumber(input)).toBe(expected);
      });
    });
    
    test('should extract currency correctly', () => {
      const testCases = [
        { input: '₦15,000', expected: 'NGN' },
        { input: 'KSh 2,500', expected: 'KES' },
        { input: 'USh 1,000', expected: 'UGX' },
        { input: 'CFA 500', expected: 'XOF' },
        { input: '$100', expected: null }
      ];
      
      testCases.forEach(({ input, expected }) => {
        expect(scraper.extractCurrency(input)).toBe(expected);
      });
    });
    
    test('should extract boolean status correctly', () => {
      // Test active status
      const activeElement = document.createElement('div');
      activeElement.innerHTML = '<span class="status active">Published</span>';
      expect(scraper.extractBooleanStatus(activeElement, ['.status'])).toBe(true);
      
      // Test inactive status
      const inactiveElement = document.createElement('div');
      inactiveElement.innerHTML = '<span class="status inactive">Draft</span>';
      expect(scraper.extractBooleanStatus(inactiveElement, ['.status'])).toBe(false);
      
      // Test no status
      const noStatusElement = document.createElement('div');
      noStatusElement.innerHTML = '<span>No status</span>';
      expect(scraper.extractBooleanStatus(noStatusElement, ['.status'])).toBeNull();
    });
  });

  describe('Rate Limiting', () => {
    test('should respect rate limiting', () => {
      // Reset rate limiting
      scraper.rateLimiting.currentRequests = 0;
      scraper.rateLimiting.resetTime = Date.now() + 60000;
      
      // Should allow requests under limit
      for (let i = 0; i < scraper.rateLimiting.requestsPerMinute; i++) {
        expect(scraper.canMakeRequest()).toBe(true);
      }
      
      // Should block requests over limit
      expect(scraper.canMakeRequest()).toBe(false);
    });
    
    test('should reset rate limiting after time window', () => {
      // Set rate limiting to exceeded
      scraper.rateLimiting.currentRequests = scraper.rateLimiting.requestsPerMinute;
      scraper.rateLimiting.resetTime = Date.now() - 1000; // Past time
      
      // Should allow request after reset
      expect(scraper.canMakeRequest()).toBe(true);
      expect(scraper.rateLimiting.currentRequests).toBe(1);
    });
  });

  describe('Data Caching', () => {
    test('should cache scraped data', () => {
      const testData = {
        type: 'vendorcenter_orders',
        section: 'orders',
        data: { orders: [] }
      };
      
      scraper.cacheData(testData);
      
      const cached = scraper.getCachedData('orders');
      expect(cached).toHaveLength(1);
      expect(cached[0]).toEqual(testData);
    });
    
    test('should clear old cache entries', () => {
      // Mock old timestamp
      const oldData = {
        type: 'vendorcenter_orders',
        section: 'orders',
        data: { orders: [] }
      };
      
      scraper.dataCache.set('old_key', {
        data: oldData,
        timestamp: Date.now() - (2 * 60 * 60 * 1000) // 2 hours ago
      });
      
      // Add new data (should trigger cleanup)
      const newData = {
        type: 'vendorcenter_products',
        section: 'products',
        data: { products: [] }
      };
      
      scraper.cacheData(newData);
      
      // Old data should be cleaned up
      expect(scraper.dataCache.has('old_key')).toBe(false);
    });
  });

  describe('Error Handling', () => {
    test('should handle scraping errors gracefully', async () => {
      // Mock error in findElements method
      const originalFindElements = scraper.findElements;
      scraper.findElements = jest.fn(() => {
        throw new Error('DOM access error');
      });
      
      const result = await scraper.scrapeOrdersSection();
      
      // Should return null on error
      expect(result).toBeNull();
      
      // Restore original function
      scraper.findElements = originalFindElements;
    });
    
    test('should handle missing elements gracefully', async () => {
      document.body.innerHTML = '<div>No relevant elements</div>';
      
      const result = await scraper.scrapeProductsSection();
      
      expect(result).toBeTruthy();
      expect(result.data.products).toHaveLength(0);
    });
  });

  describe('Background Communication', () => {
    test('should send data to background script', () => {
      const testData = {
        type: 'vendorcenter_orders',
        data: { orders: [] }
      };
      
      scraper.sendDataToBackground(testData);
      
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'VENDORCENTER_DATA',
        source: 'vendorcenter-scraper',
        data: testData
      }, expect.any(Function));
    });
    
    test('should handle background communication errors', () => {
      // Mock Chrome runtime error
      chrome.runtime.lastError = { message: 'Connection error' };
      
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      scraper.sendDataToBackground({ test: 'data' });
      
      expect(consoleSpy).toHaveBeenCalledWith(
        'Error sending VendorCenter data to background:',
        chrome.runtime.lastError
      );
      
      consoleSpy.mockRestore();
      chrome.runtime.lastError = null;
    });
  });

  describe('Session Management', () => {
    test('should track session information', () => {
      scraper.sessionData = {
        userId: '12345',
        shopName: 'Test Shop',
        lastActivity: Date.now()
      };
      scraper.isLoggedIn = true;
      
      const sessionInfo = scraper.getSessionInfo();
      
      expect(sessionInfo.userId).toBe('12345');
      expect(sessionInfo.shopName).toBe('Test Shop');
      expect(sessionInfo.isLoggedIn).toBe(true);
      expect(sessionInfo.currentSection).toBeDefined();
    });
  });
});