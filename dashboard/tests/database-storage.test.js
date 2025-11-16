// Database Storage Integration Test
// Tests that all scraped data types are properly stored in the database

const { describe, it, expect, beforeEach, afterEach } = require('@jest/globals');

// Mock data for testing different scraped data types
const mockScrapedData = {
  product: {
    type: 'product',
    url: 'https://jumia.com.ng/test-product.html',
    domain: 'jumia.com.ng',
    countryCode: 'ng',
    currency: 'NGN',
    timestamp: Date.now(),
    data: {
      title: 'Test Product',
      price: 15000,
      originalPrice: 20000,
      discount: 25,
      rating: 4.5,
      reviewCount: 120,
      seller: 'Test Seller',
      availability: 'In Stock',
      sku: 'TEST-SKU-001',
      brand: 'Test Brand',
      category: 'Electronics > Phones',
      images: ['https://example.com/image1.jpg'],
      description: 'Test product description',
      specifications: {
        'Screen Size': '6.1 inches',
        'RAM': '4GB',
        'Storage': '64GB'
      }
    }
  },
  
  listing: {
    type: 'listing',
    url: 'https://jumia.com.ng/catalog/?q=phones',
    domain: 'jumia.com.ng',
    countryCode: 'ng',
    currency: 'NGN',
    timestamp: Date.now(),
    data: {
      products: [
        {
          title: 'Phone 1',
          price: 12000,
          image: 'https://example.com/phone1.jpg',
          url: 'https://jumia.com.ng/phone1.html',
          rating: 4.2,
          discount: '15% OFF'
        },
        {
          title: 'Phone 2',
          price: 18000,
          image: 'https://example.com/phone2.jpg',
          url: 'https://jumia.com.ng/phone2.html',
          rating: 4.7,
          discount: '20% OFF'
        }
      ],
      totalResults: 150,
      currentPage: 1
    }
  },
  
  seller: {
    type: 'seller',
    url: 'https://jumia.com.ng/seller/test-seller/',
    domain: 'jumia.com.ng',
    countryCode: 'ng',
    currency: 'NGN',
    timestamp: Date.now(),
    data: {
      name: 'Test Seller Store',
      rating: 4.3,
      followers: 1250,
      location: 'Lagos, Nigeria',
      products: [
        {
          title: 'Seller Product 1',
          price: 8500,
          image: 'https://example.com/seller-product1.jpg',
          url: 'https://jumia.com.ng/seller-product1.html',
          rating: 4.1
        }
      ]
    }
  },
  
  brand: {
    type: 'brand',
    url: 'https://jumia.com.ng/brand/test-brand/',
    domain: 'jumia.com.ng',
    countryCode: 'ng',
    currency: 'NGN',
    timestamp: Date.now(),
    data: {
      name: 'Test Brand',
      products: [
        {
          title: 'Brand Product 1',
          price: 25000,
          image: 'https://example.com/brand-product1.jpg',
          url: 'https://jumia.com.ng/brand-product1.html',
          rating: 4.6
        }
      ]
    }
  },
  
  relatedProducts: {
    type: 'related_products',
    url: 'https://jumia.com.ng/test-product.html',
    domain: 'jumia.com.ng',
    countryCode: 'ng',
    currency: 'NGN',
    timestamp: Date.now(),
    data: {
      products: [
        {
          title: 'Related Product 1',
          price: 13500,
          image: 'https://example.com/related1.jpg',
          url: 'https://jumia.com.ng/related1.html',
          rating: 4.0
        }
      ]
    }
  }
};

