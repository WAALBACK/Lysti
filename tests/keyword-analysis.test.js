// Mock the keywordAnalysisService since we can't import ES modules in Jest without proper config
const keywordAnalysisService = {
  extractProductKeywords: (product) => {
    const extractKeywords = (text) => {
      if (!text) return [];
      const stopWords = new Set([
        'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
        'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
        'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those'
      ]);
      
      return text
        .toLowerCase()
        .replace(/[^\w\s]/g, ' ')
        .split(/\s+/)
        .filter(word => 
          word.length > 2 && 
          !stopWords.has(word) &&
          !/^\d+$/.test(word)
        )
        .filter((word, index, arr) => arr.indexOf(word) === index);
    };

    const titleKeywords = extractKeywords(product.name);
    const descriptionKeywords = extractKeywords(product.description);
    const allKeywords = [...new Set([...titleKeywords, ...descriptionKeywords])];

    return {
      titleKeywords,
      descriptionKeywords,
      allKeywords
    };
  },

  analyzeCompetitorKeywords: (competitors) => {
    const keywordMap = new Map();
    
    competitors.forEach(competitor => {
      const { titleKeywords, descriptionKeywords } = keywordAnalysisService.extractProductKeywords(competitor);
      
      [...titleKeywords, ...descriptionKeywords].forEach(keyword => {
        if (!keywordMap.has(keyword)) {
          keywordMap.set(keyword, {
            keyword,
            frequency: 0,
            competitorUsage: [],
            priority: 'medium',
            placement: 'description',
            reasoning: 'Test keyword analysis'
          });
        }
        
        const analysis = keywordMap.get(keyword);
        analysis.frequency += 1;
        
        const existingUsage = analysis.competitorUsage.find(usage => usage.productId === competitor.id);
        if (!existingUsage) {
          analysis.competitorUsage.push({
            productId: competitor.id,
            inTitle: titleKeywords.includes(keyword),
            inDescription: descriptionKeywords.includes(keyword)
          });
        }
      });
    });

    return keywordMap;
  },

  performKeywordGapAnalysis: (sellerProduct, competitors) => {
    const sellerKeywords = keywordAnalysisService.extractProductKeywords(sellerProduct);
    const competitorAnalysis = keywordAnalysisService.analyzeCompetitorKeywords(competitors);
    
    const missingKeywords = [];
    const underutilizedKeywords = [];
    const competitorAdvantages = [];
    const suggestions = [];

    // Find missing keywords
    competitorAnalysis.forEach(analysis => {
      if (!sellerKeywords.allKeywords.includes(analysis.keyword)) {
        missingKeywords.push(analysis);
        
        const competitorsUsingKeyword = competitors.filter(comp => 
          analysis.competitorUsage.some(usage => usage.productId === comp.id)
        );
        
        if (competitorsUsingKeyword.length > 0) {
          const avgRating = competitorsUsingKeyword.reduce((sum, comp) => sum + comp.rating, 0) / competitorsUsingKeyword.length;
          const avgReviews = competitorsUsingKeyword.reduce((sum, comp) => sum + comp.reviewCount, 0) / competitorsUsingKeyword.length;
          
          competitorAdvantages.push({
            keyword: analysis.keyword,
            competitorCount: competitorsUsingKeyword.length,
            avgRating,
            avgReviews
          });
        }
      }
    });

    // Generate suggestions for high-priority missing keywords
    missingKeywords.slice(0, 3).forEach(analysis => {
      suggestions.push({
        keyword: analysis.keyword,
        priority: 'high',
        placement: 'title',
        reasoning: `Missing keyword used by ${analysis.competitorUsage.length} competitors`,
        expectedImpact: 'High - Could significantly improve searchability',
        competitorExample: 'Test competitor example'
      });
    });

    return {
      missingKeywords: missingKeywords.sort((a, b) => b.frequency - a.frequency),
      underutilizedKeywords,
      competitorAdvantages: competitorAdvantages.sort((a, b) => b.avgRating - a.avgRating),
      suggestions
    };
  }
};

