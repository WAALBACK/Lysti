/**
 * Marketplace Scraper Tests
 * Comprehensive test suite for marketplace auto-scraping engine
 */

const MarketplaceScraper = require('../src/extension/content/marketplace-scraper');

// Mock DOM environment
const { JSDOM } = require('jsdom');

describe('MarketplaceScraper', () => {
  let scraper;
  let dom;
  let window;
  let document;

  beforeEach(() => {
    // Create a mock DOM environment
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head><title>Jumia Test</title></head>
        <body>
          <div id="test-container"></div>
        </body>
      </html>
    `, {
      url: 'https://jumia.com.ng/catalog/',
      pretendToBeVisual: true,
      resources: 'usable'
    });

    window = dom.window;
    document = window.document;
    global.window = window;
    global.document = document;
    global.chrome = {
      runtime: {
        sendMessage: jest.fn()
      }
    };

    scraper = new MarketplaceScraper();
  });

  afterEach(() => {
    if (scraper) {
      scraper.stop();
    }
    dom.window.close();
  });

  describe('Region Detection', () => {
    test('should detect Nigeria region correctly', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'jumia.com.ng' },
        writable: true
      });
      
      const newScraper = new MarketplaceScraper();
      expect(newScraper.currentRegion.region).toBe('nigeria');
      expect(newScraper.currentRegion.currency).toBe('NGN');
      expect(newScraper.currentRegion.commission).toBe(0.15);
    });

    test('should detect Kenya region correctly', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'jumia.co.ke' },
        writable: true
      });
      
      const newScraper = new MarketplaceScraper();
      expect(newScraper.currentRegion.region).toBe('kenya');
      expect(newScraper.currentRegion.currency).toBe('KES');
      expect(newScraper.currentRegion.commission).toBe(0.12);
    });

    test('should detect Egypt region correctly', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'jumia.com.eg' },
        writable: true
      });
      
      const newScraper = new MarketplaceScraper();
      expect(newScraper.currentRegion.region).toBe('egypt');
      expect(newScraper.currentRegion.currency).toBe('EGP');
      expect(newScraper.currentRegion.commission).toBe(0.13);
    });

    test('should fallback to Nigeria for unknown domains', () => {
      Object.defineProperty(window, 'location', {
        value: { hostname: 'unknown-domain.com' },
        writable: true
      });
      
      const newScraper = new MarketplaceScraper();
      expect(newScraper.currentRegion.region).toBe('nigeria');
    });

    test('should detect all 9 Jumia regions', () => {
      const expectedRegions = [
        { hostname: 'jumia.com.ng', region: 'nigeria', currency: 'NGN' },
        { hostname: 'jumia.co.ke', region: 'kenya', currency: 'KES' },
        { hostname: 'jumia.ug', region: 'uganda', currency: 'UGX' },
        { hostname: 'jumia.ci', region: 'ivory-coast', currency: 'XOF' },
        { hostname: 'jumia.com.eg', region: 'egypt', currency: 'EGP' },
        { hostname: 'jumia.com.gh', region: 'ghana', currency: 'GHS' },
        { hostname: 'jumia.sn', region: 'senegal', currency: 'XOF' },
        { hostname: 'jumia.ma', region: 'morocco', currency: 'MAD' },
        { hostname: 'jumia.com.dz', region: 'algeria', currency: 'DZD' }
      ];

      expectedRegions.forEach(({ hostname, region, currency }) => {
        Object.defineProperty(window, 'location', {
          value: { hostname },
          writable: true
        });
        
        const testScraper = new MarketplaceScraper();
        expect(testScraper.currentRegion.region).toBe(region);
        expect(testScraper.currentRegion.currency).toBe(currency);
      });
    });
  });

  describe('Page Type Detection', () => {
    test('should detect product detail page', () => {
      Object.defineProperty(window, 'location', {
        value: { 
          href: 'https://jumia.com.ng/products/test-product-123',
          pathname: '/products/test-product-123'
        },
        writable: true
      });
      
      expect(scraper.detectPageType()).toBe('product-detail');
    });

    test('should detect product listing page', () => {
      Object.defineProperty(window, 'location', {
        value: { 
          href: 'https://jumia.com.ng/catalog/',
          pathname: '/catalog/'
        },
        writable: true
      });
      
      expect(scraper.detectPageType()).toBe('product-listing');
    });

    test('should detect search results page', () => {
      Object.defineProperty(window, 'location', {
        value: { 
          href: 'https://jumia.com.ng/catalog/?q=phone',
          pathname: '/catalog/'
        },
        writable: true
      });
      
      expect(scraper.detectPageType()).toBe('search-results');
    });

    test('should detect category page', () => {
      Object.defineProperty(window, 'location', {
        value: { 
          href: 'https://jumia.com.ng/category/electronics/',
          pathname: '/category/electronics/'
        },
        writable: true
      });
      
      expect(scraper.detectPageType()).toBe('category');
    });
  });

  describe('Product Card Data Extraction', () => {
    let productCard;

    beforeEach(() => {
      productCard = document.createElement('div');
      productCard.setAttribute('data-catalog-id', 'test-product-123');
      productCard.innerHTML = `
        <div class="name">Test Product Name</div>
        <div class="prc">₦25,000</div>
        <div class="old">₦30,000</div>
        <div class="bdg _dsct">17%</div>
        <div class="stars" data-rating="4.5"></div>
        <div class="rev">150 reviews</div>
        <div class="flash-sale">Flash Sale</div>
        <img src="https://example.com/image1.jpg" alt="product">
        <a href="/p/test-product-123">View Product</a>
      `;
      document.getElementById('test-container').appendChild(productCard);
    });

    test('should extract product ID correctly', () => {
      const id = scraper.extractProductId(productCard);
      expect(id).toBe('test-product-123');
    });

    test('should extract product title correctly', () => {
      const title = scraper.extractProductTitle(productCard);
      expect(title).toBe('Test Product Name');
    });

    test('should extract original price correctly', () => {
      const price = scraper.extractOriginalPrice(productCard);
      expect(price).toBe(30000);
    });

    test('should extract discounted price correctly', () => {
      const price = scraper.extractDiscountedPrice(productCard);
      expect(price).toBe(25000);
    });

    test('should extract discount percentage correctly', () => {
      const discount = scraper.extractDiscountPercentage(productCard);
      expect(discount).toBe(17);
    });

    test('should extract rating correctly', () => {
      const rating = scraper.extractRating(productCard);
      expect(rating).toBe(4.5);
    });

    test('should extract review count correctly', () => {
      const reviewCount = scraper.extractReviewCount(productCard);
      expect(reviewCount).toBe(150);
    });

    test('should detect flash sale correctly', () => {
      const isFlashSale = scraper.detectFlashSale(productCard);
      expect(isFlashSale).toBe(true);
    });

    test('should extract product images correctly', () => {
      const images = scraper.extractProductImages(productCard);
      expect(images).toContain('https://example.com/image1.jpg');
    });

    test('should extract product URL correctly', () => {
      const url = scraper.extractProductUrl(productCard);
      expect(url).toContain('/p/test-product-123');
    });

    test('should extract complete product card data', async () => {
      const data = await scraper.extractProductCardData(productCard);
      
      expect(data).toMatchObject({
        id: 'test-product-123',
        title: 'Test Product Name',
        originalPrice: 30000,
        discountedPrice: 25000,
        discountPercentage: 17,
        currency: 'NGN',
        verifiedRating: 4.5,
        reviewCount: 150,
        flashSale: true
      });
      expect(data.images).toContain('https://example.com/image1.jpg');
    });
  });

  describe('Price Parsing', () => {
    test('should parse Nigerian Naira prices correctly', () => {
      expect(scraper.parsePrice('₦25,000')).toBe(25000);
      expect(scraper.parsePrice('₦ 1,500.50')).toBe(1500.50);
      expect(scraper.parsePrice('NGN 10,000')).toBe(10000);
    });

    test('should parse Kenyan Shilling prices correctly', () => {
      expect(scraper.parsePrice('KSh 5,000')).toBe(5000);
      expect(scraper.parsePrice('KSh5,000.00')).toBe(5000);
    });

    test('should parse Egyptian Pound prices correctly', () => {
      expect(scraper.parsePrice('E£ 500')).toBe(500);
      expect(scraper.parsePrice('EGP 1,200.50')).toBe(1200.50);
    });

    test('should handle different decimal separators', () => {
      expect(scraper.parsePrice('€ 1.500,50')).toBe(1500.50);
      expect(scraper.parsePrice('$ 1,500.50')).toBe(1500.50);
    });

    test('should return null for invalid prices', () => {
      expect(scraper.parsePrice('')).toBe(null);
      expect(scraper.parsePrice('invalid')).toBe(null);
      expect(scraper.parsePrice(null)).toBe(null);
    });
  });

  describe('Product Detail Page Extraction', () => {
    beforeEach(() => {
      document.body.innerHTML = `
        <h1>Detailed Product Title</h1>
        <div class="prc">₦45,000</div>
        <div class="old">₦50,000</div>
        <div class="bdg _dsct">10%</div>
        <div class="stars" data-rating="4.8"></div>
        <div class="rev">250 reviews</div>
        <div class="description">This is a detailed product description with features and benefits.</div>
        <div class="specifications">
          <table>
            <tr><td>Brand</td><td>Samsung</td></tr>
            <tr><td>Model</td><td>Galaxy S21</td></tr>
            <tr><td>Storage</td><td>128GB</td></tr>
          </table>
        </div>
        <div class="main-features">
          <ul>
            <li>5G Connectivity</li>
            <li>Triple Camera System</li>
            <li>120Hz Display</li>
          </ul>
        </div>
        <div class="whats-in-the-box">
          <ul>
            <li>1 x Smartphone</li>
            <li>1 x Charger</li>
            <li>1 x USB Cable</li>
          </ul>
        </div>
        <div class="units-remaining">Only 5 units left</div>
        <div class="special-offers">
          <ul>
            <li>Free Delivery</li>
            <li>Jumia Festival Offer</li>
          </ul>
        </div>
        <div class="reviews">
          <div class="review">
            <div class="stars">★★★★★</div>
            <div class="comment">Great product, highly recommended!</div>
            <div class="verified">Verified Purchase</div>
            <div class="date">2024-01-15</div>
          </div>
        </div>
      `;
    });

    test('should extract detailed product title', () => {
      const title = scraper.extractDetailTitle();
      expect(title).toBe('Detailed Product Title');
    });

    test('should extract detailed prices', () => {
      const originalPrice = scraper.extractDetailOriginalPrice();
      const discountedPrice = scraper.extractDetailDiscountedPrice();
      const discountPercentage = scraper.extractDetailDiscountPercentage();
      
      expect(originalPrice).toBe(50000);
      expect(discountedPrice).toBe(45000);
      expect(discountPercentage).toBe(10);
    });

    test('should extract product description', () => {
      const description = scraper.extractDescription();
      expect(description).toBe('This is a detailed product description with features and benefits.');
    });

    test('should extract specifications', () => {
      const specs = scraper.extractSpecifications();
      expect(specs).toMatchObject({
        'Brand': 'Samsung',
        'Model': 'Galaxy S21',
        'Storage': '128GB'
      });
    });

    test('should extract main features', () => {
      const features = scraper.extractMainFeatures();
      expect(features).toContain('5G Connectivity');
      expect(features).toContain('Triple Camera System');
      expect(features).toContain('120Hz Display');
    });

    test('should extract what\'s in the box', () => {
      const boxContents = scraper.extractWhatsInTheBox();
      expect(boxContents).toContain('1 x Smartphone');
      expect(boxContents).toContain('1 x Charger');
      expect(boxContents).toContain('1 x USB Cable');
    });

    test('should extract units remaining', () => {
      const unitsRemaining = scraper.extractUnitsRemaining();
      expect(unitsRemaining).toBe(5);
    });

    test('should extract special offers', () => {
      const offers = scraper.extractSpecialOffers();
      expect(offers).toContain('Free Delivery');
      expect(offers).toContain('Jumia Festival Offer');
    });

    test('should extract customer reviews', async () => {
      const reviews = await scraper.extractCustomerReviews();
      expect(reviews).toHaveLength(1);
      expect(reviews[0]).toMatchObject({
        rating: 5,
        comment: 'Great product, highly recommended!',
        verified: true
      });
    });
  });

  describe('Product Card Finding', () => {
    test('should find product cards using multiple selectors', () => {
      document.body.innerHTML = `
        <div data-catalog-id="1">Product 1</div>
        <div class="prd">Product 2</div>
        <div class="product-item">Product 3</div>
      `;
      
      const cards = scraper.findProductCards();
      expect(cards).toHaveLength(3);
    });

    test('should return empty array when no products found', () => {
      document.body.innerHTML = '<div>No products here</div>';
      const cards = scraper.findProductCards();
      expect(cards).toHaveLength(0);
    });
  });

  describe('Data Storage', () => {
    test('should store marketplace data correctly', async () => {
      const testProducts = [
        {
          id: 'test-1',
          title: 'Test Product 1',
          originalPrice: 1000,
          discountedPrice: 800
        }
      ];

      await scraper.storeMarketplaceData(testProducts);
      
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'STORE_MARKETPLACE_DATA',
        data: expect.objectContaining({
          region: 'nigeria',
          domain: 'jumia.com.ng',
          products: testProducts
        })
      });
    });
  });

  describe('Session Management', () => {
    test('should initialize scraping session', async () => {
      await scraper.initialize();
      
      expect(scraper.isActive).toBe(true);
      expect(scraper.scrapingSession).toBeDefined();
      expect(scraper.scrapingSession.id).toMatch(/^ms_/);
      expect(scraper.scrapingSession.itemsScraped).toBe(0);
    });

    test('should stop scraping session', () => {
      scraper.isActive = true;
      scraper.scrapingSession = { itemsScraped: 5 };
      
      scraper.stop();
      
      expect(scraper.isActive).toBe(false);
      expect(scraper.scrapingSession.endTime).toBeDefined();
    });

    test('should get session status', () => {
      scraper.isActive = true;
      scraper.scrapingSession = { itemsScraped: 3 };
      
      const status = scraper.getSessionStatus();
      
      expect(status.isActive).toBe(true);
      expect(status.session.itemsScraped).toBe(3);
      expect(status.region.region).toBe('nigeria');
    });
  });

  describe('Error Handling', () => {
    test('should log errors correctly', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      scraper.scrapingSession = { errors: [] };
      
      const testError = new Error('Test error');
      scraper.logError('Test message', testError);
      
      expect(consoleSpy).toHaveBeenCalledWith(
        '[MarketplaceScraper] Test message:',
        testError
      );
      expect(scraper.scrapingSession.errors).toHaveLength(1);
      expect(scraper.scrapingSession.errors[0]).toMatchObject({
        type: 'extraction_error',
        message: 'Test message',
        error: 'Test error'
      });
      
      consoleSpy.mockRestore();
    });

    test('should handle missing DOM elements gracefully', () => {
      document.body.innerHTML = '<div>Empty page</div>';
      
      expect(() => {
        scraper.extractProductTitle(document.body);
        scraper.extractOriginalPrice(document.body);
        scraper.extractDiscountedPrice(document.body);
      }).not.toThrow();
    });
  });

  describe('Currency and Localization', () => {
    test('should handle different currency formats', () => {
      const testCases = [
        { input: '₦ 25,000', expected: 25000 },
        { input: 'KSh 5,000.50', expected: 5000.50 },
        { input: 'E£ 1,200', expected: 1200 },
        { input: 'GH₵ 800.75', expected: 800.75 },
        { input: 'CFA 15,000', expected: 15000 },
        { input: 'DH 900', expected: 900 },
        { input: 'DA 3,500', expected: 3500 }
      ];

      testCases.forEach(({ input, expected }) => {
        expect(scraper.parsePrice(input)).toBe(expected);
      });
    });

    test('should set correct currency for each region', () => {
      const regions = Object.keys(scraper.JUMIA_REGIONS);
      
      regions.forEach(hostname => {
        Object.defineProperty(window, 'location', {
          value: { hostname },
          writable: true
        });
        
        const testScraper = new MarketplaceScraper();
        const expectedCurrency = scraper.JUMIA_REGIONS[hostname].currency;
        expect(testScraper.currentRegion.currency).toBe(expectedCurrency);
      });
    });
  });

  describe('Anti-Detection Measures', () => {
    test('should generate random delays within range', async () => {
      const startTime = Date.now();
      await scraper.randomDelay();
      const endTime = Date.now();
      const delay = endTime - startTime;
      
      expect(delay).toBeGreaterThanOrEqual(scraper.minDelay - 100); // Allow 100ms tolerance
      expect(delay).toBeLessThanOrEqual(scraper.maxDelay + 100);
    });

    test('should generate unique session IDs', () => {
      const id1 = scraper.generateSessionId();
      const id2 = scraper.generateSessionId();
      
      expect(id1).toMatch(/^ms_\d+_[a-z0-9]+$/);
      expect(id2).toMatch(/^ms_\d+_[a-z0-9]+$/);
      expect(id1).not.toBe(id2);
    });
  });

  describe('Integration Tests', () => {
    test('should handle complete product listing scraping workflow', async () => {
      // Setup product listing page
      document.body.innerHTML = `
        <div data-catalog-id="prod-1" class="prd">
          <div class="name">Product 1</div>
          <div class="prc">₦10,000</div>
          <div class="old">₦12,000</div>
          <div class="bdg _dsct">17%</div>
          <div class="stars" data-rating="4.0"></div>
          <div class="rev">50 reviews</div>
          <img src="https://example.com/img1.jpg" alt="product">
          <a href="/p/prod-1">View</a>
        </div>
        <div data-catalog-id="prod-2" class="prd">
          <div class="name">Product 2</div>
          <div class="prc">₦15,000</div>
          <div class="stars" data-rating="4.5"></div>
          <div class="rev">75 reviews</div>
          <img src="https://example.com/img2.jpg" alt="product">
          <a href="/p/prod-2">View</a>
        </div>
      `;

      Object.defineProperty(window, 'location', {
        value: { 
          href: 'https://jumia.com.ng/catalog/',
          pathname: '/catalog/',
          hostname: 'jumia.com.ng'
        },
        writable: true
      });

      // Mock the delay to speed up tests
      scraper.randomDelay = jest.fn().mockResolvedValue();

      await scraper.scrapeProductListing();

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'STORE_MARKETPLACE_DATA',
        data: expect.objectContaining({
          region: 'nigeria',
          domain: 'jumia.com.ng',
          products: expect.arrayContaining([
            expect.objectContaining({
              id: 'prod-1',
              title: 'Product 1',
              originalPrice: 12000,
              discountedPrice: 10000
            }),
            expect.objectContaining({
              id: 'prod-2',
              title: 'Product 2',
              discountedPrice: 15000
            })
          ])
        })
      });
    });
  });
});