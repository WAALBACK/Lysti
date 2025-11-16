/**
 * AI Service Integration Tests
 * Tests the AI service for data structuring and analysis functionality
 */

const { MockAIService } = require('./ai-service-mock.js');

// Mock OCR result for testing
const mockOCRResult = {
  text: `Samsung Galaxy A54 5G Smartphone
₦285,000
Original Price: ₦320,000
11% OFF
128GB Storage, 8GB RAM
6.4" Super AMOLED Display
50MP Triple Camera
Android 13
4.5 stars (1,234 reviews)
In Stock
Free Shipping Available`,
  confidence: 87,
  words: [
    { text: 'Samsung', confidence: 95, bbox: { x0: 10, y0: 10, x1: 80, y1: 30 } },
    { text: 'Galaxy', confidence: 92, bbox: { x0: 85, y0: 10, x1: 140, y1: 30 } },
    { text: '₦285,000', confidence: 88, bbox: { x0: 10, y0: 50, x1: 100, y1: 70 } }
  ],
  lines: [
    { text: 'Samsung Galaxy A54 5G Smartphone', confidence: 93, bbox: { x0: 10, y0: 10, x1: 300, y1: 30 } },
    { text: '₦285,000', confidence: 88, bbox: { x0: 10, y0: 50, x1: 100, y1: 70 } }
  ],
  paragraphs: [
    { text: 'Samsung Galaxy A54 5G Smartphone\n₦285,000\nOriginal Price: ₦320,000', confidence: 90, bbox: { x0: 10, y0: 10, x1: 300, y1: 100 } }
  ]
};

// Mock competitor data for testing
const mockCompetitors = [
  {
    id: 'comp1',
    productTitle: 'Samsung Galaxy A54 5G 128GB Dual SIM Smartphone',
    price: 275000,
    originalPrice: 310000,
    discount: 11,
    rating: 4.3,
    reviewCount: 856,
    seller: 'TechStore',
    url: 'https://jumia.com.ng/product1',
    extractedAt: Date.now()
  },
  {
    id: 'comp2',
    productTitle: 'Galaxy A54 5G Mobile Phone 128GB RAM 8GB',
    price: 290000,
    originalPrice: 325000,
    discount: 11,
    rating: 4.6,
    reviewCount: 1456,
    seller: 'MobileHub',
    url: 'https://jumia.com.ng/product2',
    extractedAt: Date.now()
  }
];

