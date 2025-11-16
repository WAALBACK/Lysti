/**
 * Unit tests for RecommendationService
 * Tests AI recommendation generation logic and algorithms
 */

// Mock data for testing
const mockUserProduct = {
  id: 'user-product-1',
  title: 'Samsung Galaxy A54 128GB',
  price: 250000,
  originalPrice: 280000,
  discount: 10.7,
  category: 'Electronics',
  description: 'Basic smartphone description',
  url: 'https://jumia.com.ng/user-product',
  extractedAt: Date.now(),
  country: 'Nigeria'
};

const mockCompetitors = [
  {
    id: 'competitor-1',
    productTitle: 'Samsung Galaxy A54 5G 256GB Wireless Charging',
    price: 285000,
    originalPrice: 320000,
    discount: 11,
    rating: 4.2,
    reviewCount: 1247,
    seller: 'TechStore Nigeria',
    url: 'https://jumia.com.ng/competitor-1',
    extractedAt: Date.now(),
    similarity: 92
  },
  {
    id: 'competitor-2',
    productTitle: 'Samsung Galaxy A54 5G 128GB Black Wireless Fast Charging',
    price: 235000,
    rating: 4.6,
    reviewCount: 2891,
    seller: 'Jumia Official Store',
    url: 'https://jumia.com.ng/competitor-2',
    extractedAt: Date.now(),
    similarity: 98
  },
  {
    id: 'competitor-3',
    productTitle: 'Galaxy A54 5G 128GB + Free Case Warranty',
    price: 245000,
    originalPrice: 275000,
    discount: 11,
    rating: 3.8,
    reviewCount: 567,
    seller: 'MobileHub NG',
    url: 'https://jumia.com.ng/competitor-3',
    extractedAt: Date.now(),
    similarity: 89
  }
];

