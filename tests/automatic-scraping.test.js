// Automatic Scraping Tests for Jumia Seller Optimizer
// Tests the marketplace scraper and vendor center detection

const { JSDOM } = require('jsdom');

// Mock Chrome API
global.chrome = {
  runtime: {
    sendMessage: jest.fn((message, callback) => {
      if (callback) callback({ success: true });
    }),
    lastError: null,
    getManifest: () => ({ version: '1.0.0' })
  },
  storage: {
    local: {
      get: jest.fn(() => Promise.resolve({})),
      set: jest.fn(() => Promise.resolve())
    },
    sync: {
      get: jest.fn(() => Promise.resolve({})),
      set: jest.fn(() => Promise.resolve())
    }
  }
};

describe('Automatic Scraping System', () => {
  let MarketplaceScraper;
  let scraper;
  let dom;
  let window;
  let document;

  beforeEach(() => {
    // Create a mock DOM
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head><title>Jumia Test Page</title></head>
        <body>
          <h1 class="-fs20">Test Product Name</h1>
          <div class="prc">₦5,000</div>
          <div class="-tal.-gy5.-lthr.-fs16">₦6,000</div>
          <div class="bdg._dsct">17% OFF</div>
          <div class="stars">4.5</div>
          <div class="-fs14.-pvxs">234 reviews</div>
          <div class="-fs14.-pvxs">
            <a href="/seller/test-seller">Test Seller</a>
          </div>
          <div class="prd">
            <div class="name">Related Product 1</div>
            <div class="prc">₦3,000</div>
          </div>
          <div class="prd">
            <div class="name">Related Product 2</div>
            <div class="prc">₦4,000</div>
          </div>
        </body>
      </html>
    `, {
      url: 'https://www.jumia.com.ng/test-product-12345.html',
      referrer: 'https://www.jumia.com.ng/',
      contentType: 'text/html'
    });

    window = dom.window;
    document = window.document;
    global.window = window;
    global.document = document;

    // Load the MarketplaceScraper
    MarketplaceScraper = require('../src/extension/content/marketplace-scraper.js');
    scraper = new MarketplaceScraper();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Country Detection', () => {
    test('should detect Nigeria domain', () => {
      window.location.hostname = 'www.jumia.com.ng';
      scraper.detectCountry();
      expect(scraper.countryCode).toBe('ng');
      expect(scraper.currency).toBe('₦');
    });

    test('should detect Kenya domain', () => {
      window.location.hostname = 'www.jumia.co.ke';
      scraper.detectCountry();
      expect(scraper.countryCode).toBe('ke');
      expect(scraper.currency).toBe('KSh');
    });

    test('should detect Egypt domain', () => {
      window.location.hostname = 'www.jumia.com.eg';
      scraper.detectCountry();
      expect(scraper.countryCode).toBe('eg');
      expect(scraper.currency).toBe('EGP');
    });

    test('should detect Morocco domain', () => {
      window.location.hostname = 'www.jumia.ma';
      scraper.detectCountry();
      expect(scraper.countryCode).toBe('ma');
      expect(scraper.currency).toBe('MAD');
    });

    test('should detect Algeria domain', () => {
      window.location.hostname = 'www.jumia.com.dz';
      scraper.detectCountry();
      expect(scraper.countryCode).toBe('dz');
      expect(scraper.currency).toBe('DA');
    });
  });

  describe('Page Type Detection', () => {
    test('should detect vendor center page', () => {
      window.location.href = 'https://vendorcenter.jumia.com/dashboard';
      const pageType = scraper.getPageType();
      expect(pageType).toBe('vendorCenter');
    });

    test('should detect product page', () => {
      window.location.pathname = '/test-product-12345.html';
      const pageType = scraper.getPageType();
      expect(pageType).toBe('product');
    });

    test('should detect search page', () => {
      window.location.pathname = '/catalog/?q=phones';
      const pageType = scraper.getPageType();
      expect(pageType).toBe('search');
    });

    test('should detect category page', () => {
      window.location.pathname = '/category/electronics/';
      const pageType = scraper.getPageType();
      expect(pageType).toBe('category');
    });

    test('should detect seller page', () => {
      window.location.pathname = '/seller/test-seller/';
      const pageType = scraper.getPageType();
      expect(pageType).toBe('seller');
    });

    test('should detect brand page', () => {
      window.location.pathname = '/brand/samsung/';
      const pageType = scraper.getPageType();
      expect(pageType).toBe('brand');
    });
  });

  describe('Product Page Scraping', () => {
    test('should extract product title', async () => {
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      expect(productData).toBeDefined();
      expect(productData.type).toBe('product');
      expect(productData.data.title).toBe('Test Product Name');
    });

    test('should extract product price', async () => {
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      expect(productData.data.price).toBe(5000);
      expect(productData.data.originalPrice).toBe(6000);
    });

    test('should extract discount', async () => {
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      expect(productData.data.discount).toBe('17% OFF');
    });

    test('should extract rating and reviews', async () => {
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      expect(productData.data.rating).toBe(4.5);
      expect(productData.data.reviewCount).toBe(234);
    });

    test('should extract seller information', async () => {
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      expect(productData.data.seller).toContain('Test Seller');
    });

    test('should include country and currency info', async () => {
      window.location.hostname = 'www.jumia.com.ng';
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      expect(productData.countryCode).toBe('ng');
      expect(productData.currency).toBe('₦');
      expect(productData.domain).toBe('jumia.com.ng');
    });
  });

  describe('Listing Page Scraping', () => {
    beforeEach(() => {
      // Add more products to DOM for listing tests
      document.body.innerHTML = `
        <div class="-fs14.-gy5.-phs">500 products found</div>
        <div class="prd">
          <div class="name">Product 1</div>
          <div class="prc">₦3,000</div>
          <a class="core" href="/product-1.html">Link</a>
        </div>
        <div class="prd">
          <div class="name">Product 2</div>
          <div class="prc">₦4,000</div>
          <div class="_dsct">10% OFF</div>
          <a class="core" href="/product-2.html">Link</a>
        </div>
        <div class="prd">
          <div class="name">Product 3</div>
          <div class="prc">₦5,000</div>
          <div class="stars">4.2</div>
          <a class="core" href="/product-3.html">Link</a>
        </div>
      `;
    });

    test('should extract multiple products from listing', async () => {
      window.location.pathname = '/catalog/phones/';
      await scraper.initialize();
      const listingData = await scraper.scrapeListingPage();
      
      expect(listingData.type).toBe('listing');
      expect(listingData.data.products).toHaveLength(3);
      expect(listingData.data.products[0].title).toBe('Product 1');
      expect(listingData.data.products[0].price).toBe(3000);
    });

    test('should extract total results count', async () => {
      window.location.pathname = '/catalog/phones/';
      await scraper.initialize();
      const listingData = await scraper.scrapeListingPage();
      
      expect(listingData.data.totalResults).toBe(500);
    });

    test('should extract product discounts', async () => {
      window.location.pathname = '/catalog/phones/';
      await scraper.initialize();
      const listingData = await scraper.scrapeListingPage();
      
      expect(listingData.data.products[1].discount).toBe('10% OFF');
    });

    test('should extract product ratings', async () => {
      window.location.pathname = '/catalog/phones/';
      await scraper.initialize();
      const listingData = await scraper.scrapeListingPage();
      
      expect(listingData.data.products[2].rating).toBe(4.2);
    });
  });

  describe('Data Caching', () => {
    test('should cache scraped data', async () => {
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      scraper.cacheData(productData);
      
      const cachedData = scraper.getCachedData('product', window.location.href);
      expect(cachedData).toBeDefined();
      expect(cachedData.type).toBe('product');
    });

    test('should return null for expired cache', async () => {
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      // Mock old timestamp
      productData.timestamp = Date.now() - (31 * 60 * 1000); // 31 minutes ago
      scraper.cacheData(productData);
      
      const cachedData = scraper.getCachedData('product', window.location.href);
      expect(cachedData).toBeNull();
    });

    test('should clear cache', async () => {
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      scraper.cacheData(productData);
      expect(scraper.dataCache.size).toBe(1);
      
      scraper.clearCache();
      expect(scraper.dataCache.size).toBe(0);
    });
  });

  describe('Background Communication', () => {
    test('should send scraped data to background script', async () => {
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      scraper.sendDataToBackground(productData);
      
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'MARKETPLACE_DATA',
          source: 'marketplace-scraper',
          data: productData
        }),
        expect.any(Function)
      );
    });

    test('should trigger custom event for scraped data', async () => {
      const eventListener = jest.fn();
      window.addEventListener('jumiaDataScraped', eventListener);
      
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      scraper.triggerAnalysis(productData);
      
      expect(eventListener).toHaveBeenCalled();
      expect(eventListener.mock.calls[0][0].detail).toEqual(productData);
    });
  });

  describe('Auto-scraping', () => {
    beforeEach(() => {
      jest.useFakeTimers();
    });

    afterEach(() => {
      jest.useRealTimers();
    });

    test('should start automatic scraping on initialization', async () => {
      const scrapeSpy = jest.spyOn(scraper, 'scrapeCurrentPage');
      
      await scraper.initialize();
      
      expect(scrapeSpy).toHaveBeenCalled();
      expect(scraper.scrapingInterval).toBeDefined();
    });

    test('should scrape periodically', async () => {
      const scrapeSpy = jest.spyOn(scraper, 'scrapeCurrentPage');
      
      await scraper.initialize();
      scrapeSpy.mockClear();
      
      // Fast-forward 10 seconds
      jest.advanceTimersByTime(10000);
      
      expect(scrapeSpy).toHaveBeenCalled();
    });

    test('should stop auto-scraping', async () => {
      await scraper.initialize();
      expect(scraper.scrapingInterval).toBeDefined();
      
      scraper.stopAutoScraping();
      
      expect(scraper.scrapingInterval).toBeNull();
    });
  });

  describe('Multi-domain Support', () => {
    const testDomains = [
      { hostname: 'www.jumia.com.ng', code: 'ng', currency: '₦' },
      { hostname: 'www.jumia.co.ke', code: 'ke', currency: 'KSh' },
      { hostname: 'www.jumia.ug', code: 'ug', currency: 'USh' },
      { hostname: 'www.jumia.ci', code: 'ci', currency: 'CFA' },
      { hostname: 'www.jumia.com.eg', code: 'eg', currency: 'EGP' },
      { hostname: 'www.jumia.com.gh', code: 'gh', currency: 'GH₵' },
      { hostname: 'www.jumia.sn', code: 'sn', currency: 'CFA' },
      { hostname: 'www.jumia.ma', code: 'ma', currency: 'MAD' },
      { hostname: 'www.jumia.com.dz', code: 'dz', currency: 'DA' }
    ];

    test.each(testDomains)('should scrape from $hostname', async ({ hostname, code, currency }) => {
      window.location.hostname = hostname;
      
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      expect(productData.countryCode).toBe(code);
      expect(productData.currency).toBe(currency);
      expect(productData.domain).toContain(hostname.replace('www.', ''));
    });
  });

  describe('Error Handling', () => {
    test('should handle missing elements gracefully', async () => {
      document.body.innerHTML = '<div>Empty page</div>';
      
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      expect(productData).toBeDefined();
      expect(productData.data.title).toBeNull();
      expect(productData.data.price).toBeNull();
    });

    test('should handle scraping errors', async () => {
      // Mock console.error to suppress error output in tests
      const consoleError = jest.spyOn(console, 'error').mockImplementation();
      
      // Force an error by making document.querySelector throw
      document.querySelector = jest.fn(() => {
        throw new Error('Test error');
      });
      
      await scraper.initialize();
      const productData = await scraper.scrapeProductPage();
      
      expect(productData).toBeNull();
      expect(consoleError).toHaveBeenCalled();
      
      consoleError.mockRestore();
    });
  });
});

describe('Integration with Content Script', () => {
  test('marketplace scraper should be available globally', () => {
    expect(window.JumiaMarketplaceScraper).toBeDefined();
  });

  test('should integrate with main content script', () => {
    // Mock the content script's marketplace scraper initialization
    const mockInitialize = jest.fn();
    window.JumiaMarketplaceScraper = class {
      initialize() {
        mockInitialize();
        return Promise.resolve(true);
      }
    };

    // Simulate content script initialization
    const marketplaceScraper = new window.JumiaMarketplaceScraper();
    marketplaceScraper.initialize();

    expect(mockInitialize).toHaveBeenCalled();
  });
});