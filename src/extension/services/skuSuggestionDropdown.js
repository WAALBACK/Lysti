/**
 * SKU Suggestion Dropdown Service
 * Provides SKU suggestions with validation and application functionality
 */

/**
 * SKUSuggestionDropdown class for managing SKU recommendations
 */
class SKUSuggestionDropdown {
  constructor() {
    this.productAttributeExtractor = null;
    this.skuGenerator = null;
    this.dropdownManager = null;
    this.currentSuggestions = [];
    this.validationCache = new Map();
    this.isInitialized = false;
  }

  /**
   * Initialize the SKU suggestion system
   * @param {Object} dependencies - Required dependencies
   */
  async initialize(dependencies = {}) {
    try {
      console.log('[SKUSuggestionDropdown] Initializing...');
      
      // Initialize dependencies
      this.productAttributeExtractor = dependencies.productAttributeExtractor || 
        (typeof ProductAttributeExtractor !== 'undefined' ? new ProductAttributeExtractor() : null);
      
      this.skuGenerator = dependencies.skuGenerator || 
        (typeof SKUGenerator !== 'undefined' ? new SKUGenerator() : null);
      
      this.dropdownManager = dependencies.dropdownManager || 
        (typeof getDropdownManager !== 'undefined' ? getDropdownManager() : null);
      
      if (!this.productAttributeExtractor || !this.skuGenerator) {
        throw new Error('Required dependencies not available');
      }
      
      this.isInitialized = true;
      console.log('[SKUSuggestionDropdown] Initialized successfully');
      
    } catch (error) {
      console.error('[SKUSuggestionDropdown] Initialization failed:', error);
      throw error;
    }
  }

  /**
   * Show SKU suggestions for a detected SKU field
   * @param {Object} field - Detected field object
   * @param {Object} formFieldDetector - Form field detector instance
   * @param {Object} options - Display options
   */
  async showSKUSuggestions(field, formFieldDetector, options = {}) {
    try {
      if (!this.isInitialized) {
        await this.initialize();
      }
      
      console.log('[SKUSuggestionDropdown] Showing SKU suggestions for field:', field);
      
      // Create or get existing dropdown
      let dropdown = null;
      if (this.dropdownManager) {
        dropdown = this.dropdownManager.getDropdownByField(field.element);
        if (!dropdown) {
          dropdown = this.dropdownManager.createDropdown(field, {
            type: 'sku-suggestions',
            title: 'SKU Suggestions',
            placeholder: 'Generating SKU suggestions...',
            ...options
          });
        }
      }
      
      // Show loading state
      if (dropdown) {
        this.dropdownManager.showDropdownLoading(dropdown.id);
      }
      
      // Extract product attributes
      const attributes = await this.productAttributeExtractor.extractProductAttributes(formFieldDetector);
      
      // Generate SKU suggestions
      const suggestions = await this.generateSKUSuggestions(attributes, options);
      
      // Validate suggestions
      const validatedSuggestions = await this.validateSuggestions(suggestions);
      
      // Format suggestions for dropdown
      const formattedSuggestions = this.formatSuggestionsForDropdown(validatedSuggestions);
      
      // Store current suggestions
      this.currentSuggestions = validatedSuggestions;
      
      // Show dropdown with suggestions
      if (dropdown && this.dropdownManager) {
        this.dropdownManager.hideDropdownLoading(dropdown.id);
        this.dropdownManager.showDropdown(dropdown.id, formattedSuggestions);
        
        // Set up suggestion selection handler
        this.setupSuggestionHandler(dropdown, field);
      } else {
        // Fallback: show suggestions directly
        this.showFallbackSuggestions(field, formattedSuggestions);
      }
      
      console.log(`[SKUSuggestionDropdown] Displayed ${formattedSuggestions.length} SKU suggestions`);
      
    } catch (error) {
      console.error('[SKUSuggestionDropdown] Error showing SKU suggestions:', error);
      this.showErrorState(field, error);
    }
  }

