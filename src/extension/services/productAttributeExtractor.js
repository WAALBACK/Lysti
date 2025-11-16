/**
 * Product Attribute Extractor Service
 * Extracts product attributes (brand, model, color, etc.) from VendorCentre form data for SKU generation
 */

/**
 * ProductAttributeExtractor class for extracting product attributes from form data
 */
class ProductAttributeExtractor {
  constructor() {
    this.attributePatterns = this.initializeAttributePatterns();
    this.brandMappings = this.initializeBrandMappings();
    this.colorMappings = this.initializeColorMappings();
    this.extractedAttributes = new Map();
  }

  /**
   * Initialize attribute detection patterns
   * @returns {Object} Attribute patterns for different product attributes
   */
  initializeAttributePatterns() {
    return {
      brand: {
        names: ['brand', 'manufacturer', 'make', 'company'],
        ids: ['brand', 'manufacturer', 'make', 'brand-name'],
        placeholders: ['brand', 'manufacturer', 'make', 'company name'],
        dataAttributes: ['brand', 'manufacturer', 'make'],
        classes: ['brand', 'manufacturer', 'make'],
        labels: ['brand', 'manufacturer', 'make', 'company']
      },
      model: {
        names: ['model', 'model-name', 'product-model', 'variant'],
        ids: ['model', 'model-name', 'product-model', 'variant'],
        placeholders: ['model', 'model name', 'product model', 'variant'],
        dataAttributes: ['model', 'model-name', 'variant'],
        classes: ['model', 'model-name', 'variant'],
        labels: ['model', 'model name', 'product model', 'variant']
      },
      color: {
        names: ['color', 'colour', 'color-name', 'product-color'],
        ids: ['color', 'colour', 'color-name', 'product-color'],
        placeholders: ['color', 'colour', 'select color', 'product color'],
        dataAttributes: ['color', 'colour', 'color-name'],
        classes: ['color', 'colour', 'color-picker'],
        labels: ['color', 'colour', 'product color', 'color name']
      },
      size: {
        names: ['size', 'product-size', 'dimensions', 'variant-size'],
        ids: ['size', 'product-size', 'dimensions', 'variant-size'],
        placeholders: ['size', 'product size', 'dimensions', 'select size'],
        dataAttributes: ['size', 'product-size', 'dimensions'],
        classes: ['size', 'product-size', 'dimensions'],
        labels: ['size', 'product size', 'dimensions', 'variant size']
      },
      category: {
        names: ['category', 'product-category', 'type', 'classification'],
        ids: ['category', 'product-category', 'type', 'classification'],
        placeholders: ['category', 'product category', 'type', 'classification'],
        dataAttributes: ['category', 'product-category', 'type'],
        classes: ['category', 'product-category', 'type'],
        labels: ['category', 'product category', 'type', 'classification']
      }
    };
  }

  /**
   * Initialize brand code mappings for common brands
   * @returns {Object} Brand to code mappings
   */
  initializeBrandMappings() {
    return {
      // Electronics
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
      'asus': 'ASU',
      'acer': 'ACE',
      
      // Fashion
      'nike': 'NIK',
      'adidas': 'ADI',
      'puma': 'PUM',
      'zara': 'ZAR',
      'h&m': 'HM',
      'uniqlo': 'UNI',
      
      // Home & Garden
      'ikea': 'IKE',
      'philips': 'PHI',
      'panasonic': 'PAN',
      'bosch': 'BOS',
      
      // Default fallback
      'generic': 'GEN',
      'unknown': 'UNK'
    };
  }

  /**
   * Initialize color code mappings
   * @returns {Object} Color to code mappings
   */
  initializeColorMappings() {
    return {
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
      'space gray': 'SGR',
      'midnight': 'MID',
      'navy': 'NVY',
      'maroon': 'MAR',
      'beige': 'BEG',
      'cream': 'CRM',
      'multicolor': 'MUL',
      'transparent': 'TRA',
      'clear': 'CLR'
    };
  }

