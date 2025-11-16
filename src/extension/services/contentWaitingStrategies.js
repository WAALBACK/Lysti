/**
 * Content Waiting Strategies
 * Specialized strategies for waiting for different types of content to load
 */

class ContentWaitingStrategies {
  constructor(dynamicContentHandler) {
    this.handler = dynamicContentHandler;
    
    // Common Jumia selectors with fallbacks
    this.jumiaSelectors = {
      productTitle: [
        'h1[data-cy="product-title"]',
        '.product-title h1',
        'h1.title',
        '.product-name h1',
        'h1'
      ],
      productPrice: [
        '[data-cy="price-current"]',
        '.current-price',
        '.price-current',
        '.sale-price',
        '.price'
      ],
      originalPrice: [
        '[data-cy="price-old"]',
        '.old-price',
        '.price-old',
        '.original-price',
        '.was-price'
      ],
      vendorCenterOrders: [
        '.orders-table tbody tr',
        '.order-item',
        '[data-testid="order-row"]',
        '.order-list-item'
      ],
      vendorCenterProducts: [
        '.products-table tbody tr',
        '.product-item',
        '[data-testid="product-row"]',
        '.product-list-item'
      ]
    };
  }

  /**
   * Wait for Jumia product page to fully load
   * @param {Object} options - Configuration options
   * @returns {Promise<Object>} - Promise that resolves with page readiness status
   */
  async waitForJumiaProductPage(options = {}) {
    const config = {
      timeout: 15000,
      requiredElements: ['productTitle', 'productPrice'],
      ...options
    };
    try {
      // Wait for basic page structure
      await this.handler.waitForPageReady({ maxWaitTime: 5000 });

      // Wait for required product elements
      const elementPromises = config.requiredElements.map(async (key) => {
        try {
          const element = await this.handler.waitForElement(
            this.jumiaSelectors[key], 
            { maxWaitTime: config.timeout }
          );
          return { key, element, found: true };
        } catch (error) {
          return { key, element: null, found: false, error: error.message };
        }
      });

      const results = await Promise.all(elementPromises);
      
      return {
        ready: true,
        elements: results,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        ready: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Wait for VendorCenter page to load
   * @param {string} section - VendorCenter section (orders, products, profile, promotions)
   * @param {Object} options - Configuration options
   * @returns {Promise<Object>} - Promise that resolves with section data
   */
  async waitForVendorCenterSection(section, options = {}) {
    const config = {
      timeout: 20000,
      minItems: 1,
      ...options
    };

    const sectionConfigs = {
      orders: {
        selectors: this.jumiaSelectors.vendorCenterOrders,
        dataExtractor: this.extractOrderData.bind(this)
      },
      products: {
        selectors: this.jumiaSelectors.vendorCenterProducts,
        dataExtractor: this.extractProductData.bind(this)
      }
    };

    const sectionConfig = sectionConfigs[section];
    if (!sectionConfig) {
      throw new Error(`Unknown VendorCenter section: ${section}`);
    }

    try {
      // Wait for section to load
      await this.handler.waitForElement(sectionConfig.selectors, {
        maxWaitTime: config.timeout
      });

      // Extract data
      const data = await sectionConfig.dataExtractor();
      
      return {
        section,
        loaded: true,
        data,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      return {
        section,
        loaded: false,
        error: error.message,
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Wait for search results to load
   * @param {Object} options - Configuration options
   * @returns {Promise<Array>} - Promise that resolves with search results
   */
  async waitForSearchResults(options = {}) {
    const config = {
      timeout: 15000,
      minResults: 1,
      maxResults: 100,
      ...options
    };

    const searchResultSelectors = [
      '.product-item',
      '.search-result-item',
      '[data-cy="product-card"]',
      '.product-card'
    ];

    try {
      // Wait for first result to appear
      await this.handler.waitForElement(searchResultSelectors, {
        maxWaitTime: config.timeout
      });

      // Handle infinite scroll if needed
      const results = await this.handler.handleInfiniteScroll(
        () => document.querySelectorAll(searchResultSelectors.join(',')),
        { maxItems: config.maxResults }
      );

      if (results.length < config.minResults) {
        throw new Error(`Insufficient search results: ${results.length} < ${config.minResults}`);
      }

      return Array.from(results);

    } catch (error) {
      throw new Error(`Failed to load search results: ${error.message}`);
    }
  }

  /**
   * Extract order data from VendorCenter orders section
   * @returns {Array} - Array of order objects
   */
  extractOrderData() {
    const orders = [];
    const orderRows = document.querySelectorAll(this.jumiaSelectors.vendorCenterOrders.join(','));
    
    orderRows.forEach(row => {
      try {
        const orderNumber = row.querySelector('.order-number, [data-cy="order-number"]')?.textContent?.trim();
        const price = row.querySelector('.order-price, .price, [data-cy="order-price"]')?.textContent?.trim();
        const date = row.querySelector('.order-date, .date, [data-cy="order-date"]')?.textContent?.trim();
        
        if (orderNumber && price) {
          orders.push({
            orderNumber,
            price: this.parsePrice(price),
            date: date || null,
            extractedAt: new Date().toISOString()
          });
        }
      } catch (error) {
        console.warn('Error extracting order data:', error);
      }
    });
    
    return orders;
  }

  /**
   * Extract product data from VendorCenter products section
   * @returns {Array} - Array of product objects
   */
  extractProductData() {
    const products = [];
    const productRows = document.querySelectorAll(this.jumiaSelectors.vendorCenterProducts.join(','));
    
    productRows.forEach(row => {
      try {
        const name = row.querySelector('.product-name, [data-cy="product-name"]')?.textContent?.trim();
        const salePrice = row.querySelector('.sale-price, .current-price, [data-cy="sale-price"]')?.textContent?.trim();
        const originalPrice = row.querySelector('.original-price, .old-price, [data-cy="original-price"]')?.textContent?.trim();
        
        if (name) {
          products.push({
            name,
            salePrice: salePrice ? this.parsePrice(salePrice) : null,
            originalPrice: originalPrice ? this.parsePrice(originalPrice) : null,
            extractedAt: new Date().toISOString()
          });
        }
      } catch (error) {
        console.warn('Error extracting product data:', error);
      }
    });
    
    return products;
  }

  /**
   * Parse price string to number
   * @param {string} priceStr - Price string to parse
   * @returns {number} - Parsed price number
   */
  parsePrice(priceStr) {
    if (!priceStr) return null;
    
    // Remove currency symbols and spaces, keep numbers and decimal points
    const cleanPrice = priceStr.replace(/[^\d.,]/g, '');
    
    // Handle different decimal separators
    const normalizedPrice = cleanPrice.replace(/,/g, '.');
    
    const parsed = parseFloat(normalizedPrice);
    return isNaN(parsed) ? null : parsed;
  }

  /**
   * Get current Jumia region based on domain
   * @returns {Object} - Region information
   */
  getCurrentRegion() {
    const hostname = window.location.hostname;
    const regionMap = {
      'jumia.com.ng': { region: 'nigeria', currency: 'NGN', commission: 0.15 },
      'jumia.co.ke': { region: 'kenya', currency: 'KES', commission: 0.12 },
      'jumia.ug': { region: 'uganda', currency: 'UGX', commission: 0.12 }
    };
    
    return regionMap[hostname] || { region: 'unknown', currency: 'USD', commission: 0.15 };
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ContentWaitingStrategies;
} else if (typeof window !== 'undefined') {
  window.ContentWaitingStrategies = ContentWaitingStrategies;
}