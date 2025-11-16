/**
 * SKU Generator Service
 * Generates multiple SKU pattern suggestions based on product attributes with uniqueness validation
 */

/**
 * SKUGenerator class for generating intelligent SKU patterns
 */
class SKUGenerator {
  constructor() {
    this.generatedSKUs = new Set();
    this.skuPatterns = this.initializeSKUPatterns();
    this.reservedPrefixes = this.initializeReservedPrefixes();
    this.maxSKULength = 20;
    this.minSKULength = 6;
  }

  /**
   * Initialize SKU generation patterns
   * @returns {Array} Array of SKU pattern configurations
   */
  initializeSKUPatterns() {
    return [
      {
        name: 'Brand-Model-Color',
        pattern: '{BRAND}-{MODEL}-{COLOR}',
        description: 'Brand code + Model + Color code',
        priority: 1,
        example: 'SAM-A54-BLK'
      },
      {
        name: 'Brand-Category-Sequence',
        pattern: '{BRAND}-{CATEGORY}-{SEQUENCE}',
        description: 'Brand code + Category + Sequential number',
        priority: 2,
        example: 'SAM-ELEC-001'
      },
      {
        name: 'Category-Brand-Model',
        pattern: '{CATEGORY}-{BRAND}-{MODEL}',
        description: 'Category + Brand code + Model',
        priority: 3,
        example: 'ELEC-SAM-A54'
      },
      {
        name: 'Brand-Model-Size-Color',
        pattern: '{BRAND}-{MODEL}-{SIZE}-{COLOR}',
        description: 'Brand code + Model + Size + Color code',
        priority: 4,
        example: 'SAM-A54-128-BLK'
      },
      {
        name: 'Alphanumeric-Hash',
        pattern: '{BRAND}{MODEL}{HASH}',
        description: 'Brand + Model + Random hash',
        priority: 5,
        example: 'SAMA54X7K'
      },
      {
        name: 'Timestamp-Based',
        pattern: '{BRAND}-{TIMESTAMP}-{HASH}',
        description: 'Brand code + Timestamp + Hash',
        priority: 6,
        example: 'SAM-2024-A7X'
      },
      {
        name: 'Simple-Sequential',
        pattern: '{PREFIX}-{SEQUENCE}',
        description: 'Simple prefix + Sequential number',
        priority: 7,
        example: 'PROD-001234'
      }
    ];
  }

  /**
   * Initialize reserved prefixes to avoid conflicts
   * @returns {Set} Set of reserved prefixes
   */
  initializeReservedPrefixes() {
    return new Set([
      'ADMIN', 'TEST', 'TEMP', 'NULL', 'VOID', 'ERROR',
      'SYSTEM', 'ROOT', 'USER', 'GUEST', 'PUBLIC'
    ]);
  }

  /**
   * Generate multiple SKU suggestions based on product attributes
   * @param {Object} attributes - Product attributes from ProductAttributeExtractor
   * @param {Object} options - Generation options
   * @returns {Promise<Array>} Array of SKU suggestions
   */
  async generateSKUSuggestions(attributes, options = {}) {
    try {
      console.log('[SKUGenerator] Starting SKU generation with attributes:', attributes);
      
      const suggestions = [];
      const maxSuggestions = options.maxSuggestions || 5;
      const includeSequential = options.includeSequential !== false;
      
      // Prepare attribute codes
      const attributeCodes = this.prepareAttributeCodes(attributes);
      
      // Generate SKUs using different patterns
      for (const pattern of this.skuPatterns) {
        if (suggestions.length >= maxSuggestions) break;
        
        const sku = await this.generateSKUFromPattern(pattern, attributeCodes, attributes);
        if (sku && this.validateSKU(sku) && !this.isDuplicate(sku)) {
          suggestions.push({
            sku: sku,
            pattern: pattern.name,
            description: pattern.description,
            example: pattern.example,
            confidence: this.calculateSKUConfidence(sku, pattern, attributes),
            uniqueness: this.calculateUniqueness(sku),
            reasoning: this.generateReasoning(pattern, attributes)
          });
          
          this.generatedSKUs.add(sku);
        }
      }
      
      // Add sequential fallback if needed
      if (suggestions.length < maxSuggestions && includeSequential) {
        const sequentialSKUs = await this.generateSequentialSKUs(
          attributeCodes, 
          maxSuggestions - suggestions.length
        );
        suggestions.push(...sequentialSKUs);
      }
      
      // Sort by confidence and priority
      suggestions.sort((a, b) => {
        if (a.confidence !== b.confidence) {
          return b.confidence - a.confidence;
        }
        return a.uniqueness - b.uniqueness;
      });
      
      console.log(`[SKUGenerator] Generated ${suggestions.length} SKU suggestions`);
      return suggestions.slice(0, maxSuggestions);
      
    } catch (error) {
      console.error('[SKUGenerator] Error generating SKU suggestions:', error);
      return this.generateFallbackSKUs(attributes);
    }
  }