  /**
   * Generate SKU suggestions based on product attributes
   * @param {Object} attributes - Product attributes
   * @param {Object} options - Generation options
   * @returns {Promise<Array>} Array of SKU suggestions
   */
  async generateSKUSuggestions(attributes, options = {}) {
    const generationOptions = {
      maxSuggestions: options.maxSuggestions || 5,
      includeSequential: options.includeSequential !== false,
      prioritizeUniqueness: options.prioritizeUniqueness !== false,
      ...options
    };
    
    console.log('[SKUSuggestionDropdown] Generating SKUs with attributes:', attributes);
    
    const suggestions = await this.skuGenerator.generateSKUSuggestions(attributes, generationOptions);
    
    // Add additional metadata for dropdown display
    return suggestions.map(suggestion => ({
      ...suggestion,
      id: `sku-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      type: 'sku',
      displayText: suggestion.sku,
      secondaryText: suggestion.description,
      metadata: {
        pattern: suggestion.pattern,
        reasoning: suggestion.reasoning,
        confidence: suggestion.confidence,
        uniqueness: suggestion.uniqueness,
        attributes: attributes
      }
    }));
  }

  /**
   * Validate SKU suggestions for uniqueness and format
   * @param {Array} suggestions - Array of SKU suggestions
   * @returns {Promise<Array>} Array of validated suggestions
   */
  async validateSuggestions(suggestions) {
    const validatedSuggestions = [];
    
    for (const suggestion of suggestions) {
      try {
        // Check cache first
        const cacheKey = suggestion.sku;
        if (this.validationCache.has(cacheKey)) {
          const cachedResult = this.validationCache.get(cacheKey);
          suggestion.validation = cachedResult;
        } else {
          // Perform validation
          const validation = await this.validateSKU(suggestion.sku);
          suggestion.validation = validation;
          
          // Cache result
          this.validationCache.set(cacheKey, validation);
        }
        
        // Add validation status to suggestion
        suggestion.isValid = suggestion.validation.isValid;
        suggestion.validationIssues = suggestion.validation.issues;
        
        validatedSuggestions.push(suggestion);
        
      } catch (error) {
        console.error('[SKUSuggestionDropdown] Error validating SKU:', suggestion.sku, error);
        
        // Add with validation error
        suggestion.isValid = false;
        suggestion.validationIssues = ['Validation failed'];
        suggestion.validation = { isValid: false, issues: ['Validation failed'] };
        
        validatedSuggestions.push(suggestion);
      }
    }
    
    // Sort by validity and confidence
    validatedSuggestions.sort((a, b) => {
      if (a.isValid !== b.isValid) {
        return b.isValid - a.isValid; // Valid first
      }
      return b.confidence - a.confidence; // Higher confidence first
    });
    
    return validatedSuggestions;
  }

  /**
   * Validate a single SKU
   * @param {string} sku - SKU to validate
   * @returns {Promise<Object>} Validation result
   */
  async validateSKU(sku) {
    const validation = {
      isValid: true,
      issues: [],
      warnings: [],
      suggestions: []
    };
    
    try {
      // Format validation
      if (!this.skuGenerator.validateSKU(sku)) {
        validation.isValid = false;
        validation.issues.push('Invalid SKU format');
      }
      
      // Length validation
      if (sku.length < 6) {
        validation.warnings.push('SKU is quite short, consider adding more identifying information');
      }
      
      if (sku.length > 20) {
        validation.warnings.push('SKU is quite long, consider shortening for better usability');
      }
      
      // Character validation
      if (!/^[A-Z0-9-_]+$/.test(sku)) {
        validation.isValid = false;
        validation.issues.push('SKU contains invalid characters (only A-Z, 0-9, -, _ allowed)');
      }
      
      // Structure validation
      if (sku.startsWith('-') || sku.endsWith('-')) {
        validation.isValid = false;
        validation.issues.push('SKU cannot start or end with dash');
      }
      
      if (sku.includes('--')) {
        validation.warnings.push('SKU contains consecutive dashes');
        validation.suggestions.push('Consider using single dashes for better readability');
      }
      
      // Uniqueness check (placeholder for external validation)
      const isUnique = await this.checkSKUUniqueness(sku);
      if (!isUnique) {
        validation.isValid = false;
        validation.issues.push('SKU already exists, please choose a different one');
        validation.suggestions.push('Try adding a suffix or modifying the pattern');
      }
      
      // Business rule validation
      if (sku.match(/^\d+$/)) {
        validation.warnings.push('Numeric-only SKUs may be harder to identify');
        validation.suggestions.push('Consider adding brand or category prefix');
      }
      
      return validation;
      
    } catch (error) {
      console.error('[SKUSuggestionDropdown] SKU validation error:', error);
      return {
        isValid: false,
        issues: ['Validation system error'],
        warnings: [],
        suggestions: []
      };
    }
  }

  /**
   * Check SKU uniqueness (placeholder for external system)
   * @param {string} sku - SKU to check
   * @returns {Promise<boolean>} True if unique, false if exists
   */
  async checkSKUUniqueness(sku) {
    // Placeholder for external SKU uniqueness check
    // In real implementation, this would check against:
    // - Database of existing SKUs
    // - Marketplace APIs
    // - Internal inventory systems
    
    console.log(`[SKUSuggestionDropdown] Checking uniqueness for: ${sku}`);
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 100));
    
    // For demo purposes, assume most SKUs are unique
    // In real implementation, this would be an actual API call
    const isUnique = Math.random() > 0.1; // 90% chance of being unique
    
    return isUnique;
  }

  /**
   * Format suggestions for dropdown display
   * @param {Array} suggestions - Validated suggestions
   * @returns {Array} Formatted suggestions for dropdown
   */
  formatSuggestionsForDropdown(suggestions) {
    return suggestions.map(suggestion => ({
      id: suggestion.id,
      text: suggestion.sku,
      html: this.createSuggestionHTML(suggestion),
      confidence: suggestion.confidence,
      metadata: suggestion.metadata,
      isValid: suggestion.isValid,
      validation: suggestion.validation,
      onClick: () => this.applySKUSuggestion(suggestion)
    }));
  }

  /**
   * Create HTML for suggestion display
   * @param {Object} suggestion - SKU suggestion object
   * @returns {string} HTML string for suggestion
   */
  createSuggestionHTML(suggestion) {
    const validationIcon = suggestion.isValid ? 
      '<span class="validation-icon valid">✓</span>' : 
      '<span class="validation-icon invalid">⚠</span>';
    
    const confidenceBar = this.createConfidenceBar(suggestion.confidence);
    
    const patternBadge = `<span class="pattern-badge">${suggestion.pattern}</span>`;
    
    return `
      <div class="sku-suggestion-item">
        <div class="sku-main">
          ${validationIcon}
          <span class="sku-text">${suggestion.sku}</span>
          ${patternBadge}
        </div>
        <div class="sku-details">
          <div class="sku-description">${suggestion.description}</div>
          <div class="sku-confidence">
            <span class="confidence-label">Confidence:</span>
            ${confidenceBar}
            <span class="confidence-value">${suggestion.confidence}%</span>
          </div>
        </div>
        ${suggestion.validationIssues && suggestion.validationIssues.length > 0 ? 
          `<div class="validation-issues">
            ${suggestion.validationIssues.map(issue => `<div class="issue">${issue}</div>`).join('')}
          </div>` : ''
        }
      </div>
    `;
  }

  /**
   * Create confidence bar HTML
   * @param {number} confidence - Confidence percentage
   * @returns {string} HTML for confidence bar
   */
  createConfidenceBar(confidence) {
    const width = Math.max(0, Math.min(100, confidence));
    const colorClass = confidence >= 80 ? 'high' : confidence >= 60 ? 'medium' : 'low';
    
    return `
      <div class="confidence-bar">
        <div class="confidence-fill ${colorClass}" style="width: ${width}%"></div>
      </div>
    `;
  }

  /**
   * Set up suggestion selection handler for dropdown
   * @param {Object} dropdown - Dropdown instance
   * @param {Object} field - Field object
   */
  setupSuggestionHandler(dropdown, field) {
    // Listen for suggestion selection events
    const handleSuggestionSelect = (event) => {
      if (event.detail.dropdown === dropdown) {
        const suggestion = event.detail.suggestion;
        if (suggestion.metadata && suggestion.metadata.type === 'sku') {
          this.applySKUSuggestion(suggestion);
        }
      }
    };
    
    document.addEventListener('ai-suggestion-selected', handleSuggestionSelect);
    
    // Store handler for cleanup
    dropdown._skuSuggestionHandler = handleSuggestionSelect;
  }

  /**
   * Apply selected SKU suggestion to the field
   * @param {Object} suggestion - Selected SKU suggestion
   */
  applySKUSuggestion(suggestion) {
    try {
      console.log('[SKUSuggestionDropdown] Applying SKU suggestion:', suggestion);
      
      // Find the target field
      const targetField = this.findSKUField();
      if (!targetField) {
        console.error('[SKUSuggestionDropdown] No SKU field found to apply suggestion');
        return;
      }
      
      // Validate before applying
      if (!suggestion.isValid) {
        const confirmApply = confirm(
          `This SKU has validation issues:\n${suggestion.validationIssues.join('\n')}\n\nDo you want to apply it anyway?`
        );
        if (!confirmApply) {
          return;
        }
      }
      
      // Apply the SKU
      this.applySKUToField(targetField, suggestion.sku);
      
      // Log analytics
      this.logSKUApplication(suggestion);
      
      // Hide dropdown
      if (this.dropdownManager) {
        const dropdown = this.dropdownManager.getDropdownByField(targetField);
        if (dropdown) {
          this.dropdownManager.hideDropdown(dropdown.id);
        }
      }
      
      // Show success feedback
      this.showSuccessFeedback(targetField, suggestion);
      
    } catch (error) {
      console.error('[SKUSuggestionDropdown] Error applying SKU suggestion:', error);
      this.showErrorFeedback(error);
    }
  }

  /**
   * Find the SKU field on the page
   * @returns {HTMLElement|null} SKU field element or null
   */
  findSKUField() {
    // Try multiple selectors for SKU fields
    const selectors = [
      'input[name*="sku"]',
      'input[id*="sku"]',
      'input[placeholder*="sku"]',
      'input[name*="seller-sku"]',
      'input[id*="seller-sku"]',
      'input[name*="product-sku"]',
      'input[id*="product-sku"]'
    ];
    
    for (const selector of selectors) {
      const field = document.querySelector(selector);
      if (field) {
        return field;
      }
    }
    
    return null;
  }

  /**
   * Apply SKU to field with proper formatting and validation
   * @param {HTMLElement} field - Target field element
   * @param {string} sku - SKU to apply
   */
  applySKUToField(field, sku) {
    // Format SKU
    const formattedSKU = this.formatSKUForApplication(sku);
    
    // Set field value
    field.value = formattedSKU;
    
    // Trigger input events for form validation
    field.dispatchEvent(new Event('input', { bubbles: true }));
    field.dispatchEvent(new Event('change', { bubbles: true }));
    
    // Focus the field briefly to show the change
    field.focus();
    setTimeout(() => field.blur(), 100);
    
    console.log(`[SKUSuggestionDropdown] Applied SKU "${formattedSKU}" to field`);
  }

  /**
   * Format SKU for application to field
   * @param {string} sku - SKU to format
   * @returns {string} Formatted SKU
   */
  formatSKUForApplication(sku) {
    if (!sku) return '';
    
    // Ensure uppercase and clean format
    return sku.toUpperCase().trim();
  }

  /**
   * Show fallback suggestions when dropdown is not available
   * @param {Object} field - Field object
   * @param {Array} suggestions - Formatted suggestions
   */
  showFallbackSuggestions(field, suggestions) {
    console.log('[SKUSuggestionDropdown] Showing fallback suggestions');
    
    // Create simple suggestion list
    const suggestionText = suggestions
      .slice(0, 3)
      .map(s => `${s.text} (${s.confidence}% confidence)`)
      .join('\n');
    
    const selectedSKU = prompt(
      `SKU Suggestions:\n\n${suggestionText}\n\nEnter the SKU you want to use:`
    );
    
    if (selectedSKU) {
      this.applySKUToField(field.element, selectedSKU);
    }
  }

  /**
   * Show error state when suggestion generation fails
   * @param {Object} field - Field object
   * @param {Error} error - Error that occurred
   */
  showErrorState(field, error) {
    console.error('[SKUSuggestionDropdown] Showing error state:', error);
    
    // Hide loading if showing
    if (this.dropdownManager) {
      const dropdown = this.dropdownManager.getDropdownByField(field.element);
      if (dropdown) {
        this.dropdownManager.hideDropdownLoading(dropdown.id);
        
        // Show error message in dropdown
        this.dropdownManager.showDropdown(dropdown.id, [{
          id: 'error',
          text: 'Error generating SKU suggestions',
          html: `<div class="error-message">
            <span class="error-icon">⚠</span>
            <span class="error-text">Unable to generate SKU suggestions. Please try again.</span>
          </div>`,
          onClick: () => this.showSKUSuggestions(field)
        }]);
      }
    }
  }

  /**
   * Show success feedback after applying SKU
   * @param {HTMLElement} field - Target field
   * @param {Object} suggestion - Applied suggestion
   */
  showSuccessFeedback(field, suggestion) {
    // Create temporary success indicator
    const indicator = document.createElement('div');
    indicator.className = 'sku-success-indicator';
    indicator.innerHTML = `
      <span class="success-icon">✓</span>
      <span class="success-text">SKU applied: ${suggestion.sku}</span>
    `;
    
    // Position near the field
    const rect = field.getBoundingClientRect();
    indicator.style.position = 'fixed';
    indicator.style.top = `${rect.bottom + 5}px`;
    indicator.style.left = `${rect.left}px`;
    indicator.style.zIndex = '10000';
    indicator.style.background = '#4CAF50';
    indicator.style.color = 'white';
    indicator.style.padding = '5px 10px';
    indicator.style.borderRadius = '4px';
    indicator.style.fontSize = '12px';
    indicator.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
    
    document.body.appendChild(indicator);
    
    // Remove after delay
    setTimeout(() => {
      if (indicator.parentNode) {
        indicator.parentNode.removeChild(indicator);
      }
    }, 3000);
  }

  /**
   * Show error feedback
   * @param {Error} error - Error to display
   */
  showErrorFeedback(error) {
    console.error('[SKUSuggestionDropdown] Error feedback:', error);
    
    // Simple alert for now - could be enhanced with better UI
    alert(`Error applying SKU: ${error.message}`);
  }

  /**
   * Log SKU application for analytics
   * @param {Object} suggestion - Applied suggestion
   */
  logSKUApplication(suggestion) {
    const analyticsData = {
      action: 'sku_applied',
      sku: suggestion.sku,
      pattern: suggestion.pattern,
      confidence: suggestion.confidence,
      uniqueness: suggestion.uniqueness,
      isValid: suggestion.isValid,
      timestamp: Date.now()
    };
    
    console.log('[SKUSuggestionDropdown] Analytics:', analyticsData);
    
    // Dispatch analytics event
    document.dispatchEvent(new CustomEvent('sku-analytics', {
      detail: analyticsData
    }));
  }

  /**
   * Clear validation cache
   */
  clearValidationCache() {
    this.validationCache.clear();
    console.log('[SKUSuggestionDropdown] Validation cache cleared');
  }

  /**
   * Get current suggestions
   * @returns {Array} Current suggestions array
   */
  getCurrentSuggestions() {
    return [...this.currentSuggestions];
  }

  /**
   * Destroy the SKU suggestion dropdown and clean up resources
   */
  destroy() {
    console.log('[SKUSuggestionDropdown] Destroying...');
    
    // Clear caches
    this.clearValidationCache();
    this.currentSuggestions = [];
    
    // Clear references
    this.productAttributeExtractor = null;
    this.skuGenerator = null;
    this.dropdownManager = null;
    
    this.isInitialized = false;
  }
}

// Export the class
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment
  module.exports = SKUSuggestionDropdown;
} else {
  // Browser environment
  window.SKUSuggestionDropdown = SKUSuggestionDropdown;
}