describe('AIService', () => {
  let aiService;

  beforeEach(() => {
    aiService = new MockAIService({ provider: 'mock' });
  });

  describe('Product Data Extraction', () => {
    test('should extract structured product data from OCR text', async () => {
      const request = {
        ocrText: mockOCRResult.text,
        ocrResult: mockOCRResult,
        context: {
          country: 'Nigeria',
          category: 'Electronics'
        }
      };

      const result = await aiService.extractProductData(request);

      expect(result).toHaveProperty('structuredData');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('extractedFields');
      expect(result).toHaveProperty('warnings');

      // Validate structured data
      const data = result.structuredData;
      expect(data.title.toLowerCase()).toContain('samsung');
      expect(data.title.toLowerCase()).toContain('galaxy');
      expect(data.price).toBeGreaterThan(0);
      expect(data.country).toBe('Nigeria');
      expect(data.extractedAt).toBeDefined();
    });

    test('should handle low confidence OCR results', async () => {
      const lowConfidenceOCR = {
        ...mockOCRResult,
        confidence: 45,
        text: 'Sams ng Gal xy A5 5G\n₦28 ,000\nOrig nal Pr ce: ₦32 ,000'
      };

      const request = {
        ocrText: lowConfidenceOCR.text,
        ocrResult: lowConfidenceOCR,
        context: { country: 'Nigeria' }
      };

      const result = await aiService.extractProductData(request);

      expect(result.warnings).toContain('Low OCR confidence may affect accuracy');
      expect(result.confidence).toBeLessThan(70);
    });

    test('should extract price information correctly', async () => {
      const priceTestCases = [
        { text: '₦285,000', expected: 285000 },
        { text: 'KSh 45,500', expected: 45500 },
        { text: '$299.99', expected: 299.99 },
        { text: 'GH₵ 1,250', expected: 1250 }
      ];

      for (const testCase of priceTestCases) {
        const request = {
          ocrText: `Product Name\n${testCase.text}\nDescription here`,
          ocrResult: { ...mockOCRResult, text: `Product Name\n${testCase.text}\nDescription here` },
          context: { country: 'Nigeria' }
        };

        const result = await aiService.extractProductData(request);
        expect(result.structuredData.price).toBe(testCase.expected);
      }
    }, 15000); // Increase timeout to 15 seconds

    test('should validate extracted product data', () => {
      const validData = {
        title: 'Samsung Galaxy A54',
        price: 285000,
        category: 'Electronics',
        country: 'Nigeria',
        extractedAt: Date.now()
      };

      const validation = aiService.validateProductData(validData);
      expect(validation.isValid).toBe(true);
      expect(validation.errors).toHaveLength(0);
    });

    test('should detect invalid product data', () => {
      const invalidData = {
        title: '', // Invalid: empty title
        price: -100, // Invalid: negative price
        discount: 150, // Invalid: discount > 100%
        rating: 6, // Invalid: rating > 5
        category: 'Electronics',
        country: 'Nigeria',
        extractedAt: Date.now()
      };

      const validation = aiService.validateProductData(invalidData);
      expect(validation.isValid).toBe(false);
      expect(validation.errors.length).toBeGreaterThan(0);
      expect(validation.errors).toContain('Product title is required and must be at least 3 characters');
      expect(validation.errors).toContain('Product price must be greater than 0');
      expect(validation.errors).toContain('Discount must be between 0 and 100 percent');
      expect(validation.errors).toContain('Rating must be between 0 and 5');
    });

    test('should handle empty or invalid OCR text', async () => {
      const invalidRequests = [
        { ocrText: '', ocrResult: mockOCRResult },
        { ocrText: '   ', ocrResult: mockOCRResult },
        { ocrText: 'abc', ocrResult: mockOCRResult } // Too short
      ];

      for (const request of invalidRequests) {
        await expect(aiService.extractProductData(request))
          .rejects.toThrow('OCR text too short for meaningful analysis');
      }
    });
  });

  describe('Recommendation Generation', () => {
    test('should generate optimization recommendations', async () => {
      const userProduct = {
        title: 'Samsung Galaxy A54',
        price: 300000,
        category: 'Electronics',
        description: 'Good phone',
        country: 'Nigeria',
        extractedAt: Date.now()
      };

      const request = {
        userProduct,
        competitors: mockCompetitors,
        context: {
          profitMargin: 15,
          targetROI: 25
        }
      };

      const result = await aiService.generateRecommendations(request);

      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('overallScore');
      expect(result).toHaveProperty('keyInsights');

      expect(Array.isArray(result.recommendations)).toBe(true);
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.overallScore).toBeLessThanOrEqual(100);
      expect(Array.isArray(result.keyInsights)).toBe(true);
    });

    test('should generate title optimization recommendations', async () => {
      const userProduct = {
        title: 'Samsung Phone', // Short, missing keywords
        price: 285000,
        category: 'Electronics',
        country: 'Nigeria',
        extractedAt: Date.now()
      };

      const request = {
        userProduct,
        competitors: mockCompetitors
      };

      const result = await aiService.generateRecommendations(request);
      const titleRec = result.recommendations.find(r => r.type === 'title');

      expect(titleRec).toBeDefined();
      expect(titleRec.priority).toBe('high');
      expect(titleRec.title).toContain('Keywords');
      expect(titleRec.impact.visibility).toBeGreaterThan(0);
    });

    test('should generate pricing recommendations', async () => {
      const userProduct = {
        title: 'Samsung Galaxy A54 5G',
        price: 350000, // Much higher than competitors
        category: 'Electronics',
        country: 'Nigeria',
        extractedAt: Date.now()
      };

      const request = {
        userProduct,
        competitors: mockCompetitors
      };

      const result = await aiService.generateRecommendations(request);
      const pricingRec = result.recommendations.find(r => r.type === 'pricing');

      expect(pricingRec).toBeDefined();
      expect(pricingRec.title).toContain('Price Reduction');
      expect(pricingRec.priority).toBe('high');
    });

    test('should generate description recommendations', async () => {
      const userProduct = {
        title: 'Samsung Galaxy A54 5G Smartphone',
        price: 285000,
        category: 'Electronics',
        description: 'Phone', // Very short description
        country: 'Nigeria',
        extractedAt: Date.now()
      };

      const request = {
        userProduct,
        competitors: mockCompetitors
      };

      const result = await aiService.generateRecommendations(request);
      const descRec = result.recommendations.find(r => r.type === 'description');

      expect(descRec).toBeDefined();
      expect(descRec.title).toContain('Description');
      expect(descRec.impact.conversion).toBeGreaterThan(0);
    });

    test('should calculate optimization score correctly', async () => {
      const wellOptimizedProduct = {
        title: 'Samsung Galaxy A54 5G Smartphone 128GB 8GB RAM Android 13',
        price: 285000, // Close to competitor average
        category: 'Electronics',
        description: 'Premium smartphone with excellent camera, long battery life, and fast performance. Perfect for daily use and photography.',
        discount: 10,
        country: 'Nigeria',
        extractedAt: Date.now()
      };

      const request = {
        userProduct: wellOptimizedProduct,
        competitors: mockCompetitors
      };

      const result = await aiService.generateRecommendations(request);
      expect(result.overallScore).toBeGreaterThan(70); // Well optimized should score high
    });

    test('should handle missing competitor data', async () => {
      const userProduct = {
        title: 'Samsung Galaxy A54',
        price: 285000,
        category: 'Electronics',
        country: 'Nigeria',
        extractedAt: Date.now()
      };

      const request = {
        userProduct,
        competitors: [] // No competitors
      };

      await expect(aiService.generateRecommendations(request))
        .rejects.toThrow('User product and competitor data required for recommendations');
    });
  });

  describe('Rate Limiting and Error Handling', () => {
    test('should enforce rate limiting', async () => {
      const request = {
        ocrText: mockOCRResult.text,
        ocrResult: mockOCRResult
      };

      const startTime = Date.now();
      
      // Make two rapid requests
      const promise1 = aiService.extractProductData(request);
      const promise2 = aiService.extractProductData(request);

      await Promise.all([promise1, promise2]);
      
      const endTime = Date.now();
      const duration = endTime - startTime;

      // Should take at least 1 second due to rate limiting
      expect(duration).toBeGreaterThanOrEqual(1000);
    });

    test('should handle API failures gracefully', async () => {
      // Test with invalid input to trigger error
      const request = {
        ocrText: '', // Empty text should trigger error
        ocrResult: mockOCRResult
      };

      await expect(aiService.extractProductData(request))
        .rejects.toThrow('OCR text too short for meaningful analysis');
    });

    test('should provide service statistics', () => {
      const stats = aiService.getStats();
      
      expect(stats).toHaveProperty('requestCount');
      expect(stats).toHaveProperty('lastRequestTime');
      expect(typeof stats.requestCount).toBe('number');
      expect(typeof stats.lastRequestTime).toBe('number');
    });
  });

  describe('Data Validation and Fallbacks', () => {
    test('should handle malformed OCR data', async () => {
      const malformedOCR = {
        text: 'Random text with no product info',
        confidence: 30,
        words: [],
        lines: [],
        paragraphs: []
      };

      const request = {
        ocrText: malformedOCR.text,
        ocrResult: malformedOCR
      };

      const result = await aiService.extractProductData(request);
      
      expect(result.warnings.length).toBeGreaterThan(0);
      expect(result.confidence).toBeLessThan(50);
    });

    test('should extract category from text context', async () => {
      const electronicsText = 'iPhone 14 Pro Max smartphone with advanced camera system';
      const fashionText = 'Nike Air Jordan sneakers for basketball and casual wear';
      
      const electronicsRequest = {
        ocrText: electronicsText,
        ocrResult: { ...mockOCRResult, text: electronicsText }
      };

      const fashionRequest = {
        ocrText: fashionText,
        ocrResult: { ...mockOCRResult, text: fashionText }
      };

      const electronicsResult = await aiService.extractProductData(electronicsRequest);
      const fashionResult = await aiService.extractProductData(fashionRequest);

      // Should infer categories from text content
      expect(electronicsResult.structuredData.category).toBe('Electronics');
      expect(fashionResult.structuredData.category).toBe('Fashion');
    });

    test('should handle multiple currency formats', async () => {
      const currencyTests = [
        { text: 'Price: ₦285,000', country: 'Nigeria' },
        { text: 'Price: KSh 45,500', country: 'Kenya' },
        { text: 'Price: EGP 1,250', country: 'Egypt' },
        { text: 'Price: GH₵ 890', country: 'Ghana' },
        { text: 'Price: MAD 2,100', country: 'Morocco' }
      ];

      for (const test of currencyTests) {
        const request = {
          ocrText: `Product Name\n${test.text}\nDescription`,
          ocrResult: { ...mockOCRResult, text: `Product Name\n${test.text}\nDescription` },
          context: { country: test.country }
        };

        const result = await aiService.extractProductData(request);
        expect(result.structuredData.country).toBe(test.country);
        expect(result.structuredData.price).toBeGreaterThan(0);
      }
    }, 15000); // Increase timeout to 15 seconds
  });
});

