// Jumia Seller Optimizer - Competitor Analysis System
// Analyzes competitor products and provides AI-powered recommendations

(function() {
  'use strict';

  /**
   * Competitor Analysis Engine
   * Analyzes similar products and market positioning
   */
  class CompetitorAnalyzer {
    constructor() {
      this.isInitialized = false;
      this.currentProduct = null;
      this.competitors = [];
      this.analysisCache = new Map();
      this.cacheExpiry = 30 * 60 * 1000; // 30 minutes
      this.apiBaseUrl = 'https://your-dashboard-domain.com'; // Will be set from extension settings
    }

    /**
     * Initialize with API base URL
     */
    async initialize(apiBaseUrl) {
      this.apiBaseUrl = apiBaseUrl;
      this.isInitialized = true;
    }

    /**
     * Initialize the competitor analyzer
     * @returns {Promise<boolean>} Success status
     */
    async initialize() {
      if (this.isInitialized) {
        return true;
      }

      try {
        console.log('Initializing Competitor Analyzer...');
        this.isInitialized = true;
        return true;
      } catch (error) {
        console.error('Failed to initialize Competitor Analyzer:', error);
        return false;
      }
    }

    /**
     * Analyze competitors for a given product
     * @param {Object} productData - Current product data
     * @param {Object} options - Analysis options
     * @returns {Promise<Object>} Analysis results
     */
    async analyzeCompetitors(productData, options = {}) {
      try {
        if (!productData || !productData.title) {
          throw new Error('Invalid product data provided');
        }

        this.currentProduct = productData;
        const cacheKey = this.generateCacheKey(productData);
        
        // Check cache first
        if (this.analysisCache.has(cacheKey)) {
          const cached = this.analysisCache.get(cacheKey);
          if (Date.now() - cached.timestamp < this.cacheExpiry) {
            console.log('Returning cached competitor analysis');
            return cached.data;
          }
        }

        console.log('Starting competitor analysis for:', productData.title);

        // Extract product keywords and category
        const keywords = this.extractKeywords(productData.title);
        const category = productData.category || 'General';

        // Find similar products on the current page
        const similarProducts = await this.findSimilarProducts(keywords, category);
        
        // Analyze pricing and positioning
        const pricingAnalysis = this.analyzePricing(productData, similarProducts);
        
        // Generate market insights
        const marketInsights = this.generateMarketInsights(productData, similarProducts, pricingAnalysis);
        
        // Generate AI recommendations
        const recommendations = this.generateRecommendations(productData, similarProducts, pricingAnalysis, marketInsights);

        const analysisResult = {
          productData,
          competitors: similarProducts,
          pricingAnalysis,
          marketInsights,
          recommendations,
          analyzedAt: Date.now(),
          cacheKey
        };

        // Cache the results
        this.analysisCache.set(cacheKey, {
          data: analysisResult,
          timestamp: Date.now()
        });

        return analysisResult;

      } catch (error) {
        console.error('Competitor analysis failed:', error);
        return {
          error: error.message,
          productData,
          competitors: [],
          recommendations: [],
          analyzedAt: Date.now()
        };
      }
    }

    /**
     * Sync competitor data to dashboard
     * @param {Array<Object>} competitors - Competitor data to sync
     * @param {string} syncId - Optional sync ID for deduplication
     * @returns {Promise<Object>} Sync result
     */
    async syncCompetitorData(competitors, syncId = null) {
      try {
        if (!this.isInitialized || !competitors.length) {
          return { success: false, error: 'Not initialized or no data to sync' };
        }

        const response = await fetch(`${this.apiBaseUrl}/api/scraped-data`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            type: 'listing',
            url: window.location.href,
            domain: window.location.hostname,
            countryCode: this.detectCountryCode(),
            currency: this.detectCurrency(),
            timestamp: Date.now(),
            data: {
              products: competitors,
              totalResults: competitors.length,
              source: 'competitor-analyzer'
            },
            syncId: syncId || `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
          })
        });

        if (response.ok) {
          const result = await response.json();
          console.log('Competitor data synced successfully:', result);
          return { success: true, data: result };
        } else {
          const error = await response.text();
          console.error('Failed to sync competitor data:', error);
          return { success: false, error };
        }
      } catch (error) {
        console.error('Error syncing competitor data:', error);
        return { success: false, error: error.message };
      }
    }

    /**
     * Analyze and sync competitors in one operation
     * @param {Object} productData - Current product data
     * @param {Object} options - Analysis options
     * @returns {Promise<Object>} Analysis and sync result
     */
    async analyzeAndSyncCompetitors(productData, options = {}) {
      try {
        // First analyze competitors
        const analysisResult = await this.analyzeCompetitors(productData, options);

        if (analysisResult.competitors && analysisResult.competitors.length > 0) {
          // Prepare competitor data for sync
          const competitorsForSync = analysisResult.competitors.map(comp => ({
            title: comp.title,
            description: comp.description || '',
            brand: comp.brand || null,
            price: comp.price,
            imageUrl: comp.imageUrl || null,
            sellerName: comp.sellerName || null,
            rating: comp.rating || null,
            reviewCount: comp.reviewCount || null,
            badges: comp.badges || [],
            categoryName: productData.category || 'General',
            sourceUrl: comp.productUrl || window.location.href,
            scrapedAt: new Date().toISOString()
          }));

          // Sync to dashboard
          const syncResult = await this.syncCompetitorData(competitorsForSync);

          return {
            ...analysisResult,
            syncResult
          };
        }

        return analysisResult;
      } catch (error) {
        console.error('Analyze and sync failed:', error);
        return {
          error: error.message,
          productData,
          competitors: [],
          recommendations: [],
          analyzedAt: Date.now()
        };
      }
    }

    /**
     * Extract keywords from product title
     * @param {string} title - Product title
     * @returns {Array<string>} Extracted keywords
     */
    extractKeywords(title) {
      if (!title) return [];

      // Common stop words to filter out
      const stopWords = new Set([
        'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
        'from', 'up', 'about', 'into', 'through', 'during', 'before', 'after', 'above', 'below',
        'between', 'among', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had',
        'do', 'does', 'did', 'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can',
        'jumia', 'buy', 'online', 'shop', 'store', 'price', 'cheap', 'best', 'quality', 'new'
      ]);

      // Extract and clean keywords
      const keywords = title
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ') // Remove special characters
        .split(/\s+/) // Split by whitespace
        .filter(word => word.length > 2) // Filter short words
        .filter(word => !stopWords.has(word)) // Remove stop words
        .filter(word => !/^\d+$/.test(word)) // Remove pure numbers
        .slice(0, 10); // Limit to top 10 keywords

      return [...new Set(keywords)]; // Remove duplicates
    }

    /**
     * Find similar products on the current page
     * @param {Array<string>} keywords - Product keywords
     * @param {string} category - Product category
     * @returns {Promise<Array<Object>>} Similar products
     */
    async findSimilarProducts(keywords, category) {
      try {
        const similarProducts = [];
        
        // Common selectors for Jumia product listings
        const productSelectors = [
          '.prd._fb.col.c-prd', // Main product grid
          '.itm._no-brdr._br-4', // Alternative product layout
          '[data-catalog-id]', // Products with catalog IDs
          '.core', // Core product containers
          '.prd' // General product containers
        ];

        let productElements = [];
        
        // Try different selectors to find products
        for (const selector of productSelectors) {
          productElements = document.querySelectorAll(selector);
          if (productElements.length > 0) {
            console.log(`Found ${productElements.length} products using selector: ${selector}`);
            break;
          }
        }

        // If no products found on current page, try related products section
        if (productElements.length === 0) {
          const relatedSelectors = [
            '.card._more-items .prd',
            '.recommendations .prd',
            '.similar-products .prd',
            '.related-products .prd'
          ];

          for (const selector of relatedSelectors) {
            productElements = document.querySelectorAll(selector);
            if (productElements.length > 0) {
              console.log(`Found ${productElements.length} related products using selector: ${selector}`);
              break;
            }
          }
        }

        // Extract product data from found elements
        for (let i = 0; i < Math.min(productElements.length, 20); i++) {
          const element = productElements[i];
          const productData = this.extractProductDataFromElement(element);
          
          if (productData && this.isRelevantCompetitor(productData, keywords, category)) {
            similarProducts.push(productData);
          }
        }

        console.log(`Found ${similarProducts.length} relevant competitors`);
        return similarProducts.slice(0, 10); // Limit to top 10 competitors

      } catch (error) {
        console.error('Error finding similar products:', error);
        return [];
      }
    }

    /**
     * Extract product data from DOM element
     * @param {Element} element - Product DOM element
     * @returns {Object|null} Product data
     */
    extractProductDataFromElement(element) {
      try {
        // Try multiple selectors for different Jumia layouts
        const titleSelectors = ['.name', '.prd-name', 'h3', '.title', '[data-name]'];
        const priceSelectors = ['.prc', '.price', '.current-price', '.prd-price', '[data-price]'];
        const discountSelectors = ['.bdg._dsct', '.discount', '.sale-flag', '.discount-percentage'];
        const imageSelectors = ['img', '.img', '.prd-img'];
        const linkSelectors = ['a', '.prd-link'];
        const ratingSelectors = ['.stars', '.rating', '.rev'];

        const title = this.getTextFromSelectors(element, titleSelectors);
        const priceText = this.getTextFromSelectors(element, priceSelectors);
        const discountText = this.getTextFromSelectors(element, discountSelectors);
        const imageUrl = this.getAttributeFromSelectors(element, imageSelectors, 'src') || 
                         this.getAttributeFromSelectors(element, imageSelectors, 'data-src');
        const productUrl = this.getAttributeFromSelectors(element, linkSelectors, 'href');
        const ratingText = this.getTextFromSelectors(element, ratingSelectors);

        if (!title || !priceText) {
          return null;
        }

        // Parse price (remove currency symbols and commas)
        const price = this.parsePrice(priceText);
        if (!price || price <= 0) {
          return null;
        }

        // Parse discount percentage
        const discount = this.parseDiscount(discountText);

        // Parse rating
        const rating = this.parseRating(ratingText);

        return {
          title: title.trim(),
          price,
          discount,
          rating,
          imageUrl,
          productUrl: productUrl ? this.normalizeUrl(productUrl) : null,
          extractedAt: Date.now()
        };

      } catch (error) {
        console.warn('Error extracting product data from element:', error);
        return null;
      }
    }

    /**
     * Get text content from multiple selectors
     * @param {Element} element - Parent element
     * @param {Array<string>} selectors - CSS selectors to try
     * @returns {string|null} Found text content
     */
    getTextFromSelectors(element, selectors) {
      for (const selector of selectors) {
        const found = element.querySelector(selector);
        if (found && found.textContent.trim()) {
          return found.textContent.trim();
        }
      }
      return null;
    }

    /**
     * Get attribute value from multiple selectors
     * @param {Element} element - Parent element
     * @param {Array<string>} selectors - CSS selectors to try
     * @param {string} attribute - Attribute name
     * @returns {string|null} Found attribute value
     */
    getAttributeFromSelectors(element, selectors, attribute) {
      for (const selector of selectors) {
        const found = element.querySelector(selector);
        if (found && found.getAttribute(attribute)) {
          return found.getAttribute(attribute);
        }
      }
      return null;
    }

    /**
     * Parse price from text
     * @param {string} priceText - Price text
     * @returns {number|null} Parsed price
     */
    parsePrice(priceText) {
      if (!priceText) return null;
      
      // Remove currency symbols and extract numbers
      const cleaned = priceText.replace(/[^0-9.,]/g, '');
      const number = parseFloat(cleaned.replace(/,/g, ''));
      
      return isNaN(number) ? null : number;
    }

    /**
     * Parse discount percentage from text
     * @param {string} discountText - Discount text
     * @returns {number} Discount percentage (0 if none)
     */
    parseDiscount(discountText) {
      if (!discountText) return 0;
      
      const match = discountText.match(/(\d+)%/);
      return match ? parseInt(match[1]) : 0;
    }

    /**
     * Parse rating from text
     * @param {string} ratingText - Rating text
     * @returns {number} Rating (0 if none)
     */
    parseRating(ratingText) {
      if (!ratingText) return 0;
      
      const match = ratingText.match(/(\d+(?:\.\d+)?)/);
      return match ? parseFloat(match[1]) : 0;
    }

    /**
     * Normalize URL to absolute URL
     * @param {string} url - URL to normalize
     * @returns {string} Normalized URL
     */
    normalizeUrl(url) {
      if (!url) return null;
      
      if (url.startsWith('http')) {
        return url;
      }
      
      if (url.startsWith('//')) {
        return `https:${url}`;
      }
      
      if (url.startsWith('/')) {
        return `${window.location.origin}${url}`;
      }
      
      return `${window.location.origin}/${url}`;
    }

    /**
     * Check if a product is a relevant competitor
     * @param {Object} productData - Product data
     * @param {Array<string>} keywords - Target keywords
     * @param {string} category - Target category
     * @returns {boolean} Is relevant competitor
     */
    isRelevantCompetitor(productData, keywords, category) {
      if (!productData || !productData.title) {
        return false;
      }

      const title = productData.title.toLowerCase();
      
      // Check if title contains any of the keywords
      const keywordMatches = keywords.filter(keyword => 
        title.includes(keyword.toLowerCase())
      ).length;

      // Require at least 1 keyword match for relevance
      return keywordMatches >= 1;
    }

    /**
     * Analyze pricing compared to competitors
     * @param {Object} currentProduct - Current product data
     * @param {Array<Object>} competitors - Competitor products
     * @returns {Object} Pricing analysis
     */
    analyzePricing(currentProduct, competitors) {
      if (!competitors || competitors.length === 0) {
        return {
          position: 'unknown',
          percentile: 0,
          averagePrice: 0,
          minPrice: 0,
          maxPrice: 0,
          priceGap: 0,
          competitorCount: 0
        };
      }

      const currentPrice = currentProduct.price || 0;
      const competitorPrices = competitors.map(c => c.price).filter(p => p > 0);
      
      if (competitorPrices.length === 0) {
        return {
          position: 'unknown',
          percentile: 0,
          averagePrice: currentPrice,
          minPrice: currentPrice,
          maxPrice: currentPrice,
          priceGap: 0,
          competitorCount: 0
        };
      }

      const sortedPrices = [...competitorPrices, currentPrice].sort((a, b) => a - b);
      const currentIndex = sortedPrices.indexOf(currentPrice);
      const percentile = Math.round((currentIndex / (sortedPrices.length - 1)) * 100);
      
      const averagePrice = competitorPrices.reduce((sum, price) => sum + price, 0) / competitorPrices.length;
      const minPrice = Math.min(...competitorPrices);
      const maxPrice = Math.max(...competitorPrices);
      const priceGap = currentPrice - averagePrice;

      let position = 'average';
      if (percentile <= 25) {
        position = 'low';
      } else if (percentile >= 75) {
        position = 'high';
      }

      return {
        position,
        percentile,
        averagePrice: Math.round(averagePrice),
        minPrice,
        maxPrice,
        priceGap: Math.round(priceGap),
        competitorCount: competitorPrices.length,
        priceDistribution: this.calculatePriceDistribution(competitorPrices, currentPrice)
      };
    }

    /**
     * Calculate price distribution analysis
     * @param {Array<number>} prices - Competitor prices
     * @param {number} currentPrice - Current product price
     * @returns {Object} Price distribution data
     */
    calculatePriceDistribution(prices, currentPrice) {
      const total = prices.length;
      
      const lowerCount = prices.filter(p => p < currentPrice).length;
      const higherCount = prices.filter(p => p > currentPrice).length;
      const sameCount = prices.filter(p => p === currentPrice).length;
      
      return {
        lowerPriced: {
          count: lowerCount,
          percentage: Math.round((lowerCount / total) * 100)
        },
        higherPriced: {
          count: higherCount,
          percentage: Math.round((higherCount / total) * 100)
        },
        samePriced: {
          count: sameCount,
          percentage: Math.round((sameCount / total) * 100)
        }
      };
    }

    /**
     * Generate market insights
     * @param {Object} currentProduct - Current product data
     * @param {Array<Object>} competitors - Competitor products
     * @param {Object} pricingAnalysis - Pricing analysis results
     * @returns {Object} Market insights
     */
    generateMarketInsights(currentProduct, competitors, pricingAnalysis) {
      const insights = {
        marketSize: competitors.length,
        competitionLevel: this.assessCompetitionLevel(competitors.length),
        priceRange: {
          min: pricingAnalysis.minPrice,
          max: pricingAnalysis.maxPrice,
          spread: pricingAnalysis.maxPrice - pricingAnalysis.minPrice
        },
        averageDiscount: this.calculateAverageDiscount(competitors),
        ratingAnalysis: this.analyzeRatings(competitors),
        marketTrends: this.identifyMarketTrends(competitors, pricingAnalysis)
      };

      return insights;
    }

    /**
     * Assess competition level based on number of competitors
     * @param {number} competitorCount - Number of competitors
     * @returns {string} Competition level
     */
    assessCompetitionLevel(competitorCount) {
      if (competitorCount <= 2) return 'low';
      if (competitorCount <= 5) return 'moderate';
      if (competitorCount <= 10) return 'high';
      return 'very-high';
    }

    /**
     * Calculate average discount across competitors
     * @param {Array<Object>} competitors - Competitor products
     * @returns {number} Average discount percentage
     */
    calculateAverageDiscount(competitors) {
      const discounts = competitors.map(c => c.discount || 0).filter(d => d > 0);
      if (discounts.length === 0) return 0;
      
      return Math.round(discounts.reduce((sum, d) => sum + d, 0) / discounts.length);
    }

    /**
     * Analyze ratings across competitors
     * @param {Array<Object>} competitors - Competitor products
     * @returns {Object} Rating analysis
     */
    analyzeRatings(competitors) {
      const ratings = competitors.map(c => c.rating || 0).filter(r => r > 0);
      
      if (ratings.length === 0) {
        return {
          averageRating: 0,
          ratedProductsCount: 0,
          highRatedCount: 0,
          lowRatedCount: 0
        };
      }

      const averageRating = ratings.reduce((sum, r) => sum + r, 0) / ratings.length;
      const highRatedCount = ratings.filter(r => r >= 4.0).length;
      const lowRatedCount = ratings.filter(r => r < 3.0).length;

      return {
        averageRating: Math.round(averageRating * 10) / 10,
        ratedProductsCount: ratings.length,
        highRatedCount,
        lowRatedCount,
        ratingDistribution: this.calculateRatingDistribution(ratings)
      };
    }

    /**
     * Calculate rating distribution
     * @param {Array<number>} ratings - Product ratings
     * @returns {Object} Rating distribution
     */
    calculateRatingDistribution(ratings) {
      const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      
      ratings.forEach(rating => {
        const rounded = Math.round(rating);
        if (rounded >= 1 && rounded <= 5) {
          distribution[rounded]++;
        }
      });

      return distribution;
    }

    /**
     * Identify market trends
     * @param {Array<Object>} competitors - Competitor products
     * @param {Object} pricingAnalysis - Pricing analysis
     * @returns {Array<string>} Market trends
     */
    identifyMarketTrends(competitors, pricingAnalysis) {
      const trends = [];

      // Price trend analysis
      if (pricingAnalysis.priceGap > 0) {
        trends.push('premium-pricing');
      } else if (pricingAnalysis.priceGap < -1000) {
        trends.push('budget-pricing');
      }

      // Discount trend analysis
      const avgDiscount = this.calculateAverageDiscount(competitors);
      if (avgDiscount > 20) {
        trends.push('high-discount-market');
      }

      // Competition density
      if (competitors.length > 8) {
        trends.push('saturated-market');
      } else if (competitors.length < 3) {
        trends.push('niche-market');
      }

      return trends;
    }

    /**
     * Generate AI-powered recommendations
     * @param {Object} currentProduct - Current product data
     * @param {Array<Object>} competitors - Competitor products
     * @param {Object} pricingAnalysis - Pricing analysis
     * @param {Object} marketInsights - Market insights
     * @returns {Array<Object>} Recommendations
     */
    generateRecommendations(currentProduct, competitors, pricingAnalysis, marketInsights) {
      const recommendations = [];

      // Pricing recommendations
      recommendations.push(...this.generatePricingRecommendations(currentProduct, pricingAnalysis));
      
      // Market positioning recommendations
      recommendations.push(...this.generatePositioningRecommendations(marketInsights, pricingAnalysis));
      
      // Competitive advantage recommendations
      recommendations.push(...this.generateCompetitiveRecommendations(competitors, marketInsights));
      
      // Optimization recommendations
      recommendations.push(...this.generateOptimizationRecommendations(currentProduct, competitors, pricingAnalysis));

      // Sort by priority and return top recommendations
      return recommendations
        .sort((a, b) => b.priority - a.priority)
        .slice(0, 8);
    }

    /**
     * Generate pricing recommendations
     * @param {Object} currentProduct - Current product data
     * @param {Object} pricingAnalysis - Pricing analysis
     * @returns {Array<Object>} Pricing recommendations
     */
    generatePricingRecommendations(currentProduct, pricingAnalysis) {
      const recommendations = [];
      const currentPrice = currentProduct.price || 0;
      
      if (pricingAnalysis.position === 'high' && pricingAnalysis.percentile > 80) {
        recommendations.push({
          type: 'pricing',
          category: 'price-optimization',
          title: 'Consider Price Reduction',
          description: `Your price is ${pricingAnalysis.percentile}% higher than competitors. Consider reducing by ${Math.abs(Math.round(pricingAnalysis.priceGap * 0.3))} to improve competitiveness.`,
          impact: 'high',
          priority: 9,
          action: 'reduce-price',
          suggestedPrice: Math.round(currentPrice - Math.abs(pricingAnalysis.priceGap * 0.3)),
          potentialIncrease: '15-25% sales increase'
        });
      }
      
      if (pricingAnalysis.position === 'low' && pricingAnalysis.percentile < 20) {
        recommendations.push({
          type: 'pricing',
          category: 'price-optimization',
          title: 'Price Increase Opportunity',
          description: `Your price is significantly below market average. You could increase by up to ${Math.round(pricingAnalysis.priceGap * -0.5)} while remaining competitive.`,
          impact: 'high',
          priority: 8,
          action: 'increase-price',
          suggestedPrice: Math.round(currentPrice + Math.abs(pricingAnalysis.priceGap * 0.5)),
          potentialIncrease: '20-30% profit increase'
        });
      }
      
      if (pricingAnalysis.position === 'average') {
        recommendations.push({
          type: 'pricing',
          category: 'price-optimization',
          title: 'Optimal Price Range',
          description: 'Your pricing is well-positioned in the market. Focus on value differentiation to justify premium pricing.',
          impact: 'medium',
          priority: 6,
          action: 'maintain-price',
          potentialIncrease: 'Stable market position'
        });
      }

      return recommendations;
    }

    /**
     * Generate market positioning recommendations
     * @param {Object} marketInsights - Market insights
     * @param {Object} pricingAnalysis - Pricing analysis
     * @returns {Array<Object>} Positioning recommendations
     */
    generatePositioningRecommendations(marketInsights, pricingAnalysis) {
      const recommendations = [];
      
      if (marketInsights.competitionLevel === 'high' || marketInsights.competitionLevel === 'very-high') {
        recommendations.push({
          type: 'positioning',
          category: 'market-strategy',
          title: 'Differentiation Strategy Needed',
          description: `High competition detected (${marketInsights.marketSize} competitors). Focus on unique value propositions, better images, or superior customer service.`,
          impact: 'high',
          priority: 8,
          action: 'differentiate',
          potentialIncrease: '10-20% conversion improvement'
        });
      }
      
      if (marketInsights.competitionLevel === 'low') {
        recommendations.push({
          type: 'positioning',
          category: 'market-strategy',
          title: 'Market Leadership Opportunity',
          description: 'Low competition detected. This is an opportunity to establish market leadership and premium positioning.',
          impact: 'high',
          priority: 9,
          action: 'lead-market',
          potentialIncrease: '25-40% market share growth'
        });
      }
      
      if (marketInsights.averageDiscount > 15) {
        recommendations.push({
          type: 'positioning',
          category: 'promotion-strategy',
          title: 'Discount Strategy Alignment',
          description: `Market average discount is ${marketInsights.averageDiscount}%. Consider promotional pricing to match market expectations.`,
          impact: 'medium',
          priority: 7,
          action: 'align-discounts',
          potentialIncrease: '5-15% visibility increase'
        });
      }

      return recommendations;
    }

    /**
     * Generate competitive advantage recommendations
     * @param {Array<Object>} competitors - Competitor products
     * @param {Object} marketInsights - Market insights
     * @returns {Array<Object>} Competitive recommendations
     */
    generateCompetitiveRecommendations(competitors, marketInsights) {
      const recommendations = [];
      
      if (marketInsights.ratingAnalysis.averageRating > 0) {
        if (marketInsights.ratingAnalysis.averageRating < 3.5) {
          recommendations.push({
            type: 'competitive',
            category: 'quality-improvement',
            title: 'Quality Improvement Opportunity',
            description: `Market average rating is ${marketInsights.ratingAnalysis.averageRating}. Focus on product quality and customer satisfaction to gain competitive advantage.`,
            impact: 'high',
            priority: 8,
            action: 'improve-quality',
            potentialIncrease: '20-30% customer trust increase'
          });
        } else if (marketInsights.ratingAnalysis.averageRating > 4.0) {
          recommendations.push({
            type: 'competitive',
            category: 'quality-maintenance',
            title: 'Maintain High Standards',
            description: `Market has high quality standards (avg rating: ${marketInsights.ratingAnalysis.averageRating}). Ensure your product meets or exceeds these expectations.`,
            impact: 'medium',
            priority: 7,
            action: 'maintain-quality',
            potentialIncrease: 'Sustained competitive position'
          });
        }
      }
      
      // Analyze competitor weaknesses
      const lowRatedCompetitors = competitors.filter(c => c.rating > 0 && c.rating < 3.0);
      if (lowRatedCompetitors.length > 0) {
        recommendations.push({
          type: 'competitive',
          category: 'market-opportunity',
          title: 'Competitor Weakness Identified',
          description: `${lowRatedCompetitors.length} competitors have low ratings. This presents an opportunity to capture dissatisfied customers.`,
          impact: 'medium',
          priority: 6,
          action: 'target-dissatisfied',
          potentialIncrease: '10-20% market share gain'
        });
      }

      return recommendations;
    }

    /**
     * Generate optimization recommendations
     * @param {Object} currentProduct - Current product data
     * @param {Array<Object>} competitors - Competitor products
     * @param {Object} pricingAnalysis - Pricing analysis
     * @returns {Array<Object>} Optimization recommendations
     */
    generateOptimizationRecommendations(currentProduct, competitors, pricingAnalysis) {
      const recommendations = [];
      
      // Profit margin optimization
      if (pricingAnalysis.position === 'low') {
        recommendations.push({
          type: 'optimization',
          category: 'profit-optimization',
          title: 'Profit Margin Enhancement',
          description: 'Your low pricing provides room for margin improvement. Consider gradual price increases or cost reduction strategies.',
          impact: 'high',
          priority: 8,
          action: 'optimize-margins',
          potentialIncrease: '15-25% profit increase'
        });
      }
      
      // Inventory and demand optimization
      if (competitors.length > 5) {
        recommendations.push({
          type: 'optimization',
          category: 'inventory-management',
          title: 'Demand-Based Inventory',
          description: 'High competition suggests strong demand. Optimize inventory levels to avoid stockouts and maximize sales.',
          impact: 'medium',
          priority: 6,
          action: 'optimize-inventory',
          potentialIncrease: '5-15% sales increase'
        });
      }
      
      // SEO and visibility optimization
      recommendations.push({
        type: 'optimization',
        category: 'visibility',
        title: 'Search Optimization',
        description: 'Optimize product title and description with relevant keywords to improve search visibility against competitors.',
        impact: 'medium',
        priority: 7,
        action: 'optimize-seo',
        potentialIncrease: '10-20% organic visibility increase'
      });

      return recommendations;
    }

    /**
     * Generate cache key for analysis results
     * @param {Object} productData - Product data
     * @returns {string} Cache key
     */
    generateCacheKey(productData) {
      const key = `${productData.title || 'unknown'}_${productData.price || 0}_${productData.category || 'general'}`;
      return btoa(key).replace(/[^a-zA-Z0-9]/g, '').substring(0, 32);
    }

    /**
     * Clear analysis cache
     */
    clearCache() {
      this.analysisCache.clear();
      console.log('Competitor analysis cache cleared');
    }

    /**
     * Get cache statistics
     * @returns {Object} Cache statistics
     */
    getCacheStats() {
      return {
        size: this.analysisCache.size,
        maxSize: 50, // Arbitrary limit
        expiryTime: this.cacheExpiry
      };
    }

    /**
     * Detect country code from current domain
     * @returns {string} Country code
     */
    detectCountryCode() {
      const hostname = window.location.hostname;
      const countryMap = {
        'jumia.com.ng': 'ng',
        'jumia.co.ke': 'ke',
        'jumia.ug': 'ug',
        'jumia.ci': 'ci',
        'jumia.com.eg': 'eg',
        'jumia.com.gh': 'gh',
        'jumia.sn': 'sn',
        'jumia.ma': 'ma',
        'jumia.com.dz': 'dz'
      };
      
      for (const [domain, code] of Object.entries(countryMap)) {
        if (hostname.includes(domain)) {
          return code;
        }
      }
      return 'ng'; // Default to Nigeria
    }

    /**
     * Detect currency from current domain
     * @returns {string} Currency code
     */
    detectCurrency() {
      const countryCode = this.detectCountryCode();
      const currencyMap = {
        'ng': 'NGN',
        'ke': 'KES',
        'ug': 'UGX',
        'ci': 'XOF',
        'eg': 'EGP',
        'gh': 'GHS',
        'sn': 'XOF',
        'ma': 'MAD',
        'dz': 'DZD'
      };
      
      return currencyMap[countryCode] || 'NGN';
    }
  }

  // Export for use in content script
  if (typeof window !== 'undefined') {
    window.JumiaCompetitorAnalyzer = CompetitorAnalyzer;
  }

  // Export for Node.js (testing)
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = CompetitorAnalyzer;
  }

})();