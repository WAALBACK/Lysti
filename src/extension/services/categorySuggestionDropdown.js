/**
 * Category Suggestion Dropdown Component
 * Provides AI-powered category suggestions in a dropdown interface
 */

class CategorySuggestionDropdown {
  constructor(fieldElement, dropdownManager, categoryRefinementService) {
    this.fieldElement = fieldElement;
    this.dropdownManager = dropdownManager;
    this.categoryService = categoryRefinementService;
    this.dropdownElement = null;
    this.isVisible = false;
    this.suggestions = [];
    this.isLoading = false;
    this.currentCategory = null;
    
    // Bind methods
    this.handleFieldFocus = this.handleFieldFocus.bind(this);
    this.handleFieldBlur = this.handleFieldBlur.bind(this);
    this.handleFieldChange = this.handleFieldChange.bind(this);
    this.handleSuggestionClick = this.handleSuggestionClick.bind(this);
    this.handleKeyDown = this.handleKeyDown.bind(this);
    
    this.init();
    console.log('[CategorySuggestionDropdown] Initialized for field:', fieldElement);
  }

  /**
   * Initializes the dropdown component
   */
  init() {
    this.attachEventListeners();
    this.getCurrentCategory();
  }

  /**
   * Attaches event listeners to the field element
   */
  attachEventListeners() {
    this.fieldElement.addEventListener('focus', this.handleFieldFocus);
    this.fieldElement.addEventListener('blur', this.handleFieldBlur);
    this.fieldElement.addEventListener('change', this.handleFieldChange);
    this.fieldElement.addEventListener('keydown', this.handleKeyDown);
  }

  /**
   * Gets the current category value from the field
   */
  getCurrentCategory() {
    if (this.fieldElement.tagName === 'SELECT') {
      this.currentCategory = this.fieldElement.value;
    } else {
      this.currentCategory = this.fieldElement.value || this.fieldElement.textContent;
    }
  }

  /**
   * Handles field focus event
   */
  async handleFieldFocus() {
    console.log('[CategorySuggestionDropdown] Field focused, showing suggestions');
    await this.showSuggestions();
  }

  /**
   * Handles field blur event (with delay to allow clicks)
   */
  handleFieldBlur() {
    setTimeout(() => {
      if (!this.isDropdownHovered()) {
        this.hideSuggestions();
      }
    }, 150);
  }

  /**
   * Handles field value change
   */
  async handleFieldChange() {
    this.getCurrentCategory();
    if (this.isVisible) {
      await this.refreshSuggestions();
    }
  }