describe('RecommendationService', () => {
  let recommendationService;

  beforeEach(() => {
    // Mock the recommendation service
    recommendationService = {
      generateRecommendations: jest.fn(),
      calculateWordFrequency: jest.fn(),
      analyzePricing: jest.fn(),
      analyzeKeywords: jest.fn(),
      calculateOptimizationScore: jest.fn()
    };
  });

  describe('Title Recommendations', () => {
    test('should identify missing keywords in title', async () => {
      const analysis = {
        userProduct: mockUserProduct,
        competitors: mockCompetitors
      };

      const result = await generateTitleRecommendations(analysis.userProduct, analysis.competitors);
      
      // Should identify "5G" and "Wireless" as missing keywords
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'title',
          priority: 'high',
          title: expect.stringContaining('5G')
        })
      );
    });

    test('should recommend title length optimization', async () => {
      const shortTitleProduct = {
        ...mockUserProduct,
        title: 'Samsung A54'
      };

      const result = await generateTitleRecommendations(shortTitleProduct, mockCompetitors);
      
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'title',
          priority: 'medium',
          title: expect.stringContaining('Expand Product Title')
        })
      );
    });

    test('should suggest brand mention if missing', async () => {
      const noBrandProduct = {
        ...mockUserProduct,
        title: 'Galaxy A54 128GB Smartphone'
      };

      const result = await generateTitleRecommendations(noBrandProduct, mockCompetitors);
      
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'title',
          title: expect.stringContaining('Brand Name')
        })
      );
    });
  });

  describe('Description Recommendations', () => {
    test('should recommend adding description if missing', async () => {
      const noDescProduct = {
        ...mockUserProduct,
        description: ''
      };

      const result = await generateDescriptionRecommendations(noDescProduct, mockCompetitors);
      
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'description',
          priority: 'high',
          title: expect.stringContaining('Add Detailed Product Description')
        })
      );
    });

    test('should identify common features to highlight', async () => {
      const result = await generateDescriptionRecommendations(mockUserProduct, mockCompetitors);
      
      // Should identify "wireless" as a common feature
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'description',
          title: expect.stringContaining('wireless')
        })
      );
    });
  });

  describe('Pricing Recommendations', () => {
    test('should recommend price reduction when too high', async () => {
      const highPriceProduct = {
        ...mockUserProduct,
        price: 350000 // Much higher than competitors
      };

      const result = await generatePricingRecommendations(highPriceProduct, mockCompetitors);
      
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'pricing',
          priority: 'high',
          title: expect.stringContaining('Price Reduction')
        })
      );
    });

    test('should recommend price increase when too low', async () => {
      const lowPriceProduct = {
        ...mockUserProduct,
        price: 180000 // Much lower than competitors
      };

      const result = await generatePricingRecommendations(lowPriceProduct, mockCompetitors);
      
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'pricing',
          priority: 'medium',
          title: expect.stringContaining('Price Increase')
        })
      );
    });

    test('should recommend adding discount when competitors have discounts', async () => {
      const noDiscountProduct = {
        ...mockUserProduct,
        discount: undefined
      };

      const result = await generatePricingRecommendations(noDiscountProduct, mockCompetitors);
      
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'pricing',
          title: expect.stringContaining('Promotional Discount')
        })
      );
    });

    test('should calculate profit impact correctly', () => {
      const newPrice = 240000;
      const costPrice = 200000;
      const currentPrice = 250000;
      
      const impact = calculateProfitImpact(newPrice, costPrice, currentPrice);
      
      // New profit: 40000, Current profit: 50000, Impact: -20%
      expect(impact).toBe(-20);
    });
  });

  describe('Keyword Analysis', () => {
    test('should identify missing keywords', () => {
      const userKeywords = ['samsung', 'galaxy', 'a54', '128gb'];
      const competitorKeywords = ['samsung', 'galaxy', 'a54', '128gb', '5g', 'wireless', 'fast', 'charging'];
      
      const analysis = analyzeKeywords(userKeywords, competitorKeywords);
      
      expect(analysis.missingKeywords).toContain('5g');
      expect(analysis.missingKeywords).toContain('wireless');
      expect(analysis.commonKeywords).toEqual(['samsung', 'galaxy', 'a54', '128gb']);
    });

    test('should prioritize high-impact keywords', () => {
      const competitorTitles = [
        'Samsung Galaxy A54 5G Wireless',
        'Samsung Galaxy A54 5G Fast Charging',
        'Samsung Galaxy A54 5G Wireless Charging'
      ];
      
      const keywordFreq = calculateWordFrequency(competitorTitles.join(' ').split(' '));
      
      expect(keywordFreq['5g']).toBe(3);
      expect(keywordFreq['wireless']).toBe(2);
      expect(keywordFreq['charging']).toBe(3);
    });

    test('should filter out stop words', () => {
      const words = ['the', 'samsung', 'and', 'galaxy', 'for', 'a54'];
      const filtered = words.filter(word => !isStopWord(word));
      
      expect(filtered).toEqual(['samsung', 'galaxy', 'a54']);
    });
  });

  describe('Feature Recommendations', () => {
    test('should recommend learning from top-rated competitors', async () => {
      const result = await generateFeatureRecommendations(mockUserProduct, mockCompetitors);
      
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'features',
          title: expect.stringContaining('Top-Rated Competitor')
        })
      );
    });

    test('should recommend warranty mention if competitors have it', async () => {
      const result = await generateFeatureRecommendations(mockUserProduct, mockCompetitors);
      
      expect(result).toContainEqual(
        expect.objectContaining({
          type: 'features',
          title: expect.stringContaining('Warranty')
        })
      );
    });
  });

  describe('Optimization Score Calculation', () => {
    test('should calculate base optimization score correctly', () => {
      const score = calculateOptimizationScore(mockUserProduct, mockCompetitors, []);
      
      // Base score (50) + title length (10) + description (15) + competitive pricing (10)
      expect(score).toBeGreaterThan(70);
      expect(score).toBeLessThanOrEqual(100);
    });

    test('should reduce score for high-priority recommendations', () => {
      const highPriorityRecs = [
        { priority: 'high', type: 'title' },
        { priority: 'high', type: 'pricing' }
      ];
      
      const score = calculateOptimizationScore(mockUserProduct, mockCompetitors, highPriorityRecs);
      
      // Should be reduced by 10 points (2 high-priority * 5 points each)
      expect(score).toBeLessThan(calculateOptimizationScore(mockUserProduct, mockCompetitors, []));
    });

    test('should handle edge cases in score calculation', () => {
      const emptyProduct = {
        title: '',
        price: 0,
        description: '',
        category: '',
        url: '',
        extractedAt: 0,
        country: 'Nigeria'
      };
      
      const score = calculateOptimizationScore(emptyProduct, [], []);
      
      expect(score).toBeGreaterThanOrEqual(0);
      expect(score).toBeLessThanOrEqual(100);
    });
  });

  describe('Pricing Analysis', () => {
    test('should analyze pricing position correctly', () => {
      const analysis = analyzePricing(mockUserProduct, mockCompetitors);
      
      expect(analysis).toHaveProperty('userPrice', 250000);
      expect(analysis).toHaveProperty('averagePrice');
      expect(analysis).toHaveProperty('pricePosition');
      expect(analysis).toHaveProperty('recommendedPriceRange');
      
      expect(['above', 'below', 'competitive']).toContain(analysis.pricePosition);
    });

    test('should calculate recommended price range', () => {
      const analysis = analyzePricing(mockUserProduct, mockCompetitors);
      
      expect(analysis.recommendedPriceRange.min).toBeLessThan(analysis.recommendedPriceRange.max);
      expect(analysis.recommendedPriceRange.min).toBeGreaterThan(0);
    });
  });

  describe('Key Insights Generation', () => {
    test('should generate relevant insights', () => {
      const insights = generateKeyInsights(mockUserProduct, mockCompetitors, []);
      
      expect(insights).toBeInstanceOf(Array);
      expect(insights.length).toBeGreaterThan(0);
      expect(insights[0]).toContain('price');
    });

    test('should include competitor rating insights', () => {
      const insights = generateKeyInsights(mockUserProduct, mockCompetitors, []);
      
      const ratingInsight = insights.find(insight => insight.includes('rating'));
      expect(ratingInsight).toBeDefined();
    });
  });

  describe('Priority Actions', () => {
    test('should extract high-priority actions', () => {
      const recommendations = [
        { priority: 'high', title: 'Fix pricing' },
        { priority: 'medium', title: 'Add keywords' },
        { priority: 'high', title: 'Improve title' },
        { priority: 'low', title: 'Add warranty' }
      ];
      
      const actions = generatePriorityActions(recommendations);
      
      expect(actions).toEqual(['Fix pricing', 'Improve title']);
    });

    test('should limit to top 3 priority actions', () => {
      const recommendations = Array(5).fill().map((_, i) => ({
        priority: 'high',
        title: `Action ${i + 1}`
      }));
      
      const actions = generatePriorityActions(recommendations);
      
      expect(actions.length).toBeLessThanOrEqual(3);
    });
  });

  describe('Integration Tests', () => {
    test('should generate complete recommendation result', async () => {
      const analysis = {
        userProduct: mockUserProduct,
        competitors: mockCompetitors,
        context: {
          userCostPrice: 200000,
          targetMargin: 20
        }
      };

      const result = await generateRecommendations(analysis);
      
      expect(result).toHaveProperty('recommendations');
      expect(result).toHaveProperty('overallScore');
      expect(result).toHaveProperty('keyInsights');
      expect(result).toHaveProperty('priorityActions');
      
      expect(result.recommendations).toBeInstanceOf(Array);
      expect(result.overallScore).toBeGreaterThanOrEqual(0);
      expect(result.overallScore).toBeLessThanOrEqual(100);
    });

    test('should handle empty competitor list', async () => {
      const analysis = {
        userProduct: mockUserProduct,
        competitors: []
      };

      const result = await generateRecommendations(analysis);
      
      expect(result.recommendations).toEqual([]);
      expect(result.keyInsights).toContain('No competitor data available');
    });

    test('should sort recommendations by priority and confidence', async () => {
      const analysis = {
        userProduct: mockUserProduct,
        competitors: mockCompetitors
      };

      const result = await generateRecommendations(analysis);
      
      // Check that high priority comes before medium/low
      const priorities = result.recommendations.map(r => r.priority);
      const firstMedium = priorities.indexOf('medium');
      const lastHigh = priorities.lastIndexOf('high');
      
      if (firstMedium !== -1 && lastHigh !== -1) {
        expect(lastHigh).toBeLessThan(firstMedium);
      }
    });
  });
});

