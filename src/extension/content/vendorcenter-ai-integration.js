// VendorCenter AI Content Integration
// Injects AI-generated content suggestions directly into VendorCenter forms

(function() {
  'use strict';

  // Prevent multiple injections
  if (window.jumiaVendorCenterAIIntegration) {
    return;
  }
  window.jumiaVendorCenterAIIntegration = true;

  console.log('VendorCenter AI Integration: Initializing...');

  class VendorCenterAIIntegration {
    constructor() {
      this.isActive = false;
      this.currentProductData = null;
      this.aiSuggestions = {
        title: null,
        description: null,
        highlights: null,
        specifications: null,
        pricing: null,
        sku: null,
        category: null
      };
      this.injectedDropdowns = new Set();
      this.observerInstances = [];
      this.retryAttempts = 0;
      this.maxRetries = 5;
      this.intelligentContentService = null;
      this.personalizationSystem = null;
      this.onboardingShown = false;
    }

    async initialize() {
      console.log('VendorCenter AI Integration: Starting initialization...');

      // Check if we're on a VendorCenter page
      if (!this.isVendorCenterPage()) {
        console.log('Not on VendorCenter page, skipping AI integration');
        return false;
      }

      // Wait for page to be ready
      await this.waitForPageReady();

      // Inject top-right buttons
      this.injectTopRightButtons();

      // Start monitoring for form fields
      this.startFormMonitoring();

      // Set up mutation observer for dynamic content
      this.setupMutationObserver();

      // Initialize intelligent content dropdowns
      await this.initializeIntelligentContentDropdowns();

      // Initialize personalization system
      await this.initializePersonalizationSystem();

      // Check if onboarding should be shown
      if (this.shouldShowOnboarding()) {
        setTimeout(() => this.showOnboardingFlow(), 2000); // Show after a brief delay
      }

      this.isActive = true;
      console.log('VendorCenter AI Integration: Initialized successfully');
      return true;
    }

    isVendorCenterPage() {
      const url = window.location.href.toLowerCase();
      const vendorPatterns = [
        'vendor',
        'seller',
        'merchant',
        'hub',
        'centre',
        'center'
      ];
      
      return vendorPatterns.some(pattern => url.includes(pattern));
    }

    async waitForPageReady() {
      return new Promise((resolve) => {
        if (document.readyState === 'complete') {
          setTimeout(resolve, 1000); // Additional delay for dynamic content
        } else {
          window.addEventListener('load', () => {
            setTimeout(resolve, 1000);
          });
        }
      });
    }

    startFormMonitoring() {
      // Monitor for product form fields
      this.monitorProductNameFields();
      this.monitorDescriptionFields();
      this.monitorHighlightFields();
      this.monitorSpecificationFields();
      this.monitorPriceFields();
      this.monitorSellerSkuFields();
      this.monitorCategoryFields();

      // Retry monitoring if fields not found initially
      if (this.injectedDropdowns.size === 0 && this.retryAttempts < this.maxRetries) {
        this.retryAttempts++;
        console.log(`Retrying form monitoring (attempt ${this.retryAttempts}/${this.maxRetries})`);
        setTimeout(() => this.startFormMonitoring(), 2000);
      }
    }

    setupMutationObserver() {
      const observer = new MutationObserver((mutations) => {
        let shouldRecheck = false;
        
        mutations.forEach((mutation) => {
          if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
            // Check if new form elements were added
            mutation.addedNodes.forEach((node) => {
              if (node.nodeType === Node.ELEMENT_NODE) {
                const hasFormElements = node.querySelector('input, textarea, select') || 
                                      node.matches('input, textarea, select');
                if (hasFormElements) {
                  shouldRecheck = true;
                }
              }
            });
          }
        });

        if (shouldRecheck) {
          console.log('New form elements detected, rechecking for AI integration opportunities');
          setTimeout(() => this.startFormMonitoring(), 500);
        }
      });

      observer.observe(document.body, {
        childList: true,
        subtree: true
      });

      this.observerInstances.push(observer);
    }

    /**
     * Initialize intelligent content dropdowns service
     */
    async initializeIntelligentContentDropdowns() {
      try {
        // Check if IntelligentContentDropdowns is available
        if (typeof window.getIntelligentContentDropdowns === 'function') {
          this.intelligentContentService = window.getIntelligentContentDropdowns();
          await this.intelligentContentService.initialize();
          console.log('Intelligent Content Dropdowns service initialized');
        } else {
          console.warn('IntelligentContentDropdowns service not available, will retry...');
          // Retry after a delay in case the service loads later
          setTimeout(async () => {
            if (typeof window.getIntelligentContentDropdowns === 'function') {
              this.intelligentContentService = window.getIntelligentContentDropdowns();
              await this.intelligentContentService.initialize();
              console.log('Intelligent Content Dropdowns service initialized (delayed)');
            }
          }, 2000);
        }
      } catch (error) {
        console.error('Failed to initialize Intelligent Content Dropdowns:', error);
      }
    }

    /**
     * Initialize personalization system
     */
    async initializePersonalizationSystem() {
      try {
        // Check if PersonalizationSystem is available
        if (typeof window.PersonalizationSystem === 'function') {
          this.personalizationSystem = new window.PersonalizationSystem();
          await this.personalizationSystem.initialize();
          console.log('Personalization System initialized');
        } else {
          console.warn('PersonalizationSystem not available, will retry...');
          // Retry after a delay in case the service loads later
          setTimeout(async () => {
            if (typeof window.PersonalizationSystem === 'function') {
              this.personalizationSystem = new window.PersonalizationSystem();
              await this.personalizationSystem.initialize();
              console.log('Personalization System initialized (delayed)');
            }
          }, 2000);
        }
      } catch (error) {
        console.error('Failed to initialize Personalization System:', error);
        // Graceful degradation - system works without personalization
        this.personalizationSystem = null;
      }
    }

    monitorProductNameFields() {
      const nameSelectors = [
        'input[name*="name"]',
        'input[name*="title"]',
        'input[id*="name"]',
        'input[id*="title"]',
        'input[placeholder*="name"]',
        'input[placeholder*="title"]',
        'textarea[name*="name"]',
        'textarea[name*="title"]',
        '[data-testid*="product-name"]',
        '[data-testid*="product-title"]'
      ];

      const nameField = this.findFormField(nameSelectors);
      if (nameField && !this.injectedDropdowns.has('name')) {
        this.injectAISuggestionDropdown(nameField, 'title', 'Optimized Title Suggestions');
        this.injectedDropdowns.add('name');
        console.log('AI title suggestions injected for product name field');
      }
    }

    monitorDescriptionFields() {
      const descriptionSelectors = [
        'textarea[name*="description"]',
        'textarea[name*="detail"]',
        'textarea[id*="description"]',
        'textarea[id*="detail"]',
        'textarea[placeholder*="description"]',
        'textarea[placeholder*="detail"]',
        '[data-testid*="description"]',
        '[data-testid*="product-detail"]',
        'div[contenteditable="true"][data-placeholder*="description"]',
        '.ql-editor', // Quill editor
        '.tox-edit-area', // TinyMCE editor
        '[role="textbox"]'
      ];

      const descriptionField = this.findFormField(descriptionSelectors);
      if (descriptionField && !this.injectedDropdowns.has('description')) {
        this.injectAISuggestionDropdown(descriptionField, 'description', 'Optimized Description Suggestions');
        this.injectedDropdowns.add('description');
        console.log('AI description suggestions injected for description field');
      }
    }

    monitorHighlightFields() {
      const highlightSelectors = [
        'textarea[name*="highlight"]',
        'textarea[name*="feature"]',
        'textarea[name*="benefit"]',
        'textarea[id*="highlight"]',
        'textarea[id*="feature"]',
        'textarea[placeholder*="highlight"]',
        'textarea[placeholder*="feature"]',
        '[data-testid*="highlight"]',
        '[data-testid*="feature"]',
        'input[name*="highlight"]',
        'input[name*="feature"]'
      ];

      const highlightField = this.findFormField(highlightSelectors);
      if (highlightField && !this.injectedDropdowns.has('highlight')) {
        this.injectAISuggestionDropdown(highlightField, 'highlights', 'Optimized Highlight Suggestions');
        this.injectedDropdowns.add('highlight');
        console.log('AI highlight suggestions injected for highlight field');
      }
    }

    monitorSpecificationFields() {
      const specSelectors = [
        'textarea[name*="specification"]',
        'textarea[name*="spec"]',
        'textarea[id*="specification"]',
        'textarea[id*="spec"]',
        '[data-testid*="specification"]',
        '[data-testid*="spec"]',
        'input[name*="specification"]',
        'input[name*="spec"]'
      ];

      const specField = this.findFormField(specSelectors);
      if (specField && !this.injectedDropdowns.has('specification')) {
        this.injectSpecificationDropdown(specField);
        this.injectedDropdowns.add('specification');
        console.log('AI specification suggestions injected for specification field');
      }
    }

    monitorPriceFields() {
      const priceSelectors = [
        'input[name*="price"]',
        'input[id*="price"]',
        'input[type="number"][placeholder*="price"]',
        '[data-testid*="price"]'
      ];

      const priceField = this.findFormField(priceSelectors);
      if (priceField && !this.injectedDropdowns.has('price')) {
        this.injectAISuggestionDropdown(priceField, 'pricing', 'AI Pricing Recommendations');
        this.injectedDropdowns.add('price');
        console.log('AI pricing suggestions injected for price field');
      }
    }

    monitorSellerSkuFields() {
      const skuSelectors = [
        'input[name*="sku"]',
        'input[name*="seller-sku"]',
        'input[id*="sku"]',
        'input[id*="seller-sku"]',
        'input[placeholder*="sku"]',
        'input[placeholder*="seller sku"]',
        '[data-testid*="sku"]',
        '[data-testid*="seller-sku"]'
      ];

      const skuField = this.findFormField(skuSelectors);
      if (skuField && !this.injectedDropdowns.has('sku')) {
        this.injectAISuggestionDropdown(skuField, 'sku', 'Seller SKU Generator');
        this.injectedDropdowns.add('sku');
        console.log('SKU generator injected for seller SKU field');
      }
    }

    monitorCategoryFields() {
      const categorySelectors = [
        'select[name*="category"]',
        'select[id*="category"]',
        'select[placeholder*="category"]',
        '[data-testid*="category"]',
        'input[name*="category"]',
        'input[id*="category"]'
      ];

      const categoryField = this.findFormField(categorySelectors);
      if (categoryField && !this.injectedDropdowns.has('category')) {
        this.injectCategorySuggestionDropdown(categoryField);
        this.injectedDropdowns.add('category');
        console.log('Category suggestions injected for category field');
      }
    }

    findFormField(selectors) {
      for (const selector of selectors) {
        try {
          const elements = document.querySelectorAll(selector);
          for (const element of elements) {
            // Check if element is visible and editable
            if (this.isElementVisible(element) && !element.disabled && !element.readOnly) {
              return element;
            }
          }
        } catch (error) {
          console.warn(`Error with selector ${selector}:`, error);
        }
      }
      return null;
    }

    isElementVisible(element) {
      const rect = element.getBoundingClientRect();
      const style = window.getComputedStyle(element);
      
      return rect.width > 0 && 
             rect.height > 0 && 
             style.display !== 'none' && 
             style.visibility !== 'hidden' && 
             style.opacity !== '0';
    }

    injectAISuggestionDropdown(targetField, suggestionType, label) {
      // Create dropdown container
      const dropdownContainer = document.createElement('div');
      dropdownContainer.className = 'jumia-ai-suggestion-container';
      dropdownContainer.setAttribute('data-suggestion-type', suggestionType);

      // Create dropdown HTML
      dropdownContainer.innerHTML = `
        <div class="jumia-ai-dropdown">
          <button type="button" class="jumia-ai-dropdown-toggle" data-type="${suggestionType}">
            <span class="ai-icon">🤖</span>
            <span class="dropdown-label">${label}</span>
            <span class="dropdown-arrow">▼</span>
            <span class="loading-indicator" style="display: none;">⏳</span>
          </button>
          <div class="jumia-ai-dropdown-menu" style="display: none;">
            <div class="dropdown-header">
              <span class="header-text">${label}</span>
              <button type="button" class="refresh-suggestions" data-type="${suggestionType}" title="Refresh suggestions">
                🔄
              </button>
            </div>
            <div class="suggestions-list" id="suggestions-${suggestionType}">
              <div class="no-suggestions">
                Click to generate AI suggestions based on competitor data
              </div>
            </div>
            <div class="dropdown-footer">
              <button type="button" class="generate-new" data-type="${suggestionType}">
                Generate New Suggestions
              </button>
            </div>
          </div>
        </div>
      `;

      // Insert dropdown after the target field
      const insertionPoint = this.findInsertionPoint(targetField);
      insertionPoint.parentNode.insertBefore(dropdownContainer, insertionPoint.nextSibling);

      // Set up event listeners
      this.setupDropdownEventListeners(dropdownContainer, targetField, suggestionType);

      // Add CSS styles
      this.injectDropdownStyles();

      console.log(`AI suggestion dropdown injected for ${suggestionType}`);
    }

    injectSpecificationDropdown(targetField) {
      // Create field detection object
      const field = {
        element: targetField,
        type: 'specifications',
        context: {
          placeholder: targetField.placeholder || '',
          currentValue: targetField.value || ''
        },
        confidence: 90
      };

      // Create AI Recommendation Dropdown with categorization enabled
      if (typeof AIRecommendationDropdown !== 'undefined') {
        const dropdown = new AIRecommendationDropdown(field, {
          categorized: true,
          maxSuggestions: 8,
          showConfidence: true,
          showReasoning: true
        });

        // Store reference for cleanup
        this.injectedDropdowns.set('specification-dropdown', dropdown);

        // Set up specification-specific event handling
        this.setupSpecificationDropdownEvents(dropdown, targetField);

        console.log('Enhanced specification dropdown with categorization injected');
      } else {
        // Fallback to basic dropdown if AIRecommendationDropdown not available
        console.warn('AIRecommendationDropdown not available, using fallback');
        this.injectAISuggestionDropdown(targetField, 'specifications', 'Enhanced Specification Suggestions');
      }
    }

    injectCategorySuggestionDropdown(targetField) {
      // Create field detection object
      const field = {
        element: targetField,
        type: 'category',
        context: {
          placeholder: targetField.placeholder || '',
          currentValue: targetField.value || targetField.options?.[targetField.selectedIndex]?.text || ''
        },
        confidence: 85
      };

      // Create AI Recommendation Dropdown for category suggestions
      if (typeof AIRecommendationDropdown !== 'undefined') {
        const dropdown = new AIRecommendationDropdown(field, {
          maxSuggestions: 5,
          showConfidence: true,
          showReasoning: true
        });

        // Store reference for cleanup
        this.injectedDropdowns.set('category-dropdown', dropdown);

        // Set up category-specific event handling
        this.setupCategoryDropdownEvents(dropdown, targetField);

        console.log('Category suggestion dropdown injected');
      } else {
        // Fallback to basic dropdown if AIRecommendationDropdown not available
        console.warn('AIRecommendationDropdown not available, using fallback');
        this.injectAISuggestionDropdown(targetField, 'category', 'Category Suggestions');
      }
    }

    findInsertionPoint(targetField) {
      // Try to find a good insertion point (after label, wrapper, etc.)
      let insertionPoint = targetField;
      
      // Check if field is wrapped in a container
      const possibleWrappers = targetField.closest('.form-group, .input-group, .field-wrapper, .form-field');
      if (possibleWrappers) {
        insertionPoint = possibleWrappers;
      }

      return insertionPoint;
    }

    setupDropdownEventListeners(container, targetField, suggestionType) {
      const toggle = container.querySelector('.jumia-ai-dropdown-toggle');
      const menu = container.querySelector('.jumia-ai-dropdown-menu');
      const refreshBtn = container.querySelector('.refresh-suggestions');
      const generateBtn = container.querySelector('.generate-new');

      // Toggle dropdown
      toggle.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.toggleDropdown(menu, suggestionType);
      });

      // Refresh suggestions
      refreshBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.refreshSuggestions(suggestionType);
      });

      // Generate new suggestions
      generateBtn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.generateSuggestions(suggestionType);
      });

      // Close dropdown when clicking outside
      document.addEventListener('click', (e) => {
        if (!container.contains(e.target)) {
          menu.style.display = 'none';
        }
      });

      // Handle suggestion selection
      menu.addEventListener('click', (e) => {
        if (e.target.classList.contains('suggestion-item')) {
          e.preventDefault();
          e.stopPropagation();
          this.applySuggestion(targetField, e.target.textContent, suggestionType);
          menu.style.display = 'none';
        }
      });
    }

    setupSpecificationDropdownEvents(dropdown, targetField) {
      // Listen for field focus to trigger suggestion loading
      targetField.addEventListener('focus', () => {
        if (!this.aiSuggestions.specifications) {
          this.loadSpecificationSuggestions(dropdown);
        }
      });

      // Listen for suggestion selection events
      document.addEventListener('ai-suggestion-selected', (event) => {
        if (event.detail.field === dropdown.field) {
          this.applySpecificationSuggestion(targetField, event.detail.suggestion);
        }
      });
    }

    setupCategoryDropdownEvents(dropdown, targetField) {
      // Listen for field focus to trigger suggestion loading
      targetField.addEventListener('focus', () => {
        if (!this.aiSuggestions.category) {
          this.loadCategorySuggestions(dropdown);
        }
      });

      // Listen for field change to refresh suggestions
      targetField.addEventListener('change', () => {
        // Clear cached suggestions when category changes
        this.aiSuggestions.category = null;
      });

      // Listen for suggestion selection events
      document.addEventListener('ai-suggestion-selected', (event) => {
        if (event.detail.field === dropdown.field) {
          this.applyCategorySuggestion(targetField, event.detail.suggestion);
        }
      });
    }

    toggleDropdown(menu, suggestionType) {
      const isVisible = menu.style.display !== 'none';
      
      if (isVisible) {
        menu.style.display = 'none';
      } else {
        // Load suggestions if not already loaded
        if (!this.aiSuggestions[suggestionType]) {
          this.generateSuggestions(suggestionType);
        }
        menu.style.display = 'block';
      }
    }

    async generateSuggestions(suggestionType) {
      console.log(`Generating AI suggestions for ${suggestionType}`);
      
      // Show loading state
      this.setLoadingState(suggestionType, true);

      try {
        // Get current product data
        const productData = await this.getCurrentProductData();
        
        if (!productData) {
          throw new Error('No product data available');
        }

        // Get personalized recommendations if available
        let personalizedSuggestions = null;
        if (this.personalizationSystem && this.personalizationSystem.initialized) {
          try {
            const context = {
              fieldType: suggestionType,
              productData: productData,
              category: productData.category || 'general'
            };
            personalizedSuggestions = await this.personalizationSystem.getPersonalizedRecommendations(context);
          } catch (error) {
            console.warn('Failed to get personalized recommendations:', error);
          }
        }

        // Call AI service
        const suggestions = await this.callAIService(suggestionType, productData);
        
        // Merge personalized suggestions with AI suggestions
        const finalSuggestions = this.mergeSuggestions(personalizedSuggestions, suggestions, suggestionType);
        
        // Store and display suggestions
        this.aiSuggestions[suggestionType] = finalSuggestions;
        this.displaySuggestions(suggestionType, finalSuggestions);

      } catch (error) {
        console.error(`Failed to generate ${suggestionType} suggestions:`, error);
        this.displayError(suggestionType, error.message);
      } finally {
        this.setLoadingState(suggestionType, false);
      }
    }

    async refreshSuggestions(suggestionType) {
      // Clear cached suggestions and regenerate
      this.aiSuggestions[suggestionType] = null;
      await this.generateSuggestions(suggestionType);
    }

    setLoadingState(suggestionType, isLoading) {
      const container = document.querySelector(`[data-suggestion-type="${suggestionType}"]`);
      if (!container) return;

      const loadingIndicator = container.querySelector('.loading-indicator');
      const dropdownArrow = container.querySelector('.dropdown-arrow');
      
      if (isLoading) {
        loadingIndicator.style.display = 'inline';
        dropdownArrow.style.display = 'none';
      } else {
        loadingIndicator.style.display = 'none';
        dropdownArrow.style.display = 'inline';
      }
    }

    async getCurrentProductData() {
      // Extract current product data from the form
      const productData = {
        name: this.getFieldValue('input[name*="name"], input[name*="title"]'),
        description: this.getFieldValue('textarea[name*="description"]'),
        price: this.getFieldValue('input[name*="price"]'),
        category: this.getFieldValue('select[name*="category"]'),
        highlights: this.getFieldValue('textarea[name*="highlight"], input[name*="highlight"]'),
        specifications: this.getFieldValue('textarea[name*="spec"]'),
        brand: this.getFieldValue('input[name*="brand"], select[name*="brand"]'),
        color: this.getFieldValue('input[name*="color"], select[name*="color"]')
      };

      // Get region from URL or domain
      const region = this.detectRegion();
      
      return {
        userProduct: {
          name: productData.name || 'Unknown Product',
          salePrice: parseFloat(productData.price) || 0,
          currency: this.detectCurrency(region)
        },
        region,
        category: productData.category,
        currentTitle: productData.name,
        currentDescription: productData.description,
        currentHighlights: productData.highlights,
        currentSpecifications: productData.specifications,
        brand: productData.brand,
        color: productData.color
      };
    }

    getFieldValue(selector) {
      const field = document.querySelector(selector);
      if (!field) return null;
      
      if (field.tagName === 'SELECT') {
        return field.options[field.selectedIndex]?.text || field.value;
      }
      
      return field.value || field.textContent || null;
    }

    detectRegion() {
      const hostname = window.location.hostname.toLowerCase();
      const regionMap = {
        'jumia.com.ng': 'nigeria',
        'jumia.co.ke': 'kenya',
        'jumia.ug': 'uganda',
        'jumia.ci': 'ivory-coast',
        'jumia.com.eg': 'egypt',
        'jumia.com.gh': 'ghana',
        'jumia.sn': 'senegal',
        'jumia.ma': 'morocco',
        'jumia.com.dz': 'algeria'
      };

      for (const [domain, region] of Object.entries(regionMap)) {
        if (hostname.includes(domain)) {
          return region;
        }
      }

      return 'nigeria'; // Default
    }

    detectCurrency(region) {
      const currencyMap = {
        'nigeria': 'NGN',
        'kenya': 'KES',
        'uganda': 'UGX',
        'ivory-coast': 'XOF',
        'egypt': 'EGP',
        'ghana': 'GHS',
        'senegal': 'XOF',
        'morocco': 'MAD',
        'algeria': 'DZD'
      };

      return currencyMap[region] || 'NGN';
    }

    async callAIService(suggestionType, productData) {
      // For SKU generation, use local logic instead of AI service
      if (suggestionType === 'sku') {
        return this.generateSku(productData);
      }

      // For title and description, first try to query scraped data, then fallback to AI
      if (suggestionType === 'title' || suggestionType === 'description') {
        try {
          // First, query scraped competitor data
          const scrapedData = await this.queryScrapedData(productData);
          if (scrapedData && scrapedData.length > 0) {
            // Process scraped data to generate suggestions
            const processedSuggestions = await this.processScrapedDataForContent(suggestionType, scrapedData, productData);
            if (processedSuggestions && processedSuggestions.length > 0) {
              return {
                suggestions: processedSuggestions,
                source: 'competitor_data',
                confidence: 85
              };
            }
          }

          // If no scraped data or insufficient, fallback to AI generation
          console.log(`Insufficient scraped data for ${suggestionType}, using AI fallback`);
          return await this.callAIFallbackService(suggestionType, productData);

        } catch (error) {
          console.warn(`Error querying scraped data for ${suggestionType}, falling back to AI:`, error);
          return await this.callAIFallbackService(suggestionType, productData);
        }
      }

      // For specifications, use the specification recommendation engine
      if (suggestionType === 'specifications') {
        return this.callSpecificationRecommendationEngine(productData);
      }

      // Map other suggestion types to original API actions
      const actionMap = {
        'highlights': 'generate-description', // Use description generation for highlights
        'pricing': 'recommend-pricing'
      };

      const action = actionMap[suggestionType];
      if (!action) {
        throw new Error(`Unknown suggestion type: ${suggestionType}`);
      }

      // Send message to background script to call dashboard API
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: 'AI_CONTENT_GENERATION',
          action,
          data: productData
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (response && response.success) {
            resolve(response.data);
          } else {
            reject(new Error(response?.error || 'AI service request failed'));
          }
        });
      });
    }

    /**
     * Query scraped competitor data from the database
     */
    async queryScrapedData(productData) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: 'QUERY_SCRAPED_DATA',
          data: {
            type: 'marketplace',
            region: productData.region,
            category: productData.category,
            limit: 20
          }
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (response && response.success) {
            resolve(response.data);
          } else {
            reject(new Error(response?.error || 'Scraped data query failed'));
          }
        });
      });
    }

    /**
     * Process scraped competitor data to generate content suggestions
     */
    async processScrapedDataForContent(contentType, scrapedData, productData) {
      try {
        // Extract relevant competitor content based on type
        const competitorContent = [];

        if (contentType === 'title') {
          // Extract competitor titles
          scrapedData.forEach(item => {
            if (item.data && Array.isArray(item.data.products)) {
              item.data.products.forEach(product => {
                if (product.name || product.title) {
                  competitorContent.push({
                    title: product.name || product.title,
                    category: product.category,
                    brand: product.brand,
                    rating: product.verifiedRating,
                    sales: product.salesCount
                  });
                }
              });
            }
          });
        } else if (contentType === 'description') {
          // Extract competitor descriptions
          scrapedData.forEach(item => {
            if (item.data && Array.isArray(item.data.products)) {
              item.data.products.forEach(product => {
                if (product.description || product.productDescription) {
                  competitorContent.push({
                    description: product.description || product.productDescription,
                    category: product.category,
                    brand: product.brand,
                    rating: product.verifiedRating,
                    features: product.keyFeatures || []
                  });
                }
              });
            }
          });
        }

        // Filter and rank content based on relevance
        const filteredContent = this.filterRelevantContent(competitorContent, productData, contentType);

        // Generate suggestions from filtered content
        return this.generateSuggestionsFromContent(filteredContent, contentType, productData);

      } catch (error) {
        console.error('Error processing scraped data for content:', error);
        return [];
      }
    }

    /**
     * Filter content based on relevance to current product
     */
    filterRelevantContent(competitorContent, productData, contentType) {
      return competitorContent
        .filter(item => {
          // Basic filtering - can be enhanced with more sophisticated matching
          const itemCategory = item.category?.toLowerCase();
          const productCategory = productData.category?.toLowerCase();

          // Category match or no category specified
          const categoryMatch = !productCategory || !itemCategory ||
                               itemCategory.includes(productCategory) ||
                               productCategory.includes(itemCategory);

          // Brand match (optional - avoid direct brand copying)
          const brandMatch = !item.brand || !productData.brand ||
                            item.brand.toLowerCase() !== productData.brand.toLowerCase();

          return categoryMatch && brandMatch;
        })
        .sort((a, b) => {
          // Sort by rating and sales (higher rated/selling products first)
          const aScore = (a.rating || 0) + (a.sales || 0) / 100;
          const bScore = (b.rating || 0) + (b.sales || 0) / 100;
          return bScore - aScore;
        })
        .slice(0, 10); // Take top 10
    }

    /**
     * Generate suggestions from filtered competitor content
     */
    generateSuggestionsFromContent(filteredContent, contentType, productData) {
      if (filteredContent.length === 0) {
        return [];
      }

      const suggestions = [];

      if (contentType === 'title') {
        // Generate title variations
        filteredContent.slice(0, 5).forEach((item, index) => {
          const baseTitle = item.title;
          suggestions.push(baseTitle);

          // Create variations
          if (baseTitle && baseTitle.length > 10) {
            // Shorter version
            const words = baseTitle.split(' ');
            if (words.length > 4) {
              suggestions.push(words.slice(0, Math.ceil(words.length * 0.8)).join(' '));
            }

            // Emphasize different aspects
            if (productData.brand && !baseTitle.toLowerCase().includes(productData.brand.toLowerCase())) {
              suggestions.push(`${productData.brand} ${baseTitle}`);
            }
          }
        });
      } else if (contentType === 'description') {
        // Generate description suggestions
        filteredContent.slice(0, 3).forEach((item, index) => {
          const baseDescription = item.description;
          if (baseDescription) {
            suggestions.push(baseDescription);

            // Extract key features for shorter version
            const features = this.extractKeyFeaturesFromDescription(baseDescription);
            if (features.length > 0) {
              suggestions.push(`Key Features: ${features.join(', ')}`);
            }

            // Create benefit-focused version
            if (item.features && item.features.length > 0) {
              suggestions.push(`Benefits: ${item.features.join(', ')}`);
            }
          }
        });
      }

      // Remove duplicates and limit to 5 suggestions
      return [...new Set(suggestions)].slice(0, 5);
    }

    /**
     * Extract key features from a product description
     */
    extractKeyFeaturesFromDescription(description) {
      if (!description) return [];

      // Split by common separators and filter meaningful features
      const parts = description.split(/[•·\-*]/);
      return parts
        .map(part => part.trim())
        .filter(part => part.length > 10 && part.length < 100)
        .filter(part => !part.toLowerCase().includes('free shipping') &&
                       !part.toLowerCase().includes('warranty'))
        .slice(0, 5);
    }

    /**
     * Fallback to AI content generation service
     */
    async callAIFallbackService(contentType, productData) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: 'AI_CONTENT_FALLBACK',
          contentType,
          data: productData
        }, async (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (response && response.success) {
            // Store the AI-generated content for future reuse
            try {
              await this.storeAIGeneratedContent(contentType, response.data, productData);
            } catch (storageError) {
              console.warn('Failed to store AI-generated content:', storageError);
              // Don't fail the whole operation if storage fails
            }

            resolve(response.data);
          } else {
            reject(new Error(response?.error || 'AI fallback service request failed'));
          }
        });
      });
    }

    /**
     * Store AI-generated content for future reuse
     */
    async storeAIGeneratedContent(contentType, content, productData) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: 'AI_CONTENT_STORAGE',
          data: {
            contentType,
            content: content.content || content, // Handle different response formats
            productData,
            region: productData.region,
            source: 'ai_fallback'
          }
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (response && response.success) {
            console.log('AI-generated content stored for future reuse');
            resolve(response.data);
          } else {
            reject(new Error(response?.error || 'AI content storage failed'));
          }
        });
      });
    }

    async callSpecificationRecommendationEngine(productData) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: 'SPECIFICATION_RECOMMENDATIONS',
          data: productData
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (response && response.success) {
            resolve(response.data);
          } else {
            reject(new Error(response?.error || 'Specification recommendation service request failed'));
          }
        });
      });
    }

    async callCategorySuggestionEngine(productData) {
      return new Promise((resolve, reject) => {
        chrome.runtime.sendMessage({
          type: 'CATEGORY_SUGGESTIONS',
          data: {
            userProduct: productData.userProduct,
            currentCategory: productData.category,
            region: productData.region
          }
        }, (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
          } else if (response && response.success) {
            resolve(response.data);
          } else {
            reject(new Error(response?.error || 'Category suggestion service request failed'));
          }
        });
      });
    }

    async loadSpecificationSuggestions(dropdown) {
      dropdown.showLoading();

      try {
        const productData = await this.getCurrentProductData();
        const recommendations = await this.callSpecificationRecommendationEngine(productData);

        // Transform recommendations to dropdown format with categories
        const suggestions = this.transformSpecificationRecommendations(recommendations);

        dropdown.hideLoading();
        dropdown.show(suggestions);

      } catch (error) {
        console.error('Failed to load specification suggestions:', error);
        dropdown.hideLoading();
        dropdown.show([{
          id: 'error',
          text: 'Failed to load suggestions. Please try again.',
          confidence: 0,
          reasoning: 'Error loading recommendations'
        }]);
      }
    }

    async loadCategorySuggestions(dropdown) {
      dropdown.showLoading();

      try {
        const productData = await this.getCurrentProductData();
        const suggestions = await this.callCategorySuggestionEngine(productData);

        // Transform suggestions to dropdown format
        const transformedSuggestions = this.transformCategorySuggestions(suggestions);

        dropdown.hideLoading();
        dropdown.show(transformedSuggestions);

      } catch (error) {
        console.error('Failed to load category suggestions:', error);
        dropdown.hideLoading();
        dropdown.show([{
          id: 'error',
          text: 'Failed to load category suggestions. Please try again.',
          confidence: 0,
          reasoning: 'Error loading category recommendations'
        }]);
      }
    }

    transformSpecificationRecommendations(recommendations) {
      if (!recommendations || !recommendations.recommendations) {
        return [];
      }

      return recommendations.recommendations.map((rec, index) => ({
        id: `spec-${index}`,
        text: `${rec.specification}: ${rec.value}`,
        confidence: rec.confidence,
        reasoning: rec.reasoning,
        category: rec.category,
        categoryLabel: this.getCategoryLabel(rec.category),
        categoryIcon: this.getCategoryIcon(rec.category),
        priority: rec.priority || 'medium'
      }));
    }

    transformCategorySuggestions(suggestions) {
      if (!suggestions || !suggestions.suggestions) {
        return [];
      }

      return suggestions.suggestions.map((suggestion, index) => ({
        id: `category-${suggestion.categoryId}`,
        text: suggestion.categoryName,
        confidence: suggestion.confidence,
        reasoning: suggestion.reasoning,
        isCurrentCategory: suggestion.isCurrentCategory,
        categoryId: suggestion.categoryId
      }));
    }

    getCategoryLabel(category) {
      const labels = {
        'feature': 'Features',
        'benefit': 'Benefits',
        'technical': 'Technical Specs'
      };
      return labels[category] || 'General';
    }

    getCategoryIcon(category) {
      const icons = {
        'feature': '✨',
        'benefit': '💎',
        'technical': '🔧'
      };
      return icons[category] || '📋';
    }

    applySpecificationSuggestion(targetField, suggestion) {
      // Use the specification dropdown service for proper formatting
      if (window.getSpecificationDropdown) {
        const specService = window.getSpecificationDropdown();
        specService.applySpecificationToField(targetField, suggestion);
      } else {
        // Fallback formatting
        const currentValue = targetField.value || '';
        const separator = currentValue ? '\n• ' : '• ';
        const cleanText = suggestion.text.replace(/\d+%$/, '').trim(); // Remove confidence percentage
        targetField.value = currentValue + separator + cleanText;
        targetField.dispatchEvent(new Event('input', { bubbles: true }));
        targetField.dispatchEvent(new Event('change', { bubbles: true }));
      }

      // Show success feedback
      this.showAppliedFeedback('specifications');
    }

    applyCategorySuggestion(targetField, suggestion) {
      // For select fields, set the value to the category ID
      if (targetField.tagName.toLowerCase() === 'select') {
        targetField.value = suggestion.categoryId;
        targetField.dispatchEvent(new Event('change', { bubbles: true }));
      } else {
        // For input fields, set the text value
        targetField.value = suggestion.text;
        targetField.dispatchEvent(new Event('input', { bubbles: true }));
        targetField.dispatchEvent(new Event('change', { bubbles: true }));
      }

      // Show success feedback
      this.showAppliedFeedback('category');

      // Clear cached suggestions since category changed
      this.aiSuggestions.category = null;
    }

    generateSku(productData) {
      // Extract product details
      const brand = this.extractBrand(productData);
      const model = this.extractModel(productData);
      const color = this.extractColor(productData);
      const uniqueId = this.generateUniqueId();

      // Convert brand to code
      const brandCode = this.getBrandCode(brand);

      // Normalize color
      const colorCode = this.getColorCode(color);

      // Generate SKU
      const sku = `${brandCode}-${model}-${colorCode}-${uniqueId}`;

      return {
        generatedSku: sku,
        confidence: 100 // Rule-based, so 100% confidence
      };
    }

    extractBrand(productData) {
      // Try to extract brand from product name or form fields
      const productName = productData.currentTitle || productData.name || '';
      const brandSelectors = [
        'input[name*="brand"]',
        'select[name*="brand"]',
        'input[id*="brand"]',
        '[data-testid*="brand"]'
      ];

      let brand = this.getFieldValue(brandSelectors.join(', ')) || '';

      // If no brand field, try to extract from product name
      if (!brand && productName) {
        const commonBrands = ['iPhone', 'Samsung', 'Tecno', 'Infinix', 'Huawei', 'Nokia', 'Sony', 'LG', 'HTC'];
        for (const b of commonBrands) {
          if (productName.toLowerCase().includes(b.toLowerCase())) {
            brand = b;
            break;
          }
        }
      }

      return brand;
    }

    extractModel(productData) {
      const productName = productData.currentTitle || productData.name || '';

      // Try to find model in product name (usually after brand)
      const words = productName.split(' ');
      if (words.length > 1) {
        // Skip brand, take next significant word
        for (let i = 1; i < words.length; i++) {
          const word = words[i];
          // Look for model patterns (numbers, letters followed by numbers, etc.)
          if (/\d/.test(word) || /^[A-Za-z]+\d+$/.test(word)) {
            return word;
          }
        }
      }

      // Fallback to first word after brand
      return words.length > 1 ? words[1] : 'Unknown';
    }

    extractColor(productData) {
      const productName = productData.currentTitle || productData.name || '';
      const colorSelectors = [
        'input[name*="color"]',
        'select[name*="color"]',
        'input[id*="color"]',
        '[data-testid*="color"]'
      ];

      let color = this.getFieldValue(colorSelectors.join(', ')) || '';

      // If no color field, try to extract from product name
      if (!color && productName) {
        const commonColors = ['Black', 'White', 'Grey', 'Gray', 'Blue', 'Red', 'Green', 'Yellow', 'Purple', 'Pink', 'Gold', 'Silver'];
        for (const c of commonColors) {
          if (productName.toLowerCase().includes(c.toLowerCase())) {
            color = c;
            break;
          }
        }
      }

      return color || 'Unknown';
    }

    getBrandCode(brand) {
      const brandMap = {
        'iPhone': 'IPH',
        'Samsung': 'SAM',
        'Tecno': 'TEC',
        'Infinix': 'INF',
        'Huawei': 'HUA',
        'Nokia': 'NOK',
        'Sony': 'SON',
        'LG': 'LGE',
        'HTC': 'HTC',
        'Apple': 'APL',
        'Google': 'GOO',
        'OnePlus': 'ONE',
        'Xiaomi': 'XIA',
        'Oppo': 'OPP',
        'Vivo': 'VIV'
      };

      const upperBrand = brand.toUpperCase();
      return brandMap[upperBrand] || brand.substring(0, 3).toUpperCase();
    }

    getColorCode(color) {
      const colorMap = {
        'Black': 'BLK',
        'White': 'WHT',
        'Grey': 'GRY',
        'Gray': 'GRY',
        'Blue': 'BLU',
        'Red': 'RED',
        'Green': 'GRN',
        'Yellow': 'YLW',
        'Purple': 'PPL',
        'Pink': 'PNK',
        'Gold': 'GLD',
        'Silver': 'SLV',
        'Orange': 'ORG',
        'Brown': 'BRN'
      };

      const upperColor = color.toUpperCase();
      return colorMap[upperColor] || color.substring(0, 3).toUpperCase();
    }

    generateUniqueId() {
      // Generate a 3-digit random number for uniqueness
      return Math.floor(Math.random() * 900) + 100; // 100-999
    }

    displaySuggestions(suggestionType, suggestions) {
      const container = document.querySelector(`#suggestions-${suggestionType}`);
      if (!container) return;

      let suggestionItems = [];

      // Handle new unified response format from data-driven approach
      if (suggestions.suggestions && Array.isArray(suggestions.suggestions)) {
        suggestionItems = suggestions.suggestions;
      } else {
        // Fallback to old format handling
        switch (suggestionType) {
          case 'title':
            // Handle both fallback response format and original format
            if (suggestions.content) {
              // Fallback service response
              suggestionItems = [
                suggestions.content,
                ...this.generateTitleVariations(suggestions.content)
              ];
            } else if (suggestions.optimizedTitle) {
              // Original service response
              suggestionItems = [
                suggestions.optimizedTitle,
                ...this.generateTitleVariations(suggestions.optimizedTitle)
              ];
            }
            break;

          case 'description':
            // Handle both fallback response format and original format
            if (suggestions.content) {
              // Fallback service response
              suggestionItems = [
                suggestions.content,
                ...this.generateDescriptionVariationsFromContent(suggestions.content)
              ];
            } else if (suggestions.optimizedDescription) {
              // Original service response
              suggestionItems = [
                suggestions.optimizedDescription,
                ...this.generateDescriptionVariations(suggestions)
              ];
            }
            break;

          case 'highlights':
            suggestionItems = suggestions.keyFeatures || suggestions.sellingPoints || [];
            break;

          case 'specifications':
            suggestionItems = Object.entries(suggestions.enhancedSpecifications || {})
              .map(([key, value]) => `${key}: ${value}`);
            break;

          case 'pricing':
            suggestionItems = [
              `${suggestions.recommendedPrice} (Recommended)`,
              `${suggestions.priceRange?.min} - ${suggestions.priceRange?.max} (Range)`,
              `${suggestions.competitorAnalysis?.averagePrice} (Market Average)`
            ].filter(item => !item.includes('undefined'));
            break;

          case 'sku':
            suggestionItems = [suggestions.generatedSku];
            break;
        }
      }

      // Create suggestion HTML with source indicator
      const suggestionsHTML = suggestionItems.map((item, index) => {
        const sourceIndicator = this.getSourceIndicator(suggestions, suggestionType);
        return `
          <div class="suggestion-item" data-index="${index}" title="Click to apply this suggestion">
            <span class="suggestion-text">${this.sanitizeHTML(item)}</span>
            <span class="suggestion-confidence">${this.getSuggestionConfidence(suggestions, index)}%</span>
            ${sourceIndicator ? `<span class="suggestion-source">${sourceIndicator}</span>` : ''}
          </div>
        `;
      }).join('');

      container.innerHTML = suggestionsHTML || '<div class="no-suggestions">No suggestions available</div>';
    }

    generateTitleVariations(baseTitle) {
      if (!baseTitle) return [];
      
      // Generate simple variations
      const variations = [];
      const words = baseTitle.split(' ');
      
      if (words.length > 3) {
        // Shorter version
        variations.push(words.slice(0, Math.ceil(words.length * 0.7)).join(' '));
        
        // Reordered version
        if (words.length > 4) {
          const reordered = [words[0], ...words.slice(2), words[1]].join(' ');
          variations.push(reordered);
        }
      }
      
      return variations.slice(0, 2); // Limit to 2 variations
    }

    generateDescriptionVariations(suggestions) {
      const variations = [];
      
      if (suggestions.keyFeatures && suggestions.keyFeatures.length > 0) {
        variations.push(`Key Features: ${suggestions.keyFeatures.join(', ')}`);
      }
      
      if (suggestions.sellingPoints && suggestions.sellingPoints.length > 0) {
        variations.push(`Benefits: ${suggestions.sellingPoints.join(', ')}`);
      }
      
      return variations.slice(0, 2);
    }

    generateDescriptionVariationsFromContent(content) {
      const variations = [];
      
      // Extract key features from content
      const lines = content.split(/\n|•|·|-/);
      const features = lines.filter(line => {
        const trimmed = line.trim();
        return trimmed.length > 10 && trimmed.length < 100;
      }).slice(0, 3);
      
      if (features.length > 0) {
        variations.push(`Key Features: ${features.join(', ')}`);
      }
      
      // Create a shorter version
      if (content.length > 200) {
        const shortVersion = content.substring(0, 150) + '...';
        variations.push(shortVersion);
      }
      
      return variations.slice(0, 2);
    }

    getSourceIndicator(suggestions, suggestionType) {
      // Show source indicator for data-driven responses
      if (suggestions.source) {
        switch (suggestions.source) {
          case 'competitor_data':
            return '📊 Based on competitor data';
          case 'ai_generated':
            return '🤖 AI generated';
          default:
            return '';
        }
      }

      // Fallback for old format
      if (suggestions.content || suggestions.optimizedTitle || suggestions.optimizedDescription) {
        return '🤖 AI generated';
      }

      return '';
    }

    getSuggestionConfidence(suggestions, index) {
      // Handle new unified format
      if (suggestions.suggestions && Array.isArray(suggestions.suggestions)) {
        const baseConfidence = suggestions.confidence || 85;
        // Adjust confidence based on source
        let adjustedConfidence = baseConfidence;
        if (suggestions.source === 'competitor_data') {
          adjustedConfidence = Math.min(95, baseConfidence + 5); // Boost confidence for competitor data
        } else if (suggestions.source === 'ai_generated') {
          adjustedConfidence = Math.max(70, baseConfidence - 5); // Slightly lower for AI generated
        }
        // Decrease confidence slightly for variations
        return Math.max(60, adjustedConfidence - (index * 5));
      }

      // Handle old fallback response format
      const baseConfidence = suggestions.confidence || 85;

      // Adjust confidence based on source
      let adjustedConfidence = baseConfidence;
      if (suggestions.source === 'competitor_data') {
        adjustedConfidence = Math.min(95, baseConfidence + 5); // Boost confidence for competitor data
      } else if (suggestions.source === 'ai_generated') {
        adjustedConfidence = Math.max(70, baseConfidence - 5); // Slightly lower for AI generated
      }

      // Decrease confidence slightly for variations
      return Math.max(60, adjustedConfidence - (index * 5));
    }

    applySuggestion(targetField, suggestionText, suggestionType) {
      console.log(`Applying ${suggestionType} suggestion:`, suggestionText);
      
      // Clean up the suggestion text
      const cleanText = suggestionText.replace(/\d+%$/, '').trim(); // Remove confidence percentage
      
      // Find the applied suggestion details for tracking
      const appliedSuggestion = this.findSuggestionDetails(suggestionText, suggestionType);
      
      // Apply to field based on type
      if (targetField.tagName === 'TEXTAREA' || targetField.tagName === 'INPUT') {
        // For regular form fields
        targetField.value = cleanText;
        targetField.dispatchEvent(new Event('input', { bubbles: true }));
        targetField.dispatchEvent(new Event('change', { bubbles: true }));
      } else if (targetField.contentEditable === 'true') {
        // For contenteditable fields
        targetField.textContent = cleanText;
        targetField.dispatchEvent(new Event('input', { bubbles: true }));
      }

      // Focus the field to show the change
      targetField.focus();
      
      // Track recommendation success for personalization
      this.trackRecommendationSuccess(appliedSuggestion, suggestionType, 'applied');
      
      // Show success feedback
      this.showAppliedFeedback(suggestionType);
    }

    showAppliedFeedback(suggestionType) {
      const container = document.querySelector(`[data-suggestion-type="${suggestionType}"]`);
      if (!container) return;

      const toggle = container.querySelector('.jumia-ai-dropdown-toggle');
      const originalText = toggle.innerHTML;
      
      toggle.innerHTML = `
        <span class="ai-icon">✅</span>
        <span class="dropdown-label">Applied!</span>
      `;
      
      setTimeout(() => {
        toggle.innerHTML = originalText;
      }, 2000);
    }

    displayError(suggestionType, errorMessage) {
      const container = document.querySelector(`#suggestions-${suggestionType}`);
      if (!container) return;

      container.innerHTML = `
        <div class="suggestion-error">
          <span class="error-icon">⚠️</span>
          <span class="error-message">${this.sanitizeHTML(errorMessage)}</span>
          <button type="button" class="retry-button" onclick="this.closest('.jumia-ai-suggestion-container').querySelector('.generate-new').click()">
            Retry
          </button>
        </div>
      `;
    }

    sanitizeHTML(text) {
      const div = document.createElement('div');
      div.textContent = text;
      return div.innerHTML;
    }

    injectTopRightButtons() {
      // Prevent multiple injections
      if (document.getElementById('jumia-top-right-buttons')) {
        return;
      }

      // Create button container
      const buttonContainer = document.createElement('div');
      buttonContainer.id = 'jumia-top-right-buttons';
      buttonContainer.innerHTML = `
        <button id="jumia-dashboard-btn" class="jumia-top-btn" title="Open Dashboard">
          <span class="btn-icon">📊</span>
          <span class="btn-text">Dashboard</span>
        </button>
        <button id="jumia-smart-calc-btn" class="jumia-top-btn" title="Open Smart Calculator">
          <span class="btn-icon">🧮</span>
          <span class="btn-text">Smart Calc</span>
        </button>
      `;

      // Insert into page
      document.body.appendChild(buttonContainer);

      // Set up event listeners
      this.setupTopRightButtonListeners();

      // Add styles
      this.injectTopRightButtonStyles();

      console.log('Top-right buttons injected');
    }

    setupTopRightButtonListeners() {
      const dashboardBtn = document.getElementById('jumia-dashboard-btn');
      const calcBtn = document.getElementById('jumia-smart-calc-btn');

      if (dashboardBtn) {
        dashboardBtn.addEventListener('click', () => {
          this.openDashboard();
        });
      }

      if (calcBtn) {
        calcBtn.addEventListener('click', () => {
          this.toggleCalculatorModal();
        });
      }
    }

    async openDashboard() {
      try {
        // Get current tab info
        const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

        const contextData = {
          sourceUrl: tab.url,
          timestamp: Date.now()
        };

        // Send message to background script
        chrome.runtime.sendMessage({
          type: 'OPEN_DASHBOARD',
          data: contextData
        }, (response) => {
          if (chrome.runtime.lastError) {
            console.error('Failed to open dashboard:', chrome.runtime.lastError.message);
          } else if (response && response.success) {
            console.log('Dashboard opened successfully');
          } else {
            console.error('Failed to open dashboard:', response?.error);
          }
        });
      } catch (error) {
        console.error('Error opening dashboard:', error);
      }
    }

    toggleCalculatorModal() {
      let modal = document.getElementById('jumia-calculator-modal');

      if (modal) {
        // Toggle existing modal
        modal.style.display = modal.style.display === 'none' ? 'block' : 'none';
      } else {
        // Create new modal
        this.createCalculatorModal();
      }
    }

    createCalculatorModal() {
      const modal = document.createElement('div');
      modal.id = 'jumia-calculator-modal';
      modal.className = 'jumia-modal-overlay';
      modal.innerHTML = `
        <div class="jumia-modal-content">
          <div class="jumia-modal-header">
            <h2 class="jumia-modal-title">Smart Calculator</h2>
            <button class="jumia-modal-close" id="calculator-modal-close">&times;</button>
          </div>
          <div class="jumia-modal-body" id="calculator-modal-body">
            <!-- Calculator content will be injected here -->
            <div class="calculator-loading">
              <div class="loading-spinner"></div>
              <p>Loading calculator...</p>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      // Set up modal event listeners
      this.setupCalculatorModalListeners();

      // Load calculator content
      this.loadCalculatorContent();

      // Add modal styles
      this.injectCalculatorModalStyles();
    }

    setupCalculatorModalListeners() {
      const modal = document.getElementById('jumia-calculator-modal');
      const closeBtn = document.getElementById('calculator-modal-close');

      if (closeBtn) {
        closeBtn.addEventListener('click', () => {
          modal.style.display = 'none';
        });
      }

      // Close modal when clicking outside
      if (modal) {
        modal.addEventListener('click', (e) => {
          if (e.target === modal) {
            modal.style.display = 'none';
          }
        });
      }
    }

    async loadCalculatorContent() {
      const modalBody = document.getElementById('calculator-modal-body');
      if (!modalBody) return;

      try {
        // Create calculator form
        const calculatorHTML = `
          <div class="jumia-calculator-form">
            <div class="jumia-optimizer-section">
              <div class="jumia-optimizer-input-group">
                <label class="jumia-optimizer-label" for="calc-category">Category</label>
                <select class="jumia-optimizer-input" id="calc-category">
                  <option value="">Select Category</option>
                  <option value="Fashion">Fashion</option>
                  <option value="Electronics">Electronics</option>
                  <option value="Home">Home</option>
                  <option value="Mobile Phones">Mobile Phones</option>
                  <option value="Computers">Computers</option>
                  <option value="Health & Beauty">Health & Beauty</option>
                  <option value="Kids & Baby">Kids & Baby</option>
                  <option value="Sporting Goods">Sporting Goods</option>
                  <option value="Grocery">Grocery</option>
                  <option value="Automotive">Automotive</option>
                </select>
              </div>

              <div class="jumia-optimizer-input-group">
                <label class="jumia-optimizer-label" for="calc-cost-price">Cost Price (₦)</label>
                <input type="number" class="jumia-optimizer-input" id="calc-cost-price" placeholder="0.00" min="0" step="0.01">
              </div>

              <div class="jumia-optimizer-input-group">
                <label class="jumia-optimizer-label" for="calc-selling-price">Selling Price (₦)</label>
                <input type="number" class="jumia-optimizer-input" id="calc-selling-price" placeholder="0.00" min="0" step="0.01">
              </div>

              <div class="jumia-optimizer-input-group">
                <label class="jumia-optimizer-label" for="calc-shipping-cost">Shipping Cost (₦)</label>
                <input type="number" class="jumia-optimizer-input" id="calc-shipping-cost" placeholder="0.00" min="0" step="0.01">
              </div>

              <div class="jumia-optimizer-input-group">
                <label class="jumia-optimizer-label" for="calc-packaging-cost">Packaging Cost (₦)</label>
                <input type="number" class="jumia-optimizer-input" id="calc-packaging-cost" placeholder="0.00" min="0" step="0.01">
              </div>

              <button class="jumia-optimizer-button" id="calculate-profit-btn">
                <span class="btn-icon">🧮</span>
                Calculate Profit
              </button>
            </div>

            <div class="jumia-calculator-results" id="calculator-results" style="display: none;">
              <div class="result-section">
                <h3 class="result-section-title">Profit Analysis</h3>
                <div class="jumia-optimizer-info-grid" id="profit-results">
                  <!-- Results will be populated here -->
                </div>
              </div>
            </div>
          </div>
        `;

        modalBody.innerHTML = calculatorHTML;

        // Set up calculator event listeners
        this.setupCalculatorFormListeners();

      } catch (error) {
        console.error('Error loading calculator content:', error);
        modalBody.innerHTML = '<p>Error loading calculator. Please try again.</p>';
      }
    }

    setupCalculatorFormListeners() {
      const calculateBtn = document.getElementById('calculate-profit-btn');

      if (calculateBtn) {
        calculateBtn.addEventListener('click', () => {
          this.calculateProfitFromModal();
        });
      }
    }

    calculateProfitFromModal() {
      const category = document.getElementById('calc-category').value;
      const costPrice = parseFloat(document.getElementById('calc-cost-price').value) || 0;
      const sellingPrice = parseFloat(document.getElementById('calc-selling-price').value) || 0;
      const shippingCost = parseFloat(document.getElementById('calc-shipping-cost').value) || 0;
      const packagingCost = parseFloat(document.getElementById('calc-packaging-cost').value) || 0;

      if (!sellingPrice || !costPrice) {
        alert('Please enter both cost price and selling price');
        return;
      }

      // Use the profit calculator
      if (window.JumiaProfitCalculator) {
        const calculator = new window.JumiaProfitCalculator();
        const result = calculator.calculateProfit({
          category,
          costPrice,
          sellingPrice,
          shippingCost,
          packagingCost
        });

        this.displayCalculatorResults(result);
      } else {
        alert('Profit calculator not available');
      }
    }

    displayCalculatorResults(result) {
      const resultsDiv = document.getElementById('calculator-results');
      const profitResults = document.getElementById('profit-results');

      if (!result.success) {
        profitResults.innerHTML = `<div class="jumia-optimizer-notification error"><span class="notification-text">${result.error}</span></div>`;
        resultsDiv.style.display = 'block';
        return;
      }

      const { results, breakdown } = result;

      profitResults.innerHTML = `
        <div class="info-item">
          <span class="info-label">Commission Rate</span>
          <span class="info-value">${results.commission_rate}%</span>
        </div>
        <div class="info-item">
          <span class="info-label">Commission Amount</span>
          <span class="info-value">₦${results.commission_amount.toFixed(2)}</span>
        </div>
        <div class="info-item">
          <span class="info-label">Total Costs</span>
          <span class="info-value">₦${results.total_costs.toFixed(2)}</span>
        </div>
        <div class="info-item">
          <span class="info-label">Net Profit</span>
          <span class="info-value ${results.net_profit >= 0 ? 'positive' : 'negative'}">₦${results.net_profit.toFixed(2)}</span>
        </div>
        <div class="info-item">
          <span class="info-label">Profit Margin</span>
          <span class="info-value ${results.profit_margin >= 10 ? 'positive' : results.profit_margin >= 5 ? '' : 'negative'}">${results.profit_margin.toFixed(1)}%</span>
        </div>
        <div class="info-item">
          <span class="info-label">ROI</span>
          <span class="info-value ${results.roi >= 20 ? 'positive' : results.roi >= 10 ? '' : 'negative'}">${results.roi.toFixed(1)}%</span>
        </div>
        <div class="info-item">
          <span class="info-label">Breakeven Price</span>
          <span class="info-value">₦${results.breakeven_price.toFixed(2)}</span>
        </div>
      `;

      resultsDiv.style.display = 'block';
    }

    injectTopRightButtonStyles() {
      if (document.getElementById('jumia-top-right-button-styles')) {
        return;
      }

      const styles = document.createElement('style');
      styles.id = 'jumia-top-right-button-styles';
      styles.textContent = `
        #jumia-top-right-buttons {
          position: fixed;
          top: 20px;
          right: 20px;
          z-index: 10000;
          display: flex;
          flex-direction: column;
          gap: 8px;
        }

        .jumia-top-btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 10px 16px;
          background: linear-gradient(135deg, #007bff 0%, #0056b3 100%);
          color: white;
          border: none;
          border-radius: 8px;
          cursor: pointer;
          font-size: 14px;
          font-weight: 500;
          transition: all 0.2s ease;
          box-shadow: 0 2px 8px rgba(0, 123, 255, 0.3);
          min-width: 140px;
          justify-content: center;
        }

        .jumia-top-btn:hover {
          transform: translateY(-2px);
          box-shadow: 0 4px 12px rgba(0, 123, 255, 0.4);
          background: linear-gradient(135deg, #0056b3 0%, #004085 100%);
        }

        .jumia-top-btn:active {
          transform: translateY(0);
        }

        .jumia-top-btn .btn-icon {
          font-size: 16px;
        }

        .jumia-top-btn .btn-text {
          flex: 1;
          text-align: center;
        }

        /* Modal styles */
        .jumia-modal-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.5);
          z-index: 10001;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .jumia-modal-content {
          background: white;
          border-radius: 12px;
          box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
          max-width: 500px;
          width: 90%;
          max-height: 80vh;
          overflow-y: auto;
          animation: modalFadeIn 0.3s ease;
        }

        @keyframes modalFadeIn {
          from { opacity: 0; transform: scale(0.9); }
          to { opacity: 1; transform: scale(1); }
        }

        .jumia-modal-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px;
          border-bottom: 1px solid #e0e0e0;
        }

        .jumia-modal-title {
          margin: 0;
          font-size: 20px;
          font-weight: 600;
          color: #333;
        }

        .jumia-modal-close {
          background: none;
          border: none;
          font-size: 24px;
          cursor: pointer;
          color: #666;
          padding: 4px;
          border-radius: 4px;
          transition: background-color 0.2s;
        }

        .jumia-modal-close:hover {
          background: #f0f0f0;
          color: #333;
        }

        .jumia-modal-body {
          padding: 20px;
        }

        .calculator-loading {
          text-align: center;
          padding: 40px 20px;
        }

        .loading-spinner {
          width: 40px;
          height: 40px;
          border: 4px solid #f3f3f3;
          border-top: 4px solid #007bff;
          border-radius: 50%;
          animation: spin 1s linear infinite;
          margin: 0 auto 16px;
        }

        /* Responsive adjustments */
        @media (max-width: 768px) {
          #jumia-top-right-buttons {
            top: 10px;
            right: 10px;
          }

          .jumia-top-btn {
            min-width: 120px;
            padding: 8px 12px;
            font-size: 13px;
          }

          .jumia-modal-content {
            width: 95%;
            margin: 20px;
          }
        }
      `;

      document.head.appendChild(styles);
    }

    injectCalculatorModalStyles() {
      // Styles are already included in injectTopRightButtonStyles
      // Additional styles for calculator form are in overlay.css
    }

    injectDropdownStyles() {
      if (document.getElementById('jumia-ai-dropdown-styles')) {
        return; // Already injected
      }

      const styles = document.createElement('style');
      styles.id = 'jumia-ai-dropdown-styles';
      styles.textContent = `
        .jumia-ai-suggestion-container {
          margin-top: 8px;
          position: relative;
          z-index: 1000;
        }

        .jumia-ai-dropdown {
          position: relative;
          display: inline-block;
          width: 100%;
        }

        .jumia-ai-dropdown-toggle {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 8px 12px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border: none;
          border-radius: 6px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 500;
          width: 100%;
          transition: all 0.2s ease;
          box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .jumia-ai-dropdown-toggle:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 8px rgba(0,0,0,0.15);
        }

        .jumia-ai-dropdown-toggle .ai-icon {
          font-size: 16px;
        }

        .jumia-ai-dropdown-toggle .dropdown-label {
          flex: 1;
          text-align: left;
        }

        .jumia-ai-dropdown-toggle .dropdown-arrow {
          font-size: 12px;
          transition: transform 0.2s ease;
        }

        .jumia-ai-dropdown-toggle .loading-indicator {
          animation: spin 1s linear infinite;
        }

        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }

        .jumia-ai-dropdown-menu {
          position: absolute;
          top: 100%;
          left: 0;
          right: 0;
          background: white;
          border: 1px solid #e1e5e9;
          border-radius: 8px;
          box-shadow: 0 8px 24px rgba(0,0,0,0.12);
          z-index: 1001;
          margin-top: 4px;
          max-height: 300px;
          overflow-y: auto;
        }

        .dropdown-header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          background: #f8f9fa;
          border-bottom: 1px solid #e1e5e9;
          font-weight: 600;
          font-size: 14px;
          color: #495057;
        }

        .refresh-suggestions {
          background: none;
          border: none;
          cursor: pointer;
          font-size: 16px;
          padding: 4px;
          border-radius: 4px;
          transition: background-color 0.2s ease;
        }

        .refresh-suggestions:hover {
          background-color: #e9ecef;
        }

        .suggestions-list {
          max-height: 200px;
          overflow-y: auto;
        }

        .suggestion-item {
          display: flex;
          align-items: center;
          justify-content: space-between;
          padding: 12px 16px;
          cursor: pointer;
          border-bottom: 1px solid #f1f3f4;
          transition: background-color 0.2s ease;
        }

        .suggestion-item:hover {
          background-color: #f8f9fa;
        }

        .suggestion-item:last-child {
          border-bottom: none;
        }

        .suggestion-text {
          flex: 1;
          font-size: 13px;
          line-height: 1.4;
          color: #495057;
          margin-right: 8px;
        }

        .suggestion-confidence {
          font-size: 11px;
          color: #6c757d;
          background: #e9ecef;
          padding: 2px 6px;
          border-radius: 12px;
          font-weight: 500;
          margin-left: 4px;
        }

        .suggestion-source {
          font-size: 10px;
          color: #28a745;
          background: #d4edda;
          padding: 2px 6px;
          border-radius: 10px;
          font-weight: 500;
          margin-left: 4px;
          white-space: nowrap;
        }

        .no-suggestions {
          padding: 20px 16px;
          text-align: center;
          color: #6c757d;
          font-size: 13px;
          font-style: italic;
        }

        .suggestion-error {
          padding: 16px;
          text-align: center;
          color: #dc3545;
          font-size: 13px;
        }

        .error-icon {
          display: block;
          font-size: 24px;
          margin-bottom: 8px;
        }

        .error-message {
          display: block;
          margin-bottom: 12px;
        }

        .retry-button {
          background: #dc3545;
          color: white;
          border: none;
          padding: 6px 12px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 12px;
        }

        .retry-button:hover {
          background: #c82333;
        }

        .dropdown-footer {
          padding: 12px 16px;
          background: #f8f9fa;
          border-top: 1px solid #e1e5e9;
        }

        .generate-new {
          width: 100%;
          background: #28a745;
          color: white;
          border: none;
          padding: 8px 12px;
          border-radius: 4px;
          cursor: pointer;
          font-size: 13px;
          font-weight: 500;
          transition: background-color 0.2s ease;
        }

        .generate-new:hover {
          background: #218838;
        }

        /* Responsive adjustments */
        @media (max-width: 768px) {
          .jumia-ai-dropdown-menu {
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 90vw;
            max-width: 400px;
            max-height: 70vh;
          }
        }
      `;

      document.head.appendChild(styles);
    }

    /**
     * Check if onboarding should be shown to the user
     */
    shouldShowOnboarding() {
      try {
        const onboardingShown = localStorage.getItem('jumia-ai-onboarding-shown');
        const onboardingVersion = localStorage.getItem('jumia-ai-onboarding-version');

        // Show onboarding if never shown or version mismatch
        return !onboardingShown || onboardingVersion !== '2.0';
      } catch (error) {
        console.warn('Error checking onboarding status:', error);
        return true; // Show onboarding if we can't check
      }
    }

    /**
     * Show the onboarding flow with feature introduction and privacy notice
     */
    showOnboardingFlow() {
      if (this.onboardingShown) return;

      this.onboardingShown = true;
      this.createOnboardingModal();
      this.injectOnboardingStyles();
    }

    /**
     * Create the onboarding modal with multiple steps
     */
    createOnboardingModal() {
      const modal = document.createElement('div');
      modal.id = 'jumia-ai-onboarding-modal';
      modal.className = 'jumia-onboarding-overlay';

      modal.innerHTML = `
        <div class="jumia-onboarding-modal">
          <div class="onboarding-header">
            <div class="onboarding-logo">
              <span class="ai-icon-large">🤖</span>
              <h1>AI Recommendations</h1>
            </div>
            <button class="onboarding-close" id="onboarding-close">&times;</button>
          </div>

          <div class="onboarding-content">
            <div class="onboarding-step active" data-step="1">
              <div class="step-content">
                <h2>Welcome to AI-Powered Listing!</h2>
                <p>Enhance your VendorCentre experience with intelligent suggestions based on competitor analysis and market data.</p>

                <div class="feature-highlights">
                  <div class="feature-item">
                    <span class="feature-icon">📝</span>
                    <div class="feature-text">
                      <strong>Smart Titles & Descriptions</strong>
                      <p>Get optimized content based on successful competitor listings</p>
                    </div>
                  </div>
                  <div class="feature-item">
                    <span class="feature-icon">💰</span>
                    <div class="feature-text">
                      <strong>Pricing Intelligence</strong>
                      <p>Receive competitive pricing recommendations with market insights</p>
                    </div>
                  </div>
                  <div class="feature-item">
                    <span class="feature-icon">🏷️</span>
                    <div class="feature-text">
                      <strong>SKU Generation</strong>
                      <p>Automatically create unique, SEO-friendly product codes</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="onboarding-step" data-step="2">
              <div class="step-content">
                <h2>How It Works</h2>
                <p>Our AI analyzes thousands of competitor listings to provide personalized recommendations.</p>

                <div class="how-it-works">
                  <div class="step-item">
                    <div class="step-number">1</div>
                    <div class="step-description">
                      <strong>Fill Product Details</strong>
                      <p>Enter your product information as usual</p>
                    </div>
                  </div>
                  <div class="step-item">
                    <div class="step-number">2</div>
                    <div class="step-description">
                      <strong>AI Suggestions Appear</strong>
                      <p>Smart dropdowns appear next to relevant fields</p>
                    </div>
                  </div>
                  <div class="step-item">
                    <div class="step-number">3</div>
                    <div class="step-description">
                      <strong>Apply & Optimize</strong>
                      <p>Click suggestions to apply them instantly</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div class="onboarding-step" data-step="3">
              <div class="step-content">
                <h2>Privacy & Data Protection</h2>

                <div class="privacy-notice">
                  <div class="privacy-icon">🔒</div>
                  <h3>Your Data Security Matters</h3>
                  <ul class="privacy-points">
                    <li><strong>No Personal Data Stored:</strong> We only analyze product information you enter</li>
                    <li><strong>Encrypted Transmission:</strong> All data is encrypted in transit</li>
                    <li><strong>Competitor Insights:</strong> We use anonymized competitor data to improve suggestions</li>
                    <li><strong>Opt-out Available:</strong> You can disable AI recommendations anytime</li>
                    <li><strong>Usage Analytics:</strong> Anonymous usage data helps us improve the service</li>
                  </ul>

                  <div class="consent-section">
                    <label class="consent-checkbox">
                      <input type="checkbox" id="privacy-consent" checked>
                      <span class="checkmark"></span>
                      I understand and agree to the data usage described above
                    </label>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="onboarding-footer">
            <div class="step-indicators">
              <span class="indicator active" data-step="1"></span>
              <span class="indicator" data-step="2"></span>
              <span class="indicator" data-step="3"></span>
            </div>

            <div class="footer-buttons">
              <button class="btn-secondary" id="onboarding-skip">Skip Tour</button>
              <button class="btn-primary" id="onboarding-next">Next</button>
              <button class="btn-primary" id="onboarding-start" style="display: none;">Get Started!</button>
            </div>
          </div>
        </div>
      `;

      document.body.appendChild(modal);

      // Set up event listeners
      this.setupOnboardingEventListeners();

      console.log('Onboarding modal created');
    }

    /**
     * Set up event listeners for the onboarding modal
     */
    setupOnboardingEventListeners() {
      const modal = document.getElementById('jumia-ai-onboarding-modal');
      const closeBtn = document.getElementById('onboarding-close');
      const skipBtn = document.getElementById('onboarding-skip');
      const nextBtn = document.getElementById('onboarding-next');
      const startBtn = document.getElementById('onboarding-start');

      let currentStep = 1;
      const totalSteps = 3;

      const updateStep = (newStep) => {
        // Update active step
        document.querySelectorAll('.onboarding-step').forEach(step => {
          step.classList.remove('active');
        });
        document.querySelector(`.onboarding-step[data-step="${newStep}"]`).classList.add('active');

        // Update indicators
        document.querySelectorAll('.indicator').forEach(indicator => {
          indicator.classList.remove('active');
        });
        document.querySelector(`.indicator[data-step="${newStep}"]`).classList.add('active');

        // Update buttons
        if (newStep === totalSteps) {
          nextBtn.style.display = 'none';
          startBtn.style.display = 'inline-block';
        } else {
          nextBtn.style.display = 'inline-block';
          startBtn.style.display = 'none';
        }

        currentStep = newStep;
      };

      // Close modal
      const closeModal = () => {
        if (modal) {
          modal.remove();
        }
        this.markOnboardingComplete();
      };

      closeBtn.addEventListener('click', closeModal);
      skipBtn.addEventListener('click', closeModal);

      // Next button
      nextBtn.addEventListener('click', () => {
        if (currentStep < totalSteps) {
          updateStep(currentStep + 1);
        }
      });

      // Start button (final step)
      startBtn.addEventListener('click', () => {
        const consentGiven = document.getElementById('privacy-consent').checked;
        if (!consentGiven) {
          alert('Please review and agree to the privacy notice to continue.');
          return;
        }
        closeModal();
      });

      // Close on overlay click
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          closeModal();
        }
      });

      // Keyboard navigation
      document.addEventListener('keydown', (e) => {
        if (!modal) return;

        if (e.key === 'Escape') {
          closeModal();
        } else if (e.key === 'ArrowRight' && currentStep < totalSteps) {
          updateStep(currentStep + 1);
        } else if (e.key === 'ArrowLeft' && currentStep > 1) {
          updateStep(currentStep - 1);
        }
      });
    }

    /**
     * Mark onboarding as complete in localStorage
     */
    markOnboardingComplete() {
      try {
        localStorage.setItem('jumia-ai-onboarding-shown', 'true');
        localStorage.setItem('jumia-ai-onboarding-version', '2.0');
        localStorage.setItem('jumia-ai-onboarding-date', new Date().toISOString());
        console.log('Onboarding marked as complete');
      } catch (error) {
        console.warn('Failed to save onboarding status:', error);
      }
    }

    /**
     * Inject CSS styles for the onboarding modal
     */
    injectOnboardingStyles() {
      if (document.getElementById('jumia-onboarding-styles')) {
        return;
      }

      const styles = document.createElement('style');
      styles.id = 'jumia-onboarding-styles';
      styles.textContent = `
        .jumia-onboarding-overlay {
          position: fixed;
          top: 0;
          left: 0;
          width: 100%;
          height: 100%;
          background: rgba(0, 0, 0, 0.7);
          z-index: 10000;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: fadeIn 0.3s ease;
        }

        @keyframes fadeIn {
          from { opacity: 0; }
          to { opacity: 1; }
        }

        .jumia-onboarding-modal {
          background: white;
          border-radius: 16px;
          box-shadow: 0 20px 60px rgba(0, 0, 0, 0.3);
          max-width: 600px;
          width: 90%;
          max-height: 80vh;
          overflow: hidden;
          animation: slideUp 0.4s ease;
        }

        @keyframes slideUp {
          from { transform: translateY(30px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }

        .onboarding-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 24px;
          border-bottom: 1px solid #e1e5e9;
        }

        .onboarding-logo {
          display: flex;
          align-items: center;
          gap: 12px;
        }

        .ai-icon-large {
          font-size: 32px;
        }

        .onboarding-logo h1 {
          margin: 0;
          font-size: 24px;
          font-weight: 700;
          color: #333;
        }

        .onboarding-close {
          background: none;
          border: none;
          font-size: 28px;
          cursor: pointer;
          color: #666;
          padding: 4px;
          border-radius: 8px;
          transition: background-color 0.2s;
        }

        .onboarding-close:hover {
          background: #f0f0f0;
          color: #333;
        }

        .onboarding-content {
          padding: 0;
          min-height: 300px;
        }

        .onboarding-step {
          display: none;
          padding: 24px;
        }

        .onboarding-step.active {
          display: block;
        }

        .onboarding-step h2 {
          margin: 0 0 16px 0;
          font-size: 22px;
          font-weight: 600;
          color: #333;
        }

        .onboarding-step p {
          margin: 0 0 24px 0;
          color: #666;
          line-height: 1.6;
        }

        .feature-highlights {
          display: grid;
          gap: 16px;
        }

        .feature-item {
          display: flex;
          align-items: flex-start;
          gap: 12px;
          padding: 16px;
          background: #f8f9fa;
          border-radius: 8px;
        }

        .feature-icon {
          font-size: 24px;
          flex-shrink: 0;
        }

        .feature-text strong {
          display: block;
          margin-bottom: 4px;
          color: #333;
        }

        .feature-text p {
          margin: 0;
          color: #666;
          font-size: 14px;
        }

        .how-it-works {
          display: grid;
          gap: 20px;
        }

        .step-item {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .step-number {
          width: 40px;
          height: 40px;
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          border-radius: 50%;
          display: flex;
          align-items: center;
          justify-content: center;
          font-weight: 600;
          flex-shrink: 0;
        }

        .step-description strong {
          display: block;
          margin-bottom: 4px;
          color: #333;
        }

        .step-description p {
          margin: 0;
          color: #666;
          font-size: 14px;
        }

        .privacy-notice {
          text-align: center;
        }

        .privacy-icon {
          font-size: 48px;
          margin-bottom: 16px;
        }

        .privacy-notice h3 {
          margin: 0 0 20px 0;
          color: #333;
          font-size: 20px;
        }

        .privacy-points {
          text-align: left;
          margin: 0 0 24px 0;
          padding: 0;
          list-style: none;
        }

        .privacy-points li {
          margin-bottom: 12px;
          padding-left: 20px;
          position: relative;
          color: #555;
          line-height: 1.5;
        }

        .privacy-points li:before {
          content: "✓";
          position: absolute;
          left: 0;
          color: #28a745;
          font-weight: bold;
        }

        .consent-section {
          margin-top: 24px;
          padding: 16px;
          background: #f8f9fa;
          border-radius: 8px;
        }

        .consent-checkbox {
          display: flex;
          align-items: center;
          gap: 12px;
          cursor: pointer;
          font-size: 14px;
          color: #555;
        }

        .consent-checkbox input[type="checkbox"] {
          width: 18px;
          height: 18px;
          accent-color: #667eea;
        }

        .onboarding-footer {
          padding: 24px;
          border-top: 1px solid #e1e5e9;
          display: flex;
          justify-content: space-between;
          align-items: center;
        }

        .step-indicators {
          display: flex;
          gap: 8px;
        }

        .indicator {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          background: #e1e5e9;
          transition: background-color 0.3s;
        }

        .indicator.active {
          background: #667eea;
        }

        .footer-buttons {
          display: flex;
          gap: 12px;
        }

        .btn-primary, .btn-secondary {
          padding: 10px 20px;
          border-radius: 6px;
          font-weight: 500;
          cursor: pointer;
          transition: all 0.2s ease;
          border: none;
          font-size: 14px;
        }

        .btn-primary {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
        }

        .btn-primary:hover {
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(102, 126, 234, 0.3);
        }

        .btn-secondary {
          background: #f8f9fa;
          color: #666;
          border: 1px solid #e1e5e9;
        }

        .btn-secondary:hover {
          background: #e9ecef;
        }

        /* Responsive design */
        @media (max-width: 768px) {
          .jumia-onboarding-modal {
            width: 95%;
            margin: 20px;
          }

          .onboarding-header {
            padding: 20px;
          }

          .onboarding-content {
            padding: 0;
          }

          .onboarding-step {
            padding: 20px;
          }

          .onboarding-footer {
            padding: 20px;
            flex-direction: column;
            gap: 16px;
          }

          .footer-buttons {
            width: 100%;
            justify-content: space-between;
          }

          .btn-primary, .btn-secondary {
            flex: 1;
            padding: 12px 16px;
          }

          .feature-highlights {
            gap: 12px;
          }

          .feature-item {
            padding: 12px;
          }

          .how-it-works {
            gap: 16px;
          }

          .step-item {
            gap: 12px;
          }
        }
      `;

      document.head.appendChild(styles);
    }

    destroy() {
      // Clean up observers
      this.observerInstances.forEach(observer => observer.disconnect());
      this.observerInstances = [];

      // Destroy specification dropdown if it exists
      const specDropdown = this.injectedDropdowns.get('specification-dropdown');
      if (specDropdown && typeof specDropdown.destroy === 'function') {
        specDropdown.destroy();
      }

      // Remove injected dropdowns
      document.querySelectorAll('.jumia-ai-suggestion-container').forEach(container => {
        container.remove();
      });

      // Remove onboarding modal if exists
      const onboardingModal = document.getElementById('jumia-ai-onboarding-modal');
      if (onboardingModal) {
        onboardingModal.remove();
      }

      // Remove styles
      const styles = document.getElementById('jumia-ai-dropdown-styles');
      if (styles) {
        styles.remove();
      }

      const onboardingStyles = document.getElementById('jumia-onboarding-styles');
      if (onboardingStyles) {
        onboardingStyles.remove();
      }

      this.isActive = false;
      this.injectedDropdowns.clear();
      console.log('VendorCenter AI Integration: Destroyed');
    }
    /**
     * Merge personalized suggestions with AI suggestions
     */
    mergeSuggestions(personalizedSuggestions, aiSuggestions, suggestionType) {
      if (!personalizedSuggestions || personalizedSuggestions.length === 0) {
        return aiSuggestions;
      }

      // Convert personalized suggestions to the expected format
      const formattedPersonalized = personalizedSuggestions.map(suggestion => ({
        text: suggestion.value,
        confidence: suggestion.confidence,
        reasoning: suggestion.reasoning,
        source: suggestion.source,
        metadata: suggestion.metadata,
        isPersonalized: true
      }));

      // Merge and sort by confidence and personalization
      const merged = [...formattedPersonalized, ...aiSuggestions];
      return merged.sort((a, b) => {
        // Prioritize personalized suggestions
        if (a.isPersonalized && !b.isPersonalized) return -1;
        if (!a.isPersonalized && b.isPersonalized) return 1;
        
        // Then sort by confidence
        return (b.confidence || 0) - (a.confidence || 0);
      }).slice(0, 5); // Limit to top 5 suggestions
    }

    /**
     * Find suggestion details for tracking
     */
    findSuggestionDetails(suggestionText, suggestionType) {
      const suggestions = this.aiSuggestions[suggestionType] || [];
      const cleanText = suggestionText.replace(/\d+%$/, '').trim();
      
      return suggestions.find(suggestion => {
        const suggestionCleanText = (suggestion.text || suggestion).replace(/\d+%$/, '').trim();
        return suggestionCleanText === cleanText;
      }) || {
        value: cleanText,
        source: 'unknown',
        confidence: 0.5
      };
    }

    /**
     * Track recommendation success for personalization learning
     */
    async trackRecommendationSuccess(recommendation, suggestionType, outcome) {
      if (!this.personalizationSystem || !this.personalizationSystem.initialized) {
        return;
      }

      try {
        const productData = await this.getCurrentProductData();
        const context = {
          fieldType: suggestionType,
          category: productData.category || 'general',
          productData: productData
        };

        await this.personalizationSystem.trackRecommendationSuccess(
          recommendation,
          context,
          outcome
        );
      } catch (error) {
        console.warn('Failed to track recommendation success:', error);
      }
    }
  }

  // Initialize the integration
  const aiIntegration = new VendorCenterAIIntegration();
  
  // Auto-initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      setTimeout(() => aiIntegration.initialize(), 1000);
    });
  } else {
    setTimeout(() => aiIntegration.initialize(), 1000);
  }

  // Expose to global scope for debugging
  window.jumiaVendorCenterAI = aiIntegration;

  console.log('VendorCenter AI Integration: Script loaded');

})();