/**
 * Mock AI Service for Testing
 * JavaScript version of the AI service for Jest compatibility
 */

class MockAIService {
  constructor(config = {}) {
    this.config = {
      provider: 'mock',
      maxRetries: 3,
      timeout: 30000,
      ...config
    };
    this.requestCount = 0;
    this.lastRequestTime = 0;
    this.confidenceScores = [];
    this.responseTimes = [];
  }

  async extractProductData(request) {
    const startTime = Date.now();
    this.requestCount++;

    // Rate limiting
    await this.enforceRateLimit();

    // Validate input
    if (!request.ocrText || request.ocrText.trim().length < 10) {
      throw new Error('OCR text too short for meaningful analysis');
    }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

    const text = request.ocrText.toLowerCase();
    
    // Extract information using pattern matching
    const priceMatch = text.match(/(?:₦|ngn|ksh|kes|ghs|gh₵|egp|e£|mad|dh|cfa|xof|xaf|usd|\$|eur|€)\s*[\d,]+(?:\.\d{2})?/i);
    const titleMatch = text.match(/^([A-Z][A-Za-z0-9\s]{10,100})/m);
    const discountMatch = text.match(/(\d+)%\s*(?:off|discount|save)/i);
    
    // Build structured data
    const structuredData = {
      title: titleMatch?.[1]?.trim() || this.extractTitleFromText(text),
      price: this.extractPriceFromText(priceMatch?.[0] || ''),
      originalPrice: undefined,
      discount: discountMatch ? parseInt(discountMatch[1]) : undefined,
      category: this.inferCategoryFromText(text),
      description: this.extractDescriptionFromText(request.ocrText),
      url: '',
      extractedAt: Date.now(),
      country: request.context?.country || 'Nigeria'
    };

    // Add original price if discount exists
    if (structuredData.discount && structuredData.price) {
      structuredData.originalPrice = Math.round(structuredData.price / (1 - structuredData.discount / 100));
    }

    const extractedFields = [];
    if (structuredData.title) extractedFields.push('title');
    if (structuredData.price) extractedFields.push('price');
    if (structuredData.discount) extractedFields.push('discount');
    if (structuredData.category) extractedFields.push('category');
    if (structuredData.description) extractedFields.push('description');

    const warnings = [];
    if (!structuredData.title) warnings.push('Could not extract product title');
    if (!structuredData.price) warnings.push('Could not extract price information');
    if (request.ocrResult.confidence < 70) warnings.push('Low OCR confidence may affect accuracy');

    const confidence = Math.min(95, request.ocrResult.confidence + 10);
    this.confidenceScores.push(confidence);
    
    const responseTime = Date.now() - startTime;
    this.responseTimes.push(responseTime);

    return {
      structuredData,
      confidence: Math.round(confidence),
      extractedFields,
      warnings
    };
  }