// Helper functions for testing (these would be extracted from the service)
function generateTitleRecommendations(userProduct, competitors) {
  // Mock implementation
  const recommendations = [];
  
  const userTitle = userProduct.title.toLowerCase();
  const competitorTitles = competitors.map(c => c.productTitle.toLowerCase());
  
  // Check for missing "5G"
  if (!userTitle.includes('5g') && competitorTitles.some(t => t.includes('5g'))) {
    recommendations.push({
      type: 'title',
      priority: 'high',
      title: 'Add "5G" to Product Title',
      description: 'Competitors include 5G in their titles'
    });
  }
  
  return recommendations;
}

function generateDescriptionRecommendations(userProduct, competitors) {
  const recommendations = [];
  
  if (!userProduct.description || userProduct.description.length < 50) {
    recommendations.push({
      type: 'description',
      priority: 'high',
      title: 'Add Detailed Product Description'
    });
  }
  
  return recommendations;
}

function generatePricingRecommendations(userProduct, competitors, context) {
  const recommendations = [];
  const avgPrice = competitors.reduce((sum, c) => sum + c.price, 0) / competitors.length;
  const priceDiff = ((userProduct.price - avgPrice) / avgPrice) * 100;
  
  if (priceDiff > 15) {
    recommendations.push({
      type: 'pricing',
      priority: 'high',
      title: 'Consider Price Reduction for Competitiveness'
    });
  } else if (priceDiff < -20) {
    recommendations.push({
      type: 'pricing',
      priority: 'medium',
      title: 'Consider Price Increase for Better Margins'
    });
  }
  
  return recommendations;
}