  /**
   * Extract product attributes from current form data
   * @param {Object} formFieldDetector - Instance of FormFieldDetector
   * @returns {Promise<Object>} Extracted product attributes
   */
  async extractProductAttributes(formFieldDetector) {
    try {
      console.log('[ProductAttributeExtractor] Starting attribute extraction...');
      
      const attributes = {
        brand: null,
        model: null,
        color: null,
        size: null,
        category: null,
        title: null,
        description: null,
        price: null,
        extractedAt: Date.now(),
        confidence: {}
      };

      // Get all detected fields
      const detectedFields = formFieldDetector ? formFieldDetector.getDetectedFields() : [];
      
      // Extract attributes from detected fields
      for (const field of detectedFields) {
        const attributeType = this.mapFieldTypeToAttribute(field.type);
        if (attributeType && field.element.value) {
          attributes[attributeType] = field.element.value.trim();
          attributes.confidence[attributeType] = field.confidence;
        }
      }

      // Extract additional attributes from form elements
      await this.extractFromFormElements(attributes);
      
      // Apply normalization and validation
      this.normalizeAttributes(attributes);
      
      // Store extracted attributes
      this.extractedAttributes.set('current', attributes);
      
      console.log('[ProductAttributeExtractor] Extraction complete:', attributes);
      return attributes;
      
    } catch (error) {
      console.error('[ProductAttributeExtractor] Error during attribute extraction:', error);
      return this.getDefaultAttributes();
    }
  }

  /**
   * Map field types to attribute types
   * @param {string} fieldType - Field type from FieldType enum
   * @returns {string|null} Attribute type or null
   */
  mapFieldTypeToAttribute(fieldType) {
    const mapping = {
      'title': 'title',
      'description': 'description',
      'price': 'price',
      'seller_sku': null, // SKU is generated, not extracted
      'highlights': null,
      'specifications': null
    };
    
    return mapping[fieldType] || null;
  }

  /**
   * Extract attributes from all form elements on the page
   * @param {Object} attributes - Attributes object to populate
   */
  async extractFromFormElements(attributes) {
    const formElements = this.getAllFormElements();
    
    for (const element of formElements) {
      const attributeType = this.classifyElementForAttribute(element);
      if (attributeType && element.value && !attributes[attributeType]) {
        attributes[attributeType] = element.value.trim();
        attributes.confidence[attributeType] = this.calculateAttributeConfidence(element, attributeType);
      }
    }

    // Extract from title and description if available
    if (attributes.title && !attributes.brand) {
      attributes.brand = this.extractBrandFromText(attributes.title);
    }
    
    if (attributes.title && !attributes.model) {
      attributes.model = this.extractModelFromText(attributes.title);
    }
    
    if (attributes.title && !attributes.color) {
      attributes.color = this.extractColorFromText(attributes.title);
    }
  }

  /**
   * Get all form elements on the page
   * @returns {Array<HTMLElement>} Array of form elements
   */
  getAllFormElements() {
    const selectors = [
      'input[type="text"]',
      'input[type="number"]',
      'input:not([type])',
      'textarea',
      'select'
    ];
    
    const elements = [];
    for (const selector of selectors) {
      const found = document.querySelectorAll(selector);
      elements.push(...Array.from(found));
    }
    
    return elements;
  }

  /**
   * Classify an element for attribute extraction
   * @param {HTMLElement} element - The form element
   * @returns {string|null} Attribute type or null
   */
  classifyElementForAttribute(element) {
    const strategies = [
      () => this.classifyByName(element),
      () => this.classifyById(element),
      () => this.classifyByPlaceholder(element),
      () => this.classifyByLabel(element),
      () => this.classifyByClass(element)
    ];
    
    for (const strategy of strategies) {
      const result = strategy();
      if (result) {
        return result;
      }
    }
    
    return null;
  }

  /**
   * Classify element by name attribute
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} Attribute type or null
   */
  classifyByName(element) {
    const name = (element.name || '').toLowerCase();
    if (!name) return null;
    
    for (const [attributeType, patterns] of Object.entries(this.attributePatterns)) {
      if (patterns.names.some(pattern => name.includes(pattern))) {
        return attributeType;
      }
    }
    
    return null;
  }

  /**
   * Classify element by id attribute
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} Attribute type or null
   */
  classifyById(element) {
    const id = (element.id || '').toLowerCase();
    if (!id) return null;
    
    for (const [attributeType, patterns] of Object.entries(this.attributePatterns)) {
      if (patterns.ids.some(pattern => id.includes(pattern))) {
        return attributeType;
      }
    }
    
    return null;
  }

