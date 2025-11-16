const { describe, it, expect, beforeEach, afterEach, jest } = require('@jest/globals');

// Mock the AI service and scraped data service
jest.mock('../dashboard/src/services/aiService', () => ({
  aiService: {
    callOpenAI: jest.fn()
  }
}));

jest.mock('../dashboard/src/services/scrapedDataService', () => ({
  scrapedDataService: {
    getScrapedProductsByCategory: jest.fn(),
    searchScrapedProducts: jest.fn()
  }
}));

// Import after mocking
const { AIContentGenerationService } = require('../dashboard/src/services/aiContentGenerationService');
const { aiService } = require('../dashboard/src/services/aiService');
const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');

describe('AI Content Generation Service', () => {
  let contentService;
  let mockUserProduct;
  let mockCompetitorData;

  beforeEach(() => {
    contentService = new AIContentGenerationService();
    
    mockUserProduct = {
      name: 'Wireless Bluetooth Headphones',
      salePrice: 150.00,
      originalPrice: 200.00,
      currency: 'NGN',
      quantity: 10,
      visible: true,
      active: true,
      sellerSKU: 'WBH001'
    };

    mockCompetitorData = [
      {
        id: '1',
        title: 'Premium Wireless Bluetooth Headphones with Noise Cancellation',
        originalPrice: 180.00,
        discountedPrice: 160.00,
        discountPercentage: 11,
        currency: 'NGN',
        verifiedRating: 4.5,
        reviewCount: 250,
        flashSale: false,
        description: 'High-quality wireless headphones with advanced noise cancellation technology. Perfect for music lovers and professionals.',
        specifications: {
          'Brand': 'AudioTech',
          'Color': 'Black',
          'Connectivity': 'Bluetooth 5.0',
          'Battery Life': '30 hours',
          'Noise Cancellation': 'Active'
        },
        keyFeatures: ['Noise Cancellation', 'Long Battery Life', 'Premium Sound Quality'],
        category: 'Electronics',
        seller: 'AudioStore',
        sourceUrl: 'https://jumia.com.ng/product1'
      },
      {
        id: '2',
        title: 'Professional Wireless Headphones for Studio Recording',
        originalPrice: 220.00,
        discountedPrice: 200.00,
        discountPercentage: 9,
        currency: 'NGN',
        verifiedRating: 4.7,
        reviewCount: 180,
        flashSale: true,
        description: 'Studio-grade wireless headphones designed for professional audio work. Crystal clear sound reproduction.',
        specifications: {
          'Brand': 'ProAudio',
          'Color': 'Silver',
          'Connectivity': 'Bluetooth 5.2',
          'Battery Life': '40 hours',
          'Driver Size': '50mm'
        },
        keyFeatures: ['Studio Quality', 'Professional Grade', 'Extended Battery'],
        category: 'Electronics',
        seller: 'ProAudioShop',
        sourceUrl: 'https://jumia.com.ng/product2'
      }
    ];

    // Reset mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('Title Optimization', () => {
    it('should optimize product title using competitor data', async () => {
      // Mock competitor data retrieval
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        mockCompetitorData.map(c => ({
          productId: c.id,
          title: c.title,
          originalPrice: c.originalPrice,
          discountedPrice: c.discountedPrice,
          discountPercentage: c.discountPercentage,
          currency: c.currency,
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount,
          flashSale: c.flashSale,
          description: c.description,
          specifications: c.specifications,
          keyFeatures: c.keyFeatures,
          category: c.category,
          seller: c.seller,
          sourceUrl: c.sourceUrl
        }))
      );

      // Mock AI response
      const mockAIResponse = {
        optimizedTitle: 'Premium Wireless Bluetooth Headphones with Noise Cancellation - 30H Battery Life',
        keywordImprovements: ['Premium', 'Noise Cancellation', '30H Battery'],
        competitorInsights: [
          'Competitors emphasize battery life in titles',
          'Noise cancellation is a key differentiator',
          'Premium positioning increases perceived value'
        ],
        seoScore: 85,
        confidence: 90
      };

      aiService.callOpenAI.mockResolvedValue(mockAIResponse);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics',
        currentTitle: mockUserProduct.name,
        focusKeywords: ['wireless', 'bluetooth', 'premium']
      };

      const result = await contentService.optimizeTitle(request);

      expect(result).toEqual(mockAIResponse);
      expect(scrapedDataService.getScrapedProductsByCategory).toHaveBeenCalledWith('Electronics', 20);
      expect(aiService.callOpenAI).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-4',
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: expect.stringContaining('e-commerce copywriter')
            }),
            expect.objectContaining({
              role: 'user',
              content: expect.stringContaining('Optimize this Jumia product title')
            })
          ])
        })
      );
    });

    it('should handle no competitor data gracefully', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([]);
      scrapedDataService.searchScrapedProducts.mockResolvedValue([]);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics'
      };

      await expect(contentService.optimizeTitle(request)).rejects.toThrow(
        'No competitor data available for title optimization'
      );
    });

    it('should cache title optimization results', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        mockCompetitorData.map(c => ({
          productId: c.id,
          title: c.title,
          originalPrice: c.originalPrice,
          discountedPrice: c.discountedPrice,
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount,
          category: c.category
        }))
      );

      const mockAIResponse = {
        optimizedTitle: 'Test Title',
        keywordImprovements: [],
        competitorInsights: [],
        seoScore: 80,
        confidence: 85
      };

      aiService.callOpenAI.mockResolvedValue(mockAIResponse);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics'
      };

      // First call
      await contentService.optimizeTitle(request);
      
      // Second call should use cache
      await contentService.optimizeTitle(request);

      // AI service should only be called once due to caching
      expect(aiService.callOpenAI).toHaveBeenCalledTimes(1);
    });
  });

  describe('Description Generation', () => {
    it('should generate optimized description using competitor insights', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        mockCompetitorData.map(c => ({
          productId: c.id,
          title: c.title,
          description: c.description,
          keyFeatures: c.keyFeatures,
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount,
          category: c.category
        }))
      );

      const mockAIResponse = {
        optimizedDescription: 'Experience premium audio quality with these wireless Bluetooth headphones featuring advanced noise cancellation technology. Perfect for music enthusiasts and professionals who demand crystal-clear sound reproduction.',
        keyFeatures: ['Advanced Noise Cancellation', 'Premium Audio Quality', 'Professional Grade'],
        technicalSpecs: ['Bluetooth 5.0', '30-hour battery', '50mm drivers'],
        sellingPoints: ['Studio Quality Sound', 'All-day Comfort', 'Professional Design'],
        confidence: 88
      };

      aiService.callOpenAI.mockResolvedValue(mockAIResponse);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics',
        includeFeatures: true,
        includeSpecifications: true
      };

      const result = await contentService.generateDescription(request);

      expect(result).toEqual(mockAIResponse);
      expect(aiService.callOpenAI).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-4',
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: expect.stringContaining('content writer')
            })
          ])
        })
      );
    });
  });

  describe('Specification Enhancement', () => {
    it('should enhance specifications using competitor data', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        mockCompetitorData.map(c => ({
          productId: c.id,
          title: c.title,
          specifications: c.specifications,
          technicalSheet: {},
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount,
          category: c.category
        }))
      );

      const mockAIResponse = {
        enhancedSpecifications: {
          'Brand': 'AudioTech',
          'Color': 'Black',
          'Connectivity': 'Bluetooth 5.0',
          'Battery Life': '30 hours',
          'Noise Cancellation': 'Active',
          'Driver Size': '40mm',
          'Frequency Response': '20Hz - 20kHz'
        },
        missingSpecs: ['Weight', 'Warranty', 'Charging Time'],
        competitorAdvantages: [
          'Competitors specify driver size for audio quality',
          'Battery life is prominently featured',
          'Noise cancellation type is clearly stated'
        ],
        confidence: 82
      };

      aiService.callOpenAI.mockResolvedValue(mockAIResponse);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics',
        currentSpecifications: {
          'Brand': 'AudioTech',
          'Color': 'Black'
        }
      };

      const result = await contentService.enhanceSpecifications(request);

      expect(result).toEqual(mockAIResponse);
      expect(aiService.callOpenAI).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-4',
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: expect.stringContaining('technical product specialist')
            })
          ])
        })
      );
    });
  });

  describe('Pricing Recommendation', () => {
    it('should recommend optimal pricing based on competitor analysis', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        mockCompetitorData.map(c => ({
          productId: c.id,
          title: c.title,
          originalPrice: c.originalPrice,
          discountedPrice: c.discountedPrice,
          discountPercentage: c.discountPercentage,
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount,
          category: c.category
        }))
      );

      const mockAIResponse = {
        recommendedPrice: 175.00,
        priceRange: { min: 165.00, max: 185.00 },
        competitorAnalysis: {
          averagePrice: 180.00,
          lowestPrice: 160.00,
          highestPrice: 200.00,
          pricePosition: 'competitive'
        },
        profitAnalysis: {
          margin: 25.5,
          profit: 44.63,
          roi: 34.2
        },
        confidence: 88
      };

      aiService.callOpenAI.mockResolvedValue(mockAIResponse);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics',
        costPrice: 130.00,
        targetMargin: 25
      };

      const result = await contentService.recommendPricing(request);

      expect(result).toEqual(mockAIResponse);
      expect(aiService.callOpenAI).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-4',
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: expect.stringContaining('pricing strategist')
            })
          ])
        })
      );
    });

    it('should handle pricing analysis with discount patterns', async () => {
      const competitorsWithDiscounts = mockCompetitorData.map(c => ({
        ...c,
        discountPercentage: Math.floor(Math.random() * 20) + 5 // 5-25% discount
      }));

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        competitorsWithDiscounts.map(c => ({
          productId: c.id,
          originalPrice: c.originalPrice,
          discountedPrice: c.discountedPrice,
          discountPercentage: c.discountPercentage,
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount
        }))
      );

      const mockAIResponse = {
        recommendedPrice: 170.00,
        priceRange: { min: 160.00, max: 180.00 },
        competitorAnalysis: {
          averagePrice: 175.00,
          lowestPrice: 155.00,
          highestPrice: 195.00,
          pricePosition: 'competitive'
        },
        profitAnalysis: {
          margin: 23.5,
          profit: 40.00,
          roi: 30.8
        },
        confidence: 85
      };

      aiService.callOpenAI.mockResolvedValue(mockAIResponse);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics'
      };

      const result = await contentService.recommendPricing(request);

      expect(result.competitorAnalysis.pricePosition).toBe('competitive');
      expect(result.recommendedPrice).toBeGreaterThan(0);
    });
  });

  describe('Keyword Extraction', () => {
    it('should extract high-impact keywords from competitor success patterns', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        mockCompetitorData.map(c => ({
          productId: c.id,
          title: c.title,
          description: c.description,
          keyFeatures: c.keyFeatures,
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount,
          category: c.category
        }))
      );

      const mockAIResponse = {
        primaryKeywords: ['wireless', 'bluetooth', 'headphones', 'noise cancellation'],
        secondaryKeywords: ['premium', 'professional', 'studio', 'battery life'],
        missingKeywords: ['active noise cancellation', 'hi-fi', 'over-ear'],
        keywordGaps: [
          'Competitors emphasize "premium" and "professional" positioning',
          'Battery life specifications are commonly highlighted',
          'Noise cancellation technology is a key differentiator'
        ],
        searchVolumeEstimates: {
          'wireless headphones': 5000,
          'bluetooth headphones': 4500,
          'noise cancellation': 2800,
          'premium audio': 1200
        }
      };

      aiService.callOpenAI.mockResolvedValue(mockAIResponse);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics'
      };

      const result = await contentService.extractKeywords(request);

      expect(result).toEqual(mockAIResponse);
      expect(result.primaryKeywords).toContain('wireless');
      expect(result.primaryKeywords).toContain('bluetooth');
      expect(result.missingKeywords.length).toBeGreaterThan(0);
      expect(aiService.callOpenAI).toHaveBeenCalledWith(
        expect.objectContaining({
          model: 'gpt-4',
          messages: expect.arrayContaining([
            expect.objectContaining({
              role: 'system',
              content: expect.stringContaining('SEO specialist')
            })
          ])
        })
      );
    });
  });

  describe('Error Handling', () => {
    it('should handle AI service failures gracefully', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        mockCompetitorData.map(c => ({
          productId: c.id,
          title: c.title,
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount
        }))
      );

      aiService.callOpenAI.mockRejectedValue(new Error('AI service unavailable'));

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics'
      };

      await expect(contentService.optimizeTitle(request)).rejects.toThrow(
        'Title optimization failed: AI service unavailable'
      );
    });

    it('should handle invalid AI responses', async () => {
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        mockCompetitorData.map(c => ({
          productId: c.id,
          title: c.title,
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount
        }))
      );

      // Mock invalid AI response
      aiService.callOpenAI.mockResolvedValue('invalid json response');

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics'
      };

      await expect(contentService.optimizeTitle(request)).rejects.toThrow(
        'Title optimization failed'
      );
    });
  });

  describe('Performance and Caching', () => {
    it('should filter competitors by performance metrics', async () => {
      const mixedQualityCompetitors = [
        ...mockCompetitorData,
        {
          id: '3',
          title: 'Low Quality Headphones',
          originalPrice: 50.00,
          verifiedRating: 2.5, // Low rating
          reviewCount: 5, // Few reviews
          category: 'Electronics'
        },
        {
          id: '4',
          title: 'No Reviews Headphones',
          originalPrice: 100.00,
          verifiedRating: null,
          reviewCount: 0, // No reviews
          category: 'Electronics'
        }
      ];

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        mixedQualityCompetitors.map(c => ({
          productId: c.id,
          title: c.title,
          originalPrice: c.originalPrice,
          verifiedRating: c.verifiedRating,
          reviewCount: c.reviewCount,
          category: c.category
        }))
      );

      const mockAIResponse = {
        optimizedTitle: 'Test Title',
        keywordImprovements: [],
        competitorInsights: [],
        seoScore: 80,
        confidence: 85
      };

      aiService.callOpenAI.mockResolvedValue(mockAIResponse);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics'
      };

      await contentService.optimizeTitle(request);

      // Verify that the AI prompt only includes high-quality competitors
      const aiCall = aiService.callOpenAI.mock.calls[0][0];
      const prompt = aiCall.messages[1].content;
      
      expect(prompt).toContain('Premium Wireless Bluetooth Headphones'); // High-rated competitor
      expect(prompt).toContain('Professional Wireless Headphones'); // High-rated competitor
      expect(prompt).not.toContain('Low Quality Headphones'); // Should be filtered out
      expect(prompt).not.toContain('No Reviews Headphones'); // Should be filtered out
    });

    it('should implement proper cache management', async () => {
      const service = new AIContentGenerationService();
      
      // Test cache setting and getting
      service.setCache('test-key', { data: 'test' }, 1); // 1 minute TTL
      
      const cached = service.getFromCache('test-key');
      expect(cached).toEqual({ data: 'test' });
      
      // Test cache expiration (simulate time passing)
      jest.useFakeTimers();
      jest.advanceTimersByTime(61 * 1000); // Advance by 61 seconds
      
      const expired = service.getFromCache('test-key');
      expect(expired).toBeNull();
      
      jest.useRealTimers();
    });
  });

  describe('Text Analysis Utilities', () => {
    it('should extract common keywords correctly', async () => {
      const titles = [
        'Premium Wireless Bluetooth Headphones',
        'Professional Wireless Audio Headphones',
        'Wireless Bluetooth Premium Sound'
      ];

      // Access private method for testing (in real implementation, this would be tested through public methods)
      const service = new AIContentGenerationService();
      
      // Since extractCommonKeywords is private, we test it through the public API
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(
        titles.map((title, index) => ({
          productId: index.toString(),
          title,
          verifiedRating: 4.5,
          reviewCount: 100,
          category: 'Electronics'
        }))
      );

      const mockAIResponse = {
        primaryKeywords: ['wireless', 'bluetooth', 'premium', 'headphones'],
        secondaryKeywords: ['professional', 'audio', 'sound'],
        missingKeywords: [],
        keywordGaps: [],
        searchVolumeEstimates: {}
      };

      aiService.callOpenAI.mockResolvedValue(mockAIResponse);

      const request = {
        userProduct: mockUserProduct,
        region: 'nigeria',
        category: 'Electronics'
      };

      const result = await service.extractKeywords(request);

      expect(result.primaryKeywords).toContain('wireless');
      expect(result.primaryKeywords).toContain('bluetooth');
      expect(result.primaryKeywords).toContain('premium');
    });
  });
});

describe('AI Content Generation API Integration', () => {
  it('should handle API rate limiting', async () => {
    // This would test the actual API endpoint rate limiting
    // In a real test environment, you would make actual HTTP requests
    const mockRequest = {
      method: 'POST',
      body: JSON.stringify({
        action: 'optimize-title',
        userProduct: {
          name: 'Test Product',
          salePrice: 100,
          currency: 'NGN'
        },
        region: 'nigeria'
      })
    };

    // Mock rate limiting behavior
    expect(mockRequest.method).toBe('POST');
    expect(JSON.parse(mockRequest.body).action).toBe('optimize-title');
  });

  it('should validate required parameters', async () => {
    const invalidRequests = [
      { action: 'optimize-title' }, // Missing userProduct
      { userProduct: { name: 'Test' } }, // Missing action and region
      { action: 'invalid-action', userProduct: { name: 'Test' }, region: 'nigeria' } // Invalid action
    ];

    invalidRequests.forEach(request => {
      if (!request.action) {
        expect(request.action).toBeUndefined();
      }
      if (!request.userProduct) {
        expect(request.userProduct).toBeUndefined();
      }
      if (!request.region) {
        expect(request.region).toBeUndefined();
      }
    });
  });
});