/**
 * Category Refinement Service
 * Provides AI-powered category suggestions and refinement recommendations
 */

class CategoryRefinementService {
  constructor() {
    this.apiBaseUrl = 'http://localhost:3000/api';
    this.cache = new Map();
    this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
    this.confidenceThreshold = 60; // Minimum confidence for suggestions
    
    console.log('[CategoryRefinementService] Initialized');
  }

  /**
   * Analyzes current product data and suggests better categories
   * @param {Object} productData - Current product form data
   * @param {string} currentCategory - Currently selected category
   * @param {string} region - User's region/marketplace
   * @returns {Promise<Object>} Category suggestions with confidence scores
   */
  async suggestCategories(productData, currentCategory, region = 'KE') {
    try {
      console.log('[CategoryRefinementService] Generating category suggestions...');
      
      // Check cache first
      const cacheKey = this.generateCacheKey(productData, currentCategory, region);
      const cached = this.getFromCache(cacheKey);
      if (cached) {
        console.log('[CategoryRefinementService] Returning cached suggestions');
        return cached;
      }

      // Validate input data
      if (!productData || Object.keys(productData).length === 0) {
        throw new Error('Product data is required for category suggestions');
      }

      // Prepare request payload
      const requestData = {
        userProduct: this.sanitizeProductData(productData),
        currentCategory: currentCategory || null,
        region: region
      };

      // Make API request
      const response = await this.makeApiRequest('/category-suggestions', requestData);
      
      if (!response.success) {
        throw new Error(response.error || 'Failed to generate category suggestions');
      }

      // Process and validate suggestions
      const processedSuggestions = this.processSuggestions(response.data);
      
      // Cache the results
      this.setCache(cacheKey, processedSuggestions);
      
      console.log(`[CategoryRefinementService] Generated ${processedSuggestions.suggestions.length} category suggestions`);
      return processedSuggestions;

    } catch (error) {
      console.error('[CategoryRefinementService] Error generating suggestions:', error);
      
      // Return fallback suggestions
      return this.getFallbackSuggestions(currentCategory);
    }
  }

  /**
   * Validates if current category is optimal for the product
   * @param {Object} productData - Current product form data
   * @param {string} currentCategory - Currently selected category
   * @param {string} region - User's region/marketplace
   * @returns {Promise<Object>} Validation result with refinement recommendations
   */
  async validateCategory(productData, currentCategory, region = 'NG') {
    try {
      console.log('[CategoryRefinementService] Validating current category...');
      
      if (!currentCategory) {
        return {
          isOptimal: false,
          confidence: 0,
          reasoning: 'No category selected',
          needsRefinement: true,
          suggestions: await this.suggestCategories(productData, null, region)
        };
      }

      // Get category suggestions
      const suggestions = await this.suggestCategories(productData, currentCategory, region);
      
      // Find current category in suggestions
      const currentCategorySuggestion = suggestions.suggestions.find(
        s => s.categoryId === currentCategory || s.categoryName === currentCategory
      );

      if (!currentCategorySuggestion) {
        return {
          isOptimal: false,
          confidence: 30,
          reasoning: 'Current category not found in top suggestions',
          needsRefinement: true,
          suggestions: suggestions
        };
      }

      // Check if current category has high confidence
      const isOptimal = currentCategorySuggestion.confidence >= this.confidenceThreshold;
      
      return {
        isOptimal: isOptimal,
        confidence: currentCategorySuggestion.confidence,
        reasoning: currentCategorySuggestion.reasoning,
        needsRefinement: !isOptimal,
        suggestions: isOptimal ? null : suggestions
      };

    } catch (error) {
      console.error('[CategoryRefinementService] Error validating category:', error);
      
      return {
        isOptimal: true, // Assume current is fine if validation fails
        confidence: 50,
        reasoning: 'Unable to validate category',
        needsRefinement: false,
        suggestions: null
      };
    }
  }

