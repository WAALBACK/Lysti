// Unit tests for content script DOM extraction functions
// Run with: npm test

/**
 * @jest-environment jsdom
 */

// Mock Chrome APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn()
    },
    lastError: null
  }
};

// Mock console to reduce test noise
global.console = {
  log: jest.fn(),
  error: jest.fn(),
  warn: jest.fn()
};

describe('Jumia Vendor Centre Content Script', () => {
  let contentScript;
  
  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = '';
    
    // Reset window location
    delete window.location;
    window.location = { href: 'https://www.jumia.com.ng/vendor/products' };
    
    // Reset global state
    window.jumiaOptimizerInjected = false;
    
    // Load content script
    const fs = require('fs');
    const path = require('path');
    const contentScriptPath = path.join(__dirname, '../content/content.js');
    const contentScriptCode = fs.readFileSync(contentScriptPath, 'utf8');
    
    // Execute content script in test environment
    eval(contentScriptCode);
    
    // Access debug functions
    contentScript = window.jumiaOptimizerDebug;
  });
  
  afterEach(() => {
    jest.clearAllMocks();
  });
  
  describe('isJumiaVendorPage', () => {
    test('should detect vendor URL patterns', () => {
      const testUrls = [
        'https://www.jumia.com.ng/vendor/products',
        'https://vendor.jumia.com/dashboard',
        'https://www.jumia.co.ke/seller/inventory',
        'https://seller.jumia.com.eg/orders'
      ];
      
      testUrls.forEach(url => {
        window.location.href = url;
        expect(contentScript.isJumiaVendorPage()).toBe(true);
      });
    });
    
    test('should detect vendor DOM elements', () => {
      window.location.href = 'https://www.jumia.com/some-page';
      
      // Add vendor-related DOM elements
      document.body.innerHTML = '<div class="vendor-dashboard">Vendor Content</div>';
      
      expect(contentScript.isJumiaVendorPage()).toBe(true);
    });
    
    test('should reject non-vendor pages', () => {
      window.location.href = 'https://www.jumia.com/products/shoes';
      document.body.innerHTML = '<div class="product-listing">Regular Product</div>';
      
      expect(contentScript.isJumiaVendorPage()).toBe(false);
    });
  });
  
  describe('extractPrice', () => {
    test('should extract price from common price selectors', () => {
      document.body.innerHTML = `
        <div class="price-current">₦25,500.00</div>
      `;
      
      const price = contentScript.extractPrice();
      expect(price).toBe(25500);
    });
    
    test('should handle different price formats', () => {
      const testCases = [
        { html: '<span class="amount">₦1,250.50</span>', expected: 1250.50 },
        { html: '<div data-testid="price">$99.99</div>', expected: 99.99 },
        { html: '<span class="selling-price">KSh 5,000</span>', expected: 5000 },
        { html: '<div class="current-price">EGP 750.25</div>', expected: 750.25 }
      ];
      
      testCases.forEach(({ html, expected }) => {
        document.body.innerHTML = html;
        const price = contentScript.extractPrice();
        expect(price).toBe(expected);
      });
    });
    
    test('should return null for invalid price data', () => {
      document.body.innerHTML = `
        <div class="price-current">Invalid Price</div>
      `;
      
      const price = contentScript.extractPrice();
      expect(price).toBeNull();
    });
  });
  
  describe('extractProductName', () => {
    test('should extract product name from title elements', () => {
      document.body.innerHTML = `
        <h1>Samsung Galaxy S21 Ultra 5G</h1>
      `;
      
      const name = contentScript.extractProductName();
      expect(name).toBe('Samsung Galaxy S21 Ultra 5G');
    });
    
    test('should try multiple selectors', () => {
      document.body.innerHTML = `
        <div class="product-title">iPhone 13 Pro Max</div>
      `;
      
      const name = contentScript.extractProductName();
      expect(name).toBe('iPhone 13 Pro Max');
    });
    
    test('should handle empty or missing elements', () => {
      document.body.innerHTML = `
        <div class="other-content">Not a product name</div>
      `;
      
      const name = contentScript.extractProductName();
      expect(name).toBeNull();
    });
  });
  
  describe('extractProductData', () => {
    test('should extract complete product data', () => {
      document.body.innerHTML = `
        <h1>Test Product Name</h1>
        <div class="price-current">₦15,000.00</div>
        <div class="price-old">₦20,000.00</div>
        <span class="discount-percent">25% OFF</span>
        <div class="commission-rate">8%</div>
        <span class="sku">SKU123456</span>
        <div class="in-stock">In Stock</div>
      `;
      
      // Trigger extraction
      contentScript.extractProductData();
      
      const productData = contentScript.getCurrentProductData();
      
      expect(productData).toMatchObject({
        productName: 'Test Product Name',
        price: 15000,
        originalPrice: 20000,
        discount: 25,
        commission: 8,
        sku: 'SKU123456',
        availability: 'In Stock'
      });
      
      expect(productData.url).toBe(window.location.href);
      expect(productData.timestamp).toBeGreaterThan(0);
    });
    
    test('should handle partial data gracefully', () => {
      document.body.innerHTML = `
        <h1>Partial Product</h1>
        <div class="price-current">₦5,000.00</div>
      `;
      
      contentScript.extractProductData();
      const productData = contentScript.getCurrentProductData();
      
      expect(productData.productName).toBe('Partial Product');
      expect(productData.price).toBe(5000);
      expect(productData.originalPrice).toBeNull();
      expect(productData.discount).toBeNull();
    });
  });
  
  describe('Error Handling', () => {
    test('should handle DOM query errors gracefully', () => {
      // Mock querySelector to throw error
      const originalQuerySelector = document.querySelector;
      document.querySelector = jest.fn(() => {
        throw new Error('DOM Error');
      });
      
      // Should not throw error
      expect(() => {
        contentScript.extractProductData();
      }).not.toThrow();
      
      // Restore original function
      document.querySelector = originalQuerySelector;
    });
    
    test('should handle missing Chrome APIs', () => {
      const originalChrome = global.chrome;
      global.chrome = undefined;
      
      // Should not throw error when Chrome APIs are missing
      expect(() => {
        contentScript.extractProductData();
      }).not.toThrow();
      
      global.chrome = originalChrome;
    });
  });
  
  describe('Data Change Detection', () => {
    test('should detect significant price changes', () => {
      // Set initial data
      document.body.innerHTML = `
        <div class="price-current">₦10,000.00</div>
      `;
      contentScript.extractProductData();
      
      // Change price significantly
      document.body.innerHTML = `
        <div class="price-current">₦15,000.00</div>
      `;
      
      // Should detect change
      const hasChange = contentScript.hasSignificantDataChange({
        price: 15000,
        originalPrice: null,
        discount: null,
        commission: null,
        productName: null
      });
      
      expect(hasChange).toBe(true);
    });
    
    test('should ignore minor price fluctuations', () => {
      document.body.innerHTML = `
        <div class="price-current">₦10,000.00</div>
      `;
      contentScript.extractProductData();
      
      // Very small change (less than 0.01)
      const hasChange = contentScript.hasSignificantDataChange({
        price: 10000.005,
        originalPrice: null,
        discount: null,
        commission: null,
        productName: null
      });
      
      expect(hasChange).toBe(false);
    });
  });
});