  async generateRecommendations(request) {
    const startTime = Date.now();
    this.requestCount++;

    // Rate limiting
    await this.enforceRateLimit();

    // Validate input
    if (!request.userProduct || !request.competitors.length) {
      throw new Error('User product and competitor data required for recommendations');
    }

    // Simulate API delay
    await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 2500));

    const recommendations = [];
    const userProduct = request.userProduct;
    const competitors = request.competitors;

    // Title optimization
    const competitorTitles = competitors.map(c => c.productTitle);
    const titleRecommendation = this.generateTitleRecommendation(userProduct.title, competitorTitles);
    if (titleRecommendation) recommendations.push(titleRecommendation);

    // Pricing optimization
    const pricingRecommendation = this.generatePricingRecommendation(userProduct, competitors);
    if (pricingRecommendation) recommendations.push(pricingRecommendation);

    // Description optimization
    if (userProduct.description) {
      const descriptionRecommendation = this.generateDescriptionRecommendation(userProduct.description, competitors);
      if (descriptionRecommendation) recommendations.push(descriptionRecommendation);
    }

    // Keyword optimization
    const keywordRecommendation = this.generateKeywordRecommendation(userProduct, competitors);
    if (keywordRecommendation) recommendations.push(keywordRecommendation);

    // Calculate overall score
    const overallScore = this.calculateOptimizationScore(userProduct, competitors);

    const keyInsights = [
      `Analyzed ${competitors.length} competitor${competitors.length > 1 ? 's' : ''}`,
      `Generated ${recommendations.length} optimization recommendation${recommendations.length > 1 ? 's' : ''}`,
      `Overall optimization score: ${overallScore}%`
    ];

    const responseTime = Date.now() - startTime;
    this.responseTimes.push(responseTime);

    return {
      recommendations,
      overallScore,
      keyInsights
    };
  }

  validateProductData(data) {
    const errors = [];

    if (!data.title || data.title.trim().length < 3) {
      errors.push('Product title is required and must be at least 3 characters');
    }

    if (!data.price || data.price <= 0) {
      errors.push('Product price must be greater than 0');
    }

    if (data.discount && (data.discount < 0 || data.discount > 100)) {
      errors.push('Discount must be between 0 and 100 percent');
    }

    if (data.rating && (data.rating < 0 || data.rating > 5)) {
      errors.push('Rating must be between 0 and 5');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  getStats() {
    const avgConfidence = this.confidenceScores.length > 0 
      ? this.confidenceScores.reduce((sum, c) => sum + c, 0) / this.confidenceScores.length 
      : 0;
    
    const avgResponseTime = this.responseTimes.length > 0
      ? this.responseTimes.reduce((sum, t) => sum + t, 0) / this.responseTimes.length
      : 0;

    return {
      requestCount: this.requestCount,
      lastRequestTime: this.lastRequestTime,
      avgConfidence: Math.round(avgConfidence),
      avgResponseTime: Math.round(avgResponseTime)
    };
  }

  // Helper methods
  extractTitleFromText(text) {
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    const titleCandidates = lines.filter(line => 
      line.length > 10 && 
      line.length < 100 && 
      /[A-Za-z]/.test(line) &&
      !line.includes('₦') &&
      !line.includes('%')
    );
    
    // Return the original case for the first line that looks like a title
    return titleCandidates[0]?.trim() || 'Extracted Product';
  }

  extractPriceFromText(priceText) {
    const numbers = priceText.replace(/[^\d.,]/g, '').replace(/,/g, '');
    const price = parseFloat(numbers);
    return isNaN(price) ? 0 : price;
  }

  inferCategoryFromText(text) {
    const lowerText = text.toLowerCase();
    
    // Electronics keywords
    if (lowerText.includes('iphone') || lowerText.includes('samsung') || 
        lowerText.includes('smartphone') || lowerText.includes('phone') ||
        lowerText.includes('laptop') || lowerText.includes('computer') ||
        lowerText.includes('tablet') || lowerText.includes('camera')) {
      return 'Electronics';
    }
    
    // Fashion keywords
    if (lowerText.includes('nike') || lowerText.includes('sneakers') ||
        lowerText.includes('shoes') || lowerText.includes('clothing') ||
        lowerText.includes('shirt') || lowerText.includes('dress') ||
        lowerText.includes('jordan') || lowerText.includes('fashion')) {
      return 'Fashion';
    }
    
    // Other categories
    const categories = [
      { keywords: ['home', 'garden', 'furniture'], category: 'Home & Garden' },
      { keywords: ['health', 'beauty', 'cosmetics'], category: 'Health & Beauty' },
      { keywords: ['sports', 'fitness', 'gym'], category: 'Sports & Fitness' },
      { keywords: ['car', 'automotive', 'vehicle'], category: 'Automotive' },
      { keywords: ['book', 'novel', 'reading'], category: 'Books' },
      { keywords: ['toy', 'game', 'kids'], category: 'Toys & Games' }
    ];
    
    for (const cat of categories) {
      if (cat.keywords.some(keyword => lowerText.includes(keyword))) {
        return cat.category;
      }
    }
    
    return 'General';
  }

  extractDescriptionFromText(text) {
    const lines = text.split('\n').filter(line => line.trim().length > 0);
    const descriptionLines = lines.filter(line => 
      line.length > 20 && 
      line.length < 200 &&
      !line.includes('₦') &&
      !line.includes('%') &&
      /[a-z]/.test(line)
    );
    
    return descriptionLines.slice(0, 3).join(' ').trim() || '';
  }

  generateTitleRecommendation(userTitle, competitorTitles) {
    const userWords = userTitle.toLowerCase().split(' ');
    const competitorWords = competitorTitles.flatMap(title => title.toLowerCase().split(' '));
    const commonWords = competitorWords.filter(word => 
      word.length > 3 && !userWords.includes(word)
    );

    if (commonWords.length > 0) {
      const suggestedWord = commonWords[0];
      return {
        id: 'title-optimization',
        type: 'title',
        priority: 'high',
        title: 'Add Missing Keywords to Title',
        description: `Competitors frequently use "${suggestedWord}" in their titles, which could improve your product's searchability.`,
        currentValue: userTitle,
        suggestedValue: `${userTitle} ${suggestedWord}`,
        impact: {
          visibility: 25,
          conversion: 15,
          profit: 10
        },
        confidence: 80,
        reasoning: 'Keyword analysis shows this term appears in successful competitor listings'
      };
    }

    return null;
  }

  generatePricingRecommendation(userProduct, competitors) {
    const competitorPrices = competitors.map(c => c.price).filter(p => p > 0);
    if (competitorPrices.length === 0) return null;

    const avgCompetitorPrice = competitorPrices.reduce((sum, price) => sum + price, 0) / competitorPrices.length;
    const priceDiff = ((userProduct.price - avgCompetitorPrice) / avgCompetitorPrice) * 100;

    if (Math.abs(priceDiff) > 10) {
      const isHigher = priceDiff > 0;
      return {
        id: 'pricing-optimization',
        type: 'pricing',
        priority: isHigher ? 'high' : 'medium',
        title: isHigher ? 'Consider Price Reduction' : 'Consider Price Increase',
        description: `Your price is ${Math.abs(priceDiff).toFixed(1)}% ${isHigher ? 'higher' : 'lower'} than competitor average.`,
        currentValue: userProduct.price.toString(),
        suggestedValue: avgCompetitorPrice.toFixed(2),
        impact: {
          visibility: isHigher ? 20 : 5,
          conversion: isHigher ? 30 : 10,
          profit: isHigher ? -10 : 15
        },
        confidence: 75,
        reasoning: `Market analysis shows optimal pricing around ₦${avgCompetitorPrice.toFixed(2)}`
      };
    }

    return null;
  }

  generateDescriptionRecommendation(userDescription, competitors) {
    if (userDescription.length < 50) {
      return {
        id: 'description-optimization',
        type: 'description',
        priority: 'medium',
        title: 'Expand Product Description',
        description: 'Your description is shorter than typical competitor descriptions. Consider adding more details about features, benefits, and specifications.',
        currentValue: userDescription,
        suggestedValue: 'Add 2-3 more sentences highlighting key features and benefits',
        impact: {
          visibility: 15,
          conversion: 25,
          profit: 10
        },
        confidence: 70,
        reasoning: 'Detailed descriptions typically perform better in search and conversion'
      };
    }

    return null;
  }

  generateKeywordRecommendation(userProduct, competitors) {
    return {
      id: 'keyword-optimization',
      type: 'keywords',
      priority: 'medium',
      title: 'Optimize Keywords',
      description: 'Analysis of competitor listings suggests adding relevant keywords to improve searchability.',
      currentValue: userProduct.title,
      suggestedValue: 'Include brand, model, and key feature keywords',
      impact: {
        visibility: 30,
        conversion: 15,
        profit: 12
      },
      confidence: 65,
      reasoning: 'Keyword optimization based on competitor analysis'
    };
  }

  calculateOptimizationScore(userProduct, competitors) {
    let score = 50; // Base score

    // Title length and quality
    if (userProduct.title.length > 20) score += 10;
    if (userProduct.title.length > 40) score += 5;

    // Description presence
    if (userProduct.description && userProduct.description.length > 50) score += 15;

    // Pricing competitiveness
    const competitorPrices = competitors.map(c => c.price).filter(p => p > 0);
    if (competitorPrices.length > 0) {
      const avgPrice = competitorPrices.reduce((sum, p) => sum + p, 0) / competitorPrices.length;
      const priceDiff = Math.abs((userProduct.price - avgPrice) / avgPrice);
      if (priceDiff < 0.1) score += 10; // Within 10% of average
      else if (priceDiff < 0.2) score += 5; // Within 20% of average
    }

    // Discount presence
    if (userProduct.discount && userProduct.discount > 0) score += 10;

    return Math.min(100, Math.max(0, score));
  }

  async enforceRateLimit() {
    const now = Date.now();
    const timeSinceLastRequest = now - this.lastRequestTime;
    const minInterval = 1000; // 1 second between requests

    if (timeSinceLastRequest < minInterval) {
      await new Promise(resolve => setTimeout(resolve, minInterval - timeSinceLastRequest));
    }

    this.lastRequestTime = Date.now();
  }
}

module.exports = { MockAIService };