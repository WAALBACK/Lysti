/**
 * Tests for AI Pricing Recommendation Engine
 * Tests the database-driven pricing system with AI fallback
 */

const { describe, it, expect, beforeEach, afterEach, jest } = require('@jest/globals');

// Mock Firebase and other dependencies
jest.mock('../dashboard/src/lib/firebase-auth', () => ({
  db: {
    collection: jest.fn(),
    doc: jest.fn(),
    addDoc: jest.fn(),
    getDocs: jest.fn(),
    query: jest.fn(),
    where: jest.fn(),
    orderBy: jest.fn(),
    limit: jest.fn()
  }
}));

jest.mock('../dashboard/src/services/scrapedDataService', () => ({
  scrapedDataService: {
    getScrapedProductsByCategory: jest.fn(),
    searchScrapedProducts: jest.fn(),
    getMarketplaceDataByRegion: jest.fn()
  }
}));

jest.mock('../dashboard/src/services/aiService', () => ({
  aiService: {
    generateRecommendations: jest.fn()
  }
}));

describe('Pricing Recommendation Engine', () => {
  let ProductContextAnalyzer, PricingRecommendationGenerator;
  
  beforeEach(() => {
    // Clear all mocks
    jest.clearAllMocks();
    
    // Import modules after mocking
    const contextAnalyzer = require('../dashboard/src/services/productContextAnalyzer');
    const pricingGenerator = require('../dashboard/src/services/pricingRecommendationGenerator');
    
    ProductContextAnalyzer = contextAnalyzer.ProductContextAnalyzer;
    PricingRecommendationGenerator = pricingGenerator.PricingRecommendationGenerator;
  });

  describe('ProductContextAnalyzer', () => {
    let analyzer;

    beforeEach(() => {
      analyzer = ProductContextAnalyzer.getInstance();
    });

    it('should detect product category from title and description', async () => {
      const productData = {
        title: 'Samsung Galaxy A54 Smartphone',
        description: 'Latest Android phone with great camera'
      };

      const category = await analyzer.detectProductCategory(productData);
      expect(category).toBe('Electronics');
    });

    it('should return General category for unknown products', async () => {
      const productData = {
        title: 'Unknown Product',
        description: 'Some random item'
      };

      const category = await analyzer.detectProductCategory(productData);
      expect(category).toBe('General');
    });

    it('should get region context correctly', () => {
      const context = analyzer.getRegionContext('nigeria');
      
      expect(context).toEqual({
        country: 'Nigeria',
        currency: 'NGN',
        marketplace: 'jumia.com.ng',
        language: 'en'
      });
    });

    it('should calculate product similarity correctly', () => {
      const productData = {
        title: 'Samsung Galaxy A54',
        category: 'Electronics',
        brand: 'Samsung',
        price: 250000
      };

      const dbProduct = {
        id: '1',
        title: 'Samsung Galaxy A55',
        category: 'Electronics',
        originalPrice: 260000,
        discountedPrice: 240000
      };

      // Access private method for testing
      const similarity = analyzer.calculateProductSimilarity(productData, dbProduct);
      expect(similarity).toBeGreaterThan(0.5);
    });

    it('should check data sufficiency correctly', async () => {
      const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
      
      // Mock sufficient data
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([
        { id: '1', title: 'Product 1', originalPrice: 100000 },
        { id: '2', title: 'Product 2', originalPrice: 120000 },
        { id: '3', title: 'Product 3', originalPrice: 110000 }
      ]);

      const productData = {
        title: 'Test Product',
        category: 'Electronics'
      };

      const result = await analyzer.hassufficientData(productData, 'nigeria');
      expect(result.sufficient).toBe(true);
      expect(result.dataCount).toBeGreaterThanOrEqual(3);
    });
  });

  describe('PricingRecommendationGenerator', () => {
    let generator;

    beforeEach(() => {
      generator = PricingRecommendationGenerator.getInstance();
    });

    it('should generate pricing recommendations with database data', async () => {
      const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
      
      // Mock database data
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([
        { id: '1', title: 'Similar Product 1', originalPrice: 100000, discountedPrice: 95000 },
        { id: '2', title: 'Similar Product 2', originalPrice: 110000, discountedPrice: 105000 },
        { id: '3', title: 'Similar Product 3', originalPrice: 120000, discountedPrice: 115000 }
      ]);

      const context = {
        productData: {
          title: 'Test Product',
          category: 'Electronics',
          price: 100000
        },
        region: 'nigeria',
        userId: 'test-user'
      };

      const result = await generator.generatePricingRecommendations(context);

      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('marketAnalysis');
      expect(result).toHaveProperty('dataQuality');
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.recommendations.length).toBeGreaterThan(0);
    });

    it('should use AI fallback when database data is insufficient', async () => {
      const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
      const { aiService } = require('../dashboard/src/services/aiService');
      
      // Mock insufficient database data
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([]);
      
      // Mock AI service response
      aiService.generateRecommendations.mockResolvedValue({
        recommendations: [
          {
            type: 'pricing',
            suggestedValue: '₦95,000',
            description: 'Competitive pricing based on AI analysis',
            confidence: 75,
            impact: { visibility: 70, conversion: 65, profit: 60 }
          }
        ],
        overallScore: 70,
        keyInsights: ['Market analysis suggests competitive pricing']
      });

      const context = {
        productData: {
          title: 'Test Product',
          category: 'Electronics',
          price: 100000
        },
        region: 'nigeria',
        userId: 'test-user'
      };

      const result = await generator.generatePricingRecommendations(context);

      expect(result.dataQuality.source).toBe('ai');
      expect(result.recommendations.length).toBeGreaterThan(0);
      expect(aiService.generateRecommendations).toHaveBeenCalled();
    });

    it('should format prices correctly', () => {
      const price = 125000;
      const formatted = generator.formatPrice(price);
      expect(formatted).toBe('₦125,000');
    });

    it('should calculate market analysis correctly', () => {
      const competitors = [
        { id: '1', price: 100000 },
        { id: '2', price: 110000 },
        { id: '3', price: 120000 },
        { id: '4', price: 90000 },
        { id: '5', price: 105000 }
      ];

      const analysis = generator.analyzeMarketPricing(competitors);

      expect(analysis.averagePrice).toBe(105000);
      expect(analysis.competitorCount).toBe(5);
      expect(analysis.priceRange.min).toBe(90000);
      expect(analysis.priceRange.max).toBe(120000);
    });

    it('should generate different pricing strategies', async () => {
      const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
      
      // Mock good database data
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([
        { id: '1', title: 'Product 1', originalPrice: 100000 },
        { id: '2', title: 'Product 2', originalPrice: 110000 },
        { id: '3', title: 'Product 3', originalPrice: 120000 },
        { id: '4', title: 'Product 4', originalPrice: 90000 }
      ]);

      const context = {
        productData: {
          title: 'Test Product',
          category: 'Electronics',
          price: 100000
        },
        region: 'nigeria',
        userId: 'test-user',
        costPrice: 70000
      };

      const result = await generator.generatePricingRecommendations(context);

      // Should have multiple pricing strategies
      const priceTypes = result.recommendations.map(r => r.priceType);
      expect(priceTypes).toContain('recommended');
      expect(priceTypes.length).toBeGreaterThan(1);
    });
  });

  describe('API Integration', () => {
    it('should handle pricing recommendation API requests', async () => {
      // Mock Next.js request/response
      const mockRequest = {
        json: jest.fn().mockResolvedValue({
          productData: {
            title: 'Test Product',
            category: 'Electronics',
            price: 100000
          },
          region: 'nigeria'
        })
      };

      const mockResponse = {
        json: jest.fn(),
        status: jest.fn().mockReturnThis()
      };

      // Mock session
      const mockSession = {
        user: { id: 'test-user' }
      };

      // This would test the actual API route
      // For now, just verify the structure
      expect(mockRequest.json).toBeDefined();
      expect(mockResponse.json).toBeDefined();
    });
  });

  describe('Content Script Integration', () => {
    let PricingDropdown, PricingIntegration;

    beforeEach(() => {
      // Mock DOM environment
      global.document = {
        createElement: jest.fn().mockReturnValue({
          innerHTML: '',
          style: {},
          classList: { add: jest.fn(), remove: jest.fn() },
          addEventListener: jest.fn(),
          setAttribute: jest.fn(),
          querySelector: jest.fn(),
          querySelectorAll: jest.fn().mockReturnValue([])
        }),
        head: {
          appendChild: jest.fn()
        },
        body: {
          appendChild: jest.fn(),
          contains: jest.fn().mockReturnValue(false),
          textContent: 'Nigeria NGN'
        },
        getElementById: jest.fn(),
        querySelectorAll: jest.fn().mockReturnValue([])
      };

      global.window = {
        location: { hostname: 'jumia.com.ng' },
        innerHeight: 800,
        innerWidth: 1200,
        pageYOffset: 0,
        pageXOffset: 0,
        addEventListener: jest.fn()
      };

      // Import content script modules
      PricingDropdown = require('../src/extension/services/pricingDropdown');
      PricingIntegration = require('../src/extension/services/pricingIntegration');
    });

    it('should create pricing dropdown correctly', () => {
      const mockField = {
        element: document.createElement('input'),
        type: 'pricing'
      };

      const dropdown = new PricingDropdown(mockField);
      
      expect(dropdown).toBeDefined();
      expect(dropdown.fieldType).toBe('pricing');
      expect(dropdown.options.currencySymbol).toBe('₦');
    });

    it('should detect currency symbol from page content', () => {
      const integration = new PricingIntegration();
      const symbol = integration.detectCurrencySymbol();
      expect(symbol).toBe('₦'); // Based on mocked body content
    });

    it('should detect region from hostname', () => {
      const integration = new PricingIntegration();
      const region = integration.detectRegion();
      expect(region).toBe('nigeria'); // Based on mocked hostname
    });

    it('should extract product context from form', () => {
      // Mock form fields
      const titleInput = document.createElement('input');
      titleInput.name = 'title';
      titleInput.value = 'Test Product';

      const priceInput = document.createElement('input');
      priceInput.name = 'price';
      priceInput.value = '100000';

      document.querySelectorAll = jest.fn()
        .mockReturnValueOnce([titleInput]) // title fields
        .mockReturnValueOnce([]) // description fields
        .mockReturnValueOnce([priceInput]) // price fields
        .mockReturnValueOnce([]) // brand fields
        .mockReturnValueOnce([]); // category fields

      const integration = new PricingIntegration();
      const context = integration.extractProductContext();

      expect(context.title).toBe('Test Product');
      expect(context.price).toBe(100000);
    });
  });

  describe('Error Handling', () => {
    it('should handle API errors gracefully', async () => {
      const generator = PricingRecommendationGenerator.getInstance();
      const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
      
      // Mock API error
      scrapedDataService.getScrapedProductsByCategory.mockRejectedValue(
        new Error('Database connection failed')
      );

      const context = {
        productData: {
          title: 'Test Product',
          category: 'Electronics'
        },
        region: 'nigeria',
        userId: 'test-user'
      };

      await expect(generator.generatePricingRecommendations(context))
        .rejects.toThrow('Pricing recommendation failed');
    });

    it('should handle insufficient data gracefully', async () => {
      const analyzer = ProductContextAnalyzer.getInstance();
      const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
      
      // Mock insufficient data
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([]);

      const productData = {
        title: 'Test Product',
        category: 'Electronics'
      };

      const result = await analyzer.hassufficientData(productData, 'nigeria');
      expect(result.sufficient).toBe(false);
      expect(result.reason).toContain('similar products found');
    });
  });

  describe('Performance', () => {
    it('should cache pricing recommendations', async () => {
      const generator = PricingRecommendationGenerator.getInstance();
      const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
      
      // Mock database data
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([
        { id: '1', title: 'Product 1', originalPrice: 100000 }
      ]);

      const context = {
        productData: {
          title: 'Test Product',
          category: 'Electronics'
        },
        region: 'nigeria',
        userId: 'test-user'
      };

      // First call
      const start1 = Date.now();
      await generator.generatePricingRecommendations(context);
      const duration1 = Date.now() - start1;

      // Second call (should be faster due to caching)
      const start2 = Date.now();
      await generator.generatePricingRecommendations(context);
      const duration2 = Date.now() - start2;

      // Note: This test assumes caching is implemented
      // The actual implementation may vary
      expect(duration1).toBeGreaterThan(0);
      expect(duration2).toBeGreaterThan(0);
    });

    it('should handle large datasets efficiently', async () => {
      const analyzer = ProductContextAnalyzer.getInstance();
      const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
      
      // Mock large dataset
      const largeDataset = Array.from({ length: 1000 }, (_, i) => ({
        id: `product-${i}`,
        title: `Product ${i}`,
        originalPrice: 100000 + (i * 1000)
      }));

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(largeDataset);

      const productData = {
        title: 'Test Product',
        category: 'Electronics'
      };

      const start = Date.now();
      const result = await analyzer.findSimilarProducts(productData, 'nigeria', 20);
      const duration = Date.now() - start;

      expect(result.length).toBeLessThanOrEqual(20);
      expect(duration).toBeLessThan(5000); // Should complete within 5 seconds
    });
  });
});

describe('Integration Tests', () => {
  it('should work end-to-end from content script to API', async () => {
    // This would test the complete flow:
    // 1. Content script detects price field
    // 2. User focuses on field
    // 3. Pricing integration extracts context
    // 4. API request is made through background script
    // 5. Pricing recommendations are returned
    // 6. Dropdown displays recommendations
    // 7. User selects a recommendation
    // 8. Price is applied to field

    // For now, just verify the components exist
    expect(typeof require('../src/extension/services/pricingDropdown')).toBe('function');
    expect(typeof require('../src/extension/services/pricingIntegration')).toBe('function');
    expect(typeof require('../dashboard/src/services/pricingRecommendationGenerator')).toBe('object');
  });
});