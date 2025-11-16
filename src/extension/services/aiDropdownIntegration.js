/**
 * AI Dropdown Integration Layer
 * Integrates the new dropdown system with existing VendorCentre AI integration
 * Provides seamless compatibility and enhanced functionality
 */

class AIDropdownIntegration {
    constructor() {
        this.dropdownManager = null;
        this.formFieldDetector = null;
        this.browserCompatibility = null;
        this.responsivePositioning = null;
        
        this.isInitialized = false;
        this.activeDropdowns = new Map();
        this.fieldMappings = new Map();
        
        // Configuration
        this.config = {
            enableLegacySupport: true,
            autoMigrate: true,
            preserveExistingDropdowns: false,
            enhancedPositioning: true,
            responsiveDesign: true
        };
        
        // Bind methods
        this.handleFieldFocus = this.handleFieldFocus.bind(this);
        this.handleFieldBlur = this.handleFieldBlur.bind(this);
        this.handleSuggestionRequest = this.handleSuggestionRequest.bind(this);
    }
    
    /**
     * Initializes the integration layer
     */
    async initialize() {
        if (this.isInitialized) {
            return;
        }
        
        console.log('AIDropdownIntegration: Initializing...');
        
        try {
            // Load required services
            await this.loadServices();
            
            // Set up integration with existing system
            this.setupLegacyIntegration();
            
            // Initialize field detection and dropdown creation
            this.initializeFieldDetection();
            
            // Set up event listeners
            this.setupEventListeners();
            
            this.isInitialized = true;
            console.log('AIDropdownIntegration: Initialized successfully');
            
        } catch (error) {
            console.error('AIDropdownIntegration: Initialization failed:', error);
            throw error;
        }
    }
    
    /**
     * Loads required services
     */
    async loadServices() {
        // Get dropdown manager
        if (typeof getDropdownManager === 'function') {
            this.dropdownManager = getDropdownManager();
        } else {
            throw new Error('DropdownManager not available');
        }
        
        // Get browser compatibility
        if (typeof getBrowserCompatibility === 'function') {
            this.browserCompatibility = getBrowserCompatibility();
        }
        
        // Get responsive positioning
        if (typeof getResponsivePositioning === 'function') {
            this.responsivePositioning = getResponsivePositioning();
        }
        
        // Get form field detector (from existing system)
        if (typeof FormFieldDetector !== 'undefined') {
            this.formFieldDetector = new FormFieldDetector();
        }
    }
    
    /**
     * Sets up integration with existing legacy system
     */
    setupLegacyIntegration() {
        if (!this.config.enableLegacySupport) {
            return;
        }
        
        // Check for existing VendorCenter AI Integration
        if (window.jumiaVendorCenterAIIntegration) {
            console.log('Legacy VendorCenter AI Integration detected');
            
            if (this.config.autoMigrate) {
                this.migrateLegacyDropdowns();
            }
        }
        
        // Override legacy dropdown creation if configured
        if (!this.config.preserveExistingDropdowns) {
            this.overrideLegacyDropdowns();
        }
    }
    
    /**
     * Migrates existing legacy dropdowns to new system
     */
    migrateLegacyDropdowns() {
        const legacyDropdowns = document.querySelectorAll('.jumia-ai-suggestion-container');
        
        legacyDropdowns.forEach(legacyContainer => {
            const suggestionType = legacyContainer.getAttribute('data-suggestion-type');
            const targetField = this.findTargetFieldForLegacyDropdown(legacyContainer);
            
            if (targetField && suggestionType) {
                // Create new dropdown to replace legacy one
                this.createEnhancedDropdown(targetField, suggestionType);
                
                // Remove legacy dropdown
                legacyContainer.remove();
                
                console.log(`Migrated legacy dropdown: ${suggestionType}`);
            }
        });
    }
    
