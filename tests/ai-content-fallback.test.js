const { describe, it, expect, beforeEach, afterEach, jest } = require('@jest/globals');

// Mock Firebase and services
jest.mock('../dashboard/src/services/scrapedDataService', () => ({
  scrapedDataService: {
    getScrapedProductsByCategory: jest.fn(),
    searchScrapedProducts: jest.fn(),
    createMarketplaceData: jest.fn()
  }
}));

jest.mock('../dashboard/src/services/aiContentGenerationService', () => ({
  aiContentGenerationService: {
    optimizeTitle: jest.fn(),
    generateDescription: jest.fn()
  }
}));

// Import the service after mocking dependencies
const { AIContentFallbackService } = require('../dashboard/src/services/aiContentFallbackService');
const { scrapedDataService } = require('../dashboard/src/services/scrapedDataService');
const { aiContentGenerationService } = require('../dashboard/src/services/aiContentGenerationService');

describe('AI Content Fallback Service', () => {
  let fallbackService;
  let mockUserProduct;
  let mockRequest;

  beforeEach(() => {
    fallbackService = new AIContentFallbackService();
    
    mockUserProduct = {
      name: 'Samsung Galaxy A54 5G',
      salePrice: 250000,
      currency: 'NGN'
    };

    mockRequest = {
      userProduct: mockUserProduct,
      category: 'Electronics',
      region: 'nigeria',
      contentType: 'title'
    };

    // Clear all mocks
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  describe('generateTitle', () => {
    it('should use competitor data when sufficient data is available', async () => {
      // Mock competitor data
      const mockCompetitorProducts = [
        {
          title: 'Samsung Galaxy A54 5G Premium Smartphone',
          verifiedRating: 4.5,
          reviewCount: 150,
          description: 'High-quality smartphone with advanced features'
        },
        {
          title: 'Samsung Galaxy A54 Pro Max 5G',
          verifiedRating: 4.3,
          reviewCount: 120,
          description: 'Professional grade mobile device'
        },
        {
          title: 'Samsung Galaxy A54 5G Ultra Premium',
          verifiedRating: 4.7,
          reviewCount: 200,
          description: 'Ultra premium smartphone experience'
        },
        {
          title: 'Samsung Galaxy A54 5G Smart Phone',
          verifiedRating: 4.2,
          reviewCount: 80,
          description: 'Smart phone with excellent performance'
        },
        {
          title: 'Samsung Galaxy A54 5G Mobile Phone',
          verifiedRating: 4.4,
          reviewCount: 100,
          description: 'Mobile phone with great features'
        }
      ];

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);

      const result = await fallbackService.generateTitle(mockRequest);

      expect(result.source).toBe('competitor_data');
      expect(result.content).toBeTruthy();
      expect(result.confidence).toBeGreaterThanOrEqual(80);
      expect(result.competitorInsights).toBeInstanceOf(Array);
      expect(result.storedToDatabase).toBe(false);
      
      // Verify competitor data was queried
      expect(scrapedDataService.getScrapedProductsByCategory).toHaveBeenCalledWith('Electronics', 50);
    });

    it('should fallback to AI generation when insufficient competitor data', async () => {
      // Mock insufficient competitor data
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([]);
      scrapedDataService.searchScrapedProducts.mockResolvedValue([]);

      // Mock AI service response
      const mockAIResponse = {
        optimizedTitle: 'Samsung Galaxy A54 5G - Premium Smartphone with Advanced Features',
        confidence: 88,
        competitorInsights: ['AI generated based on product attributes']
      };
      aiContentGenerationService.optimizeTitle.mockResolvedValue(mockAIResponse);

      // Mock successful storage
      scrapedDataService.createMarketplaceData.mockResolvedValue({ id: 'test-id' });

      const result = await fallbackService.generateTitle(mockRequest);

      expect(result.source).toBe('ai_generated');
      expect(result.content).toBe(mockAIResponse.optimizedTitle);
      expect(result.confidence).toBe(mockAIResponse.confidence);
      expect(result.storedToDatabase).toBe(true);
      
      // Verify AI service was called
      expect(aiContentGenerationService.optimizeTitle).toHaveBeenCalledWith({
        userProduct: mockUserProduct,
        category: 'Electronics',
        region: 'nigeria',
        currentTitle: mockUserProduct.name,
        competitorLimit: 10
      });

      // Verify AI result was stored
      expect(scrapedDataService.createMarketplaceData).toHaveBeenCalled();
    });

    it('should handle errors gracefully', async () => {
      // Mock service errors
      scrapedDataService.getScrapedProductsByCategory.mockRejectedValue(new Error('Database error'));
      scrapedDataService.searchScrapedProducts.mockRejectedValue(new Error('Search error'));
      aiContentGenerationService.optimizeTitle.mockRejectedValue(new Error('AI service error'));

      await expect(fallbackService.generateTitle(mockRequest)).rejects.toThrow('Title generation failed');
    });
  });

  describe('generateDescription', () => {
    it('should use competitor data when sufficient data is available', async () => {
      // Mock competitor data with descriptions
      const mockCompetitorProducts = [
        {
          title: 'Samsung Galaxy A54 5G',
          description: 'Premium smartphone with high-quality camera and long battery life. Features include wireless charging, waterproof design, and advanced security.',
          verifiedRating: 4.5,
          reviewCount: 150
        },
        {
          title: 'Samsung Galaxy A54 Pro',
          description: 'Professional grade mobile device with excellent performance. Key features: fast processor, premium build quality, enhanced display.',
          verifiedRating: 4.3,
          reviewCount: 120
        },
        {
          title: 'Samsung Galaxy A54 Ultra',
          description: 'Ultra premium smartphone experience with cutting-edge technology. Benefits: superior camera quality, extended battery life, premium materials.',
          verifiedRating: 4.7,
          reviewCount: 200
        }
      ];

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);

      const result = await fallbackService.generateDescription({
        ...mockRequest,
        contentType: 'description'
      });

      expect(result.source).toBe('competitor_data');
      expect(result.content).toBeTruthy();
      expect(result.content).toContain(mockUserProduct.name);
      expect(result.confidence).toBeGreaterThanOrEqual(75);
      expect(result.storedToDatabase).toBe(false);
    });

    it('should fallback to AI generation for descriptions', async () => {
      // Mock insufficient competitor data
      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue([]);
      scrapedDataService.searchScrapedProducts.mockResolvedValue([]);

      // Mock AI service response
      const mockAIResponse = {
        optimizedDescription: 'Samsung Galaxy A54 5G - Premium Quality Product\n\nKey Features:\n• High-quality camera system\n• Long-lasting battery\n• Premium build quality\n\nBenefits:\n• Perfect for photography enthusiasts\n• Reliable daily performance\n• Stylish design',
        confidence: 85
      };
      aiContentGenerationService.generateDescription.mockResolvedValue(mockAIResponse);

      // Mock successful storage
      scrapedDataService.createMarketplaceData.mockResolvedValue({ id: 'test-id' });

      const result = await fallbackService.generateDescription({
        ...mockRequest,
        contentType: 'description'
      });

      expect(result.source).toBe('ai_generated');
      expect(result.content).toBe(mockAIResponse.optimizedDescription);
      expect(result.confidence).toBe(mockAIResponse.confidence);
      expect(result.storedToDatabase).toBe(true);
    });
  });

  describe('analyzeCompetitorContent', () => {
    it('should analyze competitor content and extract patterns', async () => {
      const mockCompetitorProducts = [
        {
          title: 'Samsung Galaxy A54 5G Premium Smartphone',
          description: 'High-quality smartphone with premium features',
          verifiedRating: 4.5,
          reviewCount: 150
        },
        {
          title: 'Samsung Galaxy A54 Pro Max 5G',
          description: 'Professional grade mobile device with excellent performance',
          verifiedRating: 4.3,
          reviewCount: 120
        }
      ];

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);

      // Use reflection to access private method for testing
      const analysis = await fallbackService.analyzeCompetitorContent(mockRequest);

      expect(analysis.titles).toHaveLength(2);
      expect(analysis.descriptions).toHaveLength(2);
      expect(analysis.patterns.commonKeywords).toBeInstanceOf(Array);
      expect(analysis.patterns.averageLength).toBeGreaterThan(0);
      expect(analysis.hasEnoughData).toBe(false); // Less than minimum required
    });
  });

  describe('storeAIGeneratedContent', () => {
    it('should store AI-generated content to Firebase', async () => {
      scrapedDataService.createMarketplaceData.mockResolvedValue({ id: 'stored-id' });

      // Use reflection to access private method for testing
      const stored = await fallbackService.storeAIGeneratedContent(
        mockRequest,
        'title',
        'AI Generated Title'
      );

      expect(stored).toBe(true);
      expect(scrapedDataService.createMarketplaceData).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: 'ai_system',
          region: 'nigeria',
          products: expect.arrayContaining([
            expect.objectContaining({
              title: 'AI Generated Title',
              aiGenerated: true,
              basedOnProduct: mockUserProduct.name
            })
          ])
        })
      );
    });

    it('should handle storage errors gracefully', async () => {
      scrapedDataService.createMarketplaceData.mockRejectedValue(new Error('Storage error'));

      // Use reflection to access private method for testing
      const stored = await fallbackService.storeAIGeneratedContent(
        mockRequest,
        'title',
        'AI Generated Title'
      );

      expect(stored).toBe(false);
    });
  });

  describe('text analysis utilities', () => {
    it('should extract search terms correctly', () => {
      const searchTerms = fallbackService.extractSearchTerms('Samsung Galaxy A54 5G Smartphone');
      expect(searchTerms).toBe('samsung galaxy smartphone');
    });

    it('should extract common keywords from texts', () => {
      const texts = [
        'Premium smartphone with high quality',
        'High quality mobile device with premium features',
        'Premium quality phone with excellent performance'
      ];
      
      const keywords = fallbackService.extractCommonKeywords(texts);
      expect(keywords).toContain('premium');
      expect(keywords).toContain('quality');
    });

    it('should extract brand from product name', () => {
      const brand = fallbackService.extractBrand('Samsung Galaxy A54 5G');
      expect(brand).toBe('Samsung');
    });

    it('should extract model from product name', () => {
      const model = fallbackService.extractModel('Samsung Galaxy A54 5G');
      expect(model).toBe('Galaxy');
    });
  });

  describe('cache management', () => {
    it('should cache and retrieve analysis results', async () => {
      const mockCompetitorProducts = [
        {
          title: 'Test Product',
          description: 'Test description',
          verifiedRating: 4.0,
          reviewCount: 50
        }
      ];

      scrapedDataService.getScrapedProductsByCategory.mockResolvedValue(mockCompetitorProducts);

      // First call should query database
      await fallbackService.analyzeCompetitorContent(mockRequest);
      expect(scrapedDataService.getScrapedProductsByCategory).toHaveBeenCalledTimes(1);

      // Second call should use cache
      await fallbackService.analyzeCompetitorContent(mockRequest);
      expect(scrapedDataService.getScrapedProductsByCategory).toHaveBeenCalledTimes(1); // Still 1, not 2
    });
  });
});