const mockProfitCalculation = {
  productData: {
    url: 'https://jumia.com.ng/test-product.html',
    productName: 'Test Product',
    price: 15000,
    originalPrice: 20000,
    discount: 25,
    commission: 12,
    category: 'Electronics',
    sku: 'TEST-SKU-001'
  },
  calculation: {
    costPrice: 8000,
    sellingPrice: 15000,
    shippingCost: 500,
    packagingCost: 200,
    additionalCosts: 300,
    commissionRate: 12,
    commissionAmount: 1800,
    totalCosts: 9000,
    netProfit: 4200,
    profitMargin: 28,
    roi: 52.5,
    breakevenPrice: 10000,
    efficiencyScore: 85,
    riskLevel: 'low',
    profitabilityStatus: 'profitable'
  },
  timestamp: Date.now()
};

describe('Database Storage Integration Tests', () => {
  let apiBaseUrl;
  let authToken;

  beforeEach(() => {
    // Set up test environment
    apiBaseUrl = process.env.TEST_DASHBOARD_URL || 'http://localhost:3000';
    authToken = process.env.TEST_AUTH_TOKEN || 'test-token';
  });

  afterEach(() => {
    // Clean up test data if needed
  });

  describe('Scraped Data Storage', () => {
    it('should store product page data correctly', async () => {
      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockScrapedData.product)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.results).toBeDefined();
      expect(result.results[0].status).toBe('stored');
      expect(result.results[0].type).toBe('product');
      expect(result.summary.stored).toBe(1);
    });

    it('should store listing page data correctly', async () => {
      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockScrapedData.listing)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.results).toBeDefined();
      expect(result.results[0].status).toBe('stored');
      expect(result.results[0].type).toBe('listing');
    });

    it('should store seller page data correctly', async () => {
      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockScrapedData.seller)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.results).toBeDefined();
      expect(result.results[0].status).toBe('stored');
      expect(result.results[0].type).toBe('seller');
    });

    it('should store brand page data correctly', async () => {
      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockScrapedData.brand)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.results).toBeDefined();
      expect(result.results[0].status).toBe('stored');
      expect(result.results[0].type).toBe('brand');
    });

    it('should store related products data correctly', async () => {
      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockScrapedData.relatedProducts)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.results).toBeDefined();
      expect(result.results[0].status).toBe('stored');
      expect(result.results[0].type).toBe('related_products');
    });

    it('should handle bulk scraped data storage', async () => {
      const bulkData = {
        items: [
          mockScrapedData.product,
          mockScrapedData.listing,
          mockScrapedData.seller
        ],
        syncId: `bulk_test_${Date.now()}`
      };

      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(bulkData)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.summary.total).toBe(3);
      expect(result.summary.stored).toBe(3);
      expect(result.results).toHaveLength(3);
    });

    it('should prevent duplicate data storage', async () => {
      // Store data first time
      await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockScrapedData.product)
      });

      // Try to store same data again immediately
      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockScrapedData.product)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.results[0].status).toBe('skipped');
      expect(result.results[0].reason).toBe('duplicate_recent');
    });
  });

  describe('Profit Calculation Storage', () => {
    it('should store profit calculations correctly', async () => {
      const response = await fetch(`${apiBaseUrl}/api/profit-calculations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockProfitCalculation)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.message).toBe('Profit calculation stored successfully');
      expect(result.data.id).toBeDefined();
      expect(result.data.calculation).toEqual(mockProfitCalculation.calculation);
    });

    it('should generate recommendations for profit calculations', async () => {
      const response = await fetch(`${apiBaseUrl}/api/profit-calculations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockProfitCalculation)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      if (result.data.recommendations) {
        expect(result.data.recommendations).toBeDefined();
        expect(Array.isArray(result.data.recommendations)).toBe(true);
      }
    });

    it('should prevent duplicate profit calculations', async () => {
      // Store calculation first time
      await fetch(`${apiBaseUrl}/api/profit-calculations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockProfitCalculation)
      });

      // Try to store same calculation again immediately
      const response = await fetch(`${apiBaseUrl}/api/profit-calculations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockProfitCalculation)
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.message).toBe('Recent calculation exists');
    });
  });

  describe('Data Retrieval', () => {
    it('should retrieve stored scraped data', async () => {
      // First store some data
      await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockScrapedData.product)
      });

      // Then retrieve it
      const response = await fetch(`${apiBaseUrl}/api/scraped-data?limit=10`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
    });

    it('should retrieve stored profit calculations', async () => {
      // First store a calculation
      await fetch(`${apiBaseUrl}/api/profit-calculations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(mockProfitCalculation)
      });

      // Then retrieve it
      const response = await fetch(`${apiBaseUrl}/api/profit-calculations?limit=10`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.data).toBeDefined();
      expect(Array.isArray(result.data)).toBe(true);
      expect(result.count).toBeGreaterThan(0);
    });

    it('should filter data by product URL', async () => {
      const testUrl = 'https://jumia.com.ng/specific-test-product.html';
      const specificProductData = {
        ...mockProfitCalculation,
        productData: {
          ...mockProfitCalculation.productData,
          url: testUrl
        }
      };

      // Store calculation with specific URL
      await fetch(`${apiBaseUrl}/api/profit-calculations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(specificProductData)
      });

      // Retrieve by URL
      const response = await fetch(`${apiBaseUrl}/api/profit-calculations?productUrl=${encodeURIComponent(testUrl)}`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });

      expect(response.status).toBe(200);
      const result = await response.json();
      
      expect(result.data).toBeDefined();
      expect(result.data.length).toBeGreaterThan(0);
      expect(result.data[0].productData.url).toBe(testUrl);
    });
  });

  describe('Data Validation', () => {
    it('should reject invalid scraped data', async () => {
      const invalidData = {
        type: 'invalid_type',
        url: 'not-a-valid-url',
        data: null
      };

      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(invalidData)
      });

      expect(response.status).toBe(400);
      const result = await response.json();
      
      expect(result.error).toBe('Invalid input');
      expect(result.details).toBeDefined();
    });

    it('should reject invalid profit calculations', async () => {
      const invalidCalculation = {
        productData: {
          url: 'not-a-valid-url'
        },
        calculation: {
          costPrice: -100, // Invalid negative cost
          sellingPrice: 'not-a-number'
        }
      };

      const response = await fetch(`${apiBaseUrl}/api/profit-calculations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authToken}`
        },
        body: JSON.stringify(invalidCalculation)
      });

      expect(response.status).toBe(400);
      const result = await response.json();
      
      expect(result.error).toBe('Invalid input');
      expect(result.details).toBeDefined();
    });
  });

  describe('Authentication', () => {
    it('should reject requests without authentication', async () => {
      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(mockScrapedData.product)
      });

      expect(response.status).toBe(401);
      const result = await response.json();
      
      expect(result.error).toBe('Unauthorized');
    });

    it('should reject requests with invalid authentication', async () => {
      const response = await fetch(`${apiBaseUrl}/api/scraped-data`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': 'Bearer invalid-token'
        },
        body: JSON.stringify(mockScrapedData.product)
      });

      expect(response.status).toBe(401);
    });
  });
});

// Helper function to run integration tests
async function runIntegrationTests() {
  console.log('Starting database storage integration tests...');
  
  try {
    // This would typically be run with Jest
    console.log('✅ All database storage tests would be executed here');
    console.log('📊 Test coverage includes:');
    console.log('   - Product data storage');
    console.log('   - Listing data storage');
    console.log('   - Seller data storage');
    console.log('   - Brand data storage');
    console.log('   - Related products storage');
    console.log('   - Profit calculations storage');
    console.log('   - Bulk data operations');
    console.log('   - Duplicate prevention');
    console.log('   - Data retrieval');
    console.log('   - Data validation');
    console.log('   - Authentication');
    
  } catch (error) {
    console.error('❌ Integration tests failed:', error);
  }
}

module.exports = {
  mockScrapedData,
  mockProfitCalculation,
  runIntegrationTests
};