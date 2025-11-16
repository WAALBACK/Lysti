/**
 * Performance Analysis Service Tests
 * Tests for AI-powered optimization scoring and gap analysis
 */

const { performanceAnalysisService } = require('./performance-analysis-service');

describe('Performance Analysis Service', () => {
  const mockSellerProduct = {
    id: 'seller-1',
    title: 'Wireless Bluetooth Headphones',
    description: 'High quality wireless headphones with noise cancellation and long battery life',
    price: 50,
    originalPrice: 70,
    discount: 28.57,
    category: 'Electronics',
    availability: 'in_stock',
    rating: 4.2,
    reviewCount: 150,
    url: 'https://jumia.com/seller-product',
    extractedAt: Date.now(),
    country: 'Nigeria'
  };

  const mockCompetitors = [
    {
      id: 'comp-1',
      productTitle: 'Premium Wireless Bluetooth Headphones with Active Noise Cancellation',
      price: 45,
      originalPrice: 60,
      discount: 25,
      rating: 4.5,
      reviewCount: 320,
      seller: 'Competitor A',
      url: 'https://jumia.com/comp-1',
      images: [],
      extractedAt: Date.now()
    },
    {
      id: 'comp-2',
      productTitle: 'Gaming Wireless Headphones with Microphone',
      price: 55,
      originalPrice: 75,
      discount: 26.67,
      rating: 4.3,
      reviewCount: 200,
      seller: 'Competitor B',
      url: 'https://jumia.com/comp-2',
      images: [],
      extractedAt: Date.now()
    }
  ];

  describe('generatePerformanceSnapshot', () => {
    test('should generate complete performance snapshot', () => {
      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        mockSellerProduct,
        mockCompetitors
      );

      expect(snapshot).toHaveProperty('overallScore');
      expect(snapshot).toHaveProperty('categoryScores');
      expect(snapshot).toHaveProperty('gaps');
      expect(snapshot).toHaveProperty('strengths');
      expect(snapshot).toHaveProperty('prioritizedActions');
      expect(snapshot).toHaveProperty('competitorBenchmark');

      expect(typeof snapshot.overallScore).toBe('number');
      expect(snapshot.overallScore).toBeGreaterThanOrEqual(0);
      expect(snapshot.overallScore).toBeLessThanOrEqual(100);
    });

    test('should calculate category scores correctly', () => {
      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        mockSellerProduct,
        mockCompetitors
      );

      const { categoryScores } = snapshot;
      
      expect(categoryScores).toHaveProperty('title');
      expect(categoryScores).toHaveProperty('description');
      expect(categoryScores).toHaveProperty('pricing');
      expect(categoryScores).toHaveProperty('keywords');
      expect(categoryScores).toHaveProperty('rating');
      expect(categoryScores).toHaveProperty('availability');

      // All scores should be between 0 and 100
      Object.values(categoryScores).forEach(score => {
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
      });
    });

    test('should identify performance gaps', () => {
      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        mockSellerProduct,
        mockCompetitors
      );

      expect(Array.isArray(snapshot.gaps)).toBe(true);
      
      snapshot.gaps.forEach(gap => {
        expect(gap).toHaveProperty('category');
        expect(gap).toHaveProperty('severity');
        expect(gap).toHaveProperty('title');
        expect(gap).toHaveProperty('description');
        expect(gap).toHaveProperty('currentValue');
        expect(gap).toHaveProperty('competitorBenchmark');
        expect(gap).toHaveProperty('impact');
        expect(gap).toHaveProperty('recommendation');

        expect(['critical', 'high', 'medium', 'low']).toContain(gap.severity);
        expect(['title', 'description', 'pricing', 'keywords', 'rating', 'availability']).toContain(gap.category);
        expect(gap.impact).toBeGreaterThanOrEqual(0);
        expect(gap.impact).toBeLessThanOrEqual(100);
      });
    });

    test('should identify strengths', () => {
      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        mockSellerProduct,
        mockCompetitors
      );

      expect(Array.isArray(snapshot.strengths)).toBe(true);
      snapshot.strengths.forEach(strength => {
        expect(typeof strength).toBe('string');
        expect(strength.length).toBeGreaterThan(0);
      });
    });

    test('should prioritize actions correctly', () => {
      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        mockSellerProduct,
        mockCompetitors
      );

      expect(Array.isArray(snapshot.prioritizedActions)).toBe(true);
      
      snapshot.prioritizedActions.forEach(action => {
        expect(action).toHaveProperty('action');
        expect(action).toHaveProperty('impact');
        expect(action).toHaveProperty('effort');
        expect(action).toHaveProperty('category');

        expect(['low', 'medium', 'high']).toContain(action.effort);
        expect(action.impact).toBeGreaterThanOrEqual(0);
        expect(action.impact).toBeLessThanOrEqual(100);
      });

      // Actions should be sorted by priority (impact/effort ratio)
      if (snapshot.prioritizedActions.length > 1) {
        const effortWeight = { low: 1, medium: 2, high: 3 };
        for (let i = 0; i < snapshot.prioritizedActions.length - 1; i++) {
          const currentRatio = snapshot.prioritizedActions[i].impact / effortWeight[snapshot.prioritizedActions[i].effort];
          const nextRatio = snapshot.prioritizedActions[i + 1].impact / effortWeight[snapshot.prioritizedActions[i + 1].effort];
          expect(currentRatio).toBeGreaterThanOrEqual(nextRatio);
        }
      }
    });

    test('should calculate competitor benchmark', () => {
      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        mockSellerProduct,
        mockCompetitors
      );

      const { competitorBenchmark } = snapshot;
      
      expect(competitorBenchmark).toHaveProperty('averageScore');
      expect(competitorBenchmark).toHaveProperty('topPerformer');
      expect(competitorBenchmark).toHaveProperty('topPerformerScore');

      expect(competitorBenchmark.averageScore).toBeGreaterThanOrEqual(0);
      expect(competitorBenchmark.averageScore).toBeLessThanOrEqual(100);
      expect(competitorBenchmark.topPerformerScore).toBeGreaterThanOrEqual(0);
      expect(competitorBenchmark.topPerformerScore).toBeLessThanOrEqual(100);
      expect(typeof competitorBenchmark.topPerformer).toBe('string');
    });
  });

  describe('Title Scoring', () => {
    test('should score optimal title length highly', () => {
      const productWithOptimalTitle = {
        ...mockSellerProduct,
        title: 'Premium Wireless Bluetooth Headphones with Active Noise Cancellation Technology' // ~80 chars
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        productWithOptimalTitle,
        mockCompetitors
      );

      expect(snapshot.categoryScores.title).toBeGreaterThan(60);
    });

    test('should penalize very short titles', () => {
      const productWithShortTitle = {
        ...mockSellerProduct,
        title: 'Headphones' // Very short
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        productWithShortTitle,
        mockCompetitors
      );

      expect(snapshot.categoryScores.title).toBeLessThan(50);
    });

    test('should reward keyword matching with competitors', () => {
      const productWithMatchingKeywords = {
        ...mockSellerProduct,
        title: 'Premium Wireless Bluetooth Gaming Headphones with Microphone' // Matches competitor keywords
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        productWithMatchingKeywords,
        mockCompetitors
      );

      expect(snapshot.categoryScores.title).toBeGreaterThan(mockSellerProduct.title.length < 50 ? 40 : 50);
    });
  });

  describe('Pricing Scoring', () => {
    test('should reward competitive pricing', () => {
      const competitivePriceProduct = {
        ...mockSellerProduct,
        price: 40 // Lower than competitors
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        competitivePriceProduct,
        mockCompetitors
      );

      expect(snapshot.categoryScores.pricing).toBeGreaterThan(70);
    });

    test('should penalize high pricing without justification', () => {
      const expensiveProduct = {
        ...mockSellerProduct,
        price: 80 // Much higher than competitors
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        expensiveProduct,
        mockCompetitors
      );

      expect(snapshot.categoryScores.pricing).toBeLessThan(70);
    });

    test('should reward good discount strategy', () => {
      const discountedProduct = {
        ...mockSellerProduct,
        price: 45,
        originalPrice: 65,
        discount: 30.77 // Higher discount than competitors
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        discountedProduct,
        mockCompetitors
      );

      expect(snapshot.categoryScores.pricing).toBeGreaterThan(60);
    });
  });

  describe('Rating Scoring', () => {
    test('should reward high ratings', () => {
      const highRatedProduct = {
        ...mockSellerProduct,
        rating: 4.8,
        reviewCount: 500
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        highRatedProduct,
        mockCompetitors
      );

      expect(snapshot.categoryScores.rating).toBeGreaterThan(80);
    });

    test('should penalize low ratings', () => {
      const lowRatedProduct = {
        ...mockSellerProduct,
        rating: 3.0,
        reviewCount: 20
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        lowRatedProduct,
        mockCompetitors
      );

      expect(snapshot.categoryScores.rating).toBeLessThan(50);
    });

    test('should handle missing ratings appropriately', () => {
      const noRatingProduct = {
        ...mockSellerProduct,
        rating: undefined,
        reviewCount: undefined
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        noRatingProduct,
        mockCompetitors
      );

      expect(snapshot.categoryScores.rating).toBe(30); // Base score for no rating
    });
  });

  describe('Availability Scoring', () => {
    test('should give perfect score for in_stock', () => {
      const inStockProduct = {
        ...mockSellerProduct,
        availability: 'in_stock'
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        inStockProduct,
        mockCompetitors
      );

      expect(snapshot.categoryScores.availability).toBe(100);
    });

    test('should penalize out_of_stock', () => {
      const outOfStockProduct = {
        ...mockSellerProduct,
        availability: 'out_of_stock'
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        outOfStockProduct,
        mockCompetitors
      );

      expect(snapshot.categoryScores.availability).toBe(0);
    });

    test('should give moderate score for limited availability', () => {
      const limitedProduct = {
        ...mockSellerProduct,
        availability: 'limited'
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        limitedProduct,
        mockCompetitors
      );

      expect(snapshot.categoryScores.availability).toBe(70);
    });
  });

  describe('Gap Identification', () => {
    test('should identify critical gaps for poor performance', () => {
      const poorProduct = {
        ...mockSellerProduct,
        title: 'Bad Title',
        price: 100, // Much higher than competitors
        rating: 2.0,
        availability: 'out_of_stock'
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        poorProduct,
        mockCompetitors
      );

      const criticalGaps = snapshot.gaps.filter(gap => gap.severity === 'critical');
      expect(criticalGaps.length).toBeGreaterThan(0);
    });

    test('should sort gaps by impact', () => {
      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        mockSellerProduct,
        mockCompetitors
      );

      if (snapshot.gaps.length > 1) {
        for (let i = 0; i < snapshot.gaps.length - 1; i++) {
          expect(snapshot.gaps[i].impact).toBeGreaterThanOrEqual(snapshot.gaps[i + 1].impact);
        }
      }
    });
  });

  describe('Edge Cases', () => {
    test('should handle empty competitors array', () => {
      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        mockSellerProduct,
        []
      );

      expect(snapshot.overallScore).toBeGreaterThanOrEqual(0);
      expect(snapshot.overallScore).toBeLessThanOrEqual(100);
      expect(snapshot.competitorBenchmark.averageScore).toBe(50);
      expect(snapshot.competitorBenchmark.topPerformer).toBe('N/A');
    });

    test('should handle product with minimal data', () => {
      const minimalProduct = {
        id: 'minimal',
        title: 'Product',
        price: 10,
        category: 'Test',
        url: 'http://test.com',
        extractedAt: Date.now(),
        country: 'Nigeria'
      };

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        minimalProduct,
        mockCompetitors
      );

      expect(snapshot.overallScore).toBeGreaterThanOrEqual(0);
      expect(snapshot.overallScore).toBeLessThanOrEqual(100);
    });

    test('should handle competitors with missing data', () => {
      const incompleteCompetitors = [
        {
          id: 'incomplete-1',
          productTitle: 'Some Product',
          price: 30,
          seller: 'Test',
          url: 'http://test.com',
          images: [],
          extractedAt: Date.now()
          // Missing rating, reviewCount, etc.
        }
      ];

      const snapshot = performanceAnalysisService.generatePerformanceSnapshot(
        mockSellerProduct,
        incompleteCompetitors
      );

      expect(snapshot.overallScore).toBeGreaterThanOrEqual(0);
      expect(snapshot.overallScore).toBeLessThanOrEqual(100);
    });
  });
});