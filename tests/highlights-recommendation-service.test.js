const { highlightsRecommendationService } = require('../dashboard/src/services/highlightsRecommendationService');

// Mock dependencies
jest.mock('../dashboard/src/services/scrapedDataService', () => ({
  scrapedDataService: {
    getScrapedProductsByCategory: jest.fn(),
    searchScrapedProducts: jest.fn()
  }
}));

jest.mock('../dashboard/src/services/aiService', () => ({
  aiService: {
    callGemini: jest.fn()
  }
}));

const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
const { aiService } = require('../dashboard/src/services/aiService');

describe('HighlightsRecommendationService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  const mockCompetitorProducts = [
    {
      id: '1',
      title: 'Samsung Galaxy A54 5G',
      originalPrice: 250000,
      verifiedRating: 4.5,
      reviewCount: 150,
      mainFeatures: ['5G connectivity', 'Triple camera system', '50MP main camera'],
      keyFeatures: ['Long-lasting battery', 'Water resistant IP67', 'Fast charging'],
      specifications: {
        'Display Size': '6.4 inches',
        'Storage': '128GB',
        'RAM': '6GB',
        'Battery': '5000mAh'
      },
      description: 'Premium smartphone with advanced features. • 5G connectivity for faster internet • Triple camera system for professional photos • Long-lasting 5000mAh battery • Water resistant design',
      category: 'Electronics',
      currency: 'NGN',
      flashSale: false,
      sourceUrl: 'https://jumia.com.ng/product1'
    },
    {
      id: '2',
      title: 'iPhone 14 Pro',
      originalPrice: 800000,
      verifiedRating: 4.8,
      reviewCount: 200,
      mainFeatures: ['A16 Bionic chip', 'Pro camera system', 'Dynamic Island'],
      keyFeatures: ['Premium titanium build', 'All-day battery life', 'iOS ecosystem'],
      specifications: {
        'Display Size': '6.1 inches',
        'Storage': '256GB',
        'RAM': '6GB',
        'Battery': '3200mAh'
      },
      description: 'Professional grade smartphone. 1. Advanced A16 Bionic chip 2. Pro camera system with 48MP 3. Premium titanium construction 4. All-day battery life',
      category: 'Electronics',
      currency: 'NGN',
      flashSale: false,
      sourceUrl: 'https://jumia.com.ng/product2'
    },
    {
      id: '3',
      title: 'Xiaomi Redmi Note 12',
      originalPrice: 180000,
      verifiedRating: 4.2,
      reviewCount: 80,
      mainFeatures: ['AMOLED display', '50MP camera', 'Fast charging'],
      keyFeatures: ['Affordable price', 'Good performance', 'Stylish design'],
      specifications: {
        'Display Size': '6.67 inches',
        'Storage': '128GB',
        'RAM': '4GB',
        'Battery': '5000mAh'
      },
      description: 'Budget-friendly smartphone with premium features. • AMOLED display for vibrant colors • 50MP camera for clear photos • Fast 33W charging • Stylish gradient design',
      category: 'Electronics',
      currency: 'NGN',
      flashSale: true,
      sourceUrl: 'https://jumia.com.ng/product3'
    }
  ];

  const mockAIResponse = {
    recommendations: [
      {
        highlight: '5G connectivity for ultra-fast internet',
        category: 'feature',
        priority: 'high',
        reasoning: 'Found in 67% of top-rated smartphones, correlates with +0.3 rating increase',
        confidence: 85,
        salesImpact: 'high'
      },
      {
        highlight: 'Professional camera system with AI enhancement',
        category: 'feature',
        priority: 'high',
        reasoning: 'Camera quality is a key differentiator in smartphone market',
        confidence: 90,
        salesImpact: 'high'
      },
      {
        highlight: 'Long-lasting battery with fast charging',
        category: 'benefit',
        priority: 'medium',
        reasoning: 'Battery life is consistently mentioned in high-performing products',
        confidence: 80,
        salesImpact: 'medium'
      }
    ]
  };

  describe('generateHighlightsRecommendations', () => {
    it('should generate highlights recommendations successfully', async () => {
      // Mock scraped data service
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);
      
      // Mock AI service
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Samsung Galaxy A55',
          category: 'Electronics',
          brand: 'Samsung',
          currentHighlights: ['AMOLED display'],
          specifications: {
            'Display Size': '6.5 inches',
            'Storage': '128GB'
          }
        },
        region: 'nigeria',
        competitorLimit: 20
      };

      const result = await highlightsRecommendationService.generateHighlightsRecommendations(request);

      expect(result).toBeDefined();
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.recommendations.length).toBeGreaterThan(0);
      expect(result.analysis).toBeDefined();
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.dataQuality).toBeDefined();

      // Verify recommendation structure
      const firstRec = result.recommendations[0];
      expect(firstRec).toHaveProperty('highlight');
      expect(firstRec).toHaveProperty('category');
      expect(firstRec).toHaveProperty('priority');
      expect(firstRec).toHaveProperty('reasoning');
      expect(firstRec).toHaveProperty('confidence');
      expect(firstRec).toHaveProperty('competitorFrequency');
      expect(firstRec).toHaveProperty('successScore');
      expect(firstRec).toHaveProperty('correlationWithRating');
      expect(firstRec).toHaveProperty('salesImpact');
    });

    it('should handle case with no category provided', async () => {
      // Mock search by product name
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([]);
      scrapedDataService.searchScrapedProducts.mockResolvedValue(mockCompetitorProducts);
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Samsung Galaxy A55',
          brand: 'Samsung'
        },
        region: 'nigeria'
      };

      const result = await highlightsRecommendationService.generateHighlightsRecommendations(request);

      expect(result).toBeDefined();
      expect(scrapedDataService.searchScrapedProducts).toHaveBeenCalledWith(
        'samsung galaxy',
        'nigeria',
        25
      );
    });

    it('should throw error when no competitor data available', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([]);
      scrapedDataService.searchScrapedProducts.mockResolvedValue([]);

      const request = {
        userProduct: {
          name: 'Unknown Product',
          category: 'Unknown'
        },
        region: 'nigeria'
      };

      await expect(
        highlightsRecommendationService.generateHighlightsRecommendations(request)
      ).rejects.toThrow('No competitor data available');
    });

    it('should use fallback recommendations when AI fails', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);
      aiService.callGemini.mockRejectedValue(new Error('AI service unavailable'));

      const request = {
        userProduct: {
          name: 'Samsung Galaxy A55',
          category: 'Electronics'
        },
        region: 'nigeria'
      };

      const result = await highlightsRecommendationService.generateHighlightsRecommendations(request);

      expect(result).toBeDefined();
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.recommendations.length).toBeGreaterThan(0);
      
      // Should have fallback recommendations based on competitor analysis
      const firstRec = result.recommendations[0];
      expect(firstRec.reasoning).toContain('competitor products');
    });

    it('should filter out low-quality products', async () => {
      const lowQualityProducts = [
        {
          ...mockCompetitorProducts[0],
          verifiedRating: 2.0, // Low rating
          reviewCount: 2 // Few reviews
        },
        {
          ...mockCompetitorProducts[1],
          mainFeatures: [], // No features
          keyFeatures: [],
          specifications: {}
        }
      ];

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(lowQualityProducts);
      
      const request = {
        userProduct: {
          name: 'Test Product',
          category: 'Electronics'
        },
        region: 'nigeria'
      };

      await expect(
        highlightsRecommendationService.generateHighlightsRecommendations(request)
      ).rejects.toThrow('No competitor data available');
    });

    it('should calculate rating correlations correctly', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Samsung Galaxy A55',
          category: 'Electronics'
        },
        region: 'nigeria'
      };

      const result = await highlightsRecommendationService.generateHighlightsRecommendations(request);

      expect(result.analysis.ratingCorrelations).toBeInstanceOf(Array);
      
      if (result.analysis.ratingCorrelations.length > 0) {
        const correlation = result.analysis.ratingCorrelations[0];
        expect(correlation).toHaveProperty('highlight');
        expect(correlation).toHaveProperty('correlation');
        expect(correlation).toHaveProperty('avgRatingWithFeature');
        expect(correlation).toHaveProperty('avgRatingWithoutFeature');
      }
    });

    it('should categorize highlights correctly', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Samsung Galaxy A55',
          category: 'Electronics'
        },
        region: 'nigeria'
      };

      const result = await highlightsRecommendationService.generateHighlightsRecommendations(request);

      expect(result.analysis.categoryPatterns).toBeDefined();
      expect(typeof result.analysis.categoryPatterns).toBe('object');
      
      // Should have different categories
      const categories = Object.keys(result.analysis.categoryPatterns);
      expect(categories.length).toBeGreaterThan(0);
    });

    it('should respect competitor limit parameter', async () => {
      const manyProducts = Array(50).fill(null).map((_, i) => ({
        ...mockCompetitorProducts[0],
        id: `product-${i}`,
        title: `Product ${i}`
      }));

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(manyProducts);
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Test Product',
          category: 'Electronics'
        },
        region: 'nigeria',
        competitorLimit: 10
      };

      await highlightsRecommendationService.generateHighlightsRecommendations(request);

      // Should limit results to specified number
      expect(scrapedDataService.getScrapedProductsByCategory).toHaveBeenCalledWith(
        'Electronics',
        10
      );
    });

    it('should assess data quality correctly', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Samsung Galaxy A55',
          category: 'Electronics'
        },
        region: 'nigeria'
      };

      const result = await highlightsRecommendationService.generateHighlightsRecommendations(request);

      expect(result.dataQuality).toBeDefined();
      expect(result.dataQuality.competitorCount).toBe(mockCompetitorProducts.length);
      expect(result.dataQuality.avgRating).toBeGreaterThan(0);
      expect(result.dataQuality.dataFreshness).toBeGreaterThanOrEqual(0);
      expect(result.dataQuality.highlightsCoverage).toBeGreaterThan(0);
    });
  });

  describe('highlight extraction and analysis', () => {
    it('should extract highlights from product descriptions', async () => {
      const productWithDescription = {
        ...mockCompetitorProducts[0],
        description: 'Amazing smartphone with • 5G connectivity • Triple camera • Long battery life • Water resistant design'
      };

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([productWithDescription]);
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Test Product',
          category: 'Electronics'
        },
        region: 'nigeria'
      };

      const result = await highlightsRecommendationService.generateHighlightsRecommendations(request);

      expect(result.analysis.topPerformingHighlights).toBeInstanceOf(Array);
      expect(result.analysis.topPerformingHighlights.length).toBeGreaterThan(0);
    });

    it('should identify missing highlights', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Basic Phone',
          category: 'Electronics',
          currentHighlights: ['Basic calling']
        },
        region: 'nigeria'
      };

      const result = await highlightsRecommendationService.generateHighlightsRecommendations(request);

      expect(result.analysis.missingHighlights).toBeInstanceOf(Array);
      expect(result.analysis.missingHighlights.length).toBeGreaterThan(0);
    });

    it('should identify competitor advantages', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Samsung Galaxy A55',
          category: 'Electronics'
        },
        region: 'nigeria'
      };

      const result = await highlightsRecommendationService.generateHighlightsRecommendations(request);

      expect(result.analysis.competitorAdvantages).toBeInstanceOf(Array);
      expect(result.analysis.competitorAdvantages.length).toBeGreaterThanOrEqual(0);
    });
  });

  describe('caching functionality', () => {
    it('should cache competitor data', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);
      aiService.callGemini.mockResolvedValue(JSON.stringify(mockAIResponse));

      const request = {
        userProduct: {
          name: 'Samsung Galaxy A55',
          category: 'Electronics'
        },
        region: 'nigeria'
      };

      // First call
      await highlightsRecommendationService.generateHighlightsRecommendations(request);
      
      // Second call with same parameters
      await highlightsRecommendationService.generateHighlightsRecommendations(request);

      // Should only call the service once due to caching
      expect(scrapedDataService.getScrapedProductsByCategory).toHaveBeenCalledTimes(1);
    });
  });
});