  /**
   * Gets category refinement recommendations based on product attributes
   * @param {Object} productData - Current product form data
   * @param {string} currentCategory - Currently selected category
   * @param {string} region - User's region/marketplace
   * @returns {Promise<Array>} Array of refinement recommendations
   */
  async getRefinementRecommendations(productData, currentCategory, region = 'NG') {
    try {
      console.log('[CategoryRefinementService] Getting refinement recommendations...');
      
      const validation = await this.validateCategory(productData, currentCategory, region);
      
      if (!validation.needsRefinement) {
        return [];
      }

      // Generate refinement recommendations
      const recommendations = [];
      
      if (validation.suggestions && validation.suggestions.suggestions) {
        // Get top 3 alternative categories
        const alternatives = validation.suggestions.suggestions
          .filter(s => !s.isCurrentCategory && s.confidence > this.confidenceThreshold)
          .slice(0, 3);

        for (const alt of alternatives) {
          recommendations.push({
            type: 'category_change',
            priority: this.calculatePriority(alt.confidence, validation.confidence),
            title: `Consider "${alt.categoryName}" category`,
            description: alt.reasoning,
            confidence: alt.confidence,
            action: {
              type: 'change_category',
              categoryId: alt.categoryId,
              categoryName: alt.categoryName
            }
          });
        }
      }

      // Add general refinement suggestions
      if (validation.confidence < 40) {
        recommendations.push({
          type: 'data_improvement',
          priority: 'high',
          title: 'Add more product details',
          description: 'Adding brand, model, or specifications can help improve category suggestions',
          confidence: 80,
          action: {
            type: 'improve_data',
            suggestions: this.getDataImprovementSuggestions(productData)
          }
        });
      }

      console.log(`[CategoryRefinementService] Generated ${recommendations.length} refinement recommendations`);
      return recommendations;

    } catch (error) {
      console.error('[CategoryRefinementService] Error getting refinement recommendations:', error);
      return [];
    }
  }

  /**
   * Sanitizes product data for API request
   * @param {Object} productData - Raw product data
   * @returns {Object} Sanitized product data
   */
  sanitizeProductData(productData) {
    const sanitized = {};
    
    // Map common field names
    const fieldMapping = {
      title: ['title', 'name', 'productName', 'product_name'],
      description: ['description', 'desc', 'productDescription', 'product_description'],
      price: ['price', 'cost', 'amount', 'globalPrice', 'global_price'],
      brand: ['brand', 'manufacturer', 'brandName', 'brand_name'],
      model: ['model', 'modelNumber', 'model_number'],
      color: ['color', 'colour', 'colorName', 'color_name'],
      category: ['category', 'productCategory', 'product_category'],
      size: ['size', 'dimensions', 'productSize', 'product_size'],
      weight: ['weight', 'productWeight', 'product_weight']
    };

    // Extract and normalize data
    for (const [standardField, possibleFields] of Object.entries(fieldMapping)) {
      for (const field of possibleFields) {
        if (productData[field] && !sanitized[standardField]) {
          sanitized[standardField] = productData[field];
          break;
        }
      }
    }

    // Ensure we have at least name/title
    if (!sanitized.title && !sanitized.name) {
      sanitized.name = 'Unknown Product';
    }

    return sanitized;
  }

  /**
   * Processes API response suggestions
   * @param {Object} apiResponse - Raw API response data
   * @returns {Object} Processed suggestions
   */
  processSuggestions(apiResponse) {
    const processed = {
      suggestions: [],
      currentCategory: apiResponse.currentCategory,
      analysis: apiResponse.analysis || {},
      timestamp: Date.now()
    };

    if (apiResponse.suggestions && Array.isArray(apiResponse.suggestions)) {
      processed.suggestions = apiResponse.suggestions.map(suggestion => ({
        categoryId: suggestion.categoryId,
        categoryName: suggestion.categoryName,
        confidence: Math.round(suggestion.confidence || 0),
        reasoning: suggestion.reasoning || 'AI-generated suggestion',
        isCurrentCategory: suggestion.isCurrentCategory || false,
        metadata: {
          source: 'api',
          timestamp: Date.now()
        }
      }));
    }

    return processed;
  }