    /**
     * Overrides legacy dropdown creation methods
     */
    overrideLegacyDropdowns() {
        // Override the legacy injectAISuggestionDropdown method if it exists
        if (window.jumiaVendorCenterAIIntegration && 
            typeof window.jumiaVendorCenterAIIntegration.injectAISuggestionDropdown === 'function') {
            
            const originalMethod = window.jumiaVendorCenterAIIntegration.injectAISuggestionDropdown;
            
            window.jumiaVendorCenterAIIntegration.injectAISuggestionDropdown = (targetField, suggestionType, label) => {
                // Use new dropdown system instead
                return this.createEnhancedDropdown(targetField, suggestionType, { label });
            };
            
            console.log('Legacy dropdown creation method overridden');
        }
    }
    
    /**
     * Initializes field detection and dropdown creation
     */
    initializeFieldDetection() {
        if (!this.formFieldDetector) {
            console.warn('FormFieldDetector not available, using fallback detection');
            this.setupFallbackFieldDetection();
            return;
        }
        
        // Use enhanced field detection
        this.formFieldDetector.detectFields().then(fields => {
            fields.forEach(field => {
                this.createDropdownForField(field);
            });
        });
        
        // Monitor for dynamic fields
        this.formFieldDetector.monitorDynamicChanges();
    }
    
    /**
     * Sets up fallback field detection for when FormFieldDetector is not available
     */
    setupFallbackFieldDetection() {
        const fieldMappings = [
            {
                selectors: ['input[name*="name"]', 'input[name*="title"]', 'textarea[name*="title"]'],
                type: 'title',
                label: 'Optimized Title Suggestions'
            },
            {
                selectors: ['textarea[name*="description"]', 'textarea[name*="detail"]'],
                type: 'description',
                label: 'Optimized Description Suggestions'
            },
            {
                selectors: [
                    'textarea[name*="highlight"]', 
                    'textarea[name*="feature"]',
                    'textarea[id*="highlight"]',
                    'textarea[id*="feature"]',
                    'textarea[placeholder*="highlight"]',
                    'textarea[placeholder*="feature"]',
                    'input[name*="highlight"]',
                    'input[id*="highlight"]'
                ],
                type: 'highlights',
                label: 'Optimized Highlight Suggestions'
            },
            {
                selectors: [
                    'textarea[name*="specification"]', 
                    'textarea[name*="spec"]',
                    'textarea[id*="specification"]',
                    'textarea[id*="spec"]',
                    'textarea[placeholder*="specification"]',
                    'textarea[placeholder*="spec"]',
                    'input[name*="specification"]',
                    'input[id*="specification"]'
                ],
                type: 'specifications',
                label: 'Enhanced Specification Suggestions'
            },
            {
                selectors: [
                    'input[name*="price"]', 
                    'input[id*="price"]',
                    'input[name*="global"]',
                    'input[id*="global"]',
                    'input[placeholder*="price"]',
                    'input[placeholder*="global"]',
                    'input[name*="selling"]',
                    'input[id*="selling"]'
                ],
                type: 'price',
                label: 'AI Pricing Recommendations'
            },
            {
                selectors: [
                    'input[name*="sku"]', 
                    'input[name*="seller-sku"]',
                    'input[id*="sku"]',
                    'input[id*="seller-sku"]',
                    'input[placeholder*="sku"]',
                    'input[name*="seller_sku"]',
                    'input[id*="seller_sku"]'
                ],
                type: 'sku',
                label: 'Seller SKU Generator'
            },
            {
                selectors: ['select[name*="category"]', 'input[name*="category"]', 'select[id*="category"]'],
                type: 'category',
                label: 'Category Refinement Suggestions'
            }
        ];
        
        console.log('AI Dropdown Integration: Starting fallback field detection...');
        
        fieldMappings.forEach(mapping => {
            console.log(`AI Dropdown Integration: Looking for ${mapping.type} fields...`);
            console.log(`AI Dropdown Integration: Selectors: ${mapping.selectors.join(', ')}`);
            
            const field = this.findFormField(mapping.selectors);
            if (field) {
                console.log(`AI Dropdown Integration: Found ${mapping.type} field:`, field);
                
                const detectedField = {
                    element: field,
                    type: mapping.type,
                    context: {
                        section: 'product-form',
                        label: mapping.label,
                        placeholder: field.placeholder || '',
                        required: field.required || false,
                        currentValue: field.value || ''
                    },
                    confidence: 90
                };
                
                this.createDropdownForField(detectedField);
            } else {
                console.log(`AI Dropdown Integration: No ${mapping.type} field found`);
            }
        });
        
        console.log('AI Dropdown Integration: Fallback field detection complete');
    }
    