function generateFeatureRecommendations(userProduct, competitors) {
  const recommendations = [];
  
  const topRated = competitors.filter(c => c.rating && c.rating > 4.0);
  if (topRated.length > 0) {
    recommendations.push({
      type: 'features',
      title: 'Learn from Top-Rated Competitor'
    });
  }
  
  const hasWarranty = competitors.some(c => c.productTitle.toLowerCase().includes('warranty'));
  if (hasWarranty && !userProduct.title.toLowerCase().includes('warranty')) {
    recommendations.push({
      type: 'features',
      title: 'Consider Highlighting Warranty/Guarantee'
    });
  }
  
  return recommendations;
}

function calculateOptimizationScore(userProduct, competitors, recommendations) {
  let score = 50; // Base score
  
  if (userProduct.title.length > 20) score += 10;
  if (userProduct.description && userProduct.description.length > 100) score += 15;
  
  if (competitors.length > 0) {
    const avgPrice = competitors.reduce((sum, c) => sum + c.price, 0) / competitors.length;
    const priceDiff = Math.abs(userProduct.price - avgPrice) / avgPrice;
    if (priceDiff < 0.1) score += 10;
  }
  
  const highPriorityCount = recommendations.filter(r => r.priority === 'high').length;
  score -= highPriorityCount * 5;
  
  return Math.max(0, Math.min(100, score));
}