  /**
   * Prepare attribute codes for SKU generation
   * @param {Object} attributes - Product attributes
   * @returns {Object} Prepared attribute codes
   */
  prepareAttributeCodes(attributes) {
    const codes = {
      BRAND: this.getBrandCode(attributes.brand),
      MODEL: this.getModelCode(attributes.model),
      COLOR: this.getColorCode(attributes.color),
      SIZE: this.getSizeCode(attributes.size),
      CATEGORY: this.getCategoryCode(attributes.category),
      SEQUENCE: this.generateSequenceNumber(),
      TIMESTAMP: this.getTimestampCode(),
      HASH: this.generateHash(),
      PREFIX: this.getDefaultPrefix(attributes)
    };
    
    console.log('[SKUGenerator] Prepared attribute codes:', codes);
    return codes;
  }

  /**
   * Generate SKU from a specific pattern
   * @param {Object} pattern - SKU pattern configuration
   * @param {Object} codes - Attribute codes
   * @param {Object} attributes - Original attributes
   * @returns {Promise<string|null>} Generated SKU or null
   */
  async generateSKUFromPattern(pattern, codes, attributes) {
    try {
      let sku = pattern.pattern;
      
      // Replace placeholders with actual codes
      for (const [placeholder, code] of Object.entries(codes)) {
        if (code) {
          sku = sku.replace(new RegExp(`\\{${placeholder}\\}`, 'g'), code);
        }
      }
      
      // Remove any remaining placeholders
      sku = sku.replace(/\{[^}]+\}/g, '');
      
      // Clean up the SKU
      sku = this.cleanSKU(sku);
      
      // Ensure length constraints
      if (sku.length < this.minSKULength) {
        sku = this.padSKU(sku);
      } else if (sku.length > this.maxSKULength) {
        sku = this.truncateSKU(sku);
      }
      
      return sku;
      
    } catch (error) {
      console.error('[SKUGenerator] Error generating SKU from pattern:', error);
      return null;
    }
  }

  /**
   * Get brand code from brand name
   * @param {string} brand - Brand name
   * @returns {string} Brand code
   */
  getBrandCode(brand) {
    if (!brand) return 'GEN';
    
    const brandMappings = {
      'samsung': 'SAM',
      'apple': 'APL',
      'huawei': 'HUA',
      'xiaomi': 'XIA',
      'oppo': 'OPP',
      'vivo': 'VIV',
      'tecno': 'TEC',
      'infinix': 'INF',
      'nokia': 'NOK',
      'lg': 'LG',
      'sony': 'SON',
      'hp': 'HP',
      'dell': 'DEL',
      'lenovo': 'LEN',
      'nike': 'NIK',
      'adidas': 'ADI',
      'puma': 'PUM'
    };
    
    const normalized = brand.toLowerCase();
    return brandMappings[normalized] || this.generateCodeFromText(brand, 3);
  }

  /**
   * Get model code from model name
   * @param {string} model - Model name
   * @returns {string} Model code
   */
  getModelCode(model) {
    if (!model) return null;
    
    // Clean and format model code
    let code = model.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    
    // Limit length
    if (code.length > 8) {
      code = code.substring(0, 8);
    }
    
    return code || null;
  }

  /**
   * Get color code from color name
   * @param {string} color - Color name
   * @returns {string} Color code
   */
  getColorCode(color) {
    if (!color) return null;
    
    const colorMappings = {
      'black': 'BLK',
      'white': 'WHT',
      'red': 'RED',
      'blue': 'BLU',
      'green': 'GRN',
      'yellow': 'YEL',
      'orange': 'ORG',
      'purple': 'PUR',
      'pink': 'PNK',
      'brown': 'BRN',
      'gray': 'GRY',
      'grey': 'GRY',
      'silver': 'SLV',
      'gold': 'GLD',
      'rose gold': 'RGD',
      'space gray': 'SGR'
    };
    
    const normalized = color.toLowerCase();
    return colorMappings[normalized] || this.generateCodeFromText(color, 3);
  }

  /**
   * Get size code from size value
   * @param {string} size - Size value
   * @returns {string} Size code
   */
  getSizeCode(size) {
    if (!size) return null;
    
    // Handle numeric sizes
    if (/^\d+$/.test(size)) {
      return size;
    }
    
    // Handle text sizes
    const sizeMappings = {
      'small': 'S',
      'medium': 'M',
      'large': 'L',
      'extra large': 'XL',
      'extra small': 'XS'
    };
    
    const normalized = size.toLowerCase();
    return sizeMappings[normalized] || this.generateCodeFromText(size, 2);
  }

  /**
   * Get category code from category name
   * @param {string} category - Category name
   * @returns {string} Category code
   */
  getCategoryCode(category) {
    if (!category) return 'GEN';
    
    const categoryMappings = {
      'electronics': 'ELEC',
      'fashion': 'FASH',
      'home & garden': 'HOME',
      'sports': 'SPRT',
      'beauty': 'BEAU',
      'books': 'BOOK',
      'toys': 'TOYS',
      'automotive': 'AUTO',
      'health': 'HLTH',
      'general': 'GEN'
    };
    
    const normalized = category.toLowerCase();
    return categoryMappings[normalized] || this.generateCodeFromText(category, 4);
  }

  /**
   * Generate sequence number
   * @returns {string} Sequence number
   */
  generateSequenceNumber() {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000);
    return String(timestamp % 10000 + random).padStart(6, '0');
  }

  /**
   * Get timestamp code
   * @returns {string} Timestamp code
   */
  getTimestampCode() {
    const now = new Date();
    const year = now.getFullYear().toString().slice(-2);
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}${month}${day}`;
  }

  /**
   * Generate random hash
   * @returns {string} Random hash
   */
  generateHash() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let hash = '';
    for (let i = 0; i < 4; i++) {
      hash += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return hash;
  }

  /**
   * Get default prefix for fallback
   * @param {Object} attributes - Product attributes
   * @returns {string} Default prefix
   */
  getDefaultPrefix(attributes) {
    if (attributes.brand) {
      return this.getBrandCode(attributes.brand);
    }
    if (attributes.category) {
      return this.getCategoryCode(attributes.category);
    }
    return 'PROD';
  }

  /**
   * Generate code from text
   * @param {string} text - Text to generate code from
   * @param {number} length - Desired code length
   * @returns {string} Generated code
   */
  generateCodeFromText(text, length = 3) {
    if (!text) return 'X'.repeat(length);
    
    // Remove non-alphanumeric characters and convert to uppercase
    const cleaned = text.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    
    if (cleaned.length >= length) {
      return cleaned.substring(0, length);
    }
    
    // Pad with X if too short
    return cleaned.padEnd(length, 'X');
  }

  /**
   * Clean SKU string
   * @param {string} sku - SKU to clean
   * @returns {string} Cleaned SKU
   */
  cleanSKU(sku) {
    if (!sku) return '';
    
    // Remove invalid characters and normalize
    let cleaned = sku
      .replace(/[^a-zA-Z0-9-_]/g, '') // Remove invalid chars
      .replace(/--+/g, '-') // Replace multiple dashes with single
      .replace(/^-+|-+$/g, '') // Remove leading/trailing dashes
      .toUpperCase();
    
    return cleaned;
  }

  /**
   * Pad SKU to minimum length
   * @param {string} sku - SKU to pad
   * @returns {string} Padded SKU
   */
  padSKU(sku) {
    if (!sku) return 'PROD-001';
    
    const needed = this.minSKULength - sku.length;
    if (needed <= 0) return sku;
    
    // Add random suffix
    const suffix = this.generateHash().substring(0, needed);
    return `${sku}-${suffix}`;
  }

  /**
   * Truncate SKU to maximum length
   * @param {string} sku - SKU to truncate
   * @returns {string} Truncated SKU
   */
  truncateSKU(sku) {
    if (!sku || sku.length <= this.maxSKULength) return sku;
    
    // Try to truncate at dash boundaries
    const parts = sku.split('-');
    let truncated = '';
    
    for (const part of parts) {
      if ((truncated + '-' + part).length <= this.maxSKULength) {
        truncated = truncated ? `${truncated}-${part}` : part;
      } else {
        break;
      }
    }
    
    // If still too long, hard truncate
    if (truncated.length > this.maxSKULength) {
      truncated = truncated.substring(0, this.maxSKULength);
    }
    
    return truncated || sku.substring(0, this.maxSKULength);
  }

  /**
   * Generate sequential SKUs as fallback
   * @param {Object} codes - Attribute codes
   * @param {number} count - Number of SKUs to generate
   * @returns {Promise<Array>} Array of sequential SKU suggestions
   */
  async generateSequentialSKUs(codes, count) {
    const suggestions = [];
    const basePrefix = codes.PREFIX || 'PROD';
    
    for (let i = 0; i < count; i++) {
      const sequence = String(Date.now() % 100000 + i).padStart(6, '0');
      const sku = `${basePrefix}-${sequence}`;
      
      if (this.validateSKU(sku) && !this.isDuplicate(sku)) {
        suggestions.push({
          sku: sku,
          pattern: 'Sequential',
          description: 'Sequential numbering with prefix',
          example: `${basePrefix}-000001`,
          confidence: 60,
          uniqueness: 95,
          reasoning: 'Sequential SKU ensures uniqueness when product attributes are insufficient'
        });
        
        this.generatedSKUs.add(sku);
      }
    }
    
    return suggestions;
  }

  /**
   * Generate fallback SKUs when generation fails
   * @param {Object} attributes - Product attributes
   * @returns {Array} Array of fallback SKU suggestions
   */
  generateFallbackSKUs(attributes) {
    const fallbacks = [];
    const timestamp = Date.now();
    
    for (let i = 0; i < 3; i++) {
      const sku = `PROD-${timestamp + i}`;
      fallbacks.push({
        sku: sku,
        pattern: 'Fallback',
        description: 'Timestamp-based fallback SKU',
        example: 'PROD-1640995200000',
        confidence: 40,
        uniqueness: 90,
        reasoning: 'Fallback SKU generated when attribute extraction fails'
      });
    }
    
    return fallbacks;
  }

  /**
   * Validate SKU format and constraints
   * @param {string} sku - SKU to validate
   * @returns {boolean} True if valid, false otherwise
   */
  validateSKU(sku) {
    if (!sku || typeof sku !== 'string') {
      return false;
    }
    
    // Check length constraints
    if (sku.length < this.minSKULength || sku.length > this.maxSKULength) {
      return false;
    }
    
    // Check character constraints
    if (!/^[A-Z0-9-_]+$/.test(sku)) {
      return false;
    }
    
    // Check for reserved prefixes
    const prefix = sku.split('-')[0];
    if (this.reservedPrefixes.has(prefix)) {
      return false;
    }
    
    // Check for valid structure (not just dashes or numbers)
    if (/^[-_]+$/.test(sku) || /^\d+$/.test(sku)) {
      return false;
    }
    
    return true;
  }

  /**
   * Check if SKU is duplicate
   * @param {string} sku - SKU to check
   * @returns {boolean} True if duplicate, false otherwise
   */
  isDuplicate(sku) {
    return this.generatedSKUs.has(sku);
  }

  /**
   * Calculate SKU confidence score
   * @param {string} sku - Generated SKU
   * @param {Object} pattern - Pattern used
   * @param {Object} attributes - Product attributes
   * @returns {number} Confidence score (0-100)
   */
  calculateSKUConfidence(sku, pattern, attributes) {
    let confidence = 50; // Base confidence
    
    // Pattern priority bonus
    confidence += (8 - pattern.priority) * 5;
    
    // Attribute completeness bonus
    if (attributes.brand) confidence += 15;
    if (attributes.model) confidence += 15;
    if (attributes.color) confidence += 10;
    if (attributes.category) confidence += 10;
    
    // SKU structure bonus
    if (sku.includes('-')) confidence += 5; // Well-structured
    if (/[A-Z]{2,}/.test(sku)) confidence += 5; // Contains brand/category codes
    if (/\d+/.test(sku)) confidence += 5; // Contains numbers
    
    // Length penalty
    if (sku.length < 8) confidence -= 10;
    if (sku.length > 15) confidence -= 5;
    
    return Math.min(Math.max(confidence, 0), 100);
  }

  /**
   * Calculate uniqueness score
   * @param {string} sku - SKU to evaluate
   * @returns {number} Uniqueness score (0-100)
   */
  calculateUniqueness(sku) {
    let uniqueness = 70; // Base uniqueness
    
    // Length bonus
    if (sku.length >= 10) uniqueness += 10;
    if (sku.length >= 15) uniqueness += 5;
    
    // Complexity bonus
    const hasLetters = /[A-Z]/.test(sku);
    const hasNumbers = /\d/.test(sku);
    const hasDashes = /-/.test(sku);
    
    if (hasLetters && hasNumbers) uniqueness += 10;
    if (hasDashes) uniqueness += 5;
    
    // Randomness bonus
    if (/[A-Z0-9]{4,}/.test(sku)) uniqueness += 5;
    
    return Math.min(uniqueness, 100);
  }

  /**
   * Generate reasoning for SKU pattern selection
   * @param {Object} pattern - Selected pattern
   * @param {Object} attributes - Product attributes
   * @returns {string} Reasoning text
   */
  generateReasoning(pattern, attributes) {
    const reasons = [];
    
    switch (pattern.name) {
      case 'Brand-Model-Color':
        reasons.push('Uses brand, model, and color for clear product identification');
        if (attributes.brand) reasons.push(`Brand "${attributes.brand}" provides strong identification`);
        if (attributes.model) reasons.push(`Model "${attributes.model}" adds specificity`);
        if (attributes.color) reasons.push(`Color "${attributes.color}" helps differentiate variants`);
        break;
        
      case 'Brand-Category-Sequence':
        reasons.push('Combines brand identity with category classification');
        if (attributes.brand) reasons.push(`Brand "${attributes.brand}" establishes ownership`);
        if (attributes.category) reasons.push(`Category "${attributes.category}" enables organization`);
        reasons.push('Sequential numbering ensures uniqueness');
        break;
        
      case 'Category-Brand-Model':
        reasons.push('Category-first approach for inventory organization');
        if (attributes.category) reasons.push(`Category "${attributes.category}" enables easy sorting`);
        break;
        
      case 'Alphanumeric-Hash':
        reasons.push('Compact format with hash for uniqueness');
        reasons.push('Suitable for systems with length constraints');
        break;
        
      case 'Timestamp-Based':
        reasons.push('Timestamp ensures chronological uniqueness');
        reasons.push('Useful for tracking product creation order');
        break;
        
      case 'Simple-Sequential':
        reasons.push('Simple sequential format for easy management');
        reasons.push('Guaranteed uniqueness with minimal complexity');
        break;
        
      default:
        reasons.push('Generated based on available product attributes');
    }
    
    return reasons.join('. ') + '.';
  }

  /**
   * Clear generated SKUs cache
   */
  clearCache() {
    this.generatedSKUs.clear();
    console.log('[SKUGenerator] Cache cleared');
  }

  /**
   * Get all generated SKUs
   * @returns {Array} Array of generated SKUs
   */
  getGeneratedSKUs() {
    return Array.from(this.generatedSKUs);
  }

  /**
   * Check SKU availability (placeholder for external validation)
   * @param {string} sku - SKU to check
   * @returns {Promise<boolean>} True if available, false if taken
   */
  async checkSKUAvailability(sku) {
    // Placeholder for external SKU validation
    // In real implementation, this would check against database/API
    console.log(`[SKUGenerator] Checking availability for SKU: ${sku}`);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // For now, assume all generated SKUs are available
    return true;
  }
}

// Export the class
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment
  module.exports = SKUGenerator;
} else {
  // Browser environment
  window.SKUGenerator = SKUGenerator;
}