    /**
     * Creates a dropdown for a detected field
     */
    createDropdownForField(field) {
        console.log(`AI Dropdown Integration: Creating dropdown for ${field.type} field...`);
        
        if (this.fieldMappings.has(field.element)) {
            console.log(`AI Dropdown Integration: Field already has dropdown, skipping`);
            return; // Already has dropdown
        }
        
        if (!this.dropdownManager) {
            console.error('AI Dropdown Integration: DropdownManager not available');
            return;
        }
        
        try {
            const dropdown = this.dropdownManager.createDropdown(field, {
                showConfidence: true,
                showReasoning: true,
                maxSuggestions: 5,
                fieldType: field.type
            });
            
            if (dropdown) {
                this.activeDropdowns.set(dropdown.id, dropdown);
                this.fieldMappings.set(field.element, dropdown);
                
                // Set up field-specific event listeners
                this.setupFieldEventListeners(field.element, dropdown);
                
                console.log(`AI Dropdown Integration: ✅ Created enhanced dropdown for ${field.type} field (ID: ${dropdown.id})`);
                
                // Immediately try to show the dropdown for testing
                setTimeout(() => {
                    console.log(`AI Dropdown Integration: Testing dropdown visibility for ${field.type}...`);
                    this.requestSuggestions(dropdown);
                }, 1000);
                
            } else {
                console.error(`AI Dropdown Integration: ❌ Failed to create dropdown for ${field.type} field`);
            }
        } catch (error) {
            console.error(`AI Dropdown Integration: Error creating dropdown for ${field.type}:`, error);
        }
    }
    
    /**
     * Creates an enhanced dropdown to replace legacy ones
     */
    createEnhancedDropdown(targetField, suggestionType, options = {}) {
        const fieldType = this.mapLegacyTypeToFieldType(suggestionType);
        
        const detectedField = {
            element: targetField,
            type: fieldType,
            context: {
                section: 'product-form',
                label: options.label || this.getDefaultLabel(fieldType),
                placeholder: targetField.placeholder || '',
                required: targetField.required || false,
                currentValue: targetField.value || ''
            },
            confidence: 95
        };
        
        return this.createDropdownForField(detectedField);
    }
    
    /**
     * Sets up field-specific event listeners
     */
    setupFieldEventListeners(fieldElement, dropdown) {
        // Focus event - show dropdown or prepare for suggestions
        fieldElement.addEventListener('focus', () => {
            this.handleFieldFocus(fieldElement, dropdown);
        });
        
        // Blur event - hide dropdown with delay
        fieldElement.addEventListener('blur', () => {
            this.handleFieldBlur(fieldElement, dropdown);
        });
        
        // Input event - refresh suggestions if needed
        fieldElement.addEventListener('input', () => {
            this.handleFieldInput(fieldElement, dropdown);
        });
        
        // Keyboard shortcuts
        fieldElement.addEventListener('keydown', (event) => {
            this.handleFieldKeydown(event, fieldElement, dropdown);
        });
    }
    