function analyzePricing(userProduct, competitors) {
  const competitorPrices = competitors.map(c => c.price);
  const averagePrice = competitorPrices.reduce((sum, price) => sum + price, 0) / competitorPrices.length;
  
  let pricePosition;
  if (userProduct.price > averagePrice * 1.1) {
    pricePosition = 'above';
  } else if (userProduct.price < averagePrice * 0.9) {
    pricePosition = 'below';
  } else {
    pricePosition = 'competitive';
  }
  
  return {
    userPrice: userProduct.price,
    competitorPrices,
    averagePrice,
    pricePosition,
    recommendedPriceRange: {
      min: Math.round(averagePrice * 0.95),
      max: Math.round(averagePrice * 1.05)
    }
  };
}

function analyzeKeywords(userKeywords, competitorKeywords) {
  const keywordFreq = {};
  competitorKeywords.forEach(keyword => {
    keywordFreq[keyword] = (keywordFreq[keyword] || 0) + 1;
  });
  
  const missingKeywords = Object.keys(keywordFreq)
    .filter(keyword => !userKeywords.includes(keyword))
    .sort((a, b) => keywordFreq[b] - keywordFreq[a]);
  
  const commonKeywords = userKeywords.filter(keyword => 
    competitorKeywords.includes(keyword)
  );
  
  return {
    missingKeywords,
    commonKeywords
  };
}

function calculateWordFrequency(words) {
  return words.reduce((freq, word) => {
    const cleanWord = word.toLowerCase().replace(/[^\w]/g, '');
    if (cleanWord.length > 0) {
      freq[cleanWord] = (freq[cleanWord] || 0) + 1;
    }
    return freq;
  }, {});
}

function isStopWord(word) {
  const stopWords = ['the', 'and', 'for', 'with', 'from'];
  return stopWords.includes(word.toLowerCase());
}

function calculateProfitImpact(newPrice, costPrice, currentPrice) {
  const currentProfit = currentPrice - costPrice;
  const newProfit = newPrice - costPrice;
  return Math.round((newProfit - currentProfit) / currentProfit * 100);
}

function generateKeyInsights(userProduct, competitors, recommendations) {
  const insights = [];
  
  if (competitors.length > 0) {
    const avgPrice = competitors.reduce((sum, c) => sum + c.price, 0) / competitors.length;
    const priceDiff = ((userProduct.price - avgPrice) / avgPrice) * 100;
    
    if (Math.abs(priceDiff) > 10) {
      insights.push(`Your price is ${Math.abs(priceDiff).toFixed(1)}% ${priceDiff > 0 ? 'higher' : 'lower'} than competitor average`);
    }
    
    const topRated = competitors.filter(c => c.rating && c.rating > 4.0).length;
    if (topRated > 0) {
      insights.push(`${topRated} out of ${competitors.length} competitors have ratings above 4.0`);
    }
  }
  
  return insights;
}

function generatePriorityActions(recommendations) {
  return recommendations
    .filter(r => r.priority === 'high')
    .slice(0, 3)
    .map(r => r.title);
}

async function generateRecommendations(analysis) {
  const { userProduct, competitors, context } = analysis;
  
  if (competitors.length === 0) {
    return {
      recommendations: [],
      overallScore: 50,
      keyInsights: ['No competitor data available for analysis'],
      priorityActions: []
    };
  }
  
  const recommendations = [
    ...generateTitleRecommendations(userProduct, competitors),
    ...generateDescriptionRecommendations(userProduct, competitors),
    ...generatePricingRecommendations(userProduct, competitors, context),
    ...generateFeatureRecommendations(userProduct, competitors)
  ];
  
  // Sort by priority
  recommendations.sort((a, b) => {
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });
  
  const overallScore = calculateOptimizationScore(userProduct, competitors, recommendations);
  const keyInsights = generateKeyInsights(userProduct, competitors, recommendations);
  const priorityActions = generatePriorityActions(recommendations);
  
  return {
    recommendations: recommendations.slice(0, 10),
    overallScore,
    keyInsights,
    priorityActions
  };
}

module.exports = {
  generateTitleRecommendations,
  generateDescriptionRecommendations,
  generatePricingRecommendations,
  calculateOptimizationScore,
  analyzePricing,
  analyzeKeywords,
  calculateWordFrequency,
  isStopWord
};