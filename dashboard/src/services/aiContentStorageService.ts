import { db } from '@/lib/firebase-auth';
import {
  collection,
  doc,
  addDoc,
  updateDoc,
  getDocs,
  getDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  increment
} from 'firebase/firestore';
import { JumiaRegion } from '@/types/scraped-data';

/**
 * AI-generated content storage and reuse system
 * Implements content categorization, quality scoring, and feedback loops
 */

export interface AIGeneratedContent {
  id?: string;
  contentType: 'title' | 'description';
  content: string;
  productAttributes: {
    name: string;
    category: string;
    brand?: string;
    price?: number;
    region: JumiaRegion;
  };
  categorization: {
    primaryCategory: string;
    subCategory?: string;
    productType?: string;
    priceRange: 'budget' | 'mid-range' | 'premium';
    targetAudience?: string;
    seasonality?: 'seasonal' | 'year-round' | 'holiday';
    contentStyle?: 'technical' | 'lifestyle' | 'promotional' | 'informative';
    marketSegment?: 'mass_market' | 'mid_tier' | 'premium' | 'luxury';
    region?: JumiaRegion;
    brand?: string;
  };
  qualityMetrics: {
    score: number; // 0-100 quality score
    selectionCount: number; // How many times users selected this content
    applicationCount: number; // How many times users applied this content
    impressionCount: number; // How many times this content was shown
    conversionRate: number; // applicationCount / impressionCount
    userRating?: number; // Optional user rating 1-5
    compositeScore?: number; // Calculated composite score for ranking
  };
  generationMetadata: {
    aiModel: string;
    prompt: string;
    confidence: number;
    generatedAt: Date;
    basedOnCompetitorData: boolean;
    competitorInsights?: string[];
  };
  feedbackData: {
    userSelections: UserSelection[];
    performanceMetrics: PerformanceMetric[];
    improvementSuggestions: string[];
  };
  reuseMetrics: {
    timesReused: number;
    lastReusedAt?: Date;
    successfulReuses: number;
    averageUserSatisfaction: number;
    satisfactionRatingCount?: number;
  };
  createdAt: Date;
  updatedAt: Date;
  userId: string;
}

export interface UserSelection {
  userId: string;
  selectedAt: Date;
  applied: boolean;
  appliedAt?: Date;
  userFeedback?: 'helpful' | 'not_helpful' | 'partially_helpful';
  feedbackComment?: string;
  contextData: {
    productName: string;
    category: string;
    region: JumiaRegion;
  };
}

export interface PerformanceMetric {
  metricType: 'selection_rate' | 'application_rate' | 'user_satisfaction' | 'conversion_impact';
  value: number;
  measuredAt: Date;
  context: Record<string, any>;
}

export interface ContentRetrievalRequest {
  contentType: 'title' | 'description';
  productAttributes: {
    name: string;
    category: string;
    brand?: string;
    priceRange?: 'budget' | 'mid-range' | 'premium';
    region: JumiaRegion;
  };
  minQualityScore?: number;
  limit?: number;
  sortBy?: 'quality' | 'recent' | 'popular';
}

export interface ContentRetrievalResponse {
  content: AIGeneratedContent[];
  totalFound: number;
  averageQuality: number;
  recommendedContent?: AIGeneratedContent;
}

export interface ContentFeedback {
  contentId: string;
  userId: string;
  action: 'selected' | 'applied' | 'dismissed' | 'rated';
  feedback?: 'helpful' | 'not_helpful' | 'partially_helpful';
  rating?: number; // 1-5 stars
  comment?: string;
  contextData: {
    productName: string;
    category: string;
    region: JumiaRegion;
    timestamp: Date;
  };
}

export class AIContentStorageService {
  private readonly COLLECTION_NAME = 'aiGeneratedContent';
  private readonly MIN_QUALITY_THRESHOLD = 60;
  private readonly MAX_REUSE_COUNT = 100;

