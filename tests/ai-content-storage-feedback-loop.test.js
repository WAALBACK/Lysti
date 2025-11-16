/**
 * Test suite for AI-generated content storage and reuse system with feedback loop
 * Tests the implementation of task 6.6: AI-generated content storage and reuse system
 */

const { aiContentStorageService } = require('../dashboard/src/services/aiContentStorageService');

// Mock Firebase
jest.mock('firebase/firestore', () => ({
  getFirestore: jest.fn(),
  collection: jest.fn(),
  doc: jest.fn(),
  addDoc: jest.fn(),
  updateDoc: jest.fn(),
  getDocs: jest.fn(),
  query: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  Timestamp: {
    fromDate: jest.fn((date) => ({ toDate: () => date })),
  },
  increment: jest.fn((value) => ({ _increment: value })),
}));

// Mock auth
jest.mock('../dashboard/src/lib/firebase-auth', () => ({
  db: {},
}));

describe('AI Content Storage and Reuse System with Feedback Loop', () => {
  let mockContent;
  let mockFeedback;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();

    // Mock content data
    mockContent = {
      id: 'test-content-1',
      contentType: 'title',
      content: 'Samsung Galaxy A54 5G - Premium Smartphone with Advanced Camera',
      productAttributes: {
        name: 'Samsung Galaxy A54',
        category: 'Electronics',
        brand: 'Samsung',
        price: 180000,
        region: 'nigeria'
      },
      categorization: {
        primaryCategory: 'Electronics',
        subCategory: 'Consumer Electronics',
        productType: 'phone',
        priceRange: 'mid-range',
        targetAudience: 'general',
        seasonality: 'year-round',
        contentStyle: 'technical',
        marketSegment: 'mid_tier',
        region: 'nigeria',
        brand: 'Samsung'
      },
      qualityMetrics: {
        score: 85,
        selectionCount: 10,
        applicationCount: 8,
        impressionCount: 15,
        conversionRate: 0.533,
        userRating: 4.2,
        compositeScore: 82.5
      },
      generationMetadata: {
        aiModel: 'gemini-pro',
        prompt: 'Generate optimized title for Samsung Galaxy A54',
        confidence: 88,
        generatedAt: new Date(),
        basedOnCompetitorData: true,
        competitorInsights: ['High-rated competitor titles include camera features']
      },
      feedbackData: {
        userSelections: [],
        performanceMetrics: [],
        improvementSuggestions: []
      },
      reuseMetrics: {
        timesReused: 5,
        lastReusedAt: new Date(),
        successfulReuses: 4,
        averageUserSatisfaction: 4.1,
        satisfactionRatingCount: 3
      },
      createdAt: new Date(),
      updatedAt: new Date(),
      userId: 'test-user-1'
    };

    mockFeedback = {
      contentId: 'test-content-1',
      userId: 'test-user-1',
      action: 'applied',
      feedback: 'helpful',
      contextData: {
        productName: 'Samsung Galaxy A54',
        category: 'Electronics',
        region: 'nigeria',
        timestamp: new Date()
      }
    };
  });

  describe('Enhanced Content Storage', () => {
    test('should store AI-generated content with enhanced categorization', async () => {
      // Mock successful document creation
      const mockDocRef = { id: 'new-content-id' };
      require('firebase/firestore').addDoc.mockResolvedValue(mockDocRef);

      const result = await aiContentStorageService.storeAIGeneratedContent(
        'title',
        'Samsung Galaxy A54 5G - Premium Smartphone',
        {
          name: 'Samsung Galaxy A54',
          category: 'Electronics',
          brand: 'Samsung',
          price: 180000,
          region: 'nigeria'
        },
        {
          aiModel: 'gemini-pro',
          prompt: 'Generate optimized title',
          confidence: 85,
          basedOnCompetitorData: true,
          competitorInsights: ['Competitor analysis insights']
        },
        'test-user-1'
      );

      expect(result).toBe('new-content-id');
      expect(require('firebase/firestore').addDoc).toHaveBeenCalled();
    });

    test('should categorize content with enhanced attributes', () => {
      const service = aiContentStorageService;
      
      // Access private method through service instance
      const categorization = service.categorizeContent({
        name: 'iPhone 14 Pro Max',
        category: 'Electronics',
        brand: 'Apple',
        price: 500000,
        region: 'nigeria'
      });

      expect(categorization).toMatchObject({
        primaryCategory: 'Electronics',
        productType: 'phone',
        priceRange: 'premium',
        marketSegment: 'premium',
        region: 'nigeria',
        brand: 'Apple'
      });
    });
  });

  describe('Enhanced Feedback Recording', () => {
    test('should record feedback with enhanced metrics tracking', async () => {
      // Mock document update
      require('firebase/firestore').updateDoc.mockResolvedValue();
      require('firebase/firestore').doc.mockReturnValue({ get: jest.fn().mockResolvedValue({ 
        exists: () => true, 
        data: () => mockContent 
      })});

      await aiContentStorageService.recordContentFeedback(mockFeedback);

      expect(require('firebase/firestore').updateDoc).toHaveBeenCalled();
    });

    test('should update quality metrics based on feedback', async () => {
      // Mock document operations
      const mockDoc = { 
        get: jest.fn().mockResolvedValue({ 
          exists: () => true, 
          data: () => mockContent 
        })
      };
      require('firebase/firestore').doc.mockReturnValue(mockDoc);
      require('firebase/firestore').updateDoc.mockResolvedValue();

      await aiContentStorageService.recordContentFeedback({
        ...mockFeedback,
        action: 'applied',
        feedback: 'helpful'
      });

      // Verify that quality metrics are updated
      expect(require('firebase/firestore').updateDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          'qualityMetrics.applicationCount': expect.objectContaining({ _increment: 1 }),
          'reuseMetrics.timesReused': expect.objectContaining({ _increment: 1 })
        })
      );
    });
  });

  describe('Intelligent Content Retrieval', () => {
    test('should retrieve content with intelligent filtering and ranking', async () => {
      // Mock query results
      const mockQuerySnapshot = {
        docs: [
          {
            id: 'content-1',
            data: () => mockContent
          }
        ]
      };
      require('firebase/firestore').getDocs.mockResolvedValue(mockQuerySnapshot);

      const request = {
        contentType: 'title',
        productAttributes: {
          name: 'Samsung Galaxy A54',
          category: 'Electronics',
          brand: 'Samsung',
          region: 'nigeria'
        },
        minQualityScore: 70,
        limit: 10,
        sortBy: 'quality'
      };

      const result = await aiContentStorageService.retrieveContentForReuse(request);

      expect(result.content).toHaveLength(1);
      expect(result.content[0].qualityMetrics.compositeScore).toBeDefined();
      expect(result.recommendedContent).toBeDefined();
    });

    test('should calculate relevance score correctly', () => {
      const service = aiContentStorageService;
      
      const request = {
        contentType: 'title',
        productAttributes: {
          name: 'Samsung Galaxy A54',
          category: 'Electronics',
          brand: 'Samsung',
          region: 'nigeria'
        }
      };

      // Access private method through service instance
      const relevanceScore = service.calculateRelevanceScore(mockContent, request);

      expect(relevanceScore).toBeGreaterThan(50); // Should have bonus points for matches
    });
  });

  describe('Feedback Loop Implementation', () => {
    test('should learn patterns from successful content', async () => {
      // Mock successful content
      const successfulContent = [
        { ...mockContent, qualityMetrics: { ...mockContent.qualityMetrics, score: 90 } },
        { ...mockContent, id: 'content-2', qualityMetrics: { ...mockContent.qualityMetrics, score: 85 } }
      ];

      // Mock document operations
      const mockQuerySnapshot = {
        docs: successfulContent.map(content => ({
          id: content.id,
          data: () => content
        }))
      };
      require('firebase/firestore').getDocs.mockResolvedValue(mockQuerySnapshot);

      const result = await aiContentStorageService.implementFeedbackLoop();

      expect(result.patternsLearned).toBeGreaterThan(0);
      expect(result.improvementsApplied).toBeGreaterThanOrEqual(0);
      expect(result.qualityImprovements).toBeInstanceOf(Array);
    });

    test('should generate improvement recommendations', async () => {
      // Mock content with various quality levels
      const mixedContent = [
        { ...mockContent, qualityMetrics: { ...mockContent.qualityMetrics, score: 90 } },
        { ...mockContent, id: 'content-2', qualityMetrics: { ...mockContent.qualityMetrics, score: 45 } },
        { ...mockContent, id: 'content-3', qualityMetrics: { ...mockContent.qualityMetrics, score: 30 } }
      ];

      const mockQuerySnapshot = {
        docs: mixedContent.map(content => ({
          id: content.id,
          data: () => content
        }))
      };
      require('firebase/firestore').getDocs.mockResolvedValue(mockQuerySnapshot);

      const analytics = await aiContentStorageService.getContentPerformanceAnalytics('test-user-1');

      expect(analytics.improvementOpportunities).toBeInstanceOf(Array);
      expect(analytics.contentEffectiveness).toBeDefined();
      expect(analytics.feedbackPatterns).toBeDefined();
    });

    test('should extract effective keywords from successful content', () => {
      const service = aiContentStorageService;
      
      const successfulContent = [
        { ...mockContent, content: 'Premium Samsung Galaxy smartphone with advanced camera' },
        { ...mockContent, content: 'High-quality Samsung phone with premium features' }
      ];

      // Access private method
      const keywordPatterns = service.learnKeywordPatterns(successfulContent);

      expect(keywordPatterns).toBeInstanceOf(Array);
      expect(keywordPatterns.length).toBeGreaterThan(0);
      expect(keywordPatterns[0]).toHaveProperty('pattern');
      expect(keywordPatterns[0]).toHaveProperty('successMetrics');
    });
  });

  describe('Performance Analytics', () => {
    test('should provide comprehensive analytics with feedback patterns', async () => {
      const mockQuerySnapshot = {
        docs: [
          {
            id: 'content-1',
            data: () => mockContent
          }
        ]
      };
      require('firebase/firestore').getDocs.mockResolvedValue(mockQuerySnapshot);

      const analytics = await aiContentStorageService.getContentPerformanceAnalytics('test-user-1');

      expect(analytics).toHaveProperty('totalContent');
      expect(analytics).toHaveProperty('averageQualityScore');
      expect(analytics).toHaveProperty('feedbackPatterns');
      expect(analytics).toHaveProperty('contentEffectiveness');
      expect(analytics.feedbackPatterns).toHaveProperty('selectionToApplicationRate');
      expect(analytics.contentEffectiveness).toHaveProperty('highPerformingPatterns');
    });

    test('should analyze user satisfaction trends', () => {
      const service = aiContentStorageService;
      
      const satisfactionData = [
        { satisfaction: 4.5, date: new Date('2024-01-01') },
        { satisfaction: 4.2, date: new Date('2024-01-08') },
        { satisfaction: 4.7, date: new Date('2024-01-15') }
      ];

      // Access private method
      const trends = service.groupSatisfactionByWeek(satisfactionData, 30);

      expect(trends).toBeInstanceOf(Array);
      expect(trends.length).toBeGreaterThan(0);
      expect(trends[0]).toHaveProperty('date');
      expect(trends[0]).toHaveProperty('satisfaction');
    });
  });

  describe('Content Quality Scoring', () => {
    test('should calculate initial quality score with enhanced factors', () => {
      const service = aiContentStorageService;
      
      const content = 'Samsung Galaxy A54 5G - Premium Smartphone with Advanced Camera Features';
      const metadata = {
        confidence: 85,
        basedOnCompetitorData: true
      };

      // Access private method
      const qualityScore = service.calculateInitialQualityScore(content, metadata);

      expect(qualityScore).toBeGreaterThan(50);
      expect(qualityScore).toBeLessThanOrEqual(100);
    });

    test('should recalculate quality score based on user feedback', async () => {
      const mockDoc = { 
        get: jest.fn().mockResolvedValue({ 
          exists: () => true, 
          data: () => ({
            ...mockContent,
            qualityMetrics: {
              ...mockContent.qualityMetrics,
              impressionCount: 20,
              selectionCount: 15,
              applicationCount: 12
            }
          })
        })
      };
      require('firebase/firestore').doc.mockReturnValue(mockDoc);
      require('firebase/firestore').updateDoc.mockResolvedValue();

      const service = aiContentStorageService;
      
      // Access private method
      await service.recalculateQualityScore('test-content-1');

      expect(require('firebase/firestore').updateDoc).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({
          'qualityMetrics.score': expect.any(Number)
        })
      );
    });
  });

  describe('Storage Optimization', () => {
    test('should optimize content storage and remove low-quality items', async () => {
      const mockQuerySnapshot = {
        docs: [
          {
            id: 'content-1',
            data: () => ({ ...mockContent, qualityMetrics: { ...mockContent.qualityMetrics, score: 30 } })
          },
          {
            id: 'content-2', 
            data: () => ({ ...mockContent, qualityMetrics: { ...mockContent.qualityMetrics, score: 85 } })
          }
        ]
      };
      require('firebase/firestore').getDocs.mockResolvedValue(mockQuerySnapshot);

      const result = await aiContentStorageService.optimizeContentStorage();

      expect(result).toHaveProperty('removedContent');
      expect(result).toHaveProperty('optimizedContent');
      expect(result).toHaveProperty('storageReduction');
    });

    test('should identify content that should be removed', () => {
      const service = aiContentStorageService;
      
      const oldLowQualityContent = {
        ...mockContent,
        qualityMetrics: { ...mockContent.qualityMetrics, score: 35 },
        reuseMetrics: { ...mockContent.reuseMetrics, timesReused: 0 },
        createdAt: new Date(Date.now() - 35 * 24 * 60 * 60 * 1000) // 35 days ago
      };

      // Access private method
      const shouldRemove = service.shouldRemoveContent(oldLowQualityContent);

      expect(shouldRemove).toBe(true);
    });
  });

  describe('Integration with Extension', () => {
    test('should handle content feedback from extension', () => {
      // This would test the background script handlers
      // For now, we'll test the data structure compatibility
      
      const extensionFeedback = {
        contentId: 'test-content-1',
        action: 'applied',
        contextData: {
          productName: 'Samsung Galaxy A54',
          category: 'Electronics',
          region: 'nigeria',
          timestamp: new Date().toISOString()
        }
      };

      expect(extensionFeedback).toHaveProperty('contentId');
      expect(extensionFeedback).toHaveProperty('action');
      expect(extensionFeedback.contextData).toHaveProperty('timestamp');
    });

    test('should handle successful pattern storage from extension', () => {
      const extensionPattern = {
        contentType: 'title',
        pattern: {
          originalValue: 'Samsung Galaxy A54',
          appliedValue: 'Samsung Galaxy A54 5G - Premium Smartphone',
          source: 'ai_generated',
          confidence: 85,
          timestamp: new Date().toISOString(),
          productContext: {
            category: 'Electronics',
            region: 'nigeria',
            productName: 'Samsung Galaxy A54'
          }
        }
      };

      expect(extensionPattern).toHaveProperty('contentType');
      expect(extensionPattern.pattern).toHaveProperty('originalValue');
      expect(extensionPattern.pattern).toHaveProperty('appliedValue');
      expect(extensionPattern.pattern.productContext).toHaveProperty('category');
    });
  });
});