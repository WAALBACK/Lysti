/**
 * Performance Analysis Service - JavaScript version for testing
 * Simplified version of the TypeScript service for Jest compatibility
 */

class PerformanceAnalysisService {
  /**
   * Generate comprehensive performance snapshot
   */
  generatePerformanceSnapshot(sellerProduct, competitors) {
    const categoryScores = this.calculateCategoryScores(sellerProduct, competitors);
    const gaps = this.identifyPerformanceGaps(sellerProduct, competitors, categoryScores);
    const strengths = this.identifyStrengths(sellerProduct, competitors, categoryScores);
    const prioritizedActions = this.prioritizeActions(gaps);
    const competitorBenchmark = this.calculateCompetitorBenchmark(competitors);
    
    const overallScore = this.calculateOverallScore(categoryScores);

    return {
      overallScore,
      categoryScores,
      gaps,
      strengths,
      prioritizedActions,
      competitorBenchmark
    };
  }

  /**
   * Calculate scores for each optimization category
   */
  calculateCategoryScores(sellerProduct, competitors) {
    return {
      title: this.calculateTitleScore(sellerProduct, competitors),
      description: this.calculateDescriptionScore(sellerProduct, competitors),
      pricing: this.calculatePricingScore(sellerProduct, competitors),
      keywords: this.calculateKeywordScore(sellerProduct, competitors),
      rating: this.calculateRatingScore(sellerProduct, competitors),
      availability: this.calculateAvailabilityScore(sellerProduct, competitors)
    };
  }

  /**
   * Calculate title optimization score
   */
  calculateTitleScore(sellerProduct, competitors) {
    const sellerTitle = sellerProduct.title.toLowerCase();
    const avgCompetitorTitleLength = competitors.reduce((sum, comp) => 
      sum + (comp.productTitle || comp.title).length, 0) / competitors.length;
    
    let score = 50; // Base score
    
    // Length optimization (ideal range: 50-80 characters)
    const titleLength = sellerProduct.title.length;
    if (titleLength >= 50 && titleLength <= 80) {
      score += 20;
    } else if (titleLength < 30 || titleLength > 100) {
      score -= 20;
    }
    
    // Keyword richness compared to competitors
    const competitorKeywords = new Set();
    competitors.forEach(comp => {
      const title = comp.productTitle || comp.title || '';
      const words = title.toLowerCase().split(/\s+/);
      words.forEach(word => {
        if (word.length > 3) competitorKeywords.add(word);
      });
    });
    
    const sellerWords = sellerTitle.split(/\s+/);
    const keywordMatches = sellerWords.filter(word => 
      word.length > 3 && competitorKeywords.has(word)
    ).length;
    
    const keywordScore = Math.min(30, (keywordMatches / Math.max(1, competitorKeywords.size)) * 30);
    score += keywordScore;
    
    return Math.min(100, Math.max(0, score));
  }

  /**
   * Calculate description optimization score
   */
  calculateDescriptionScore(sellerProduct, competitors) {
    if (!sellerProduct.description) return 0;
    
    let score = 30; // Base score for having a description
    
    const descLength = sellerProduct.description.length;
    
    // Length optimization (ideal range: 200-500 characters)
    if (descLength >= 200 && descLength <= 500) {
      score += 30;
    } else if (descLength < 100) {
      score -= 20;
    } else if (descLength > 800) {
      score -= 10;
    }
    
    // Feature mentions (look for common product features)
    const features = ['wireless', 'bluetooth', 'battery', 'quality', 'premium', 'professional'];
    const mentionedFeatures = features.filter(feature => 
      sellerProduct.description.toLowerCase().includes(feature)
    ).length;
    
    score += Math.min(25, mentionedFeatures * 5);
    
    // Readability (sentence structure)
    const sentences = sellerProduct.description.split(/[.!?]+/).filter(s => s.trim().length > 0);
    if (sentences.length >= 2 && sentences.length <= 6) {
      score += 15;
    }
    
    return Math.min(100, Math.max(0, score));
  }