    /**
     * Sets up global event listeners
     */
    setupEventListeners() {
        // Listen for suggestion requests from legacy system
        document.addEventListener('ai-suggestion-request', this.handleSuggestionRequest);
        
        // Listen for dropdown manager events
        document.addEventListener('dropdown-manager-suggestion-applied', (event) => {
            this.handleSuggestionApplied(event.detail);
        });
        
        // Listen for responsive breakpoint changes
        document.addEventListener('responsive-breakpoint-change', (event) => {
            this.handleBreakpointChange(event.detail);
        });
        
        // Listen for legacy system events
        this.setupLegacyEventListeners();
    }
    
    /**
     * Sets up listeners for legacy system events
     */
    setupLegacyEventListeners() {
        // Listen for legacy dropdown toggle events
        document.addEventListener('click', (event) => {
            if (event.target.classList.contains('jumia-ai-dropdown-toggle')) {
                event.preventDefault();
                event.stopPropagation();
                
                const suggestionType = event.target.getAttribute('data-type');
                this.handleLegacyDropdownToggle(suggestionType, event.target);
            }
        });
    }
    
    /**
     * Handles field focus events
     */
    handleFieldFocus(fieldElement, dropdown) {
        // Show dropdown if it has suggestions
        if (dropdown.suggestions.length > 0) {
            this.dropdownManager.showDropdown(dropdown.id, dropdown.suggestions);
        } else {
            // Request suggestions
            this.requestSuggestions(dropdown);
        }
    }
    
    /**
     * Handles field blur events
     */
    handleFieldBlur(fieldElement, dropdown) {
        // Delay hiding to allow for dropdown interaction
        setTimeout(() => {
            if (!dropdown.element.matches(':hover')) {
                this.dropdownManager.hideDropdown(dropdown.id);
            }
        }, 200);
    }
    
    /**
     * Handles field input events
     */
    handleFieldInput(fieldElement, dropdown) {
        // Debounce input handling
        clearTimeout(dropdown.inputTimeout);
        dropdown.inputTimeout = setTimeout(() => {
            // Refresh suggestions if field value changed significantly
            const currentValue = fieldElement.value;
            const lastValue = dropdown.lastValue || '';
            
            if (Math.abs(currentValue.length - lastValue.length) > 5) {
                this.requestSuggestions(dropdown);
            }
            
            dropdown.lastValue = currentValue;
        }, 500);
    }
    
    /**
     * Handles field keyboard events
     */
    handleFieldKeydown(event, fieldElement, dropdown) {
        // Ctrl/Cmd + Space to trigger suggestions
        if ((event.ctrlKey || event.metaKey) && event.code === 'Space') {
            event.preventDefault();
            this.requestSuggestions(dropdown);
        }
        
        // Escape to hide dropdown
        if (event.key === 'Escape' && dropdown.isVisible) {
            this.dropdownManager.hideDropdown(dropdown.id);
        }
    }
    
    /**
     * Handles suggestion requests
     */
    handleSuggestionRequest(event) {
        const { fieldType, fieldElement, options } = event.detail;
        
        const dropdown = this.fieldMappings.get(fieldElement);
        if (dropdown) {
            this.requestSuggestions(dropdown, options);
        }
    }
    