  /**
   * Calculates priority level for recommendations
   * @param {number} suggestionConfidence - Confidence of the suggestion
   * @param {number} currentConfidence - Confidence of current category
   * @returns {string} Priority level
   */
  calculatePriority(suggestionConfidence, currentConfidence) {
    const confidenceDiff = suggestionConfidence - currentConfidence;
    
    if (confidenceDiff > 30) return 'high';
    if (confidenceDiff > 15) return 'medium';
    return 'low';
  }

  /**
   * Gets data improvement suggestions
   * @param {Object} productData - Current product data
   * @returns {Array} Array of improvement suggestions
   */
  getDataImprovementSuggestions(productData) {
    const suggestions = [];
    
    if (!productData.brand) {
      suggestions.push('Add product brand information');
    }
    if (!productData.model) {
      suggestions.push('Include model number or version');
    }
    if (!productData.description || productData.description.length < 50) {
      suggestions.push('Provide a more detailed product description');
    }
    if (!productData.color) {
      suggestions.push('Specify product color if applicable');
    }
    
    return suggestions;
  }

  /**
   * Gets fallback suggestions when API fails
   * @param {string} currentCategory - Current category
   * @returns {Object} Fallback suggestions
   */
  getFallbackSuggestions(currentCategory) {
    console.log('[CategoryRefinementService] Providing fallback suggestions');
    
    return {
      suggestions: [
        {
          categoryId: 'electronics',
          categoryName: 'Electronics',
          confidence: 60,
          reasoning: 'General electronics category',
          isCurrentCategory: currentCategory === 'electronics'
        },
        {
          categoryId: 'fashion',
          categoryName: 'Fashion',
          confidence: 55,
          reasoning: 'General fashion category',
          isCurrentCategory: currentCategory === 'fashion'
        },
        {
          categoryId: 'home',
          categoryName: 'Home & Garden',
          confidence: 50,
          reasoning: 'General home category',
          isCurrentCategory: currentCategory === 'home'
        }
      ],
      currentCategory: currentCategory,
      analysis: {
        fallback: true,
        reason: 'API unavailable'
      },
      timestamp: Date.now()
    };
  }

  /**
   * Makes API request to the dashboard
   * @param {string} endpoint - API endpoint
   * @param {Object} data - Request data
   * @returns {Promise<Object>} API response
   */
  async makeApiRequest(endpoint, data) {
    const url = `${this.apiBaseUrl}${endpoint}`;
    
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      throw new Error(`API request failed: ${response.status} ${response.statusText}`);
    }

    return await response.json();
  }

  /**
   * Generates cache key for suggestions
   * @param {Object} productData - Product data
   * @param {string} currentCategory - Current category
   * @param {string} region - Region
   * @returns {string} Cache key
   */
  generateCacheKey(productData, currentCategory, region) {
    const dataHash = JSON.stringify({
      title: productData.title || productData.name,
      brand: productData.brand,
      category: currentCategory,
      region: region
    });
    
    return `category_suggestions_${btoa(dataHash).slice(0, 16)}`;
  }

  /**
   * Gets data from cache
   * @param {string} key - Cache key
   * @returns {Object|null} Cached data or null
   */
  getFromCache(key) {
    const cached = this.cache.get(key);
    if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
      return cached.data;
    }
    
    if (cached) {
      this.cache.delete(key);
    }
    
    return null;
  }

  /**
   * Sets data in cache
   * @param {string} key - Cache key
   * @param {Object} data - Data to cache
   */
  setCache(key, data) {
    this.cache.set(key, {
      data: data,
      timestamp: Date.now()
    });
  }

  /**
   * Clears the cache
   */
  clearCache() {
    this.cache.clear();
    console.log('[CategoryRefinementService] Cache cleared');
  }

  /**
   * Destroys the service and cleans up resources
   */
  destroy() {
    this.clearCache();
    console.log('[CategoryRefinementService] Service destroyed');
  }
}

// Export the class
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CategoryRefinementService;
} else {
  window.CategoryRefinementService = CategoryRefinementService;
}