  /**
   * Calculate pricing competitiveness score
   */
  calculatePricingScore(sellerProduct, competitors) {
    if (competitors.length === 0) return 50;
    
    const competitorPrices = competitors.map(comp => comp.price).sort((a, b) => a - b);
    const avgPrice = competitorPrices.reduce((sum, price) => sum + price, 0) / competitorPrices.length;
    const minPrice = competitorPrices[0];
    const maxPrice = competitorPrices[competitorPrices.length - 1];
    
    let score = 30; // Lower base score
    
    // Price positioning - more aggressive penalty for high prices
    if (maxPrice === minPrice) {
      // All competitors have same price
      if (sellerProduct.price <= avgPrice) {
        score += 40;
      } else {
        score += 10;
      }
    } else {
      const pricePosition = (sellerProduct.price - minPrice) / (maxPrice - minPrice);
      
      if (pricePosition <= 0.3) {
        // Low price - good for competitiveness
        score += 40;
      } else if (pricePosition <= 0.7) {
        // Mid-range pricing - balanced
        score += 25;
      } else {
        // High price - penalty
        score += 5;
      }
    }
    
    // Additional penalty for being significantly above average
    if (sellerProduct.price > avgPrice * 1.2) {
      score -= 20;
    }
    
    // Discount competitiveness
    if (sellerProduct.discount && sellerProduct.originalPrice) {
      const avgCompetitorDiscount = competitors
        .filter(comp => comp.discount)
        .reduce((sum, comp) => sum + (comp.discount || 0), 0) / 
        competitors.filter(comp => comp.discount).length || 0;
      
      if (sellerProduct.discount >= avgCompetitorDiscount) {
        score += 20;
      } else {
        score += 10;
      }
    }
    
    return Math.min(100, Math.max(0, score));
  }

  /**
   * Calculate keyword optimization score
   */
  calculateKeywordScore(sellerProduct, competitors) {
    const sellerText = `${sellerProduct.title} ${sellerProduct.description || ''}`.toLowerCase();
    
    // Extract keywords from competitors
    const competitorKeywords = new Map();
    competitors.forEach(comp => {
      const compText = (comp.productTitle || comp.title || '').toLowerCase();
      const words = compText.split(/\s+/).filter(word => word.length > 3);
      words.forEach(word => {
        competitorKeywords.set(word, (competitorKeywords.get(word) || 0) + 1);
      });
    });
    
    // Find high-frequency competitor keywords
    const importantKeywords = Array.from(competitorKeywords.entries())
      .filter(([_, frequency]) => frequency >= Math.ceil(competitors.length * 0.5))
      .map(([keyword]) => keyword);
    
    // Check how many important keywords seller has
    const sellerKeywordMatches = importantKeywords.filter(keyword => 
      sellerText.includes(keyword)
    ).length;
    
    const keywordCoverage = importantKeywords.length > 0 ? 
      (sellerKeywordMatches / importantKeywords.length) * 100 : 50;
    
    return Math.min(100, Math.max(0, keywordCoverage));
  }

