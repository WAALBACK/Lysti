// Unit tests for competitor analysis system
// Run with: npm test tests/competitor-analyzer.test.js

/**
 * @jest-environment jsdom
 */

// Import the CompetitorAnalyzer class
const CompetitorAnalyzer = require('../content/competitor-analyzer.js');

// Mock DOM elements for testing
const createMockProductElement = (data) => {
  const element = document.createElement('div');
  element.className = 'prd _fb col c-prd';
  
  element.innerHTML = `
    <div class="name">${data.title}</div>
    <div class="prc">${data.price}</div>
    <div class="bdg _dsct">${data.discount}%</div>
    <div class="stars">${data.rating}</div>
    <img src="${data.imageUrl}" alt="${data.title}">
    <a href="${data.productUrl}">View Product</a>
  `;
  
  return element;
};

describe('Competitor Analyzer', () => {
  let competitorAnalyzer;
  let mockProductData;
  
  beforeEach(() => {
    competitorAnalyzer = new CompetitorAnalyzer();
    
    mockProductData = {
      title: 'Samsung Galaxy A54 5G Smartphone 128GB',
      price: 250000,
      category: 'Electronics',
      discount: 15,
      url: 'https://www.jumia.com.ng/samsung-galaxy-a54'
    };
    
    // Clear DOM
    document.body.innerHTML = '';
  });

  describe('Initialization', () => {
    test('should initialize successfully', async () => {
      const result = await competitorAnalyzer.initialize();
      
      expect(result).toBe(true);
      expect(competitorAnalyzer.isInitialized).toBe(true);
    });

    test('should not reinitialize if already initialized', async () => {
      await competitorAnalyzer.initialize();
      const result = await competitorAnalyzer.initialize();
      
      expect(result).toBe(true);
    });
  });

  describe('Keyword Extraction', () => {
    test('should extract relevant keywords from product title', () => {
      const title = 'Samsung Galaxy A54 5G Smartphone 128GB Black';
      const keywords = competitorAnalyzer.extractKeywords(title);
      
      expect(keywords).toContain('samsung');
      expect(keywords).toContain('galaxy');
      expect(keywords).toContain('smartphone');
      expect(keywords).toContain('128gb');
      expect(keywords).not.toContain('the');
      expect(keywords).not.toContain('a');
    });

    test('should handle empty or invalid titles', () => {
      expect(competitorAnalyzer.extractKeywords('')).toEqual([]);
      expect(competitorAnalyzer.extractKeywords(null)).toEqual([]);
      expect(competitorAnalyzer.extractKeywords(undefined)).toEqual([]);
    });

    test('should remove stop words and short words', () => {
      const title = 'The Best A1 Phone';
      const keywords = competitorAnalyzer.extractKeywords(title);
      
      expect(keywords).not.toContain('the');
      expect(keywords).not.toContain('a1'); // Too short
      expect(keywords).toContain('best');
      expect(keywords).toContain('phone');
    });

    test('should limit keywords to maximum count', () => {
      const longTitle = 'Word1 Word2 Word3 Word4 Word5 Word6 Word7 Word8 Word9 Word10 Word11 Word12';
      const keywords = competitorAnalyzer.extractKeywords(longTitle);
      
      expect(keywords.length).toBeLessThanOrEqual(10);
    });
  });

  describe('Product Data Extraction', () => {
    test('should extract product data from DOM element', () => {
      const mockData = {
        title: 'iPhone 14 Pro Max 256GB',
        price: '₦850,000',
        discount: '20',
        rating: '4.5',
        imageUrl: 'https://example.com/image.jpg',
        productUrl: '/iphone-14-pro-max'
      };
      
      const element = createMockProductElement(mockData);
      const extracted = competitorAnalyzer.extractProductDataFromElement(element);
      
      expect(extracted).toEqual({
        title: 'iPhone 14 Pro Max 256GB',
        price: 850000,
        discount: 20,
        rating: 4.5,
        imageUrl: 'https://example.com/image.jpg',
        productUrl: expect.stringContaining('/iphone-14-pro-max'),
        extractedAt: expect.any(Number)
      });
    });

    test('should return null for invalid elements', () => {
      const element = document.createElement('div');
      const extracted = competitorAnalyzer.extractProductDataFromElement(element);
      
      expect(extracted).toBeNull();
    });

    test('should handle missing optional fields', () => {
      const element = document.createElement('div');
      element.innerHTML = `
        <div class="name">Basic Product</div>
        <div class="prc">₦10,000</div>
      `;
      
      const extracted = competitorAnalyzer.extractProductDataFromElement(element);
      
      expect(extracted).toEqual({
        title: 'Basic Product',
        price: 10000,
        discount: 0,
        rating: 0,
        imageUrl: null,
        productUrl: null,
        extractedAt: expect.any(Number)
      });
    });
  });

  describe('Price Parsing', () => {
    test('should parse various price formats', () => {
      expect(competitorAnalyzer.parsePrice('₦25,000')).toBe(25000);
      expect(competitorAnalyzer.parsePrice('$1,234.56')).toBe(1234.56);
      expect(competitorAnalyzer.parsePrice('1000')).toBe(1000);
      expect(competitorAnalyzer.parsePrice('£500.00')).toBe(500);
    });

    test('should handle invalid price formats', () => {
      expect(competitorAnalyzer.parsePrice('')).toBeNull();
      expect(competitorAnalyzer.parsePrice('invalid')).toBeNull();
      expect(competitorAnalyzer.parsePrice(null)).toBeNull();
    });

    test('should parse discount percentages', () => {
      expect(competitorAnalyzer.parseDiscount('20%')).toBe(20);
      expect(competitorAnalyzer.parseDiscount('-15% OFF')).toBe(15);
      expect(competitorAnalyzer.parseDiscount('Save 30%')).toBe(30);
      expect(competitorAnalyzer.parseDiscount('')).toBe(0);
    });

    test('should parse ratings', () => {
      expect(competitorAnalyzer.parseRating('4.5')).toBe(4.5);
      expect(competitorAnalyzer.parseRating('3.2 stars')).toBe(3.2);
      expect(competitorAnalyzer.parseRating('Rating: 4')).toBe(4);
      expect(competitorAnalyzer.parseRating('')).toBe(0);
    });
  });

  describe('URL Normalization', () => {
    beforeEach(() => {
      // Set up window.location mock
      Object.defineProperty(window, 'location', {
        value: {
          origin: 'https://www.jumia.com.ng'
        },
        writable: true
      });
    });

    test('should normalize various URL formats', () => {
      expect(competitorAnalyzer.normalizeUrl('https://example.com/product')).toBe('https://example.com/product');
      expect(competitorAnalyzer.normalizeUrl('//example.com/product')).toBe('https://example.com/product');
      expect(competitorAnalyzer.normalizeUrl('/product')).toBe('https://www.jumia.com.ng/product');
      expect(competitorAnalyzer.normalizeUrl('product')).toBe('https://www.jumia.com.ng/product');
    });

    test('should handle null URLs', () => {
      expect(competitorAnalyzer.normalizeUrl(null)).toBeNull();
      expect(competitorAnalyzer.normalizeUrl('')).toBeNull();
    });
  });

  describe('Competitor Relevance', () => {
    test('should identify relevant competitors', () => {
      const keywords = ['samsung', 'galaxy', 'smartphone'];
      const category = 'Electronics';
      
      const relevantProduct = {
        title: 'Samsung Galaxy S23 Ultra Smartphone'
      };
      
      const irrelevantProduct = {
        title: 'Apple MacBook Pro Laptop'
      };
      
      expect(competitorAnalyzer.isRelevantCompetitor(relevantProduct, keywords, category)).toBe(true);
      expect(competitorAnalyzer.isRelevantCompetitor(irrelevantProduct, keywords, category)).toBe(false);
    });

    test('should handle invalid product data', () => {
      const keywords = ['samsung', 'galaxy'];
      const category = 'Electronics';
      
      expect(competitorAnalyzer.isRelevantCompetitor(null, keywords, category)).toBe(false);
      expect(competitorAnalyzer.isRelevantCompetitor({}, keywords, category)).toBe(false);
      expect(competitorAnalyzer.isRelevantCompetitor({ title: '' }, keywords, category)).toBe(false);
    });
  });

  describe('Pricing Analysis', () => {
    test('should analyze pricing position correctly', () => {
      const currentProduct = { price: 150000 };
      const competitors = [
        { price: 100000 },
        { price: 120000 },
        { price: 180000 },
        { price: 200000 }
      ];
      
      const analysis = competitorAnalyzer.analyzePricing(currentProduct, competitors);
      
      expect(analysis.position).toBe('average');
      expect(analysis.competitorCount).toBe(4);
      expect(analysis.averagePrice).toBe(150000);
      expect(analysis.minPrice).toBe(100000);
      expect(analysis.maxPrice).toBe(200000);
    });

    test('should handle high-priced products', () => {
      const currentProduct = { price: 300000 };
      const competitors = [
        { price: 100000 },
        { price: 150000 },
        { price: 200000 }
      ];
      
      const analysis = competitorAnalyzer.analyzePricing(currentProduct, competitors);
      
      expect(analysis.position).toBe('high');
      expect(analysis.percentile).toBe(100);
    });

    test('should handle low-priced products', () => {
      const currentProduct = { price: 80000 };
      const competitors = [
        { price: 100000 },
        { price: 150000 },
        { price: 200000 }
      ];
      
      const analysis = competitorAnalyzer.analyzePricing(currentProduct, competitors);
      
      expect(analysis.position).toBe('low');
      expect(analysis.percentile).toBe(0);
    });

    test('should handle empty competitor list', () => {
      const currentProduct = { price: 150000 };
      const competitors = [];
      
      const analysis = competitorAnalyzer.analyzePricing(currentProduct, competitors);
      
      expect(analysis.position).toBe('unknown');
      expect(analysis.competitorCount).toBe(0);
    });
  });

  describe('Market Insights', () => {
    test('should generate market insights correctly', () => {
      const currentProduct = { price: 150000 };
      const competitors = [
        { price: 100000, discount: 10, rating: 4.2 },
        { price: 120000, discount: 15, rating: 3.8 },
        { price: 180000, discount: 20, rating: 4.5 }
      ];
      const pricingAnalysis = {
        minPrice: 100000,
        maxPrice: 180000,
        averagePrice: 133333
      };
      
      const insights = competitorAnalyzer.generateMarketInsights(currentProduct, competitors, pricingAnalysis);
      
      expect(insights.marketSize).toBe(3);
      expect(insights.competitionLevel).toBe('moderate');
      expect(insights.averageDiscount).toBe(15);
      expect(insights.ratingAnalysis.averageRating).toBe(4.2);
    });

    test('should assess competition levels correctly', () => {
      expect(competitorAnalyzer.assessCompetitionLevel(1)).toBe('low');
      expect(competitorAnalyzer.assessCompetitionLevel(3)).toBe('moderate');
      expect(competitorAnalyzer.assessCompetitionLevel(7)).toBe('high');
      expect(competitorAnalyzer.assessCompetitionLevel(15)).toBe('very-high');
    });
  });

  describe('Recommendations Generation', () => {
    test('should generate pricing recommendations for high-priced products', () => {
      const currentProduct = { price: 300000 };
      const competitors = [
        { price: 200000, rating: 4.0 },
        { price: 220000, rating: 4.2 }
      ];
      const pricingAnalysis = {
        position: 'high',
        percentile: 85,
        priceGap: 80000,
        averagePrice: 210000
      };
      const marketInsights = {
        competitionLevel: 'moderate',
        averageDiscount: 10,
        ratingAnalysis: { averageRating: 4.1 }
      };
      
      const recommendations = competitorAnalyzer.generateRecommendations(
        currentProduct, competitors, pricingAnalysis, marketInsights
      );
      
      expect(recommendations).toHaveLength(expect.any(Number));
      expect(recommendations[0]).toHaveProperty('type');
      expect(recommendations[0]).toHaveProperty('title');
      expect(recommendations[0]).toHaveProperty('description');
      expect(recommendations[0]).toHaveProperty('impact');
      expect(recommendations[0]).toHaveProperty('priority');
    });

    test('should generate positioning recommendations for high competition', () => {
      const currentProduct = { price: 150000 };
      const competitors = Array(10).fill({ price: 150000, rating: 4.0 });
      const pricingAnalysis = { position: 'average', priceGap: 0 };
      const marketInsights = {
        competitionLevel: 'high',
        marketSize: 10,
        averageDiscount: 5,
        ratingAnalysis: { averageRating: 4.0 }
      };
      
      const recommendations = competitorAnalyzer.generateRecommendations(
        currentProduct, competitors, pricingAnalysis, marketInsights
      );
      
      const differentiationRec = recommendations.find(r => r.category === 'market-strategy');
      expect(differentiationRec).toBeDefined();
      expect(differentiationRec.title).toContain('Differentiation');
    });
  });

  describe('Caching', () => {
    test('should cache analysis results', async () => {
      await competitorAnalyzer.initialize();
      
      const result1 = await competitorAnalyzer.analyzeCompetitors(mockProductData);
      const result2 = await competitorAnalyzer.analyzeCompetitors(mockProductData);
      
      expect(result1.cacheKey).toBe(result2.cacheKey);
    });

    test('should clear cache when requested', async () => {
      await competitorAnalyzer.initialize();
      
      await competitorAnalyzer.analyzeCompetitors(mockProductData);
      expect(competitorAnalyzer.getCacheStats().size).toBeGreaterThan(0);
      
      competitorAnalyzer.clearCache();
      expect(competitorAnalyzer.getCacheStats().size).toBe(0);
    });

    test('should generate consistent cache keys', () => {
      const product1 = { title: 'Test Product', price: 100, category: 'Electronics' };
      const product2 = { title: 'Test Product', price: 100, category: 'Electronics' };
      
      const key1 = competitorAnalyzer.generateCacheKey(product1);
      const key2 = competitorAnalyzer.generateCacheKey(product2);
      
      expect(key1).toBe(key2);
    });
  });

  describe('Error Handling', () => {
    test('should handle invalid product data gracefully', async () => {
      await competitorAnalyzer.initialize();
      
      const result = await competitorAnalyzer.analyzeCompetitors(null);
      
      expect(result.error).toBeDefined();
      expect(result.competitors).toEqual([]);
      expect(result.recommendations).toEqual([]);
    });

    test('should handle DOM extraction errors', () => {
      const invalidElement = document.createElement('div');
      // No product data in element
      
      const result = competitorAnalyzer.extractProductDataFromElement(invalidElement);
      
      expect(result).toBeNull();
    });

    test('should handle missing competitor elements', async () => {
      await competitorAnalyzer.initialize();
      
      // No competitor elements in DOM
      const keywords = ['test'];
      const category = 'Electronics';
      
      const competitors = await competitorAnalyzer.findSimilarProducts(keywords, category);
      
      expect(competitors).toEqual([]);
    });
  });

  describe('Integration Tests', () => {
    test('should perform complete analysis workflow', async () => {
      // Set up mock competitor elements
      const competitor1 = createMockProductElement({
        title: 'Samsung Galaxy S23 128GB',
        price: '₦280,000',
        discount: '10',
        rating: '4.3',
        imageUrl: 'https://example.com/s23.jpg',
        productUrl: '/samsung-s23'
      });
      
      const competitor2 = createMockProductElement({
        title: 'Samsung Galaxy A54 256GB',
        price: '₦320,000',
        discount: '15',
        rating: '4.1',
        imageUrl: 'https://example.com/a54.jpg',
        productUrl: '/samsung-a54'
      });
      
      document.body.appendChild(competitor1);
      document.body.appendChild(competitor2);
      
      await competitorAnalyzer.initialize();
      
      const result = await competitorAnalyzer.analyzeCompetitors(mockProductData);
      
      expect(result.error).toBeUndefined();
      expect(result.competitors.length).toBeGreaterThan(0);
      expect(result.pricingAnalysis).toBeDefined();
      expect(result.marketInsights).toBeDefined();
      expect(result.recommendations.length).toBeGreaterThan(0);
      expect(result.analyzedAt).toBeDefined();
    });
  });
});