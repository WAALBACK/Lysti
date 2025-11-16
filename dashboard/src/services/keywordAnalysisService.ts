import { ProductData } from '../types';

export interface KeywordAnalysis {
  keyword: string;
  frequency: number;
  competitorUsage: {
    productId: string;
    inTitle: boolean;
    inDescription: boolean;
    position?: number;
  }[];
  priority: 'high' | 'medium' | 'low';
  placement: 'title' | 'description' | 'both';
  reasoning: string;
}

export interface KeywordGapAnalysis {
  missingKeywords: KeywordAnalysis[];
  underutilizedKeywords: KeywordAnalysis[];
  competitorAdvantages: {
    keyword: string;
    competitorCount: number;
    avgRating: number;
    avgReviews: number;
  }[];
  suggestions: KeywordSuggestion[];
}

export interface KeywordSuggestion {
  keyword: string;
  priority: 'high' | 'medium' | 'low';
  placement: 'title' | 'description' | 'both';
  reasoning: string;
  expectedImpact: string;
  competitorExample: string;
}

class KeywordAnalysisService {
  private stopWords = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
    'is', 'are', 'was', 'were', 'be', 'been', 'being', 'have', 'has', 'had', 'do', 'does', 'did',
    'will', 'would', 'could', 'should', 'may', 'might', 'can', 'this', 'that', 'these', 'those'
  ]);

  /**
   * Extract keywords from text, filtering out stop words and short words
   */
  private extractKeywords(text: string): string[] {
    if (!text) return [];
    
    return text
      .toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => 
        word.length > 2 && 
        !this.stopWords.has(word) &&
        !/^\d+$/.test(word)
      )
      .filter((word, index, arr) => arr.indexOf(word) === index); // Remove duplicates
  }

  /**
   * Extract keywords from product title and description
   */
  extractProductKeywords(product: ProductData): {
    titleKeywords: string[];
    descriptionKeywords: string[];
    allKeywords: string[];
  } {
    const titleKeywords = this.extractKeywords(product.title);
    const descriptionKeywords = this.extractKeywords(product.description || '');
    const allKeywords = [...new Set([...titleKeywords, ...descriptionKeywords])];

    return {
      titleKeywords,
      descriptionKeywords,
      allKeywords
    };
  }

  /**
   * Analyze keyword usage across competitor products
   */
  analyzeCompetitorKeywords(competitors: ProductData[]): Map<string, KeywordAnalysis> {
    const keywordMap = new Map<string, KeywordAnalysis>();

    competitors.forEach(competitor => {
      const { titleKeywords, descriptionKeywords } = this.extractProductKeywords(competitor);
      
      // Process title keywords
      titleKeywords.forEach((keyword, index) => {
        this.updateKeywordAnalysis(keywordMap, keyword, competitor, true, false, index);
      });

      // Process description keywords
      descriptionKeywords.forEach(keyword => {
        this.updateKeywordAnalysis(keywordMap, keyword, competitor, false, true);
      });
    });

    // Calculate priority and placement recommendations
    keywordMap.forEach(analysis => {
      this.calculateKeywordPriority(analysis, competitors.length);
      this.determineOptimalPlacement(analysis);
    });

    return keywordMap;
  }

  /**
   * Update keyword analysis with competitor usage data
   */
  private updateKeywordAnalysis(
    keywordMap: Map<string, KeywordAnalysis>,
    keyword: string,
    competitor: ProductData,
    inTitle: boolean,
    inDescription: boolean,
    position?: number
  ): void {
    if (!keywordMap.has(keyword)) {
      keywordMap.set(keyword, {
        keyword,
        frequency: 0,
        competitorUsage: [],
        priority: 'low',
        placement: 'description',
        reasoning: ''
      });
    }

    const analysis = keywordMap.get(keyword)!;
    analysis.frequency += 1;
    
    // Check if this competitor already uses this keyword
    const existingUsage = analysis.competitorUsage.find(usage => usage.productId === competitor.id);
    if (existingUsage) {
      existingUsage.inTitle = existingUsage.inTitle || inTitle;
      existingUsage.inDescription = existingUsage.inDescription || inDescription;
      if (inTitle && position !== undefined) {
        existingUsage.position = Math.min(existingUsage.position || position, position);
      }
    } else {
      analysis.competitorUsage.push({
        productId: competitor.id,
        inTitle,
        inDescription,
        position: inTitle ? position : undefined
      });
    }
  }

  /**
   * Calculate keyword priority based on competitor usage and success metrics
   */
  private calculateKeywordPriority(analysis: KeywordAnalysis, totalCompetitors: number): void {
    const usageRate = analysis.competitorUsage.length / totalCompetitors;
    const titleUsageCount = analysis.competitorUsage.filter(usage => usage.inTitle).length;
    const earlyPositionCount = analysis.competitorUsage.filter(usage => 
      usage.position !== undefined && usage.position < 3
    ).length;

    if (usageRate >= 0.7 || titleUsageCount >= Math.ceil(totalCompetitors * 0.5)) {
      analysis.priority = 'high';
      analysis.reasoning = `Used by ${Math.round(usageRate * 100)}% of competitors, ${titleUsageCount} use it in titles`;
    } else if (usageRate >= 0.4 || earlyPositionCount > 0) {
      analysis.priority = 'medium';
      analysis.reasoning = `Used by ${Math.round(usageRate * 100)}% of competitors, moderate importance`;
    } else {
      analysis.priority = 'low';
      analysis.reasoning = `Used by ${Math.round(usageRate * 100)}% of competitors, lower priority`;
    }
  }

  /**
   * Determine optimal placement for keyword based on competitor usage patterns
   */
  private determineOptimalPlacement(analysis: KeywordAnalysis): void {
    const titleUsage = analysis.competitorUsage.filter(usage => usage.inTitle).length;
    const descriptionUsage = analysis.competitorUsage.filter(usage => usage.inDescription).length;
    const totalUsage = analysis.competitorUsage.length;

    if (titleUsage / totalUsage >= 0.6) {
      analysis.placement = 'title';
    } else if (titleUsage > 0 && descriptionUsage > 0) {
      analysis.placement = 'both';
    } else {
      analysis.placement = 'description';
    }
  }

  /**
   * Perform comprehensive keyword gap analysis
   */
  performKeywordGapAnalysis(
    sellerProduct: ProductData,
    competitors: ProductData[]
  ): KeywordGapAnalysis {
    const sellerKeywords = this.extractProductKeywords(sellerProduct);
    const competitorAnalysis = this.analyzeCompetitorKeywords(competitors);
    
    const missingKeywords: KeywordAnalysis[] = [];
    const underutilizedKeywords: KeywordAnalysis[] = [];
    const competitorAdvantages: { keyword: string; competitorCount: number; avgRating: number; avgReviews: number; }[] = [];

    // Find missing keywords
    competitorAnalysis.forEach(analysis => {
      if (!sellerKeywords.allKeywords.includes(analysis.keyword)) {
        missingKeywords.push(analysis);
        
        // Calculate competitor advantages for this keyword
        const competitorsUsingKeyword = competitors.filter(comp => 
          analysis.competitorUsage.some(usage => usage.productId === comp.id)
        );
        
        if (competitorsUsingKeyword.length > 0) {
          const avgRating = competitorsUsingKeyword.reduce((sum, comp) => sum + (comp.rating || 0), 0) / competitorsUsingKeyword.length;
          const avgReviews = competitorsUsingKeyword.reduce((sum, comp) => sum + (comp.reviewCount || 0), 0) / competitorsUsingKeyword.length;
          
          competitorAdvantages.push({
            keyword: analysis.keyword,
            competitorCount: competitorsUsingKeyword.length,
            avgRating,
            avgReviews
          });
        }
      }
    });

    // Find underutilized keywords (in description but not title)
    sellerKeywords.descriptionKeywords.forEach(keyword => {
      if (!sellerKeywords.titleKeywords.includes(keyword)) {
        const competitorUsage = competitorAnalysis.get(keyword);
        if (competitorUsage && competitorUsage.competitorUsage.some(usage => usage.inTitle)) {
          underutilizedKeywords.push(competitorUsage);
        }
      }
    });

    // Generate keyword suggestions
    const suggestions = this.generateKeywordSuggestions(
      missingKeywords,
      underutilizedKeywords,
      competitors
    );

    return {
      missingKeywords: missingKeywords.sort((a, b) => this.getPriorityScore(b) - this.getPriorityScore(a)),
      underutilizedKeywords,
      competitorAdvantages: competitorAdvantages.sort((a, b) => b.avgRating - a.avgRating),
      suggestions
    };
  }

  /**
   * Generate actionable keyword suggestions
   */
  private generateKeywordSuggestions(
    missingKeywords: KeywordAnalysis[],
    underutilizedKeywords: KeywordAnalysis[],
    competitors: ProductData[]
  ): KeywordSuggestion[] {
    const suggestions: KeywordSuggestion[] = [];

    // Suggestions for missing high-priority keywords
    missingKeywords
      .filter(analysis => analysis.priority === 'high')
      .slice(0, 5)
      .forEach(analysis => {
        const bestCompetitor = this.findBestCompetitorExample(analysis, competitors);
        suggestions.push({
          keyword: analysis.keyword,
          priority: 'high',
          placement: analysis.placement,
          reasoning: `Missing high-impact keyword used by ${analysis.competitorUsage.length} competitors`,
          expectedImpact: 'High - Could significantly improve searchability',
          competitorExample: bestCompetitor ? `"${bestCompetitor.title}"` : 'Multiple competitors use this keyword'
        });
      });

    // Suggestions for underutilized keywords
    underutilizedKeywords.slice(0, 3).forEach(analysis => {
      const bestCompetitor = this.findBestCompetitorExample(analysis, competitors);
      suggestions.push({
        keyword: analysis.keyword,
        priority: 'medium',
        placement: 'title',
        reasoning: 'Keyword present in description but missing from title',
        expectedImpact: 'Medium - Better title optimization',
        competitorExample: bestCompetitor ? `"${bestCompetitor.title}"` : 'Competitors use this in titles'
      });
    });

    // Suggestions for medium-priority missing keywords
    missingKeywords
      .filter(analysis => analysis.priority === 'medium')
      .slice(0, 3)
      .forEach(analysis => {
        const bestCompetitor = this.findBestCompetitorExample(analysis, competitors);
        suggestions.push({
          keyword: analysis.keyword,
          priority: 'medium',
          placement: analysis.placement,
          reasoning: `Moderately important keyword used by competitors`,
          expectedImpact: 'Medium - Could improve discoverability',
          competitorExample: bestCompetitor ? `"${bestCompetitor.title}"` : 'Used by several competitors'
        });
      });

    return suggestions;
  }

  /**
   * Find the best competitor example for a keyword
   */
  private findBestCompetitorExample(analysis: KeywordAnalysis, competitors: ProductData[]): ProductData | null {
    const competitorsUsingKeyword = competitors.filter(comp =>
      analysis.competitorUsage.some(usage => usage.productId === comp.id)
    );

    if (competitorsUsingKeyword.length === 0) return null;

    // Return competitor with highest rating and review count
    return competitorsUsingKeyword.reduce((best, current) => {
      const bestScore = (best.rating || 0) * Math.log((best.reviewCount || 0) + 1);
      const currentScore = (current.rating || 0) * Math.log((current.reviewCount || 0) + 1);
      return currentScore > bestScore ? current : best;
    });
  }

  /**
   * Get numeric priority score for sorting
   */
  private getPriorityScore(analysis: KeywordAnalysis): number {
    switch (analysis.priority) {
      case 'high': return 3;
      case 'medium': return 2;
      case 'low': return 1;
      default: return 0;
    }
  }
}

export const keywordAnalysisService = new KeywordAnalysisService();
