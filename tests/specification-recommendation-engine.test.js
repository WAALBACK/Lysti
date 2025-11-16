const { SpecificationRecommendationEngine } = require('../dashboard/src/services/specificationRecommendationEngine');
const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
const { aiService } = require('../dashboard/src/services/aiService');

// Mock dependencies
jest.mock('../dashboard/src/services/scrapedDataService');
jest.mock('../dashboard/src/services/aiService');

describe('SpecificationRecommendationEngine', () => {
  let engine;
  let mockCompetitorData;
  let mockRequest;

  beforeEach(() => {
    engine = new SpecificationRecommendationEngine();
    
    // Mock competitor data
    mockCompetitorData = [
      {
        id: 'prod1',
        title: 'Samsung Galaxy A54 5G',
        verifiedRating: 4.5,
        reviewCount: 150,
        specifications: {
          'Display Size': '6.4 inches',
          'RAM': '8GB',
          'Storage': '256GB',
          'Camera': '50MP Triple Camera',
          'Battery': '5000mAh'
        },
        technicalSheet: {
          'Operating System': 'Android 13',
          'Processor': 'Exynos 1380',
          'Weight': '202g'
        },
        category: 'Smartphones',
        sourceUrl: 'https://example.com/prod1'
      },
      {
        id: 'prod2',
        title: 'iPhone 14 Pro',
        verifiedRating: 4.8,
        reviewCount: 200,
        specifications: {
          'Display Size': '6.1 inches',
          'RAM': '6GB',
          'Storage': '128GB',
          'Camera': '48MP Pro Camera System',
          'Battery': '3200mAh'
        },
        technicalSheet: {
          'Operating System': 'iOS 16',
          'Processor': 'A16 Bionic',
          'Weight': '206g'
        },
        category: 'Smartphones',
        sourceUrl: 'https://example.com/prod2'
      },
      {
        id: 'prod3',
        title: 'Google Pixel 7',
        verifiedRating: 4.3,
        reviewCount: 120,
        specifications: {
          'Display Size': '6.3 inches',
          'RAM': '8GB',
          'Storage': '128GB',
          'Camera': '50MP Dual Camera',
          'Battery': '4355mAh'
        },
        technicalSheet: {
          'Operating System': 'Android 13',
          'Processor': 'Google Tensor G2',
          'Weight': '197g'
        },
        category: 'Smartphones',
        sourceUrl: 'https://example.com/prod3'
      }
    ];

    mockRequest = {
      userProduct: {
        name: 'Samsung Galaxy A55',
        category: 'Smartphones',
        brand: 'Samsung',
        model: 'A55',
        currentSpecifications: {
          'Display Size': '6.6 inches',
          'RAM': '8GB'
        }
      },
      region: 'NIGERIA',
      competitorLimit: 20
    };

    // Setup mocks
    scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorData);
    scrapedDataService.searchScrapedProducts.mockResolvedValue(mockCompetitorData);
    aiService.callGemini.mockResolvedValue({
      recommendations: [
        {
          specification: 'Storage',
          value: '256GB',
          category: 'technical',
          priority: 'high',
          reasoning: 'Found in 67% of top-rated products in this category',
          confidence: 85
        },
        {
          specification: 'Camera',
          value: '50MP Triple Camera',
          category: 'feature',
          priority: 'high',
          reasoning: 'High-quality camera is essential for smartphone competitiveness',
          confidence: 90
        },
        {
          specification: 'Battery',
          value: '5000mAh',
          category: 'technical',
          priority: 'medium',
          reasoning: 'Large battery capacity improves user satisfaction',
          confidence: 80
        }
      ]
    });
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('generateSpecificationRecommendations', () => {
    test('should generate recommendations successfully with competitor data', async () => {
      const result = await engine.generateSpecificationRecommendations(mockRequest);

      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('analysis');
      expect(result).toHaveProperty('confidence');
      expect(result).toHaveProperty('dataQuality');

      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.recommendations.length).toBeGreaterThan(0);
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.dataQuality.competitorCount).toBe(3);
    });

    test('should handle case with no competitor data', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([]);
      scrapedDataService.searchScrapedProducts.mockResolvedValue([]);

      await expect(engine.generateSpecificationRecommendations(mockRequest))
        .rejects.toThrow('No competitor data available for specification analysis');
    });

    test('should filter out low-quality competitor products', async () => {
      const lowQualityData = [
        {
          id: 'lowqual1',
          title: 'Cheap Phone',
          verifiedRating: 2.0,
          reviewCount: 5,
          specifications: { 'RAM': '2GB' },
          category: 'Smartphones'
        }
      ];

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(lowQualityData);

      await expect(engine.generateSpecificationRecommendations(mockRequest))
        .rejects.toThrow('No competitor data available for specification analysis');
    });

    test('should use AI fallback when AI service fails', async () => {
      aiService.callGemini.mockRejectedValue(new Error('AI service unavailable'));

      const result = await engine.generateSpecificationRecommendations(mockRequest);

      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.recommendations.length).toBeGreaterThan(0);
      // Should have fallback recommendations based on competitor data
      expect(result.recommendations[0]).toHaveProperty('specification');
      expect(result.recommendations[0]).toHaveProperty('competitorFrequency');
    });
  });

  describe('analyzeCompetitorSpecifications', () => {
    test('should analyze competitor specifications correctly', async () => {
      // Access private method for testing
      const analysis = engine.analyzeCompetitorSpecifications(mockCompetitorData);

      expect(analysis).toHaveProperty('commonSpecifications');
      expect(analysis).toHaveProperty('missingSpecs');
      expect(analysis).toHaveProperty('competitorAdvantages');
      expect(analysis).toHaveProperty('categoryPatterns');

      // Check that common specifications are identified
      expect(analysis.commonSpecifications).toHaveProperty('display size');
      expect(analysis.commonSpecifications).toHaveProperty('ram');
      expect(analysis.commonSpecifications).toHaveProperty('storage');

      // Verify frequency calculation
      expect(analysis.commonSpecifications['display size'].frequency).toBe(3);
      expect(analysis.commonSpecifications['ram'].frequency).toBe(3);
    });

    test('should identify missing specifications', async () => {
      const analysis = engine.analyzeCompetitorSpecifications(mockCompetitorData);

      expect(analysis.missingSpecs).toBeInstanceOf(Array);
      // Should identify some essential specs that might be missing
      expect(analysis.missingSpecs.length).toBeGreaterThan(0);
    });

    test('should identify competitor advantages', async () => {
      const analysis = engine.analyzeCompetitorSpecifications(mockCompetitorData);

      expect(analysis.competitorAdvantages).toBeInstanceOf(Array);
      // Should identify advantages based on high-rated products
      expect(analysis.competitorAdvantages.length).toBeGreaterThan(0);
    });
  });

  describe('getCompetitorData', () => {
    test('should retrieve competitor data by category', async () => {
      const competitors = await engine.getCompetitorData(mockRequest);

      expect(scrapedDataService.getScrapedProductsByCategory).toHaveBeenCalledWith(
        'Smartphones',
        20
      );
      expect(competitors).toEqual(mockCompetitorData);
    });

    test('should fallback to search when no category provided', async () => {
      const requestWithoutCategory = {
        ...mockRequest,
        userProduct: { ...mockRequest.userProduct, category: undefined }
      };

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([]);

      await engine.getCompetitorData(requestWithoutCategory);

      expect(scrapedDataService.searchScrapedProducts).toHaveBeenCalled();
    });

    test('should cache competitor data', async () => {
      // First call
      await engine.getCompetitorData(mockRequest);
      
      // Second call should use cache
      await engine.getCompetitorData(mockRequest);

      // Should only call the service once due to caching
      expect(scrapedDataService.getScrapedProductsByCategory).toHaveBeenCalledTimes(1);
    });
  });

  describe('calculateOverallConfidence', () => {
    test('should calculate confidence based on data quality', async () => {
      const analysis = engine.analyzeCompetitorSpecifications(mockCompetitorData);
      const mockRecommendations = [
        { confidence: 85, specification: 'Storage' },
        { confidence: 90, specification: 'Camera' },
        { confidence: 80, specification: 'Battery' }
      ];

      const confidence = engine.calculateOverallConfidence(
        mockCompetitorData,
        analysis,
        mockRecommendations
      );

      expect(confidence).toBeGreaterThan(0);
      expect(confidence).toBeLessThanOrEqual(100);
    });

    test('should return higher confidence for more competitor data', async () => {
      const moreCompetitors = [...mockCompetitorData, ...mockCompetitorData];
      const analysis = engine.analyzeCompetitorSpecifications(moreCompetitors);
      const mockRecommendations = [{ confidence: 85, specification: 'Storage' }];

      const confidence = engine.calculateOverallConfidence(
        moreCompetitors,
        analysis,
        mockRecommendations
      );

      expect(confidence).toBeGreaterThan(50);
    });
  });

  describe('assessDataQuality', () => {
    test('should assess data quality metrics correctly', async () => {
      const dataQuality = engine.assessDataQuality(mockCompetitorData);

      expect(dataQuality).toHaveProperty('competitorCount');
      expect(dataQuality).toHaveProperty('avgRating');
      expect(dataQuality).toHaveProperty('dataFreshness');

      expect(dataQuality.competitorCount).toBe(3);
      expect(dataQuality.avgRating).toBeCloseTo(4.53, 1); // Average of 4.5, 4.8, 4.3
      expect(dataQuality.dataFreshness).toBeGreaterThanOrEqual(0);
      expect(dataQuality.dataFreshness).toBeLessThanOrEqual(100);
    });
  });

  describe('normalizeSpecificationKey', () => {
    test('should normalize specification keys consistently', () => {
      const key1 = engine.normalizeSpecificationKey('Display Size');
      const key2 = engine.normalizeSpecificationKey('display-size');
      const key3 = engine.normalizeSpecificationKey('DISPLAY_SIZE');

      expect(key1).toBe('display size');
      expect(key2).toBe('display size');
      expect(key3).toBe('display size');
    });
  });

  describe('categorizeSpecification', () => {
    test('should categorize specifications correctly', () => {
      expect(engine.categorizeSpecification('display size')).toBe('technical');
      expect(engine.categorizeSpecification('battery capacity')).toBe('technical');
      expect(engine.categorizeSpecification('wireless connectivity')).toBe('feature');
      expect(engine.categorizeSpecification('bluetooth support')).toBe('feature');
      expect(engine.categorizeSpecification('performance quality')).toBe('benefit');
      expect(engine.categorizeSpecification('unknown spec')).toBe('feature'); // default
    });
  });

  describe('cache management', () => {
    test('should cache and retrieve data correctly', () => {
      const testData = { test: 'data' };
      const cacheKey = 'test_key';
      const ttl = 60000; // 1 minute

      engine.setCache(cacheKey, testData, ttl);
      const retrieved = engine.getFromCache(cacheKey);

      expect(retrieved).toEqual(testData);
    });

    test('should return null for expired cache', (done) => {
      const testData = { test: 'data' };
      const cacheKey = 'test_key_expired';
      const ttl = 10; // 10ms

      engine.setCache(cacheKey, testData, ttl);

      setTimeout(() => {
        const retrieved = engine.getFromCache(cacheKey);
        expect(retrieved).toBeNull();
        done();
      }, 20);
    });

    test('should clean expired cache entries', (done) => {
      const testData = { test: 'data' };
      const cacheKey = 'test_key_cleanup';
      const ttl = 10; // 10ms

      engine.setCache(cacheKey, testData, ttl);

      setTimeout(() => {
        engine.cleanCache();
        const retrieved = engine.getFromCache(cacheKey);
        expect(retrieved).toBeNull();
        done();
      }, 20);
    });
  });

  describe('error handling', () => {
    test('should handle database connection errors gracefully', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockRejectedValue(
        new Error('Database connection failed')
      );

      await expect(engine.generateSpecificationRecommendations(mockRequest))
        .rejects.toThrow('Specification recommendation failed');
    });

    test('should handle malformed AI responses', async () => {
      aiService.callGemini.mockResolvedValue('invalid json response');

      const result = await engine.generateSpecificationRecommendations(mockRequest);

      // Should fallback to database-based recommendations
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.recommendations.length).toBeGreaterThan(0);
    });

    test('should handle empty competitor specifications', async () => {
      const emptySpecCompetitors = mockCompetitorData.map(c => ({
        ...c,
        specifications: {},
        technicalSheet: {}
      }));

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(emptySpecCompetitors);

      await expect(engine.generateSpecificationRecommendations(mockRequest))
        .rejects.toThrow('No competitor data available for specification analysis');
    });
  });

  describe('integration scenarios', () => {
    test('should handle electronics category products', async () => {
      const electronicsRequest = {
        ...mockRequest,
        userProduct: {
          ...mockRequest.userProduct,
          category: 'Electronics',
          name: 'Samsung Smart TV'
        }
      };

      const electronicsCompetitors = [
        {
          id: 'tv1',
          title: 'LG OLED TV 55"',
          verifiedRating: 4.6,
          reviewCount: 180,
          specifications: {
            'Screen Size': '55 inches',
            'Resolution': '4K Ultra HD',
            'Smart Features': 'webOS',
            'HDR': 'Dolby Vision'
          },
          category: 'Electronics'
        }
      ];

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(electronicsCompetitors);

      const result = await engine.generateSpecificationRecommendations(electronicsRequest);

      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.dataQuality.competitorCount).toBe(1);
    });

    test('should handle products with minimal existing specifications', async () => {
      const minimalRequest = {
        ...mockRequest,
        userProduct: {
          name: 'Basic Smartphone',
          currentSpecifications: {}
        }
      };

      const result = await engine.generateSpecificationRecommendations(minimalRequest);

      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.recommendations.length).toBeGreaterThan(0);
      // Should suggest essential specifications
      expect(result.analysis.missingSpecs.length).toBeGreaterThan(0);
    });

    test('should prioritize high-performing competitor features', async () => {
      const highPerformanceCompetitors = mockCompetitorData.map(c => ({
        ...c,
        verifiedRating: 4.8,
        reviewCount: 500
      }));

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(highPerformanceCompetitors);

      const result = await engine.generateSpecificationRecommendations(mockRequest);

      expect(result.confidence).toBeGreaterThan(70);
      expect(result.dataQuality.avgRating).toBeCloseTo(4.8, 1);
    });
  });
});