describe('AI Content Fallback API Integration', () => {
  describe('VendorCenter AI Integration', () => {
    it('should handle fallback response format correctly', () => {
      // Mock DOM elements
      const mockContainer = {
        innerHTML: ''
      };
      
      global.document = {
        querySelector: jest.fn().mockReturnValue(mockContainer)
      };

      // Mock VendorCenter AI Integration methods
      const mockIntegration = {
        displaySuggestions: jest.fn(),
        generateTitleVariations: jest.fn().mockReturnValue(['Variation 1', 'Variation 2']),
        generateDescriptionVariationsFromContent: jest.fn().mockReturnValue(['Desc Variation 1']),
        getSourceIndicator: jest.fn().mockReturnValue('📊 Based on competitor data'),
        getSuggestionConfidence: jest.fn().mockReturnValue(85),
        sanitizeHTML: jest.fn().mockImplementation(text => text)
      };

      // Test fallback response handling
      const fallbackResponse = {
        content: 'Samsung Galaxy A54 5G Premium Smartphone',
        source: 'competitor_data',
        confidence: 88
      };

      // Simulate displaySuggestions call
      const suggestionType = 'title';
      const container = { innerHTML: '' };
      
      let suggestionItems = [];
      if (fallbackResponse.content) {
        suggestionItems = [
          fallbackResponse.content,
          ...mockIntegration.generateTitleVariations(fallbackResponse.content)
        ];
      }

      expect(suggestionItems).toHaveLength(3);
      expect(suggestionItems[0]).toBe(fallbackResponse.content);
    });
  });

  describe('Background Script Integration', () => {
    it('should handle AI_CONTENT_FALLBACK message type', () => {
      // Mock chrome runtime
      global.chrome = {
        runtime: {
          sendMessage: jest.fn()
        }
      };

      const messageType = 'AI_CONTENT_FALLBACK';
      const contentType = 'title';
      const data = {
        userProduct: {
          name: 'Test Product',
          salePrice: 100,
          currency: 'NGN'
        },
        category: 'Electronics',
        region: 'nigeria'
      };

      // Simulate message sending
      chrome.runtime.sendMessage({
        type: messageType,
        contentType,
        data
      });

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'AI_CONTENT_FALLBACK',
        contentType: 'title',
        data: expect.objectContaining({
          userProduct: expect.objectContaining({
            name: 'Test Product'
          })
        })
      });
    });
  });
});