  /**
   * Handles keyboard navigation
   * @param {KeyboardEvent} event - Keyboard event
   */
  handleKeyDown(event) {
    if (!this.isVisible) return;

    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        this.navigateDown();
        break;
      case 'ArrowUp':
        event.preventDefault();
        this.navigateUp();
        break;
      case 'Enter':
        event.preventDefault();
        this.selectHighlighted();
        break;
      case 'Escape':
        event.preventDefault();
        this.hideSuggestions();
        break;
    }
  }

  /**
   * Shows category suggestions dropdown
   */
  async showSuggestions() {
    if (this.isVisible) return;

    try {
      this.isLoading = true;
      this.createDropdownElement();
      this.showLoadingState();
      
      // Get product data from form
      const productData = await this.extractProductData();
      
      // Get category suggestions
      const suggestions = await this.categoryService.suggestCategories(
        productData, 
        this.currentCategory
      );
      
      this.suggestions = suggestions.suggestions || [];
      this.renderSuggestions();
      
      this.isVisible = true;
      this.isLoading = false;
      
      console.log(`[CategorySuggestionDropdown] Showing ${this.suggestions.length} suggestions`);
      
    } catch (error) {
      console.error('[CategorySuggestionDropdown] Error showing suggestions:', error);
      this.showErrorState();
      this.isLoading = false;
    }
  }

  /**
   * Hides the suggestions dropdown
   */
  hideSuggestions() {
    if (!this.isVisible) return;

    if (this.dropdownElement) {
      this.dropdownElement.style.display = 'none';
    }
    
    this.isVisible = false;
    console.log('[CategorySuggestionDropdown] Hidden');
  }

  /**
   * Refreshes suggestions with current data
   */
  async refreshSuggestions() {
    if (!this.isVisible) return;
    
    this.showLoadingState();
    
    try {
      const productData = await this.extractProductData();
      const suggestions = await this.categoryService.suggestCategories(
        productData, 
        this.currentCategory
      );
      
      this.suggestions = suggestions.suggestions || [];
      this.renderSuggestions();
      
    } catch (error) {
      console.error('[CategorySuggestionDropdown] Error refreshing suggestions:', error);
      this.showErrorState();
    }
  }

  /**
   * Creates the dropdown DOM element
   */
  createDropdownElement() {
    if (this.dropdownElement) return;

    this.dropdownElement = document.createElement('div');
    this.dropdownElement.className = 'ai-category-suggestions-dropdown';
    this.dropdownElement.innerHTML = `
      <div class="dropdown-header">
        <span class="dropdown-title">🎯 Category Suggestions</span>
        <span class="dropdown-subtitle">AI-powered recommendations</span>
      </div>
      <div class="dropdown-content">
        <!-- Content will be populated dynamically -->
      </div>
    `;

    // Add styles
    this.addDropdownStyles();
    
    // Position dropdown
    this.positionDropdown();
    
    // Add to DOM
    document.body.appendChild(this.dropdownElement);
    
    // Add hover listeners
    this.dropdownElement.addEventListener('mouseenter', () => {
      this.dropdownElement.setAttribute('data-hovered', 'true');
    });
    
    this.dropdownElement.addEventListener('mouseleave', () => {
      this.dropdownElement.removeAttribute('data-hovered');
    });
  }

  /**
   * Adds CSS styles for the dropdown
   */
  addDropdownStyles() {
    if (document.getElementById('category-dropdown-styles')) return;

    const styles = document.createElement('style');
    styles.id = 'category-dropdown-styles';
    styles.textContent = `
      .ai-category-suggestions-dropdown {
        position: absolute;
        background: white;
        border: 1px solid #e1e5e9;
        border-radius: 8px;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        z-index: 10000;
        min-width: 300px;
        max-width: 400px;
        font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
        font-size: 14px;
        line-height: 1.4;
      }

      .ai-category-suggestions-dropdown .dropdown-header {
        padding: 12px 16px;
        border-bottom: 1px solid #f0f0f0;
        background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
        color: white;
        border-radius: 8px 8px 0 0;
      }

      .ai-category-suggestions-dropdown .dropdown-title {
        font-weight: 600;
        display: block;
      }

      .ai-category-suggestions-dropdown .dropdown-subtitle {
        font-size: 12px;
        opacity: 0.9;
        display: block;
        margin-top: 2px;
      }

      .ai-category-suggestions-dropdown .dropdown-content {
        max-height: 300px;
        overflow-y: auto;
      }

      .ai-category-suggestions-dropdown .suggestion-item {
        padding: 12px 16px;
        border-bottom: 1px solid #f5f5f5;
        cursor: pointer;
        transition: background-color 0.2s;
        display: flex;
        justify-content: space-between;
        align-items: center;
      }

      .ai-category-suggestions-dropdown .suggestion-item:hover,
      .ai-category-suggestions-dropdown .suggestion-item.highlighted {
        background-color: #f8f9fa;
      }

      .ai-category-suggestions-dropdown .suggestion-item:last-child {
        border-bottom: none;
      }

      .ai-category-suggestions-dropdown .suggestion-main {
        flex: 1;
      }

      .ai-category-suggestions-dropdown .suggestion-name {
        font-weight: 500;
        color: #333;
        margin-bottom: 4px;
      }

      .ai-category-suggestions-dropdown .suggestion-reasoning {
        font-size: 12px;
        color: #666;
        line-height: 1.3;
      }

      .ai-category-suggestions-dropdown .suggestion-confidence {
        display: flex;
        flex-direction: column;
        align-items: center;
        margin-left: 12px;
      }

      .ai-category-suggestions-dropdown .confidence-score {
        font-weight: 600;
        font-size: 16px;
        color: #28a745;
      }

      .ai-category-suggestions-dropdown .confidence-label {
        font-size: 10px;
        color: #666;
        text-transform: uppercase;
      }

      .ai-category-suggestions-dropdown .current-category {
        background-color: #e3f2fd;
        border-left: 3px solid #2196f3;
      }

      .ai-category-suggestions-dropdown .loading-state {
        padding: 20px;
        text-align: center;
        color: #666;
      }

      .ai-category-suggestions-dropdown .error-state {
        padding: 20px;
        text-align: center;
        color: #dc3545;
      }

      .ai-category-suggestions-dropdown .no-suggestions {
        padding: 20px;
        text-align: center;
        color: #666;
        font-style: italic;
      }

      .ai-category-suggestions-dropdown .refinement-notice {
        padding: 12px 16px;
        background-color: #fff3cd;
        border-bottom: 1px solid #ffeaa7;
        font-size: 12px;
        color: #856404;
      }

      .ai-category-suggestions-dropdown .refinement-notice .notice-icon {
        margin-right: 6px;
      }
    `;

    document.head.appendChild(styles);
  }

  /**
   * Positions the dropdown relative to the field
   */
  positionDropdown() {
    if (!this.dropdownElement || !this.fieldElement) return;

    const fieldRect = this.fieldElement.getBoundingClientRect();
    const dropdownRect = this.dropdownElement.getBoundingClientRect();
    
    let top = fieldRect.bottom + window.scrollY + 4;
    let left = fieldRect.left + window.scrollX;
    
    // Adjust if dropdown would go off screen
    if (left + dropdownRect.width > window.innerWidth) {
      left = window.innerWidth - dropdownRect.width - 10;
    }
    
    if (top + dropdownRect.height > window.innerHeight + window.scrollY) {
      top = fieldRect.top + window.scrollY - dropdownRect.height - 4;
    }
    
    this.dropdownElement.style.top = `${top}px`;
    this.dropdownElement.style.left = `${left}px`;
  }

  /**
   * Shows loading state in dropdown
   */
  showLoadingState() {
    if (!this.dropdownElement) return;

    const content = this.dropdownElement.querySelector('.dropdown-content');
    content.innerHTML = `
      <div class="loading-state">
        <div>🔄 Analyzing product data...</div>
        <div style="margin-top: 8px; font-size: 12px;">Generating category suggestions</div>
      </div>
    `;
    
    this.dropdownElement.style.display = 'block';
  }

  /**
   * Shows error state in dropdown
   */
  showErrorState() {
    if (!this.dropdownElement) return;

    const content = this.dropdownElement.querySelector('.dropdown-content');
    content.innerHTML = `
      <div class="error-state">
        <div>⚠️ Unable to load suggestions</div>
        <div style="margin-top: 8px; font-size: 12px;">Please try again later</div>
      </div>
    `;
  }

  /**
   * Renders the category suggestions
   */
  renderSuggestions() {
    if (!this.dropdownElement) return;

    const content = this.dropdownElement.querySelector('.dropdown-content');
    
    if (!this.suggestions || this.suggestions.length === 0) {
      content.innerHTML = `
        <div class="no-suggestions">
          <div>💡 No alternative categories found</div>
          <div style="margin-top: 8px; font-size: 12px;">Current category seems appropriate</div>
        </div>
      `;
      return;
    }

    // Check if current category needs refinement
    const needsRefinement = this.suggestions.some(s => !s.isCurrentCategory && s.confidence > 70);
    
    let html = '';
    
    if (needsRefinement) {
      html += `
        <div class="refinement-notice">
          <span class="notice-icon">💡</span>
          Consider these alternative categories for better visibility
        </div>
      `;
    }

    // Render suggestions
    this.suggestions.forEach((suggestion, index) => {
      const isCurrentClass = suggestion.isCurrentCategory ? 'current-category' : '';
      const confidenceColor = this.getConfidenceColor(suggestion.confidence);
      
      html += `
        <div class="suggestion-item ${isCurrentClass}" data-index="${index}">
          <div class="suggestion-main">
            <div class="suggestion-name">
              ${suggestion.categoryName}
              ${suggestion.isCurrentCategory ? ' (Current)' : ''}
            </div>
            <div class="suggestion-reasoning">${suggestion.reasoning}</div>
          </div>
          <div class="suggestion-confidence">
            <div class="confidence-score" style="color: ${confidenceColor}">
              ${suggestion.confidence}%
            </div>
            <div class="confidence-label">Match</div>
          </div>
        </div>
      `;
    });

    content.innerHTML = html;
    
    // Add click listeners
    content.querySelectorAll('.suggestion-item').forEach((item, index) => {
      item.addEventListener('click', () => this.handleSuggestionClick(index));
    });
  }

  /**
   * Gets color for confidence score
   * @param {number} confidence - Confidence percentage
   * @returns {string} CSS color
   */
  getConfidenceColor(confidence) {
    if (confidence >= 80) return '#28a745';
    if (confidence >= 60) return '#ffc107';
    return '#dc3545';
  }

  /**
   * Handles suggestion click
   * @param {number} index - Suggestion index
   */
  handleSuggestionClick(index) {
    const suggestion = this.suggestions[index];
    if (!suggestion || suggestion.isCurrentCategory) return;

    console.log('[CategorySuggestionDropdown] Applying suggestion:', suggestion.categoryName);
    
    // Apply the suggestion to the field
    this.applySuggestion(suggestion);
    
    // Hide dropdown
    this.hideSuggestions();
  }

  /**
   * Applies a category suggestion to the field
   * @param {Object} suggestion - The suggestion to apply
   */
  applySuggestion(suggestion) {
    if (this.fieldElement.tagName === 'SELECT') {
      // For select elements, find and select the option
      const option = Array.from(this.fieldElement.options).find(
        opt => opt.value === suggestion.categoryId || opt.textContent === suggestion.categoryName
      );
      
      if (option) {
        this.fieldElement.value = option.value;
        this.fieldElement.dispatchEvent(new Event('change', { bubbles: true }));
      }
    } else {
      // For input elements, set the value
      this.fieldElement.value = suggestion.categoryName;
      this.fieldElement.dispatchEvent(new Event('input', { bubbles: true }));
      this.fieldElement.dispatchEvent(new Event('change', { bubbles: true }));
    }
    
    this.currentCategory = suggestion.categoryId || suggestion.categoryName;
    
    // Track the application
    this.trackSuggestionApplication(suggestion);
  }

  /**
   * Tracks suggestion application for analytics
   * @param {Object} suggestion - Applied suggestion
   */
  trackSuggestionApplication(suggestion) {
    try {
      // Send analytics event
      if (window.gtag) {
        window.gtag('event', 'category_suggestion_applied', {
          category_name: suggestion.categoryName,
          confidence: suggestion.confidence,
          was_current: suggestion.isCurrentCategory
        });
      }
      
      console.log('[CategorySuggestionDropdown] Tracked suggestion application:', suggestion.categoryName);
    } catch (error) {
      console.warn('[CategorySuggestionDropdown] Failed to track suggestion application:', error);
    }
  }

  /**
   * Navigates down in suggestions
   */
  navigateDown() {
    const items = this.dropdownElement.querySelectorAll('.suggestion-item');
    const current = this.dropdownElement.querySelector('.suggestion-item.highlighted');
    
    if (!current) {
      items[0]?.classList.add('highlighted');
    } else {
      current.classList.remove('highlighted');
      const next = current.nextElementSibling;
      if (next && next.classList.contains('suggestion-item')) {
        next.classList.add('highlighted');
      } else {
        items[0]?.classList.add('highlighted');
      }
    }
  }

  /**
   * Navigates up in suggestions
   */
  navigateUp() {
    const items = this.dropdownElement.querySelectorAll('.suggestion-item');
    const current = this.dropdownElement.querySelector('.suggestion-item.highlighted');
    
    if (!current) {
      items[items.length - 1]?.classList.add('highlighted');
    } else {
      current.classList.remove('highlighted');
      const prev = current.previousElementSibling;
      if (prev && prev.classList.contains('suggestion-item')) {
        prev.classList.add('highlighted');
      } else {
        items[items.length - 1]?.classList.add('highlighted');
      }
    }
  }

  /**
   * Selects the highlighted suggestion
   */
  selectHighlighted() {
    const highlighted = this.dropdownElement.querySelector('.suggestion-item.highlighted');
    if (highlighted) {
      const index = parseInt(highlighted.dataset.index);
      this.handleSuggestionClick(index);
    }
  }

  /**
   * Checks if dropdown is being hovered
   * @returns {boolean} True if hovered
   */
  isDropdownHovered() {
    return this.dropdownElement && this.dropdownElement.hasAttribute('data-hovered');
  }

  /**
   * Extracts product data from the current form
   * @returns {Promise<Object>} Product data object
   */
  async extractProductData() {
    const productData = {};
    
    // Try to find common form fields
    const fieldSelectors = {
      title: ['input[name*="title"]', 'input[name*="name"]', 'input[id*="title"]', 'input[id*="name"]'],
      description: ['textarea[name*="description"]', 'textarea[name*="desc"]', 'input[name*="description"]'],
      price: ['input[name*="price"]', 'input[name*="cost"]', 'input[name*="amount"]'],
      brand: ['input[name*="brand"]', 'input[name*="manufacturer"]', 'select[name*="brand"]'],
      model: ['input[name*="model"]', 'input[name*="version"]'],
      color: ['input[name*="color"]', 'select[name*="color"]', 'input[name*="colour"]']
    };
    
    for (const [field, selectors] of Object.entries(fieldSelectors)) {
      for (const selector of selectors) {
        const element = document.querySelector(selector);
        if (element && element.value) {
          productData[field] = element.value;
          break;
        }
      }
    }
    
    return productData;
  }

  /**
   * Destroys the dropdown and cleans up
   */
  destroy() {
    // Remove event listeners
    this.fieldElement.removeEventListener('focus', this.handleFieldFocus);
    this.fieldElement.removeEventListener('blur', this.handleFieldBlur);
    this.fieldElement.removeEventListener('change', this.handleFieldChange);
    this.fieldElement.removeEventListener('keydown', this.handleKeyDown);
    
    // Remove dropdown element
    if (this.dropdownElement && this.dropdownElement.parentNode) {
      this.dropdownElement.parentNode.removeChild(this.dropdownElement);
    }
    
    console.log('[CategorySuggestionDropdown] Destroyed');
  }
}

// Export the class
if (typeof module !== 'undefined' && module.exports) {
  module.exports = CategorySuggestionDropdown;
} else {
  window.CategorySuggestionDropdown = CategorySuggestionDropdown;
}