  /**
   * Calculate rating competitiveness score
   */
  calculateRatingScore(sellerProduct, competitors) {
    if (!sellerProduct.rating) return 30; // Low score for no rating
    
    const competitorRatings = competitors
      .filter(comp => comp.rating)
      .map(comp => comp.rating);
    
    if (competitorRatings.length === 0) return 70; // Good score if no competitor ratings
    
    const avgRating = competitorRatings.reduce((sum, rating) => sum + rating, 0) / competitorRatings.length;
    const maxRating = Math.max(...competitorRatings);
    
    let score = 20; // Lower base score
    
    // Rating comparison - more aggressive penalties for low ratings
    if (sellerProduct.rating >= maxRating) {
      score += 50;
    } else if (sellerProduct.rating >= avgRating) {
      score += 35;
    } else if (sellerProduct.rating >= avgRating - 0.5) {
      score += 20;
    } else if (sellerProduct.rating >= avgRating - 1.0) {
      score += 10;
    } else {
      // Significant penalty for very low ratings
      score += 0;
    }
    
    // Additional penalty for ratings below 3.5
    if (sellerProduct.rating < 3.5) {
      score -= 20;
    }
    
    // Review count bonus
    if (sellerProduct.reviewCount && sellerProduct.reviewCount > 50) {
      score += 20;
    } else if (sellerProduct.reviewCount && sellerProduct.reviewCount > 10) {
      score += 10;
    }
    
    // High rating bonus
    if (sellerProduct.rating >= 4.5) {
      score += 10;
    }
    
    return Math.min(100, Math.max(0, score));
  }

  /**
   * Calculate availability score
   */
  calculateAvailabilityScore(sellerProduct, competitors) {
    if (sellerProduct.availability === 'in_stock') {
      return 100;
    } else if (sellerProduct.availability === 'limited') {
      return 70;
    } else {
      return 0; // out_of_stock
    }
  }

  /**
   * Calculate overall performance score
   */
  calculateOverallScore(categoryScores) {
    // Weighted average of category scores
    const weights = {
      title: 0.25,
      description: 0.15,
      pricing: 0.25,
      keywords: 0.15,
      rating: 0.15,
      availability: 0.05
    };
    
    return Math.round(
      categoryScores.title * weights.title +
      categoryScores.description * weights.description +
      categoryScores.pricing * weights.pricing +
      categoryScores.keywords * weights.keywords +
      categoryScores.rating * weights.rating +
      categoryScores.availability * weights.availability
    );
  }

  /**
   * Identify performance gaps
   */
  identifyPerformanceGaps(sellerProduct, competitors, categoryScores) {
    const gaps = [];
    
    // Title gaps
    if (categoryScores.title < 70) {
      const avgCompetitorTitleLength = competitors.reduce((sum, comp) => 
        sum + (comp.productTitle || comp.title || '').length, 0) / competitors.length;
      
      gaps.push({
        category: 'title',
        severity: categoryScores.title < 40 ? 'critical' : categoryScores.title < 60 ? 'high' : 'medium',
        title: 'Title Optimization Needed',
        description: 'Your product title could be more competitive compared to similar products',
        currentValue: sellerProduct.title.length,
        competitorBenchmark: Math.round(avgCompetitorTitleLength),
        impact: 100 - categoryScores.title,
        recommendation: sellerProduct.title.length < 50 ? 
          'Consider adding more descriptive keywords to your title' :
          'Optimize title length and keyword placement'
      });
    }
    
    // Pricing gaps
    if (categoryScores.pricing < 70) {
      const avgPrice = competitors.reduce((sum, comp) => sum + comp.price, 0) / competitors.length;
      
      gaps.push({
        category: 'pricing',
        severity: categoryScores.pricing < 40 ? 'critical' : 'medium',
        title: 'Pricing Not Competitive',
        description: 'Your pricing strategy could be more competitive',
        currentValue: sellerProduct.price,
        competitorBenchmark: Math.round(avgPrice * 100) / 100,
        impact: 100 - categoryScores.pricing,
        recommendation: sellerProduct.price > avgPrice ? 
          'Consider reducing price or adding more value' :
          'Consider highlighting your price advantage'
      });
    }
    
    // Rating gaps
    if (categoryScores.rating < 70) {
      const avgRating = competitors
        .filter(comp => comp.rating)
        .reduce((sum, comp) => sum + comp.rating, 0) / 
        competitors.filter(comp => comp.rating).length || 0;
      
      gaps.push({
        category: 'rating',
        severity: categoryScores.rating < 40 ? 'critical' : 'high',
        title: 'Rating Below Competitors',
        description: 'Your product rating is lower than competitor average',
        currentValue: sellerProduct.rating || 0,
        competitorBenchmark: Math.round(avgRating * 10) / 10,
        impact: 100 - categoryScores.rating,
        recommendation: 'Focus on improving product quality and customer service to boost ratings'
      });
    }
    
    // Description gaps
    if (categoryScores.description < 60) {
      gaps.push({
        category: 'description',
        severity: categoryScores.description < 30 ? 'critical' : 'medium',
        title: 'Product Description Needs Improvement',
        description: 'Your product description could be more detailed and compelling',
        currentValue: sellerProduct.description?.length || 0,
        competitorBenchmark: '200-500 characters',
        impact: 100 - categoryScores.description,
        recommendation: 'Add more product features, benefits, and specifications to your description'
      });
    }
    
    return gaps.sort((a, b) => b.impact - a.impact);
  }