    /**
     * Requests suggestions for a dropdown
     */
    async requestSuggestions(dropdown, options = {}) {
        try {
            // Show loading state
            this.dropdownManager.showDropdownLoading(dropdown.id);
            
            // Get current product data
            const productData = await this.getCurrentProductData();
            
            // Add current field value for specification fields
            if (dropdown.fieldType === 'specifications' || dropdown.fieldType === 'highlights') {
                options.currentValue = dropdown.field.element.value || '';
            }
            
            // Add current category for category fields
            if (dropdown.fieldType === 'category') {
                options.currentCategory = dropdown.field.element.value || dropdown.field.element.textContent || '';
            }
            
            // Request suggestions from appropriate service
            const suggestions = await this.getSuggestions(dropdown.fieldType, productData, options);
            
            // Format suggestions for dropdown (specifications, highlights, and categories already formatted by service)
            const formattedSuggestions = (dropdown.fieldType === 'specifications' || 
                                        dropdown.fieldType === 'highlights' || 
                                        dropdown.fieldType === 'category') 
                ? suggestions 
                : this.formatSuggestions(suggestions, dropdown.fieldType);
            
            // Show dropdown with suggestions
            this.dropdownManager.showDropdown(dropdown.id, formattedSuggestions);
            
        } catch (error) {
            console.error(`Failed to get suggestions for ${dropdown.fieldType}:`, error);
            
            // Hide loading and show error
            this.dropdownManager.hideDropdownLoading(dropdown.id);
            this.showErrorInDropdown(dropdown.id, error.message);
        }
    }
    
    /**
     * Gets suggestions from appropriate service
     */
    async getSuggestions(fieldType, productData, options = {}) {
        // Use specialized category refinement service for categories
        if (fieldType === 'category' && window.CategoryRefinementService) {
            try {
                const categoryService = new window.CategoryRefinementService();
                const currentCategory = options.currentCategory || productData.category;
                const region = productData.region || 'NG';
                
                const suggestions = await categoryService.suggestCategories(
                    productData.userProduct || productData, 
                    currentCategory, 
                    region
                );
                
                return suggestions.suggestions || [];
            } catch (error) {
                console.error('Category refinement service failed:', error);
                // Fall through to legacy integration
            }
        }
        
        // Use specialized specification dropdown service for specifications and highlights
        if ((fieldType === 'specifications' || fieldType === 'highlights') && 
            window.getSpecificationDropdown) {
            
            try {
                const specService = window.getSpecificationDropdown();
                const field = {
                    type: fieldType,
                    context: {
                        currentValue: options.currentValue || ''
                    }
                };
                
                return await specService.generateSpecificationRecommendations(field);
            } catch (error) {
                console.error(`Specification service failed for ${fieldType}:`, error);
                // Fall through to legacy integration
            }
        }
        
        // Use existing AI service integration
        if (window.jumiaVendorCenterAIIntegration && 
            typeof window.jumiaVendorCenterAIIntegration.callAIService === 'function') {
            
            return await window.jumiaVendorCenterAIIntegration.callAIService(fieldType, productData);
        }
        
        // Fallback to direct API calls
        return await this.callAIServiceDirect(fieldType, productData, options);
    }
    