  /**
   * Classify element by placeholder attribute
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} Attribute type or null
   */
  classifyByPlaceholder(element) {
    const placeholder = (element.placeholder || '').toLowerCase();
    if (!placeholder) return null;
    
    for (const [attributeType, patterns] of Object.entries(this.attributePatterns)) {
      if (patterns.placeholders.some(pattern => placeholder.includes(pattern))) {
        return attributeType;
      }
    }
    
    return null;
  }

  /**
   * Classify element by associated label
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} Attribute type or null
   */
  classifyByLabel(element) {
    const label = this.findAssociatedLabel(element);
    if (!label) return null;
    
    const labelText = label.textContent.toLowerCase();
    
    for (const [attributeType, patterns] of Object.entries(this.attributePatterns)) {
      if (patterns.labels.some(pattern => labelText.includes(pattern))) {
        return attributeType;
      }
    }
    
    return null;
  }

  /**
   * Classify element by class attribute
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} Attribute type or null
   */
  classifyByClass(element) {
    const className = (element.className || '').toLowerCase();
    if (!className) return null;
    
    for (const [attributeType, patterns] of Object.entries(this.attributePatterns)) {
      if (patterns.classes.some(pattern => className.includes(pattern))) {
        return attributeType;
      }
    }
    
    return null;
  }

  /**
   * Find associated label for a form element
   * @param {HTMLElement} element - The form element
   * @returns {HTMLElement|null} Associated label or null
   */
  findAssociatedLabel(element) {
    // Try label[for] association
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label;
    }
    
    // Try parent label
    let parent = element.parentElement;
    while (parent && parent.tagName !== 'BODY') {
      if (parent.tagName === 'LABEL') {
        return parent;
      }
      parent = parent.parentElement;
    }
    