  /**
   * Identify competitive strengths
   */
  identifyStrengths(sellerProduct, competitors, categoryScores) {
    const strengths = [];
    
    if (categoryScores.title >= 80) {
      strengths.push('Well-optimized product title with good keyword coverage');
    }
    
    if (categoryScores.pricing >= 80) {
      strengths.push('Competitive pricing strategy');
    }
    
    if (categoryScores.rating >= 80) {
      strengths.push('Strong customer ratings and reviews');
    }
    
    if (categoryScores.availability === 100) {
      strengths.push('Product is in stock and available');
    }
    
    if (categoryScores.description >= 80) {
      strengths.push('Comprehensive and informative product description');
    }
    
    // Price advantage
    const avgPrice = competitors.reduce((sum, comp) => sum + comp.price, 0) / competitors.length;
    if (sellerProduct.price < avgPrice * 0.9) {
      strengths.push('Significant price advantage over competitors');
    }
    
    return strengths;
  }

  /**
   * Prioritize optimization actions
   */
  prioritizeActions(gaps) {
    return gaps.map(gap => ({
      action: gap.recommendation,
      impact: gap.impact,
      effort: this.estimateEffort(gap.category),
      category: gap.category
    })).sort((a, b) => {
      // Sort by impact/effort ratio
      const effortWeight = { low: 1, medium: 2, high: 3 };
      const aRatio = a.impact / effortWeight[a.effort];
      const bRatio = b.impact / effortWeight[b.effort];
      return bRatio - aRatio;
    });
  }

  /**
   * Estimate effort required for optimization
   */
  estimateEffort(category) {
    switch (category) {
      case 'title':
      case 'description':
        return 'low';
      case 'pricing':
      case 'keywords':
        return 'medium';
      case 'rating':
      case 'availability':
        return 'high';
      default:
        return 'medium';
    }
  }

  /**
   * Calculate competitor benchmark metrics
   */
  calculateCompetitorBenchmark(competitors) {
    if (competitors.length === 0) {
      return {
        averageScore: 50,
        topPerformer: 'N/A',
        topPerformerScore: 50
      };
    }
    
    // Simple scoring for competitors based on available data
    const competitorScores = competitors.map(comp => {
      let score = 50;
      
      if (comp.rating) score += comp.rating * 10;
      if (comp.reviewCount && comp.reviewCount > 100) score += 10;
      if (comp.discount && comp.discount > 20) score += 10;
      
      return {
        id: comp.id,
        title: comp.productTitle || comp.title || 'Unknown',
        score: Math.min(100, score)
      };
    });
    
    const averageScore = competitorScores.reduce((sum, comp) => sum + comp.score, 0) / competitorScores.length;
    const topPerformer = competitorScores.reduce((best, current) => 
      current.score > best.score ? current : best
    );
    
    return {
      averageScore: Math.round(averageScore),
      topPerformer: topPerformer.title,
      topPerformerScore: topPerformer.score
    };
  }
}

module.exports = { performanceAnalysisService: new PerformanceAnalysisService() };