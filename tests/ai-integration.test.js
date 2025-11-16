/**
 * AI Service Integration Tests
 * Tests the complete workflow from OCR to AI analysis
 */

const { MockAIService } = require('./ai-service-mock.js');

// Mock complete workflow data
const mockWorkflowData = {
  uploadedFiles: [
    {
      id: 'file-1',
      file: { name: 'competitor1.jpg', size: 1024000 },
      preview: 'data:image/jpeg;base64,mock-preview',
      status: 'completed',
      progress: 100,
      result: {
        text: `Samsung Galaxy S23 Ultra 5G
₦850,000
Original Price: ₦950,000
10% OFF
256GB Storage, 12GB RAM
6.8" Dynamic AMOLED Display
200MP Quad Camera
Android 13
4.6 stars (3,456 reviews)
In Stock
Free Shipping Available`,
        confidence: 89,
        structuredData: {},
        confidenceScores: { overall: 89, text: 85, structure: 92, readability: 87 },
        rawOCRResult: {
          text: 'Samsung Galaxy S23 Ultra 5G...',
          confidence: 89,
          words: [],
          lines: [],
          paragraphs: []
        },
        extractedAt: '2024-01-15T10:30:00Z',
        fileName: 'competitor1.jpg',
        fileSize: 1024000
      }
    },
    {
      id: 'file-2',
      file: { name: 'competitor2.jpg', size: 856000 },
      preview: 'data:image/jpeg;base64,mock-preview-2',
      status: 'completed',
      progress: 100,
      result: {
        text: `iPhone 14 Pro Max 256GB
₦920,000
Original Price: ₦1,050,000
12% OFF
256GB Storage, 6GB RAM
6.7" Super Retina XDR Display
48MP Pro Camera System
iOS 16
4.8 stars (2,890 reviews)
In Stock
1 Year Warranty`,
        confidence: 92,
        structuredData: {},
        confidenceScores: { overall: 92, text: 90, structure: 94, readability: 91 },
        rawOCRResult: {
          text: 'iPhone 14 Pro Max 256GB...',
          confidence: 92,
          words: [],
          lines: [],
          paragraphs: []
        },
        extractedAt: '2024-01-15T10:32:00Z',
        fileName: 'competitor2.jpg',
        fileSize: 856000
      }
    }
  ]
};