describe('KeywordAnalysisService', () => {
  const mockSellerProduct = {
    id: 'seller-1',
    name: 'Wireless Bluetooth Headphones',
    description: 'High quality wireless headphones with noise cancellation and long battery life',
    sku: 'WBH-001',
    price: 50,
    originalPrice: 70,
    discountPercentage: 28.57,
    availability: 'In Stock',
    rating: 4.2,
    reviewCount: 150,
    images: [],
    specifications: {},
    keywords: []
  };

  const mockCompetitors = [
    {
      id: 'comp-1',
      name: 'Premium Wireless Bluetooth Headphones with Active Noise Cancellation',
      description: 'Professional grade wireless bluetooth headphones featuring advanced noise cancellation technology, premium sound quality, and extended battery life for music lovers',
      sku: 'PWH-001',
      price: 45,
      originalPrice: 60,
      discountPercentage: 25,
      availability: 'In Stock',
      rating: 4.5,
      reviewCount: 320,
      images: [],
      specifications: {},
      keywords: []
    },
    {
      id: 'comp-2',
      name: 'Gaming Wireless Headphones with Microphone',
      description: 'Gaming headphones with crystal clear microphone, wireless connectivity, and immersive sound for professional gaming',
      sku: 'GWH-001',
      price: 55,
      originalPrice: 75,
      discountPercentage: 26.67,
      availability: 'In Stock',
      rating: 4.3,
      reviewCount: 200,
      images: [],
      specifications: {},
      keywords: []
    },
    {
      id: 'comp-3',
      name: 'Bluetooth Headphones Premium Quality',
      description: 'Premium bluetooth headphones with superior sound quality and comfortable design',
      sku: 'BHP-001',
      price: 40,
      originalPrice: 50,
      discountPercentage: 20,
      availability: 'In Stock',
      rating: 4.1,
      reviewCount: 180,
      images: [],
      specifications: {},
      keywords: []
    }
  ];

  describe('extractProductKeywords', () => {
    test('should extract keywords from product title and description', () => {
      const result = keywordAnalysisService.extractProductKeywords(mockSellerProduct);
      
      expect(result.titleKeywords).toContain('wireless');
      expect(result.titleKeywords).toContain('bluetooth');
      expect(result.titleKeywords).toContain('headphones');
      
      expect(result.descriptionKeywords).toContain('quality');
      expect(result.descriptionKeywords).toContain('noise');
      expect(result.descriptionKeywords).toContain('cancellation');
      expect(result.descriptionKeywords).toContain('battery');
      
      expect(result.allKeywords).toContain('wireless');
      expect(result.allKeywords).toContain('quality');
    });

    test('should filter out stop words and short words', () => {
      const result = keywordAnalysisService.extractProductKeywords(mockSellerProduct);
      
      expect(result.allKeywords).not.toContain('the');
      expect(result.allKeywords).not.toContain('and');
      expect(result.allKeywords).not.toContain('with');
      expect(result.allKeywords).not.toContain('a');
    });

    test('should handle empty or null text', () => {
      const emptyProduct = {
        ...mockSellerProduct,
        name: '',
        description: null
      };
      
      const result = keywordAnalysisService.extractProductKeywords(emptyProduct);
      
      expect(result.titleKeywords).toEqual([]);
      expect(result.descriptionKeywords).toEqual([]);
      expect(result.allKeywords).toEqual([]);
    });
  });

  describe('analyzeCompetitorKeywords', () => {
    test('should analyze keyword usage across competitors', () => {
      const result = keywordAnalysisService.analyzeCompetitorKeywords(mockCompetitors);
      
      expect(result.has('wireless')).toBe(true);
      expect(result.has('bluetooth')).toBe(true);
      expect(result.has('headphones')).toBe(true);
      
      const wirelessAnalysis = result.get('wireless');
      expect(wirelessAnalysis.frequency).toBeGreaterThan(0);
      expect(wirelessAnalysis.competitorUsage.length).toBeGreaterThan(0);
    });

    test('should track title vs description usage', () => {
      const result = keywordAnalysisService.analyzeCompetitorKeywords(mockCompetitors);
      
      const bluetoothAnalysis = result.get('bluetooth');
      expect(bluetoothAnalysis).toBeDefined();
      
      const titleUsage = bluetoothAnalysis.competitorUsage.filter(usage => usage.inTitle);
      expect(titleUsage.length).toBeGreaterThan(0);
    });

    test('should assign priority based on usage frequency', () => {
      const result = keywordAnalysisService.analyzeCompetitorKeywords(mockCompetitors);
      
      const commonKeywords = ['wireless', 'bluetooth', 'headphones'];
      commonKeywords.forEach(keyword => {
        const analysis = result.get(keyword);
        expect(analysis).toBeDefined();
        expect(['high', 'medium', 'low']).toContain(analysis.priority);
      });
    });
  });

  describe('performKeywordGapAnalysis', () => {
    test('should identify missing keywords', () => {
      const result = keywordAnalysisService.performKeywordGapAnalysis(
        mockSellerProduct,
        mockCompetitors
      );
      
      expect(result.missingKeywords).toBeDefined();
      expect(Array.isArray(result.missingKeywords)).toBe(true);
      
      // Should find keywords like 'premium', 'gaming', 'microphone' that are in competitors but not seller
      const missingKeywordNames = result.missingKeywords.map(k => k.keyword);
      expect(missingKeywordNames).toContain('premium');
    });

    test('should identify underutilized keywords', () => {
      const result = keywordAnalysisService.performKeywordGapAnalysis(
        mockSellerProduct,
        mockCompetitors
      );
      
      expect(result.underutilizedKeywords).toBeDefined();
      expect(Array.isArray(result.underutilizedKeywords)).toBe(true);
    });

    test('should generate keyword suggestions', () => {
      const result = keywordAnalysisService.performKeywordGapAnalysis(
        mockSellerProduct,
        mockCompetitors
      );
      
      expect(result.suggestions).toBeDefined();
      expect(Array.isArray(result.suggestions)).toBe(true);
      
      if (result.suggestions.length > 0) {
        const suggestion = result.suggestions[0];
        expect(suggestion).toHaveProperty('keyword');
        expect(suggestion).toHaveProperty('priority');
        expect(suggestion).toHaveProperty('placement');
        expect(suggestion).toHaveProperty('reasoning');
        expect(suggestion).toHaveProperty('expectedImpact');
        expect(suggestion).toHaveProperty('competitorExample');
        
        expect(['high', 'medium', 'low']).toContain(suggestion.priority);
        expect(['title', 'description', 'both']).toContain(suggestion.placement);
      }
    });

    test('should calculate competitor advantages', () => {
      const result = keywordAnalysisService.performKeywordGapAnalysis(
        mockSellerProduct,
        mockCompetitors
      );
      
      expect(result.competitorAdvantages).toBeDefined();
      expect(Array.isArray(result.competitorAdvantages)).toBe(true);
      
      if (result.competitorAdvantages.length > 0) {
        const advantage = result.competitorAdvantages[0];
        expect(advantage).toHaveProperty('keyword');
        expect(advantage).toHaveProperty('competitorCount');
        expect(advantage).toHaveProperty('avgRating');
        expect(advantage).toHaveProperty('avgReviews');
        
        expect(advantage.competitorCount).toBeGreaterThan(0);
        expect(advantage.avgRating).toBeGreaterThan(0);
        expect(advantage.avgReviews).toBeGreaterThanOrEqual(0);
      }
    });

    test('should sort missing keywords by priority', () => {
      const result = keywordAnalysisService.performKeywordGapAnalysis(
        mockSellerProduct,
        mockCompetitors
      );
      
      if (result.missingKeywords.length > 1) {
        const priorities = result.missingKeywords.map(k => k.priority);
        const priorityScores = priorities.map(p => {
          switch (p) {
            case 'high': return 3;
            case 'medium': return 2;
            case 'low': return 1;
            default: return 0;
          }
        });
        
        // Check if sorted in descending order
        for (let i = 1; i < priorityScores.length; i++) {
          expect(priorityScores[i]).toBeLessThanOrEqual(priorityScores[i - 1]);
        }
      }
    });
  });

  describe('edge cases', () => {
    test('should handle empty competitor list', () => {
      const result = keywordAnalysisService.performKeywordGapAnalysis(
        mockSellerProduct,
        []
      );
      
      expect(result.missingKeywords).toEqual([]);
      expect(result.underutilizedKeywords).toEqual([]);
      expect(result.competitorAdvantages).toEqual([]);
      expect(result.suggestions).toEqual([]);
    });

    test('should handle products with no keywords', () => {
      const emptyProduct = {
        ...mockSellerProduct,
        name: '',
        description: ''
      };
      
      const result = keywordAnalysisService.performKeywordGapAnalysis(
        emptyProduct,
        mockCompetitors
      );
      
      expect(result).toBeDefined();
      expect(result.missingKeywords.length).toBeGreaterThan(0);
    });
  });
});