// Performance tests
describe('AIService Performance', () => {
  let aiService;

  beforeEach(() => {
    aiService = new MockAIService({ provider: 'mock' });
  });

  test('should process extraction within reasonable time', async () => {
    const request = {
      ocrText: mockOCRResult.text,
      ocrResult: mockOCRResult
    };

    const startTime = Date.now();
    await aiService.extractProductData(request);
    const duration = Date.now() - startTime;

    // Should complete within 5 seconds (including mock delay)
    expect(duration).toBeLessThan(5000);
  });

  test('should handle large OCR text efficiently', async () => {
    const largeText = mockOCRResult.text.repeat(50); // Simulate large OCR result
    
    const request = {
      ocrText: largeText,
      ocrResult: { ...mockOCRResult, text: largeText }
    };

    const startTime = Date.now();
    const result = await aiService.extractProductData(request);
    const duration = Date.now() - startTime;

    expect(result).toBeDefined();
    expect(duration).toBeLessThan(10000); // Should handle large text within 10 seconds
  });

  test('should handle multiple concurrent requests', async () => {
    const requests = Array(5).fill().map(() => ({
      ocrText: mockOCRResult.text,
      ocrResult: mockOCRResult
    }));

    const startTime = Date.now();
    const results = await Promise.all(
      requests.map(req => aiService.extractProductData(req))
    );
    const duration = Date.now() - startTime;

    expect(results).toHaveLength(5);
    results.forEach(result => {
      expect(result).toHaveProperty('structuredData');
      expect(result).toHaveProperty('confidence');
    });

    // Should handle concurrent requests efficiently
    expect(duration).toBeLessThan(15000);
  });
});

module.exports = {
  mockOCRResult,
  mockCompetitors
};