    return null;
  }

  /**
   * Calculate confidence score for attribute extraction
   * @param {HTMLElement} element - The form element
   * @param {string} attributeType - The attribute type
   * @returns {number} Confidence score (0-100)
   */
  calculateAttributeConfidence(element, attributeType) {
    let confidence = 0;
    
    // Check each classification method and add confidence points
    if (this.classifyByName(element) === attributeType) confidence += 30;
    if (this.classifyById(element) === attributeType) confidence += 30;
    if (this.classifyByPlaceholder(element) === attributeType) confidence += 20;
    if (this.classifyByLabel(element) === attributeType) confidence += 20;
    if (this.classifyByClass(element) === attributeType) confidence += 10;
    
    // Bonus for exact matches
    const patterns = this.attributePatterns[attributeType];
    if (patterns) {
      const name = (element.name || '').toLowerCase();
      const id = (element.id || '').toLowerCase();
      
      if (patterns.names.includes(name)) confidence += 20;
      if (patterns.ids.includes(id)) confidence += 20;
    }
    
    return Math.min(confidence, 100);
  }

  /**
   * Extract brand from text using pattern matching
   * @param {string} text - Text to extract brand from
   * @returns {string|null} Extracted brand or null
   */
  extractBrandFromText(text) {
    if (!text) return null;
    
    const lowerText = text.toLowerCase();
    
    // Check against known brands
    for (const brand of Object.keys(this.brandMappings)) {
      if (brand !== 'generic' && brand !== 'unknown' && lowerText.includes(brand)) {
        return this.capitalizeBrand(brand);
      }
    }
    
    // Try to extract first word as potential brand
    const words = text.trim().split(/\s+/);
    if (words.length > 0 && words[0].length > 2) {
      return this.capitalizeBrand(words[0]);
    }
    
    return null;
  }

  /**
   * Extract model from text using pattern matching
   * @param {string} text - Text to extract model from
   * @returns {string|null} Extracted model or null
   */
  extractModelFromText(text) {
    if (!text) return null;
    
    // Look for model patterns (alphanumeric combinations)
    const modelPatterns = [
      /\b([A-Z]\d+[A-Z]*\d*)\b/g, // A54, X12Pro, etc.
      /\b(\d+[A-Z]+\d*)\b/g,      // 12Pro, 256GB, etc.
      /\b([A-Z]{2,}\s*\d+)\b/g    // Galaxy 12, iPhone 14, etc.
    ];
    
    for (const pattern of modelPatterns) {
      const matches = text.match(pattern);
      if (matches && matches.length > 0) {
        return matches[0].trim();
      }
    }
    
    // Fallback: extract second word if it looks like a model
    const words = text.trim().split(/\s+/);
    if (words.length > 1) {
      const secondWord = words[1];
      if (/^[A-Z0-9]+$/i.test(secondWord) && secondWord.length > 1) {
        return secondWord;
      }
    }
    
    return null;
  }

  /**
   * Extract color from text using pattern matching
   * @param {string} text - Text to extract color from
   * @returns {string|null} Extracted color or null
   */
  extractColorFromText(text) {
    if (!text) return null;
    
    const lowerText = text.toLowerCase();
    
    // Check against known colors
    for (const color of Object.keys(this.colorMappings)) {
      if (lowerText.includes(color)) {
        return this.capitalizeColor(color);
      }
    }
    
    return null;
  }

  /**
   * Normalize and validate extracted attributes
   * @param {Object} attributes - Attributes object to normalize
   */
  normalizeAttributes(attributes) {
    // Normalize brand
    if (attributes.brand) {
      attributes.brand = this.normalizeBrand(attributes.brand);
    }
    
    // Normalize color
    if (attributes.color) {
      attributes.color = this.normalizeColor(attributes.color);
    }
    
    // Normalize model
    if (attributes.model) {
      attributes.model = this.normalizeModel(attributes.model);
    }
    
    // Validate and set fallbacks
    this.setAttributeFallbacks(attributes);
  }

  /**
   * Normalize brand name
   * @param {string} brand - Brand name to normalize
   * @returns {string} Normalized brand name
   */
  normalizeBrand(brand) {
    if (!brand) return 'Unknown';
    
    const normalized = brand.toLowerCase().trim();
    
    // Check if it's a known brand
    if (this.brandMappings[normalized]) {
      return this.capitalizeBrand(normalized);
    }
    
    // Clean up the brand name
    return brand.trim().replace(/[^a-zA-Z0-9\s&-]/g, '').substring(0, 20);
  }

  /**
   * Normalize color name
   * @param {string} color - Color name to normalize
   * @returns {string} Normalized color name
   */
  normalizeColor(color) {
    if (!color) return null;
    
    const normalized = color.toLowerCase().trim();
    
    // Check if it's a known color
    if (this.colorMappings[normalized]) {
      return this.capitalizeColor(normalized);
    }
    
    // Clean up the color name
    return color.trim().replace(/[^a-zA-Z0-9\s]/g, '').substring(0, 15);
  }

  /**
   * Normalize model name
   * @param {string} model - Model name to normalize
   * @returns {string} Normalized model name
   */
  normalizeModel(model) {
    if (!model) return null;
    
    // Clean up the model name
    return model.trim().replace(/[^a-zA-Z0-9\s-]/g, '').substring(0, 20);
  }

  /**
   * Set fallback values for missing attributes
   * @param {Object} attributes - Attributes object
   */
  setAttributeFallbacks(attributes) {
    // Set fallback brand if missing
    if (!attributes.brand && attributes.title) {
      const firstWord = attributes.title.split(/\s+/)[0];
      if (firstWord && firstWord.length > 2) {
        attributes.brand = this.capitalizeBrand(firstWord);
        attributes.confidence.brand = 30; // Low confidence fallback
      }
    }
    
    // Set fallback category based on common patterns
    if (!attributes.category && attributes.title) {
      attributes.category = this.inferCategoryFromTitle(attributes.title);
      if (attributes.category) {
        attributes.confidence.category = 40; // Medium confidence inference
      }
    }
  }

  /**
   * Infer category from product title
   * @param {string} title - Product title
   * @returns {string|null} Inferred category or null
   */
  inferCategoryFromTitle(title) {
    if (!title) return null;
    
    const lowerTitle = title.toLowerCase();
    
    const categoryPatterns = {
      'Electronics': ['phone', 'smartphone', 'tablet', 'laptop', 'computer', 'headphone', 'speaker', 'camera'],
      'Fashion': ['shirt', 'dress', 'shoe', 'bag', 'watch', 'jewelry', 'clothing', 'apparel'],
      'Home & Garden': ['furniture', 'lamp', 'chair', 'table', 'bed', 'kitchen', 'garden', 'home'],
      'Sports': ['sport', 'fitness', 'gym', 'exercise', 'outdoor', 'running', 'football', 'basketball'],
      'Beauty': ['cosmetic', 'makeup', 'skincare', 'perfume', 'beauty', 'hair', 'nail'],
      'Books': ['book', 'novel', 'textbook', 'magazine', 'journal', 'guide'],
      'Toys': ['toy', 'game', 'puzzle', 'doll', 'action figure', 'educational']
    };
    
    for (const [category, patterns] of Object.entries(categoryPatterns)) {
      if (patterns.some(pattern => lowerTitle.includes(pattern))) {
        return category;
      }
    }
    
    return 'General';
  }

  /**
   * Capitalize brand name properly
   * @param {string} brand - Brand name to capitalize
   * @returns {string} Capitalized brand name
   */
  capitalizeBrand(brand) {
    if (!brand) return '';
    
    // Special cases
    const specialCases = {
      'lg': 'LG',
      'hp': 'HP',
      'h&m': 'H&M'
    };
    
    const lower = brand.toLowerCase();
    if (specialCases[lower]) {
      return specialCases[lower];
    }
    
    // Standard capitalization
    return brand.charAt(0).toUpperCase() + brand.slice(1).toLowerCase();
  }

  /**
   * Capitalize color name properly
   * @param {string} color - Color name to capitalize
   * @returns {string} Capitalized color name
   */
  capitalizeColor(color) {
    if (!color) return '';
    
    // Handle multi-word colors
    return color.split(' ')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
      .join(' ');
  }

  /**
   * Get brand code for a brand name
   * @param {string} brand - Brand name
   * @returns {string} Brand code
   */
  getBrandCode(brand) {
    if (!brand) return 'UNK';
    
    const normalized = brand.toLowerCase();
    return this.brandMappings[normalized] || this.generateBrandCode(brand);
  }

  /**
   * Generate brand code for unknown brands
   * @param {string} brand - Brand name
   * @returns {string} Generated brand code
   */
  generateBrandCode(brand) {
    if (!brand || brand.length < 2) return 'UNK';
    
    // Take first 3 characters and uppercase
    return brand.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X');
  }

  /**
   * Get color code for a color name
   * @param {string} color - Color name
   * @returns {string} Color code
   */
  getColorCode(color) {
    if (!color) return null;
    
    const normalized = color.toLowerCase();
    return this.colorMappings[normalized] || this.generateColorCode(color);
  }

  /**
   * Generate color code for unknown colors
   * @param {string} color - Color name
   * @returns {string} Generated color code
   */
  generateColorCode(color) {
    if (!color || color.length < 2) return 'COL';
    
    // Take first 3 characters and uppercase
    return color.substring(0, 3).toUpperCase().replace(/[^A-Z]/g, 'X');
  }

  /**
   * Get default attributes when extraction fails
   * @returns {Object} Default attributes object
   */
  getDefaultAttributes() {
    return {
      brand: null,
      model: null,
      color: null,
      size: null,
      category: 'General',
      title: null,
      description: null,
      price: null,
      extractedAt: Date.now(),
      confidence: {}
    };
  }

  /**
   * Get cached extracted attributes
   * @returns {Object|null} Cached attributes or null
   */
  getCachedAttributes() {
    return this.extractedAttributes.get('current') || null;
  }

  /**
   * Clear cached attributes
   */
  clearCache() {
    this.extractedAttributes.clear();
    console.log('[ProductAttributeExtractor] Cache cleared');
  }

  /**
   * Validate extracted attributes
   * @param {Object} attributes - Attributes to validate
   * @returns {boolean} True if valid, false otherwise
   */
  validateAttributes(attributes) {
    if (!attributes || typeof attributes !== 'object') {
      return false;
    }
    
    // Check required structure
    const requiredProps = ['extractedAt', 'confidence'];
    for (const prop of requiredProps) {
      if (!(prop in attributes)) {
        return false;
      }
    }
    
    return true;
  }
}

// Export the class
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment
  module.exports = ProductAttributeExtractor;
} else {
  // Browser environment
  window.ProductAttributeExtractor = ProductAttributeExtractor;
}