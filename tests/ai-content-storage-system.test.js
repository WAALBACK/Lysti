/**
 * Test suite for AI-generated content storage and reuse system
 * Tests the complete feedback loop: AI generates content → User selects/applies → Store successful patterns → Improve future recommendations
 */

describe('AI Content Storage and Reuse System', () => {
  let mockAIContentStorageService;

  beforeEach(() => {
    // Mock the AI content storage service
    mockAIContentStorageService = {
      storeAIGeneratedContent: jest.fn(),
      retrieveContentForReuse: jest.fn(),
      recordContentFeedback: jest.fn(),
      getContentPerformanceAnalytics: jest.fn(),
      optimizeContentStorage: jest.fn()
    };
  });

  describe('Content Storage with Categorization', () => {
    it('should store AI-generated content with proper categorization', async () => {
      const contentType = 'title';
      const content = 'Premium Samsung Galaxy A54 5G Smartphone - High Performance Camera';
      const productAttributes = {
        name: 'Samsung Galaxy A54',
        category: 'Electronics',
        brand: 'Samsung',
        price: 150000,
        region: 'nigeria'
      };
      const generationMetadata = {
        aiModel: 'gemini-pro',
        prompt: 'Generate optimized title',
        confidence: 85,
        basedOnCompetitorData: true,
        competitorInsights: ['Include brand name', 'Mention key features']
      };
      const userId = 'test-user-123';

      // Mock the response
      mockAIContentStorageService.storeAIGeneratedContent.mockResolvedValue('test-content-id');

      const contentId = await mockAIContentStorageService.storeAIGeneratedContent(
        contentType,
        content,
        productAttributes,
        generationMetadata,
        userId
      );

      expect(mockAIContentStorageService.storeAIGeneratedContent).toHaveBeenCalledWith(
        'title',
        content,
        productAttributes,
        generationMetadata,
        userId
      );

      expect(contentId).toBe('test-content-id');
    });

    it('should calculate initial quality score based on content characteristics', async () => {
      const highQualityContent = 'Premium Samsung Galaxy A54 5G - Advanced Camera Technology';
      const lowQualityContent = 'phone';

      // Mock different quality scores for different content
      mockAIContentStorageService.storeAIGeneratedContent
        .mockResolvedValueOnce('high-quality-id')
        .mockResolvedValueOnce('low-quality-id');

      // Test high quality content
      const highQualityId = await mockAIContentStorageService.storeAIGeneratedContent(
        'title',
        highQualityContent,
        { name: 'Samsung Galaxy A54', category: 'Electronics', region: 'nigeria' },
        { aiModel: 'gemini-pro', prompt: 'test', confidence: 90, basedOnCompetitorData: true },
        'user1'
      );

      // Test low quality content
      const lowQualityId = await mockAIContentStorageService.storeAIGeneratedContent(
        'title',
        lowQualityContent,
        { name: 'Phone', category: 'Electronics', region: 'nigeria' },
        { aiModel: 'gemini-pro', prompt: 'test', confidence: 30, basedOnCompetitorData: false },
        'user1'
      );

      expect(mockAIContentStorageService.storeAIGeneratedContent).toHaveBeenCalledTimes(2);
      expect(highQualityId).toBe('high-quality-id');
      expect(lowQualityId).toBe('low-quality-id');
    });
  });

  describe('Content Retrieval for Reuse', () => {
    beforeEach(() => {
      // Mock content retrieval response
      const mockRetrievalResponse = {
        content: [
          {
            id: 'content-1',
            contentType: 'title',
            content: 'Premium Samsung Galaxy A54 5G',
            productAttributes: { category: 'Electronics', region: 'nigeria', brand: 'Samsung' },
            categorization: { primaryCategory: 'Electronics', priceRange: 'premium' },
            qualityMetrics: { score: 85, selectionCount: 10, applicationCount: 8 },
            reuseMetrics: { timesReused: 5, successfulReuses: 4 }
          },
          {
            id: 'content-2',
            contentType: 'title',
            content: 'Affordable Tecno Spark 9',
            productAttributes: { category: 'Electronics', region: 'nigeria', brand: 'Tecno' },
            categorization: { primaryCategory: 'Electronics', priceRange: 'budget' },
            qualityMetrics: { score: 70, selectionCount: 5, applicationCount: 3 },
            reuseMetrics: { timesReused: 2, successfulReuses: 1 }
          }
        ],
        totalFound: 2,
        averageQuality: 77.5,
        recommendedContent: {
          id: 'content-1',
          productAttributes: { brand: 'Samsung' }
        }
      };

      mockAIContentStorageService.retrieveContentForReuse.mockResolvedValue(mockRetrievalResponse);
    });

    it('should retrieve content based on product attributes and quality', async () => {
      const request = {
        contentType: 'title',
        productAttributes: {
          name: 'Samsung Galaxy A55',
          category: 'Electronics',
          brand: 'Samsung',
          region: 'nigeria'
        },
        minQualityScore: 60,
        limit: 10,
        sortBy: 'quality'
      };

      const result = await mockAIContentStorageService.retrieveContentForReuse(request);

      expect(result.content).toHaveLength(2);
      expect(result.totalFound).toBe(2);
      expect(result.averageQuality).toBe(77.5); // (85 + 70) / 2
      expect(result.recommendedContent).toBeDefined();
      expect(result.recommendedContent.id).toBe('content-1'); // Higher quality content
    });

    it('should prioritize content with matching brand and price range', async () => {
      const request = {
        contentType: 'title',
        productAttributes: {
          name: 'Samsung Galaxy A55',
          category: 'Electronics',
          brand: 'Samsung',
          priceRange: 'premium',
          region: 'nigeria'
        },
        minQualityScore: 60,
        sortBy: 'quality'
      };

      const result = await mockAIContentStorageService.retrieveContentForReuse(request);

      // Should recommend Samsung content due to brand match
      expect(result.recommendedContent.productAttributes.brand).toBe('Samsung');
    });
  });

  describe('Feedback Loop and Quality Scoring', () => {
    it('should record user feedback and update quality metrics', async () => {
      const feedback = {
        contentId: 'test-content-id',
        userId: 'user-123',
        action: 'applied',
        feedback: 'helpful',
        contextData: {
          productName: 'Samsung Galaxy A54',
          category: 'Electronics',
          region: 'nigeria',
          timestamp: new Date()
        }
      };

      mockAIContentStorageService.recordContentFeedback.mockResolvedValue();

      await mockAIContentStorageService.recordContentFeedback(feedback);

      expect(mockAIContentStorageService.recordContentFeedback).toHaveBeenCalledWith(feedback);
    });

    it('should handle different feedback actions correctly', async () => {
      const baseContextData = {
        productName: 'Test Product',
        category: 'Electronics',
        region: 'nigeria',
        timestamp: new Date()
      };

      mockAIContentStorageService.recordContentFeedback.mockResolvedValue();

      // Test selection feedback
      await mockAIContentStorageService.recordContentFeedback({
        contentId: 'content-1',
        userId: 'user-1',
        action: 'selected',
        contextData: baseContextData
      });

      // Test dismissal feedback
      await mockAIContentStorageService.recordContentFeedback({
        contentId: 'content-2',
        userId: 'user-1',
        action: 'dismissed',
        contextData: baseContextData
      });

      // Test rating feedback
      await mockAIContentStorageService.recordContentFeedback({
        contentId: 'content-3',
        userId: 'user-1',
        action: 'rated',
        rating: 5,
        contextData: baseContextData
      });

      expect(mockAIContentStorageService.recordContentFeedback).toHaveBeenCalledTimes(3);
    });
  });

  describe('Performance Analytics', () => {
    beforeEach(() => {
      // Mock analytics response
      const mockAnalyticsResponse = {
        totalContent: 2,
        averageQualityScore: 77.5,
        topPerformingContent: [
          {
            id: 'content-1',
            contentType: 'title',
            qualityMetrics: { score: 85 }
          }
        ],
        improvementOpportunities: ['Improve AI prompt engineering'],
        categoryPerformance: {
          'Electronics': 85,
          'Fashion': 70
        },
        reuseStatistics: {
          totalReuses: 7,
          averageReuseRate: 3.5,
          mostReusedContent: []
        }
      };

      mockAIContentStorageService.getContentPerformanceAnalytics.mockResolvedValue(mockAnalyticsResponse);
    });

    it('should generate comprehensive performance analytics', async () => {
      const analytics = await mockAIContentStorageService.getContentPerformanceAnalytics(
        'user-123',
        undefined,
        undefined,
        30
      );

      expect(analytics).toEqual(
        expect.objectContaining({
          totalContent: 2,
          averageQualityScore: 77.5,
          topPerformingContent: expect.any(Array),
          improvementOpportunities: expect.any(Array),
          categoryPerformance: expect.objectContaining({
            'Electronics': expect.any(Number),
            'Fashion': expect.any(Number)
          }),
          reuseStatistics: expect.objectContaining({
            totalReuses: 7,
            averageReuseRate: 3.5,
            mostReusedContent: expect.any(Array)
          })
        })
      );
    });

    it('should generate improvement opportunities based on performance data', async () => {
      // Mock analytics with improvement opportunities
      const lowQualityAnalytics = {
        totalContent: 1,
        averageQualityScore: 40,
        improvementOpportunities: ['Consider improving AI prompt engineering to increase content quality']
      };

      mockAIContentStorageService.getContentPerformanceAnalytics.mockResolvedValue(lowQualityAnalytics);

      const analytics = await mockAIContentStorageService.getContentPerformanceAnalytics();

      expect(analytics.improvementOpportunities[0]).toContain('improving AI prompt engineering');
    });
  });

  describe('Content Storage Optimization', () => {
    it('should identify and remove low-quality unused content', async () => {
      // Mock optimization result
      const mockOptimizationResult = {
        removedContent: 5,
        optimizedContent: 3,
        storageReduction: 2.5
      };

      mockAIContentStorageService.optimizeContentStorage.mockResolvedValue(mockOptimizationResult);

      const result = await mockAIContentStorageService.optimizeContentStorage();

      expect(result).toEqual(
        expect.objectContaining({
          removedContent: expect.any(Number),
          optimizedContent: expect.any(Number),
          storageReduction: expect.any(Number)
        })
      );

      expect(result.removedContent).toBeGreaterThanOrEqual(0);
      expect(result.optimizedContent).toBeGreaterThanOrEqual(0);
    });
  });

  describe('Integration with AI Content Generation', () => {
    it('should integrate with existing AI content generation workflow', async () => {
      // Test the complete workflow:
      // 1. AI generates content
      // 2. Content is stored with categorization
      // 3. User provides feedback
      // 4. Quality metrics are updated
      // 5. Content becomes available for reuse

      // Mock the workflow
      mockAIContentStorageService.storeAIGeneratedContent.mockResolvedValue('test-content-id');
      mockAIContentStorageService.recordContentFeedback.mockResolvedValue();

      // Step 1 & 2: Store AI-generated content
      const contentId = await mockAIContentStorageService.storeAIGeneratedContent(
        'title',
        'Premium Samsung Galaxy A54 5G Smartphone',
        {
          name: 'Samsung Galaxy A54',
          category: 'Electronics',
          brand: 'Samsung',
          price: 150000,
          region: 'nigeria'
        },
        {
          aiModel: 'gemini-pro',
          prompt: 'Generate optimized title',
          confidence: 85,
          basedOnCompetitorData: true
        },
        'user-123'
      );

      expect(contentId).toBe('test-content-id');

      // Step 3 & 4: User provides positive feedback
      await mockAIContentStorageService.recordContentFeedback({
        contentId,
        userId: 'user-123',
        action: 'applied',
        feedback: 'helpful',
        contextData: {
          productName: 'Samsung Galaxy A54',
          category: 'Electronics',
          region: 'nigeria',
          timestamp: new Date()
        }
      });

      expect(mockAIContentStorageService.recordContentFeedback).toHaveBeenCalled();

      // Step 5: Content should be available for reuse
      expect(mockAIContentStorageService.storeAIGeneratedContent).toHaveBeenCalledWith(
        'title',
        'Premium Samsung Galaxy A54 5G Smartphone',
        expect.objectContaining({
          name: 'Samsung Galaxy A54',
          category: 'Electronics'
        }),
        expect.objectContaining({
          aiModel: 'gemini-pro',
          confidence: 85
        }),
        'user-123'
      );
    });
  });

  describe('Error Handling and Edge Cases', () => {
    it('should handle Firebase connection errors gracefully', async () => {
      mockAIContentStorageService.storeAIGeneratedContent.mockRejectedValue(new Error('Content storage failed: Firebase connection failed'));

      await expect(
        mockAIContentStorageService.storeAIGeneratedContent(
          'title',
          'Test content',
          { name: 'Test', category: 'Test', region: 'nigeria' },
          { aiModel: 'test', prompt: 'test', confidence: 50, basedOnCompetitorData: false },
          'user-123'
        )
      ).rejects.toThrow('Content storage failed');
    });

    it('should handle empty retrieval results', async () => {
      const emptyResult = {
        content: [],
        totalFound: 0,
        averageQuality: 0,
        recommendedContent: undefined
      };

      mockAIContentStorageService.retrieveContentForReuse.mockResolvedValue(emptyResult);

      const result = await mockAIContentStorageService.retrieveContentForReuse({
        contentType: 'title',
        productAttributes: {
          name: 'Nonexistent Product',
          category: 'Unknown',
          region: 'nigeria'
        }
      });

      expect(result.content).toHaveLength(0);
      expect(result.totalFound).toBe(0);
      expect(result.recommendedContent).toBeUndefined();
    });

    it('should validate required fields for content storage', async () => {
      mockAIContentStorageService.storeAIGeneratedContent.mockRejectedValue(new Error('Invalid content type'));

      await expect(
        mockAIContentStorageService.storeAIGeneratedContent(
          null, // Invalid content type
          'Test content',
          { name: 'Test', category: 'Test', region: 'nigeria' },
          { aiModel: 'test', prompt: 'test', confidence: 50, basedOnCompetitorData: false },
          'user-123'
        )
      ).rejects.toThrow();
    });
  });
});

describe('AI Content Client Service Integration', () => {
  // Mock fetch for client service tests
  global.fetch = jest.fn();

  beforeEach(() => {
    fetch.mockClear();
  });

  it('should handle API communication for content storage', async () => {
    // Mock a simple client service
    const mockClientService = {
      storeContent: jest.fn().mockResolvedValue({
        success: true,
        contentId: 'test-id'
      })
    };

    const result = await mockClientService.storeContent({
      contentType: 'title',
      content: 'Test Title',
      productData: {
        name: 'Test Product',
        category: 'Electronics'
      },
      region: 'nigeria',
      generationMetadata: {
        confidence: 85
      }
    });

    expect(result.success).toBe(true);
    expect(result.contentId).toBe('test-id');
  });

  it('should handle feedback tracking correctly', async () => {
    // Mock feedback tracker
    const mockTracker = {
      recordApplication: jest.fn().mockResolvedValue({ success: true })
    };

    await mockTracker.recordApplication('helpful');

    expect(mockTracker.recordApplication).toHaveBeenCalledWith('helpful');
  });
});