    /**
     * Direct API call fallback
     */
    async callAIServiceDirect(fieldType, productData, options = {}) {
        return new Promise((resolve, reject) => {
            const messageType = fieldType === 'title' || fieldType === 'description' ? 
                'AI_CONTENT_FALLBACK' : 'AI_CONTENT_GENERATION';
            
            chrome.runtime.sendMessage({
                type: messageType,
                contentType: fieldType,
                action: this.getActionForFieldType(fieldType),
                data: productData,
                options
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
     * Formats suggestions for dropdown display
     */
    formatSuggestions(suggestions, fieldType) {
        const formatted = [];
        
        switch (fieldType) {
            case 'category':
                // Category suggestions are already formatted by the service
                if (Array.isArray(suggestions)) {
                    return suggestions.map(suggestion => ({
                        id: `category-${suggestion.categoryId}`,
                        text: suggestion.categoryName,
                        confidence: suggestion.confidence,
                        reasoning: suggestion.reasoning,
                        metadata: {
                            categoryId: suggestion.categoryId,
                            isCurrentCategory: suggestion.isCurrentCategory
                        }
                    }));
                }
                break;
                
            case 'title':
                if (suggestions.content) {
                    formatted.push({
                        id: 'title-1',
                        text: suggestions.content,
                        confidence: suggestions.confidence || 85,
                        reasoning: 'AI-generated optimized title'
                    });
                }
                break;
                
            case 'description':
                if (suggestions.content) {
                    formatted.push({
                        id: 'desc-1',
                        text: suggestions.content,
                        confidence: suggestions.confidence || 85,
                        reasoning: 'AI-generated optimized description'
                    });
                }
                break;
                
            case 'price':
                if (suggestions.recommendedPrice) {
                    formatted.push({
                        id: 'price-1',
                        text: suggestions.recommendedPrice.toString(),
                        confidence: 90,
                        reasoning: 'Recommended competitive price'
                    });
                }
                break;
                
            case 'sku':
                if (suggestions.generatedSku) {
                    formatted.push({
                        id: 'sku-1',
                        text: suggestions.generatedSku,
                        confidence: suggestions.confidence || 100,
                        reasoning: 'Generated unique SKU'
                    });
                }
                break;
                
            case 'highlights':
                if (suggestions.keyFeatures) {
                    suggestions.keyFeatures.forEach((feature, index) => {
                        formatted.push({
                            id: `highlight-${index + 1}`,
                            text: feature,
                            confidence: 80,
                            reasoning: 'Key product feature'
                        });
                    });
                }
                break;
                
            case 'specifications':
                if (suggestions.enhancedSpecifications) {
                    Object.entries(suggestions.enhancedSpecifications).forEach(([key, value], index) => {
                        formatted.push({
                            id: `spec-${index + 1}`,
                            text: `${key}: ${value}`,
                            confidence: 85,
                            reasoning: 'Enhanced specification'
                        });
                    });
                }
                break;
        }
        
        return formatted;
    }
    
    /**
     * Gets current product data from form
     */
    async getCurrentProductData() {
        // Use existing method if available
        if (window.jumiaVendorCenterAIIntegration && 
            typeof window.jumiaVendorCenterAIIntegration.getCurrentProductData === 'function') {
            
            return await window.jumiaVendorCenterAIIntegration.getCurrentProductData();
        }
        
        // Fallback extraction
        return this.extractProductDataFallback();
    }
    
    /**
     * Fallback product data extraction
     */
    extractProductDataFallback() {
        return {
            userProduct: {
                name: this.getFieldValue('input[name*="name"], input[name*="title"]') || 'Unknown Product',
                salePrice: parseFloat(this.getFieldValue('input[name*="price"]')) || 0,
                currency: 'NGN'
            },
            region: 'nigeria',
            category: this.getFieldValue('select[name*="category"]'),
            currentTitle: this.getFieldValue('input[name*="name"], input[name*="title"]'),
            currentDescription: this.getFieldValue('textarea[name*="description"]'),
            brand: this.getFieldValue('input[name*="brand"], select[name*="brand"]'),
            color: this.getFieldValue('input[name*="color"], select[name*="color"]')
        };
    }
    
    // Utility methods
    
    findTargetFieldForLegacyDropdown(legacyContainer) {
        // Try to find the associated field element
        const previousElement = legacyContainer.previousElementSibling;
        if (previousElement && (previousElement.tagName === 'INPUT' || previousElement.tagName === 'TEXTAREA')) {
            return previousElement;
        }
        
        // Look for field in parent container
        const parent = legacyContainer.parentElement;
        const field = parent.querySelector('input, textarea, select');
        return field;
    }
    
    mapLegacyTypeToFieldType(legacyType) {
        const mapping = {
            'title': 'title',
            'description': 'description',
            'highlights': 'highlights',
            'specifications': 'specifications',
            'pricing': 'price',
            'sku': 'sku'
        };
        
        return mapping[legacyType] || legacyType;
    }
    
    getDefaultLabel(fieldType) {
        const labels = {
            'title': 'Optimized Title Suggestions',
            'description': 'Optimized Description Suggestions',
            'highlights': 'Optimized Highlight Suggestions',
            'specifications': 'Enhanced Specification Suggestions',
            'price': 'AI Pricing Recommendations',
            'sku': 'Seller SKU Generator',
            'category': 'Category Refinement Suggestions'
        };
        
        return labels[fieldType] || 'AI Suggestions';
    }
    
    getActionForFieldType(fieldType) {
        const actions = {
            'highlights': 'generate-description',
            'specifications': 'enhance-specifications',
            'price': 'recommend-pricing'
        };
        
        return actions[fieldType] || 'generate-content';
    }
    
    findFormField(selectors) {
        for (const selector of selectors) {
            try {
                const elements = document.querySelectorAll(selector);
                for (const element of elements) {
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
    
    getFieldValue(selector) {
        const field = document.querySelector(selector);
        if (!field) return null;
        
        if (field.tagName === 'SELECT') {
            return field.options[field.selectedIndex]?.text || field.value;
        }
        
        return field.value || field.textContent || null;
    }
    
    handleSuggestionApplied(detail) {
        console.log('Suggestion applied:', detail);
        
        // Analytics or additional processing can be added here
    }
    
    handleBreakpointChange(detail) {
        console.log('Breakpoint changed:', detail);
        
        // Reposition all visible dropdowns
        this.dropdownManager.repositionAllDropdowns();
    }
    
    handleLegacyDropdownToggle(suggestionType, toggleElement) {
        // Find associated field and create enhanced dropdown
        const container = toggleElement.closest('.jumia-ai-suggestion-container');
        const targetField = this.findTargetFieldForLegacyDropdown(container);
        
        if (targetField) {
            const dropdown = this.fieldMappings.get(targetField);
            if (dropdown) {
                // Toggle existing enhanced dropdown
                if (dropdown.isVisible) {
                    this.dropdownManager.hideDropdown(dropdown.id);
                } else {
                    this.requestSuggestions(dropdown);
                }
            } else {
                // Create new enhanced dropdown
                this.createEnhancedDropdown(targetField, suggestionType);
            }
        }
    }
    
    showErrorInDropdown(dropdownId, errorMessage) {
        const dropdown = this.dropdownManager.getDropdownById(dropdownId);
        if (dropdown) {
            const errorSuggestion = {
                id: 'error-1',
                text: `Error: ${errorMessage}`,
                confidence: 0,
                reasoning: 'Please try again later'
            };
            
            this.dropdownManager.showDropdown(dropdownId, [errorSuggestion]);
        }
    }
    
    /**
     * Destroys the integration and cleans up resources
     */
    destroy() {
        // Destroy all active dropdowns
        this.activeDropdowns.forEach(dropdown => {
            this.dropdownManager.destroyDropdown(dropdown.id);
        });
        
        // Clear mappings
        this.activeDropdowns.clear();
        this.fieldMappings.clear();
        
        // Remove event listeners
        document.removeEventListener('ai-suggestion-request', this.handleSuggestionRequest);
        
        this.isInitialized = false;
        console.log('AIDropdownIntegration: Destroyed');
    }
}

// Create singleton instance
let aiDropdownIntegrationInstance = null;

/**
 * Gets the singleton AI dropdown integration instance
 * @returns {AIDropdownIntegration} The integration instance
 */
function getAIDropdownIntegration() {
    if (!aiDropdownIntegrationInstance) {
        aiDropdownIntegrationInstance = new AIDropdownIntegration();
    }
    return aiDropdownIntegrationInstance;
}

// Auto-initialize when page is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        setTimeout(() => {
            getAIDropdownIntegration().initialize().catch(console.error);
        }, 1000);
    });
} else {
    setTimeout(() => {
        getAIDropdownIntegration().initialize().catch(console.error);
    }, 1000);
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AIDropdownIntegration, getAIDropdownIntegration };
} else if (typeof window !== 'undefined') {
    window.AIDropdownIntegration = AIDropdownIntegration;
    window.getAIDropdownIntegration = getAIDropdownIntegration;
}