  /**
   * Store newly generated AI content with categorization and initial quality metrics
   */
  async storeAIGeneratedContent(
    contentType: 'title' | 'description',
    content: string,
    productAttributes: {
      name: string;
      category: string;
      brand?: string;
      price?: number;
      region: JumiaRegion;
    },
    generationMetadata: {
      aiModel: string;
      prompt: string;
      confidence: number;
      basedOnCompetitorData: boolean;
      competitorInsights?: string[];
    },
    userId: string
  ): Promise<string> {
    try {
      const contentCollection = collection(db, this.COLLECTION_NAME);
      
      // Create categorization based on product attributes
      const categorization = this.categorizeContent(productAttributes);
      
      // Initialize quality metrics
      const qualityMetrics = {
        score: this.calculateInitialQualityScore(content, generationMetadata),
        selectionCount: 0,
        applicationCount: 0,
        impressionCount: 0,
        conversionRate: 0
      };

      const aiContent: Omit<AIGeneratedContent, 'id'> = {
        contentType,
        content,
        productAttributes,
        categorization,
        qualityMetrics,
        generationMetadata: {
          ...generationMetadata,
          generatedAt: new Date()
        },
        feedbackData: {
          userSelections: [],
          performanceMetrics: [],
          improvementSuggestions: []
        },
        reuseMetrics: {
          timesReused: 0,
          successfulReuses: 0,
          averageUserSatisfaction: 0
        },
        createdAt: new Date(),
        updatedAt: new Date(),
        userId
      };

      // Convert dates to Firestore timestamps
      const firestoreData = this.convertToFirestoreFormat(aiContent);
      
      const docRef = await addDoc(contentCollection, firestoreData);
      
      console.log(`AI-generated ${contentType} stored with ID: ${docRef.id}`);
      return docRef.id;

    } catch (error) {
      console.error('Failed to store AI-generated content:', error);
      throw new Error(`Content storage failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Retrieve AI-generated content for reuse based on product attributes and quality
   */
  async retrieveContentForReuse(request: ContentRetrievalRequest): Promise<ContentRetrievalResponse> {
    try {
      const contentCollection = collection(db, this.COLLECTION_NAME);
      
      // Build base query
      let q = query(
        contentCollection,
        where('contentType', '==', request.contentType),
        where('productAttributes.region', '==', request.productAttributes.region),
        where('qualityMetrics.score', '>=', request.minQualityScore || this.MIN_QUALITY_THRESHOLD)
      );

      // Add category filter if specified
      if (request.productAttributes.category) {
        q = query(q, where('categorization.primaryCategory', '==', request.productAttributes.category));
      }

      // Add brand filter if specified
      if (request.productAttributes.brand) {
        q = query(q, where('categorization.brand', '==', request.productAttributes.brand));
      }

      // Add price range filter if specified
      if (request.productAttributes.priceRange) {
        q = query(q, where('categorization.priceRange', '==', request.productAttributes.priceRange));
      }

      // Add sorting
      switch (request.sortBy) {
        case 'quality':
          q = query(q, orderBy('qualityMetrics.score', 'desc'));
          break;
        case 'recent':
          q = query(q, orderBy('createdAt', 'desc'));
          break;
        case 'popular':
          q = query(q, orderBy('qualityMetrics.selectionCount', 'desc'));
          break;
        default:
          q = query(q, orderBy('qualityMetrics.score', 'desc'));
      }

      // Apply limit
      if (request.limit) {
        q = query(q, limit(request.limit));
      }

      const querySnapshot = await getDocs(q);
      let content = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...this.convertFromFirestoreFormat(data)
        } as AIGeneratedContent;
      });

      // Apply intelligent filtering and ranking
      content = this.applyIntelligentFiltering(content, request);

      // Calculate statistics
      const totalFound = content.length;
      const averageQuality = totalFound > 0 
        ? content.reduce((sum, c) => sum + c.qualityMetrics.score, 0) / totalFound 
        : 0;

      // Find recommended content (highest quality with good reuse metrics)
      const recommendedContent = this.selectRecommendedContent(content, request);

      return {
        content,
        totalFound,
        averageQuality,
        recommendedContent
      };

    } catch (error) {
      console.error('Failed to retrieve content for reuse:', error);
      throw new Error(`Content retrieval failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Apply intelligent filtering and ranking to content results
   */
  private applyIntelligentFiltering(content: AIGeneratedContent[], request: ContentRetrievalRequest): AIGeneratedContent[] {
    // Score each content item based on multiple factors
    const scoredContent = content.map(item => ({
      content: item,
      relevanceScore: this.calculateRelevanceScore(item, request),
      qualityScore: item.qualityMetrics.score,
      reuseScore: this.calculateReuseScore(item),
      freshnessScore: this.calculateFreshnessScore(item)
    }));

    // Calculate composite score
    scoredContent.forEach(scored => {
      scored.content.qualityMetrics.compositeScore = 
        (scored.relevanceScore * 0.4) +
        (scored.qualityScore * 0.3) +
        (scored.reuseScore * 0.2) +
        (scored.freshnessScore * 0.1);
    });

    // Sort by composite score and return content
    return scoredContent
      .sort((a, b) => (b.content.qualityMetrics.compositeScore || 0) - (a.content.qualityMetrics.compositeScore || 0))
      .map(scored => scored.content);
  }

  /**
   * Calculate relevance score based on product attributes matching
   */
  private calculateRelevanceScore(content: AIGeneratedContent, request: ContentRetrievalRequest): number {
    let score = 50; // Base score

    // Exact category match
    if (content.categorization.primaryCategory === request.productAttributes.category) {
      score += 20;
    }

    // Brand match
    if (content.categorization.brand && request.productAttributes.brand &&
        content.categorization.brand.toLowerCase() === request.productAttributes.brand.toLowerCase()) {
      score += 15;
    }

    // Price range match
    if (content.categorization.priceRange === request.productAttributes.priceRange) {
      score += 10;
    }

    // Region match (already filtered, but add bonus)
    if (content.categorization.region === request.productAttributes.region) {
      score += 5;
    }

    return Math.min(100, score);
  }

  /**
   * Calculate reuse score based on historical performance
   */
  private calculateReuseScore(content: AIGeneratedContent): number {
    const metrics = content.reuseMetrics;
    let score = 0;

    // Successful reuse rate
    if (metrics.timesReused > 0) {
      const successRate = metrics.successfulReuses / metrics.timesReused;
      score += successRate * 40;
    }

    // User satisfaction
    if (metrics.averageUserSatisfaction > 0) {
      score += (metrics.averageUserSatisfaction / 5) * 30;
    }

    // Reuse frequency (more reuses = higher score, but with diminishing returns)
    if (metrics.timesReused > 0) {
      score += Math.min(30, Math.log(metrics.timesReused + 1) * 10);
    }

    return Math.min(100, score);
  }

  /**
   * Calculate freshness score based on content age and recent usage
   */
  private calculateFreshnessScore(content: AIGeneratedContent): number {
    const now = new Date();
    const createdAt = content.createdAt;
    const lastReusedAt = content.reuseMetrics.lastReusedAt;

    // Age penalty (newer content gets higher score)
    const ageInDays = (now.getTime() - createdAt.getTime()) / (1000 * 60 * 60 * 24);
    let ageScore = Math.max(0, 100 - (ageInDays * 2)); // 2 points penalty per day

    // Recent usage bonus
    let recentUsageBonus = 0;
    if (lastReusedAt) {
      const daysSinceLastUse = (now.getTime() - lastReusedAt.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceLastUse < 7) {
        recentUsageBonus = 20 - (daysSinceLastUse * 2.5); // Bonus decreases over 7 days
      }
    }

    return Math.min(100, ageScore + recentUsageBonus);
  }

  /**
   * Record user feedback and update content quality metrics
   */
  async recordContentFeedback(feedback: ContentFeedback): Promise<void> {
    try {
      const contentDoc = doc(db, this.COLLECTION_NAME, feedback.contentId);
      
      // Create user selection record
      const userSelection: UserSelection = {
        userId: feedback.userId,
        selectedAt: feedback.contextData.timestamp,
        applied: feedback.action === 'applied',
        appliedAt: feedback.action === 'applied' ? feedback.contextData.timestamp : undefined,
        userFeedback: feedback.feedback,
        feedbackComment: feedback.comment,
        contextData: {
          productName: feedback.contextData.productName,
          category: feedback.contextData.category,
          region: feedback.contextData.region
        }
      };

      // Update content metrics based on feedback
      const updates: any = {
        updatedAt: Timestamp.fromDate(new Date()),
        [`feedbackData.userSelections`]: userSelection // Store user selection in feedback data
      };

      switch (feedback.action) {
        case 'selected':
          updates['qualityMetrics.selectionCount'] = increment(1);
          updates['qualityMetrics.impressionCount'] = increment(1);
          break;
        case 'applied':
          updates['qualityMetrics.applicationCount'] = increment(1);
          updates['reuseMetrics.timesReused'] = increment(1);
          updates['reuseMetrics.successfulReuses'] = increment(1);
          updates['reuseMetrics.lastReusedAt'] = Timestamp.fromDate(new Date());
          
          // Update average user satisfaction for successful applications
          if (feedback.feedback === 'helpful') {
            await this.updateUserSatisfactionScore(feedback.contentId, 5);
          } else if (feedback.feedback === 'partially_helpful') {
            await this.updateUserSatisfactionScore(feedback.contentId, 3);
          } else if (feedback.feedback === 'not_helpful') {
            await this.updateUserSatisfactionScore(feedback.contentId, 1);
          }
          break;
        case 'dismissed':
          updates['qualityMetrics.impressionCount'] = increment(1);
          break;
        case 'rated':
          if (feedback.rating) {
            updates['qualityMetrics.userRating'] = feedback.rating;
            await this.updateUserSatisfactionScore(feedback.contentId, feedback.rating);
          }
          break;
      }

      // Recalculate quality score and conversion rate
      await this.updateContentQualityMetrics(feedback.contentId, updates);

      // Store performance metric for analytics
      await this.recordPerformanceMetric(feedback.contentId, feedback.action, feedback);

      console.log(`Content feedback recorded for ${feedback.contentId}: ${feedback.action}`);

    } catch (error) {
      console.error('Failed to record content feedback:', error);
      throw new Error(`Feedback recording failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get content performance analytics for improvement insights
   */
  async getContentPerformanceAnalytics(
    userId?: string,
    contentType?: 'title' | 'description',
    category?: string,
    days = 30
  ): Promise<{
    totalContent: number;
    averageQualityScore: number;
    topPerformingContent: AIGeneratedContent[];
    improvementOpportunities: string[];
    categoryPerformance: Record<string, number>;
    reuseStatistics: {
      totalReuses: number;
      averageReuseRate: number;
      mostReusedContent: AIGeneratedContent[];
    };
    feedbackPatterns: {
      selectionToApplicationRate: number;
      userSatisfactionTrends: Array<{ date: string; satisfaction: number }>;
      commonFeedbackThemes: Array<{ theme: string; frequency: number }>;
    };
    contentEffectiveness: {
      highPerformingPatterns: Array<{ pattern: string; successRate: number }>;
      underperformingAreas: Array<{ area: string; issueDescription: string }>;
      recommendedImprovements: Array<{ improvement: string; expectedImpact: string }>;
    };
  }> {
    try {
      const contentCollection = collection(db, this.COLLECTION_NAME);
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      // Build query
      let q = query(
        contentCollection,
        where('createdAt', '>=', Timestamp.fromDate(startDate)),
        orderBy('createdAt', 'desc')
      );

      if (userId) {
        q = query(q, where('userId', '==', userId));
      }

      if (contentType) {
        q = query(q, where('contentType', '==', contentType));
      }

      if (category) {
        q = query(q, where('categorization.primaryCategory', '==', category));
      }

      const querySnapshot = await getDocs(q);
      const allContent = querySnapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...this.convertFromFirestoreFormat(data)
        } as AIGeneratedContent;
      });

      // Calculate analytics
      const totalContent = allContent.length;
      const averageQualityScore = totalContent > 0 
        ? allContent.reduce((sum, c) => sum + c.qualityMetrics.score, 0) / totalContent 
        : 0;

      // Top performing content (top 10% by quality score)
      const topPerformingContent = allContent
        .sort((a, b) => b.qualityMetrics.score - a.qualityMetrics.score)
        .slice(0, Math.max(1, Math.floor(totalContent * 0.1)));

      // Category performance
      const categoryPerformance: Record<string, number> = {};
      allContent.forEach(content => {
        const category = content.categorization.primaryCategory;
        if (!categoryPerformance[category]) {
          categoryPerformance[category] = 0;
        }
        categoryPerformance[category] += content.qualityMetrics.score;
      });

      // Average category scores
      Object.keys(categoryPerformance).forEach(category => {
        const categoryContent = allContent.filter(c => c.categorization.primaryCategory === category);
        categoryPerformance[category] = categoryPerformance[category] / categoryContent.length;
      });

      // Reuse statistics
      const totalReuses = allContent.reduce((sum, c) => sum + c.reuseMetrics.timesReused, 0);
      const averageReuseRate = totalContent > 0 ? totalReuses / totalContent : 0;
      const mostReusedContent = allContent
        .sort((a, b) => b.reuseMetrics.timesReused - a.reuseMetrics.timesReused)
        .slice(0, 5);

      // Improvement opportunities
      const improvementOpportunities = this.generateImprovementOpportunities(allContent);

      // Feedback patterns analysis
      const feedbackPatterns = this.analyzeFeedbackPatterns(allContent, days);

      // Content effectiveness analysis
      const contentEffectiveness = this.analyzeContentEffectiveness(allContent);

      return {
        totalContent,
        averageQualityScore,
        topPerformingContent,
        improvementOpportunities,
        categoryPerformance,
        reuseStatistics: {
          totalReuses,
          averageReuseRate,
          mostReusedContent
        },
        feedbackPatterns,
        contentEffectiveness
      };

    } catch (error) {
      console.error('Failed to get content performance analytics:', error);
      throw new Error(`Analytics retrieval failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Implement feedback loop to improve future AI generation
   */
  async implementFeedbackLoop(): Promise<{
    patternsLearned: number;
    improvementsApplied: number;
    qualityImprovements: Array<{ area: string; improvement: number }>;
  }> {
    try {
      const contentCollection = collection(db, this.COLLECTION_NAME);
      const querySnapshot = await getDocs(contentCollection);
      const allContent = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...this.convertFromFirestoreFormat(doc.data())
      })) as AIGeneratedContent[];

      let patternsLearned = 0;
      let improvementsApplied = 0;
      const qualityImprovements: Array<{ area: string; improvement: number }> = [];

      // Learn from successful patterns
      const successfulPatterns = await this.learnFromSuccessfulContent(allContent);
      patternsLearned += successfulPatterns.length;

      // Apply improvements to underperforming content
      const improvements = await this.applyLearningsToContent(allContent, successfulPatterns);
      improvementsApplied += improvements.applied;
      qualityImprovements.push(...improvements.qualityChanges);

      // Update generation parameters based on feedback
      await this.updateGenerationParameters(allContent);

      console.log(`Feedback loop implemented: ${patternsLearned} patterns learned, ${improvementsApplied} improvements applied`);

      return {
        patternsLearned,
        improvementsApplied,
        qualityImprovements
      };

    } catch (error) {
      console.error('Failed to implement feedback loop:', error);
      throw new Error(`Feedback loop implementation failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Learn patterns from successful content
   */
  private async learnFromSuccessfulContent(content: AIGeneratedContent[]): Promise<Array<{
    pattern: string;
    successMetrics: {
      averageQuality: number;
      averageReuse: number;
      averageSatisfaction: number;
    };
    applicableCategories: string[];
  }>> {
    const successfulContent = content.filter(c => 
      c.qualityMetrics.score >= 80 && 
      c.reuseMetrics.timesReused >= 2 &&
      c.reuseMetrics.averageUserSatisfaction >= 4
    );

    const patterns: Array<{
      pattern: string;
      successMetrics: {
        averageQuality: number;
        averageReuse: number;
        averageSatisfaction: number;
      };
      applicableCategories: string[];
    }> = [];

    // Learn content style patterns
    const styleGroups = this.groupBy(successfulContent, c => c.categorization.contentStyle || 'unknown');
    Object.entries(styleGroups).forEach(([style, items]) => {
      if (items.length >= 3) {
        const avgQuality = items.reduce((sum, item) => sum + item.qualityMetrics.score, 0) / items.length;
        const avgReuse = items.reduce((sum, item) => sum + item.reuseMetrics.timesReused, 0) / items.length;
        const avgSatisfaction = items.reduce((sum, item) => sum + item.reuseMetrics.averageUserSatisfaction, 0) / items.length;
        
        patterns.push({
          pattern: `content_style_${style}`,
          successMetrics: {
            averageQuality: avgQuality,
            averageReuse: avgReuse,
            averageSatisfaction: avgSatisfaction
          },
          applicableCategories: [...new Set(items.map(item => item.categorization.primaryCategory))]
        });
      }
    });

    // Learn length patterns
    const lengthPatterns = this.learnLengthPatterns(successfulContent);
    patterns.push(...lengthPatterns);

    // Learn keyword patterns
    const keywordPatterns = this.learnKeywordPatterns(successfulContent);
    patterns.push(...keywordPatterns);

    return patterns;
  }

  /**
   * Apply learned patterns to improve existing content
   */
  private async applyLearningsToContent(
    content: AIGeneratedContent[], 
    patterns: Array<{ pattern: string; successMetrics: any; applicableCategories: string[] }>
  ): Promise<{
    applied: number;
    qualityChanges: Array<{ area: string; improvement: number }>;
  }> {
    let applied = 0;
    const qualityChanges: Array<{ area: string; improvement: number }> = [];

    // Identify content that could benefit from learned patterns
    const improvableContent = content.filter(c => 
      c.qualityMetrics.score < 70 && 
      c.reuseMetrics.timesReused < 2
    );

    for (const item of improvableContent) {
      const applicablePatterns = patterns.filter(p => 
        p.applicableCategories.includes(item.categorization.primaryCategory)
      );

      if (applicablePatterns.length > 0) {
        // Apply the best pattern
        const bestPattern = applicablePatterns.reduce((best, current) => 
          current.successMetrics.averageQuality > best.successMetrics.averageQuality ? current : best
        );

        // Store improvement suggestion in content
        const improvementSuggestion = `Apply ${bestPattern.pattern} pattern for better performance`;
        
        try {
          const contentDoc = doc(db, this.COLLECTION_NAME, item.id!);
          const existingSuggestions = item.feedbackData.improvementSuggestions || [];
          
          await updateDoc(contentDoc, {
            'feedbackData.improvementSuggestions': [...existingSuggestions, improvementSuggestion],
            updatedAt: Timestamp.fromDate(new Date())
          });

          applied++;
          
          // Estimate quality improvement
          const estimatedImprovement = Math.min(20, bestPattern.successMetrics.averageQuality - item.qualityMetrics.score);
          if (estimatedImprovement > 0) {
            qualityChanges.push({
              area: item.categorization.primaryCategory,
              improvement: estimatedImprovement
            });
          }

        } catch (error) {
          console.warn(`Failed to apply learning to content ${item.id}:`, error);
        }
      }
    }

    return { applied, qualityChanges };
  }

  /**
   * Update AI generation parameters based on feedback
   */
  private async updateGenerationParameters(content: AIGeneratedContent[]): Promise<void> {
    // Analyze what makes content successful
    const successfulContent = content.filter(c => c.qualityMetrics.score >= 80);
    const unsuccessfulContent = content.filter(c => c.qualityMetrics.score < 60);

    // Extract insights for future generation
    const insights = {
      successfulPromptPatterns: this.extractPromptPatterns(successfulContent),
      unsuccessfulPromptPatterns: this.extractPromptPatterns(unsuccessfulContent),
      optimalContentLengths: this.calculateOptimalLengths(successfulContent),
      effectiveKeywords: this.extractEffectiveKeywords(successfulContent),
      userPreferences: this.analyzeUserPreferences(content)
    };

    // Store insights for future AI generation (in a real implementation, 
    // this would update the AI service configuration)
    console.log('Generation insights learned:', insights);
  }

  /**
   * Learn length patterns from successful content
   */
  private learnLengthPatterns(successfulContent: AIGeneratedContent[]) {
    const patterns: Array<{
      pattern: string;
      successMetrics: any;
      applicableCategories: string[];
    }> = [];

    // Group by content type and analyze optimal lengths
    const typeGroups = this.groupBy(successfulContent, c => c.contentType);
    
    Object.entries(typeGroups).forEach(([type, items]) => {
      if (items.length >= 5) {
        const lengths = items.map(item => item.content.length);
        const avgLength = lengths.reduce((sum, len) => sum + len, 0) / lengths.length;
        const minLength = Math.min(...lengths);
        const maxLength = Math.max(...lengths);

        patterns.push({
          pattern: `optimal_length_${type}_${Math.round(avgLength)}`,
          successMetrics: {
            averageQuality: items.reduce((sum, item) => sum + item.qualityMetrics.score, 0) / items.length,
            averageReuse: items.reduce((sum, item) => sum + item.reuseMetrics.timesReused, 0) / items.length,
            averageSatisfaction: items.reduce((sum, item) => sum + item.reuseMetrics.averageUserSatisfaction, 0) / items.length,
            optimalRange: { min: minLength, max: maxLength, average: avgLength }
          },
          applicableCategories: [...new Set(items.map(item => item.categorization.primaryCategory))]
        });
      }
    });

    return patterns;
  }

  /**
   * Learn keyword patterns from successful content
   */
  private learnKeywordPatterns(successfulContent: AIGeneratedContent[]) {
    const patterns: Array<{
      pattern: string;
      successMetrics: any;
      applicableCategories: string[];
    }> = [];

    // Extract common keywords from successful content
    const keywordFrequency: Record<string, { count: number; categories: Set<string>; avgQuality: number }> = {};

    successfulContent.forEach(item => {
      const keywords = this.extractKeywordsFromContent(item.content);
      keywords.forEach(keyword => {
        if (!keywordFrequency[keyword]) {
          keywordFrequency[keyword] = { count: 0, categories: new Set(), avgQuality: 0 };
        }
        keywordFrequency[keyword].count++;
        keywordFrequency[keyword].categories.add(item.categorization.primaryCategory);
        keywordFrequency[keyword].avgQuality += item.qualityMetrics.score;
      });
    });

    // Convert to patterns
    Object.entries(keywordFrequency).forEach(([keyword, data]) => {
      if (data.count >= 3) { // Keyword appears in at least 3 successful pieces
        patterns.push({
          pattern: `effective_keyword_${keyword}`,
          successMetrics: {
            frequency: data.count,
            averageQuality: data.avgQuality / data.count,
            categories: data.categories.size
          },
          applicableCategories: Array.from(data.categories)
        });
      }
    });

    return patterns.sort((a, b) => b.successMetrics.averageQuality - a.successMetrics.averageQuality).slice(0, 10);
  }

  /**
   * Extract keywords from content
   */
  private extractKeywordsFromContent(content: string): string[] {
    const stopWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'was', 'are', 'were', 'a', 'an'];
    return content.toLowerCase()
      .replace(/[^\w\s]/g, ' ')
      .split(/\s+/)
      .filter(word => word.length > 3 && !stopWords.includes(word))
      .filter((word, index, arr) => arr.indexOf(word) === index); // Remove duplicates
  }

  /**
   * Extract prompt patterns from content
   */
  private extractPromptPatterns(content: AIGeneratedContent[]): string[] {
    return content
      .map(item => item.generationMetadata.prompt)
      .filter(prompt => prompt && prompt.length > 0)
      .reduce((patterns, prompt) => {
        // Extract common prompt structures (simplified)
        const structure = this.analyzePromptStructure(prompt);
        if (structure && !patterns.includes(structure)) {
          patterns.push(structure);
        }
        return patterns;
      }, [] as string[]);
  }

  /**
   * Analyze prompt structure (simplified)
   */
  private analyzePromptStructure(prompt: string): string {
    // Simple pattern extraction - in production, use more sophisticated NLP
    if (prompt.includes('optimize') && prompt.includes('competitor')) {
      return 'competitor_optimization_pattern';
    }
    if (prompt.includes('generate') && prompt.includes('features')) {
      return 'feature_generation_pattern';
    }
    if (prompt.includes('improve') && prompt.includes('keywords')) {
      return 'keyword_improvement_pattern';
    }
    return 'general_pattern';
  }

  /**
   * Calculate optimal content lengths
   */
  private calculateOptimalLengths(successfulContent: AIGeneratedContent[]): Record<string, { min: number; max: number; optimal: number }> {
    const lengthsByType: Record<string, number[]> = {};

    successfulContent.forEach(item => {
      if (!lengthsByType[item.contentType]) {
        lengthsByType[item.contentType] = [];
      }
      lengthsByType[item.contentType].push(item.content.length);
    });

    const optimalLengths: Record<string, { min: number; max: number; optimal: number }> = {};

    Object.entries(lengthsByType).forEach(([type, lengths]) => {
      if (lengths.length >= 3) {
        lengths.sort((a, b) => a - b);
        const q1 = lengths[Math.floor(lengths.length * 0.25)];
        const q3 = lengths[Math.floor(lengths.length * 0.75)];
        const median = lengths[Math.floor(lengths.length * 0.5)];

        optimalLengths[type] = {
          min: q1,
          max: q3,
          optimal: median
        };
      }
    });

    return optimalLengths;
  }

  /**
   * Extract effective keywords from successful content
   */
  private extractEffectiveKeywords(successfulContent: AIGeneratedContent[]): Array<{ keyword: string; effectiveness: number }> {
    const keywordStats: Record<string, { appearances: number; totalQuality: number }> = {};

    successfulContent.forEach(item => {
      const keywords = this.extractKeywordsFromContent(item.content);
      keywords.forEach(keyword => {
        if (!keywordStats[keyword]) {
          keywordStats[keyword] = { appearances: 0, totalQuality: 0 };
        }
        keywordStats[keyword].appearances++;
        keywordStats[keyword].totalQuality += item.qualityMetrics.score;
      });
    });

    return Object.entries(keywordStats)
      .map(([keyword, stats]) => ({
        keyword,
        effectiveness: stats.totalQuality / stats.appearances
      }))
      .filter(item => item.effectiveness >= 75) // Only highly effective keywords
      .sort((a, b) => b.effectiveness - a.effectiveness)
      .slice(0, 20);
  }

  /**
   * Analyze user preferences from feedback data
   */
  private analyzeUserPreferences(content: AIGeneratedContent[]): Record<string, any> {
    const preferences: Record<string, any> = {
      preferredContentStyles: {},
      preferredLengths: {},
      commonPositiveFeedback: [],
      commonNegativeFeedback: []
    };

    content.forEach(item => {
      item.feedbackData.userSelections.forEach(selection => {
        // Analyze positive feedback
        if (selection.applied && selection.userFeedback === 'helpful') {
          const style = item.categorization.contentStyle;
          if (style) {
            preferences.preferredContentStyles[style] = (preferences.preferredContentStyles[style] || 0) + 1;
          }
        }

        // Collect feedback comments
        if (selection.feedbackComment) {
          if (selection.userFeedback === 'helpful') {
            preferences.commonPositiveFeedback.push(selection.feedbackComment);
          } else if (selection.userFeedback === 'not_helpful') {
            preferences.commonNegativeFeedback.push(selection.feedbackComment);
          }
        }
      });
    });

    return preferences;
  }

  /**
   * Clean up low-quality content and optimize storage
   */
  async optimizeContentStorage(): Promise<{
    removedContent: number;
    optimizedContent: number;
    storageReduction: number;
  }> {
    try {
      const contentCollection = collection(db, this.COLLECTION_NAME);
      
      // Get all content for analysis
      const querySnapshot = await getDocs(contentCollection);
      const allContent = querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...this.convertFromFirestoreFormat(doc.data())
      })) as AIGeneratedContent[];

      let removedContent = 0;
      let optimizedContent = 0;

      for (const content of allContent) {
        // Remove content with very low quality and no recent usage
        if (this.shouldRemoveContent(content)) {
          await this.removeContent(content.id!);
          removedContent++;
        }
        // Optimize content that can be improved
        else if (this.shouldOptimizeContent(content)) {
          await this.optimizeContent(content);
          optimizedContent++;
        }
      }

      const storageReduction = removedContent * 0.5; // Estimate KB saved per removed content

      console.log(`Content storage optimized: ${removedContent} removed, ${optimizedContent} optimized`);

      return {
        removedContent,
        optimizedContent,
        storageReduction
      };

    } catch (error) {
      console.error('Failed to optimize content storage:', error);
      throw new Error(`Storage optimization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // Private helper methods

  private categorizeContent(productAttributes: {
    name: string;
    category: string;
    brand?: string;
    price?: number;
    region: JumiaRegion;
  }) {
    // Determine price range based on region-specific thresholds
    const priceRange = this.determinePriceRangeByRegion(productAttributes.price, productAttributes.region);

    // Extract product type from name
    const productType = this.extractProductType(productAttributes.name);
    
    // Determine target audience
    const targetAudience = this.determineTargetAudience(productAttributes.name, productAttributes.category);

    // Extract additional categorization attributes
    const seasonality = this.extractSeasonality(productAttributes.name, productAttributes.category);
    const contentStyle = this.determineContentStyle(productAttributes.name, productAttributes.category);
    const marketSegment = this.determineMarketSegment(productAttributes.brand, priceRange);

    return {
      primaryCategory: productAttributes.category,
      subCategory: this.extractSubCategory(productAttributes.category),
      productType,
      priceRange,
      targetAudience,
      seasonality,
      contentStyle,
      marketSegment,
      region: productAttributes.region,
      brand: productAttributes.brand
    };
  }

  /**
   * Determine price range based on region-specific thresholds
   */
  private determinePriceRangeByRegion(price?: number, region?: JumiaRegion): 'budget' | 'mid-range' | 'premium' {
    if (!price) return 'mid-range';

    // Region-specific price thresholds
    const thresholds: Record<string, { budget: number; premium: number }> = {
      'nigeria': { budget: 50000, premium: 200000 },
      'kenya': { budget: 5000, premium: 20000 },
      'uganda': { budget: 180000, premium: 720000 },
      'ivory_coast': { budget: 30000, premium: 120000 },
      'egypt': { budget: 1500, premium: 6000 },
      'ghana': { budget: 300, premium: 1200 },
      'morocco': { budget: 500, premium: 2000 },
      'algeria': { budget: 6000, premium: 24000 }
    };

    const threshold = thresholds[region || 'nigeria'] || thresholds['nigeria'];

    if (price < threshold.budget) return 'budget';
    if (price > threshold.premium) return 'premium';
    return 'mid-range';
  }

  /**
   * Extract seasonality from product name and category
   */
  private extractSeasonality(productName: string, category: string): 'seasonal' | 'year-round' | 'holiday' {
    const lowerName = productName.toLowerCase();
    const lowerCategory = category.toLowerCase();

    // Seasonal indicators
    const seasonalKeywords = ['summer', 'winter', 'rainy', 'dry', 'christmas', 'valentine', 'eid'];
    const holidayKeywords = ['gift', 'present', 'celebration', 'party', 'wedding'];

    if (seasonalKeywords.some(keyword => lowerName.includes(keyword) || lowerCategory.includes(keyword))) {
      return 'seasonal';
    }

    if (holidayKeywords.some(keyword => lowerName.includes(keyword) || lowerCategory.includes(keyword))) {
      return 'holiday';
    }

    return 'year-round';
  }

  /**
   * Determine content style based on product characteristics
   */
  private determineContentStyle(productName: string, category: string): 'technical' | 'lifestyle' | 'promotional' | 'informative' {
    const lowerName = productName.toLowerCase();
    const lowerCategory = category.toLowerCase();

    // Technical products
    if (lowerCategory.includes('electronics') || lowerCategory.includes('computer') || 
        lowerName.includes('spec') || lowerName.includes('technical')) {
      return 'technical';
    }

    // Lifestyle products
    if (lowerCategory.includes('fashion') || lowerCategory.includes('beauty') || 
        lowerCategory.includes('home') || lowerCategory.includes('sports')) {
      return 'lifestyle';
    }

    // Promotional indicators
    if (lowerName.includes('sale') || lowerName.includes('discount') || lowerName.includes('deal')) {
      return 'promotional';
    }

    return 'informative';
  }

  /**
   * Determine market segment based on brand and price range
   */
  private determineMarketSegment(brand?: string, priceRange?: string): 'mass_market' | 'mid_tier' | 'premium' | 'luxury' {
    const premiumBrands = ['Apple', 'Samsung', 'Sony', 'LG', 'Nike', 'Adidas'];
    const luxuryBrands = ['iPhone', 'MacBook', 'iPad'];

    if (brand && luxuryBrands.some(luxury => brand.toLowerCase().includes(luxury.toLowerCase()))) {
      return 'luxury';
    }

    if (brand && premiumBrands.some(premium => brand.toLowerCase().includes(premium.toLowerCase()))) {
      return 'premium';
    }

    if (priceRange === 'premium') return 'premium';
    if (priceRange === 'mid-range') return 'mid_tier';
    
    return 'mass_market';
  }

  private calculateInitialQualityScore(
    content: string,
    metadata: { confidence: number; basedOnCompetitorData: boolean }
  ): number {
    let score = 50; // Base score

    // Content length scoring
    if (content.length >= 30 && content.length <= 80) score += 15; // Good title length
    if (content.length >= 100 && content.length <= 500) score += 20; // Good description length

    // AI confidence scoring
    score += Math.round(metadata.confidence * 0.3);

    // Competitor data bonus
    if (metadata.basedOnCompetitorData) score += 10;

    // Content quality indicators
    if (this.hasGoodKeywords(content)) score += 10;
    if (this.hasProperFormatting(content)) score += 5;

    return Math.min(100, Math.max(0, score));
  }

  private selectRecommendedContent(
    content: AIGeneratedContent[],
    request: ContentRetrievalRequest
  ): AIGeneratedContent | undefined {
    if (content.length === 0) return undefined;

    // Score content based on multiple factors
    const scoredContent = content.map(c => ({
      content: c,
      score: this.calculateRecommendationScore(c, request)
    }));

    // Sort by score and return the best match
    scoredContent.sort((a, b) => b.score - a.score);
    return scoredContent[0].content;
  }

  private calculateRecommendationScore(
    content: AIGeneratedContent,
    request: ContentRetrievalRequest
  ): number {
    let score = content.qualityMetrics.score;

    // Brand match bonus
    if (request.productAttributes.brand && 
        content.productAttributes.brand === request.productAttributes.brand) {
      score += 15;
    }

    // Price range match bonus
    if (request.productAttributes.priceRange && 
        content.categorization.priceRange === request.productAttributes.priceRange) {
      score += 10;
    }

    // Reuse success bonus
    if (content.reuseMetrics.successfulReuses > 0) {
      score += Math.min(20, content.reuseMetrics.successfulReuses * 2);
    }

    // Recent usage bonus
    if (content.reuseMetrics.lastReusedAt) {
      const daysSinceLastUse = (Date.now() - content.reuseMetrics.lastReusedAt.getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceLastUse < 7) score += 5;
    }

    return score;
  }

  private async updateContentQualityMetrics(contentId: string, updates: any): Promise<void> {
    const contentDoc = doc(db, this.COLLECTION_NAME, contentId);
    await updateDoc(contentDoc, updates);

    // Recalculate derived metrics
    await this.recalculateQualityScore(contentId);
    await this.recalculateConversionRate(contentId);
  }

  /**
   * Recalculate quality score based on current metrics
   */
  private async recalculateQualityScore(contentId: string): Promise<void> {
    try {
      const contentDoc = doc(db, this.COLLECTION_NAME, contentId);
      const docSnap = await getDoc(contentDoc);
      
      if (!docSnap.exists()) return;
      
      const data = docSnap.data();
      const metrics = data.qualityMetrics;
      
      let newScore = 50; // Base score
      
      // Selection rate scoring (0-25 points)
      if (metrics.impressionCount > 0) {
        const selectionRate = metrics.selectionCount / metrics.impressionCount;
        newScore += Math.round(selectionRate * 25);
      }
      
      // Application rate scoring (0-25 points)
      if (metrics.selectionCount > 0) {
        const applicationRate = metrics.applicationCount / metrics.selectionCount;
        newScore += Math.round(applicationRate * 25);
      }
      
      // User rating scoring (0-20 points)
      if (metrics.userRating) {
        newScore += Math.round((metrics.userRating / 5) * 20);
      }
      
      // Reuse success scoring (0-10 points)
      const reuseMetrics = data.reuseMetrics;
      if (reuseMetrics.timesReused > 0) {
        const reuseSuccessRate = reuseMetrics.successfulReuses / reuseMetrics.timesReused;
        newScore += Math.round(reuseSuccessRate * 10);
      }
      
      // Ensure score is within bounds
      newScore = Math.min(100, Math.max(0, newScore));
      
      await updateDoc(contentDoc, {
        'qualityMetrics.score': newScore,
        updatedAt: Timestamp.fromDate(new Date())
      });
      
    } catch (error) {
      console.error('Failed to recalculate quality score:', error);
    }
  }

  /**
   * Recalculate conversion rate
   */
  private async recalculateConversionRate(contentId: string): Promise<void> {
    try {
      const contentDoc = doc(db, this.COLLECTION_NAME, contentId);
      const docSnap = await getDoc(contentDoc);
      
      if (!docSnap.exists()) return;
      
      const data = docSnap.data();
      const metrics = data.qualityMetrics;
      
      const conversionRate = metrics.impressionCount > 0 
        ? metrics.applicationCount / metrics.impressionCount 
        : 0;
      
      await updateDoc(contentDoc, {
        'qualityMetrics.conversionRate': conversionRate,
        updatedAt: Timestamp.fromDate(new Date())
      });
      
    } catch (error) {
      console.error('Failed to recalculate conversion rate:', error);
    }
  }

  /**
   * Update user satisfaction score
   */
  private async updateUserSatisfactionScore(contentId: string, rating: number): Promise<void> {
    try {
      const contentDoc = doc(db, this.COLLECTION_NAME, contentId);
      const docSnap = await getDoc(contentDoc);
      
      if (!docSnap.exists()) return;
      
      const data = docSnap.data();
      const reuseMetrics = data.reuseMetrics;
      
      // Calculate new average satisfaction
      const currentAvg = reuseMetrics.averageUserSatisfaction || 0;
      const currentCount = reuseMetrics.satisfactionRatingCount || 0;
      const newCount = currentCount + 1;
      const newAvg = ((currentAvg * currentCount) + rating) / newCount;
      
      await updateDoc(contentDoc, {
        'reuseMetrics.averageUserSatisfaction': newAvg,
        'reuseMetrics.satisfactionRatingCount': newCount,
        updatedAt: Timestamp.fromDate(new Date())
      });
      
    } catch (error) {
      console.error('Failed to update user satisfaction score:', error);
    }
  }

  /**
   * Record performance metric for analytics
   */
  private async recordPerformanceMetric(
    contentId: string, 
    action: string, 
    feedback: ContentFeedback
  ): Promise<void> {
    try {
      const performanceMetric: PerformanceMetric = {
        metricType: this.getMetricType(action),
        value: this.getMetricValue(action, feedback),
        measuredAt: new Date(),
        context: {
          contentId,
          userId: feedback.userId,
          productCategory: feedback.contextData.category,
          region: feedback.contextData.region,
          userFeedback: feedback.feedback
        }
      };

      const contentDoc = doc(db, this.COLLECTION_NAME, contentId);
      const docSnap = await getDoc(contentDoc);
      
      if (docSnap.exists()) {
        const data = docSnap.data();
        const existingMetrics = data.feedbackData?.performanceMetrics || [];
        
        await updateDoc(contentDoc, {
          'feedbackData.performanceMetrics': [...existingMetrics, performanceMetric],
          updatedAt: Timestamp.fromDate(new Date())
        });
      }
      
    } catch (error) {
      console.error('Failed to record performance metric:', error);
    }
  }

  /**
   * Get metric type from action
   */
  private getMetricType(action: string): 'selection_rate' | 'application_rate' | 'user_satisfaction' | 'conversion_impact' {
    switch (action) {
      case 'selected': return 'selection_rate';
      case 'applied': return 'application_rate';
      case 'rated': return 'user_satisfaction';
      default: return 'conversion_impact';
    }
  }

  /**
   * Get metric value from action and feedback
   */
  private getMetricValue(action: string, feedback: ContentFeedback): number {
    switch (action) {
      case 'selected': return 1;
      case 'applied': return 1;
      case 'dismissed': return 0;
      case 'rated': return feedback.rating || 0;
      default: return 0;
    }
  }

  private generateImprovementOpportunities(content: AIGeneratedContent[]): string[] {
    const opportunities: string[] = [];

    // Analyze common issues
    const lowQualityContent = content.filter(c => c.qualityMetrics.score < 70);
    if (lowQualityContent.length > content.length * 0.3) {
      opportunities.push('Consider improving AI prompt engineering to increase content quality');
    }

    const lowReuseContent = content.filter(c => c.reuseMetrics.timesReused === 0);
    if (lowReuseContent.length > content.length * 0.5) {
      opportunities.push('Focus on creating more reusable content patterns');
    }

    const lowConversionContent = content.filter(c => c.qualityMetrics.conversionRate < 0.1);
    if (lowConversionContent.length > content.length * 0.4) {
      opportunities.push('Improve content relevance to increase user application rates');
    }

    // Analyze user satisfaction
    const lowSatisfactionContent = content.filter(c => 
      c.reuseMetrics.averageUserSatisfaction > 0 && c.reuseMetrics.averageUserSatisfaction < 3
    );
    if (lowSatisfactionContent.length > content.length * 0.2) {
      opportunities.push('Address user satisfaction issues by analyzing feedback comments');
    }

    // Analyze content freshness
    const staleContent = content.filter(c => {
      const daysSinceCreation = (Date.now() - c.createdAt.getTime()) / (1000 * 60 * 60 * 24);
      return daysSinceCreation > 90 && c.reuseMetrics.timesReused === 0;
    });
    if (staleContent.length > content.length * 0.3) {
      opportunities.push('Clean up stale content that has not been reused in 90+ days');
    }

    return opportunities;
  }

  /**
   * Analyze feedback patterns for insights
   */
  private analyzeFeedbackPatterns(content: AIGeneratedContent[], days: number) {
    const totalSelections = content.reduce((sum, c) => sum + c.qualityMetrics.selectionCount, 0);
    const totalApplications = content.reduce((sum, c) => sum + c.qualityMetrics.applicationCount, 0);
    
    const selectionToApplicationRate = totalSelections > 0 ? totalApplications / totalSelections : 0;

    // Calculate satisfaction trends (simplified - in real implementation, you'd group by date)
    const satisfactionData = content
      .filter(c => c.reuseMetrics.averageUserSatisfaction > 0)
      .map(c => ({
        satisfaction: c.reuseMetrics.averageUserSatisfaction,
        date: c.createdAt
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime());

    const userSatisfactionTrends = this.groupSatisfactionByWeek(satisfactionData, days);

    // Analyze feedback themes from comments
    const commonFeedbackThemes = this.extractFeedbackThemes(content);

    return {
      selectionToApplicationRate,
      userSatisfactionTrends,
      commonFeedbackThemes
    };
  }

  /**
   * Analyze content effectiveness patterns
   */
  private analyzeContentEffectiveness(content: AIGeneratedContent[]) {
    // Identify high-performing patterns
    const highPerformingContent = content.filter(c => 
      c.qualityMetrics.score >= 80 && 
      c.reuseMetrics.timesReused >= 3 &&
      c.reuseMetrics.averageUserSatisfaction >= 4
    );

    const highPerformingPatterns = this.identifySuccessPatterns(highPerformingContent);

    // Identify underperforming areas
    const underperformingAreas = this.identifyUnderperformingAreas(content);

    // Generate improvement recommendations
    const recommendedImprovements = this.generateContentImprovementRecommendations(content);

    return {
      highPerformingPatterns,
      underperformingAreas,
      recommendedImprovements
    };
  }

  /**
   * Group satisfaction data by week
   */
  private groupSatisfactionByWeek(satisfactionData: Array<{ satisfaction: number; date: Date }>, days: number) {
    const weeks: Array<{ date: string; satisfaction: number }> = [];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    // Group by week and calculate average satisfaction
    const weeklyData: Record<string, { total: number; count: number }> = {};

    satisfactionData.forEach(item => {
      if (item.date >= startDate) {
        const weekStart = new Date(item.date);
        weekStart.setDate(weekStart.getDate() - weekStart.getDay()); // Start of week
        const weekKey = weekStart.toISOString().split('T')[0];

        if (!weeklyData[weekKey]) {
          weeklyData[weekKey] = { total: 0, count: 0 };
        }
        weeklyData[weekKey].total += item.satisfaction;
        weeklyData[weekKey].count += 1;
      }
    });

    // Convert to array format
    Object.entries(weeklyData).forEach(([date, data]) => {
      weeks.push({
        date,
        satisfaction: data.total / data.count
      });
    });

    return weeks.sort((a, b) => a.date.localeCompare(b.date));
  }

  /**
   * Extract common feedback themes from user comments
   */
  private extractFeedbackThemes(content: AIGeneratedContent[]) {
    const themes: Record<string, number> = {};

    content.forEach(item => {
      item.feedbackData.userSelections.forEach(selection => {
        if (selection.feedbackComment) {
          // Simple keyword extraction (in production, use NLP)
          const keywords = this.extractKeywordsFromFeedback(selection.feedbackComment);
          keywords.forEach(keyword => {
            themes[keyword] = (themes[keyword] || 0) + 1;
          });
        }
      });
    });

    return Object.entries(themes)
      .map(([theme, frequency]) => ({ theme, frequency }))
      .sort((a, b) => b.frequency - a.frequency)
      .slice(0, 10); // Top 10 themes
  }

  /**
   * Extract keywords from feedback comments
   */
  private extractKeywordsFromFeedback(comment: string): string[] {
    const commonWords = ['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'is', 'was', 'are', 'were'];
    const words = comment.toLowerCase()
      .replace(/[^\w\s]/g, '')
      .split(/\s+/)
      .filter(word => word.length > 3 && !commonWords.includes(word));

    return [...new Set(words)]; // Remove duplicates
  }

  /**
   * Identify success patterns in high-performing content
   */
  private identifySuccessPatterns(highPerformingContent: AIGeneratedContent[]) {
    const patterns: Array<{ pattern: string; successRate: number }> = [];

    // Analyze content style patterns
    const styleGroups = this.groupBy(highPerformingContent, c => c.categorization.contentStyle);
    Object.entries(styleGroups).forEach(([style, items]) => {
      if (items.length >= 3) {
        const avgSuccessRate = items.reduce((sum, item) => 
          sum + (item.qualityMetrics.applicationCount / Math.max(1, item.qualityMetrics.impressionCount)), 0
        ) / items.length;
        
        patterns.push({
          pattern: `${style} content style`,
          successRate: avgSuccessRate
        });
      }
    });

    // Analyze length patterns for titles/descriptions
    const lengthPatterns = this.analyzeLengthPatterns(highPerformingContent);
    patterns.push(...lengthPatterns);

    return patterns.sort((a, b) => b.successRate - a.successRate).slice(0, 5);
  }

  /**
   * Identify underperforming areas
   */
  private identifyUnderperformingAreas(content: AIGeneratedContent[]) {
    const areas: Array<{ area: string; issueDescription: string }> = [];

    // Analyze by category
    const categoryGroups = this.groupBy(content, c => c.categorization.primaryCategory);
    Object.entries(categoryGroups).forEach(([category, items]) => {
      const avgQuality = items.reduce((sum, item) => sum + item.qualityMetrics.score, 0) / items.length;
      if (avgQuality < 60 && items.length >= 5) {
        areas.push({
          area: `${category} category`,
          issueDescription: `Average quality score of ${avgQuality.toFixed(1)} is below threshold`
        });
      }
    });

    // Analyze by content type
    const typeGroups = this.groupBy(content, c => c.contentType);
    Object.entries(typeGroups).forEach(([type, items]) => {
      const avgConversion = items.reduce((sum, item) => sum + item.qualityMetrics.conversionRate, 0) / items.length;
      if (avgConversion < 0.1 && items.length >= 10) {
        areas.push({
          area: `${type} content type`,
          issueDescription: `Low conversion rate of ${(avgConversion * 100).toFixed(1)}%`
        });
      }
    });

    return areas;
  }

  /**
   * Generate content improvement recommendations
   */
  private generateContentImprovementRecommendations(content: AIGeneratedContent[]) {
    const recommendations: Array<{ improvement: string; expectedImpact: string }> = [];

    // Analyze successful vs unsuccessful content
    const successful = content.filter(c => c.qualityMetrics.score >= 80);
    const unsuccessful = content.filter(c => c.qualityMetrics.score < 60);

    if (successful.length > 0 && unsuccessful.length > 0) {
      recommendations.push({
        improvement: 'Apply successful content patterns to underperforming categories',
        expectedImpact: 'Could improve average quality score by 15-25 points'
      });
    }

    // Check for content freshness issues
    const staleContent = content.filter(c => {
      const daysSinceUpdate = (Date.now() - c.updatedAt.getTime()) / (1000 * 60 * 60 * 24);
      return daysSinceUpdate > 60 && c.reuseMetrics.timesReused === 0;
    });

    if (staleContent.length > content.length * 0.2) {
      recommendations.push({
        improvement: 'Implement automated content refresh for unused items',
        expectedImpact: 'Reduce storage costs and improve content relevance'
      });
    }

    // Check for user feedback integration
    const contentWithFeedback = content.filter(c => c.feedbackData.userSelections.length > 0);
    if (contentWithFeedback.length < content.length * 0.5) {
      recommendations.push({
        improvement: 'Increase user feedback collection and integration',
        expectedImpact: 'Better understanding of user preferences and content effectiveness'
      });
    }

    return recommendations;
  }

  /**
   * Analyze length patterns in content
   */
  private analyzeLengthPatterns(content: AIGeneratedContent[]) {
    const patterns: Array<{ pattern: string; successRate: number }> = [];

    // Group by content length ranges
    const lengthGroups = {
      'short': content.filter(c => c.content.length <= 50),
      'medium': content.filter(c => c.content.length > 50 && c.content.length <= 150),
      'long': content.filter(c => c.content.length > 150)
    };

    Object.entries(lengthGroups).forEach(([length, items]) => {
      if (items.length >= 3) {
        const avgSuccessRate = items.reduce((sum, item) => 
          sum + (item.qualityMetrics.applicationCount / Math.max(1, item.qualityMetrics.impressionCount)), 0
        ) / items.length;
        
        patterns.push({
          pattern: `${length} content length`,
          successRate: avgSuccessRate
        });
      }
    });

    return patterns;
  }

  /**
   * Group array by key function
   */
  private groupBy<T>(array: T[], keyFn: (item: T) => string): Record<string, T[]> {
    return array.reduce((groups, item) => {
      const key = keyFn(item);
      if (!groups[key]) {
        groups[key] = [];
      }
      groups[key].push(item);
      return groups;
    }, {} as Record<string, T[]>);
  }

  private shouldRemoveContent(content: AIGeneratedContent): boolean {
    const daysSinceCreation = (Date.now() - content.createdAt.getTime()) / (1000 * 60 * 60 * 24);
    
    return (
      content.qualityMetrics.score < 40 && // Very low quality
      content.reuseMetrics.timesReused === 0 && // Never reused
      daysSinceCreation > 30 // Older than 30 days
    );
  }

  private shouldOptimizeContent(content: AIGeneratedContent): boolean {
    return (
      content.qualityMetrics.score < 70 && // Room for improvement
      content.reuseMetrics.timesReused > 0 // Has been used
    );
  }

  private async removeContent(contentId: string): Promise<void> {
    // Implementation would delete the document
    // For now, we'll just log it
    console.log(`Would remove content: ${contentId}`);
  }

  private async optimizeContent(content: AIGeneratedContent): Promise<void> {
    // Implementation would update content to improve quality
    // For now, we'll just log it
    console.log(`Would optimize content: ${content.id}`);
  }

  // Utility methods for content analysis
  private extractProductType(productName: string): string {
    const types = ['phone', 'laptop', 'tablet', 'headphones', 'speaker', 'watch', 'camera'];
    const lowerName = productName.toLowerCase();
    
    for (const type of types) {
      if (lowerName.includes(type)) return type;
    }
    
    return 'general';
  }

  private extractSubCategory(category: string): string {
    // Simple subcategory extraction logic
    const subcategories: Record<string, string> = {
      'Electronics': 'Consumer Electronics',
      'Fashion': 'Clothing & Accessories',
      'Home & Garden': 'Home Improvement',
      'Sports': 'Fitness & Recreation'
    };
    
    return subcategories[category] || category;
  }

  private determineTargetAudience(productName: string, category: string): string {
    const lowerName = productName.toLowerCase();
    
    if (lowerName.includes('gaming') || lowerName.includes('gamer')) return 'gamers';
    if (lowerName.includes('professional') || lowerName.includes('business')) return 'professionals';
    if (lowerName.includes('kids') || lowerName.includes('children')) return 'children';
    if (category === 'Fashion') return 'fashion-conscious';
    
    return 'general';
  }

  private hasGoodKeywords(content: string): boolean {
    const goodKeywords = ['premium', 'quality', 'professional', 'advanced', 'high-performance'];
    const lowerContent = content.toLowerCase();
    return goodKeywords.some(keyword => lowerContent.includes(keyword));
  }

  private hasProperFormatting(content: string): boolean {
    // Check for proper capitalization, no excessive punctuation, etc.
    return (
      content.charAt(0) === content.charAt(0).toUpperCase() && // Starts with capital
      !content.includes('!!!') && // No excessive punctuation
      content.trim() === content // No leading/trailing whitespace
    );
  }

  private convertToFirestoreFormat(data: any): any {
    const converted = { ...data };
    
    // Convert Date objects to Firestore Timestamps
    if (converted.createdAt instanceof Date) {
      converted.createdAt = Timestamp.fromDate(converted.createdAt);
    }
    if (converted.updatedAt instanceof Date) {
      converted.updatedAt = Timestamp.fromDate(converted.updatedAt);
    }
    if (converted.generationMetadata?.generatedAt instanceof Date) {
      converted.generationMetadata.generatedAt = Timestamp.fromDate(converted.generationMetadata.generatedAt);
    }
    if (converted.reuseMetrics?.lastReusedAt instanceof Date) {
      converted.reuseMetrics.lastReusedAt = Timestamp.fromDate(converted.reuseMetrics.lastReusedAt);
    }
    
    return converted;
  }

  private convertFromFirestoreFormat(data: any): any {
    const converted = { ...data };
    
    // Convert Firestore Timestamps to Date objects
    if (converted.createdAt?.toDate) {
      converted.createdAt = converted.createdAt.toDate();
    }
    if (converted.updatedAt?.toDate) {
      converted.updatedAt = converted.updatedAt.toDate();
    }
    if (converted.generationMetadata?.generatedAt?.toDate) {
      converted.generationMetadata.generatedAt = converted.generationMetadata.generatedAt.toDate();
    }
    if (converted.reuseMetrics?.lastReusedAt?.toDate) {
      converted.reuseMetrics.lastReusedAt = converted.reuseMetrics.lastReusedAt.toDate();
    }
    
    return converted;
  }
}

export const aiContentStorageService = new AIContentStorageService();