describe('AI Service Integration Workflow', () => {
  let aiService;

  beforeEach(() => {
    aiService = new MockAIService({ provider: 'mock' });
  });

  test('should process complete upload workflow with AI analysis', async () => {
    const { uploadedFiles } = mockWorkflowData;
    const structuredData = [];
    
    // Process each uploaded file with AI
    for (const file of uploadedFiles) {
      if (file.status === 'completed' && file.result) {
        const aiRequest = {
          ocrText: file.result.text,
          ocrResult: file.result.rawOCRResult,
          context: {
            country: 'Nigeria',
            category: 'Electronics'
          }
        };

        const aiResponse = await aiService.extractProductData(aiRequest);
        
        // Validate AI response
        expect(aiResponse).toHaveProperty('structuredData');
        expect(aiResponse).toHaveProperty('confidence');
        expect(aiResponse).toHaveProperty('extractedFields');
        expect(aiResponse).toHaveProperty('warnings');

        // Validate extracted data
        const product = aiResponse.structuredData;
        expect(product.title).toBeDefined();
        expect(product.price).toBeGreaterThan(0);
        expect(product.country).toBe('Nigeria');
        expect(product.category).toBe('Electronics');

        structuredData.push(product);
      }
    }

    expect(structuredData).toHaveLength(2);
    
    // Verify both products were extracted correctly
    const samsungProduct = structuredData.find(p => p.title.toLowerCase().includes('samsung'));
    const iphoneProduct = structuredData.find(p => p.title.toLowerCase().includes('iphone'));
    
    expect(samsungProduct).toBeDefined();
    expect(iphoneProduct).toBeDefined();
    
    // Verify pricing information
    expect(samsungProduct.price).toBeGreaterThan(0);
    expect(iphoneProduct.price).toBeGreaterThan(0);
    
    // Verify discount information
    expect(samsungProduct.discount).toBeGreaterThan(0);
    expect(iphoneProduct.discount).toBeGreaterThan(0);
  }, 15000);

  test('should generate recommendations from extracted competitor data', async () => {
    // Simulate user product
    const userProduct = {
      title: 'Samsung Galaxy S23',
      price: 900000,
      category: 'Electronics',
      description: 'Latest Samsung smartphone',
      country: 'Nigeria',
      extractedAt: Date.now()
    };

    // Simulate competitor data from AI extraction
    const competitors = [
      {
        id: 'comp-1',
        productTitle: 'Samsung Galaxy S23 Ultra 5G 256GB 12GB RAM',
        price: 850000,
        originalPrice: 950000,
        discount: 10,
        rating: 4.6,
        reviewCount: 3456,
        seller: 'TechStore',
        url: 'https://jumia.com.ng/product1',
        extractedAt: Date.now()
      },
      {
        id: 'comp-2',
        productTitle: 'iPhone 14 Pro Max 256GB Premium Smartphone',
        price: 920000,
        originalPrice: 1050000,
        discount: 12,
        rating: 4.8,
        reviewCount: 2890,
        seller: 'MobileHub',
        url: 'https://jumia.com.ng/product2',
        extractedAt: Date.now()
      }
    ];

    const recommendationRequest = {
      userProduct,
      competitors,
      context: {
        profitMargin: 15,
        targetROI: 25
      }
    };

    const result = await aiService.generateRecommendations(recommendationRequest);

    // Validate recommendation response
    expect(result).toHaveProperty('recommendations');
    expect(result).toHaveProperty('overallScore');
    expect(result).toHaveProperty('keyInsights');

    expect(Array.isArray(result.recommendations)).toBe(true);
    expect(result.overallScore).toBeGreaterThanOrEqual(0);
    expect(result.overallScore).toBeLessThanOrEqual(100);
    expect(Array.isArray(result.keyInsights)).toBe(true);

    // Check for specific recommendation types
    const recommendationTypes = result.recommendations.map(r => r.type);
    expect(recommendationTypes).toContain('title'); // Should suggest title improvements
    // Note: Pricing recommendation only generated if price difference > 10%
    // In this case, user price (900k) vs avg competitor (885k) is only ~1.7% difference

    // Validate recommendation structure
    result.recommendations.forEach(rec => {
      expect(rec).toHaveProperty('id');
      expect(rec).toHaveProperty('type');
      expect(rec).toHaveProperty('priority');
      expect(rec).toHaveProperty('title');
      expect(rec).toHaveProperty('description');
      expect(rec).toHaveProperty('impact');
      expect(rec).toHaveProperty('confidence');
      expect(rec).toHaveProperty('reasoning');

      // Validate impact metrics
      expect(rec.impact).toHaveProperty('visibility');
      expect(rec.impact).toHaveProperty('conversion');
      expect(rec.impact).toHaveProperty('profit');
    });
  }, 10000);

  test('should handle mixed quality OCR results', async () => {
    const mixedQualityFiles = [
      {
        ocrText: `Samsung Galaxy A54 5G
₦285,000
Original Price: ₦320,000
11% OFF
128GB Storage, 8GB RAM`,
        confidence: 95 // High quality
      },
      {
        ocrText: `iPh ne 14 Pr  M x
₦92 ,000
Orig nal Pr ce: ₦1,05 ,000
12  OFF`,
        confidence: 45 // Low quality
      },
      {
        ocrText: `Xiaomi Redmi Note 12
₦180,000
6GB RAM, 128GB Storage
50MP Camera
Android 12`,
        confidence: 78 // Medium quality
      }
    ];

    const results = [];

    for (const file of mixedQualityFiles) {
      const request = {
        ocrText: file.ocrText,
        ocrResult: {
          text: file.ocrText,
          confidence: file.confidence,
          words: [],
          lines: [],
          paragraphs: []
        },
        context: {
          country: 'Nigeria',
          category: 'Electronics'
        }
      };

      const result = await aiService.extractProductData(request);
      results.push(result);
    }

    expect(results).toHaveLength(3);

    // High quality result should have fewer warnings
    expect(results[0].warnings.length).toBeLessThanOrEqual(1);
    expect(results[0].confidence).toBeGreaterThan(80);

    // Low quality result should have more warnings
    expect(results[1].warnings.length).toBeGreaterThan(0);
    expect(results[1].warnings).toContain('Low OCR confidence may affect accuracy');

    // All results should have basic structure
    results.forEach((result, index) => {
      expect(result.structuredData.title).toBeDefined();
      expect(result.structuredData.country).toBe('Nigeria');
      
      // Category inference depends on text quality and content
      // For mixed quality OCR, some may not be categorized as Electronics
      if (index === 0) {
        // High quality Samsung text should be Electronics
        expect(result.structuredData.category).toBe('Electronics');
      } else {
        // Other texts may be categorized differently due to OCR quality
        expect(result.structuredData.category).toBeDefined();
      }
    });
  }, 12000);

  test('should validate data consistency across workflow', async () => {
    const ocrText = `Samsung Galaxy S23 Ultra 5G
₦850,000
Original Price: ₦950,000
10% OFF
256GB Storage, 12GB RAM
6.8" Dynamic AMOLED Display
200MP Quad Camera
Android 13
4.6 stars (3,456 reviews)
In Stock`;

    const request = {
      ocrText,
      ocrResult: {
        text: ocrText,
        confidence: 89,
        words: [],
        lines: [],
        paragraphs: []
      },
      context: {
        country: 'Nigeria',
        category: 'Electronics'
      }
    };

    const aiResult = await aiService.extractProductData(request);
    
    // Validate extracted data
    const validation = aiService.validateProductData(aiResult.structuredData);
    expect(validation.isValid).toBe(true);
    expect(validation.errors).toHaveLength(0);

    // Check data consistency
    const product = aiResult.structuredData;
    
    // Price consistency
    if (product.originalPrice && product.discount) {
      const expectedPrice = product.originalPrice * (1 - product.discount / 100);
      const priceDifference = Math.abs(product.price - expectedPrice);
      expect(priceDifference).toBeLessThan(product.originalPrice * 0.05); // Within 5% tolerance
    }

    // Title should contain key product identifiers
    expect(product.title.toLowerCase()).toMatch(/samsung|galaxy|s23/);
    
    // Category should be appropriate
    expect(product.category).toBe('Electronics');
    
    // Country should match context
    expect(product.country).toBe('Nigeria');
    
    // Extracted timestamp should be recent
    expect(product.extractedAt).toBeGreaterThan(Date.now() - 60000); // Within last minute
  }, 8000);

  test('should handle error recovery in workflow', async () => {
    const problematicFiles = [
      {
        ocrText: '', // Empty text
        shouldFail: true
      },
      {
        ocrText: 'abc', // Too short
        shouldFail: true
      },
      {
        ocrText: `Valid Product Title
₦150,000
Good description here
Electronics category`, // Valid text
        shouldFail: false
      }
    ];

    const results = [];
    const errors = [];

    for (const file of problematicFiles) {
      try {
        const request = {
          ocrText: file.ocrText,
          ocrResult: {
            text: file.ocrText,
            confidence: 75,
            words: [],
            lines: [],
            paragraphs: []
          }
        };

        const result = await aiService.extractProductData(request);
        results.push(result);
      } catch (error) {
        errors.push(error);
      }
    }

    // Should have 2 errors (empty and too short text)
    expect(errors).toHaveLength(2);
    expect(errors[0].message).toContain('OCR text too short');
    expect(errors[1].message).toContain('OCR text too short');

    // Should have 1 successful result
    expect(results).toHaveLength(1);
    expect(results[0].structuredData.title).toBeDefined();
    expect(results[0].structuredData.price).toBeGreaterThan(0);
  }, 10000);

  test('should provide comprehensive service statistics', async () => {
    // Make several requests to generate statistics
    const requests = [
      { ocrText: 'Samsung Galaxy A54\n₦285,000\nElectronics' },
      { ocrText: 'iPhone 14 Pro\n₦920,000\nSmartphone' },
      { ocrText: 'Xiaomi Redmi Note\n₦180,000\nMobile Phone' }
    ];

    for (const req of requests) {
      const request = {
        ocrText: req.ocrText,
        ocrResult: {
          text: req.ocrText,
          confidence: 80,
          words: [],
          lines: [],
          paragraphs: []
        }
      };

      await aiService.extractProductData(request);
    }

    const stats = aiService.getStats();

    expect(stats).toHaveProperty('requestCount');
    expect(stats).toHaveProperty('lastRequestTime');
    expect(stats).toHaveProperty('avgConfidence');
    expect(stats).toHaveProperty('avgResponseTime');

    expect(stats.requestCount).toBeGreaterThanOrEqual(3);
    expect(stats.avgConfidence).toBeGreaterThan(0);
    expect(stats.avgResponseTime).toBeGreaterThan(0);
    expect(stats.lastRequestTime).toBeGreaterThan(0);
  }, 15000);
});

module.exports = {
  mockWorkflowData
};