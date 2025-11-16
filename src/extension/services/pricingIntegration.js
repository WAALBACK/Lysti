/**
 * Pricing Integration Service
 * Integrates pricing recommendations with VendorCentre form fields
 * Handles communication between content script and dashboard API
 */

class PricingIntegration {
    constructor() {
        this.activeDropdowns = new Map();
        this.apiBaseUrl = 'http://localhost:3000/api'; // Dashboard API URL
        this.requestCache = new Map();
        this.cacheTimeout = 5 * 60 * 1000; // 5 minutes
        
        // Bind methods
        this.handleFieldFocus = this.handleFieldFocus.bind(this);
        this.handleFieldBlur = this.handleFieldBlur.bind(this);
        this.handleFormChange = this.handleFormChange.bind(this);
        
        this.init();
    }
    
    /**
     * Initialize pricing integration
     */
    init() {
        console.log('Initializing pricing integration...');
        
        // Wait for form field detector to be available
        this.waitForFormFieldDetector().then(() => {
            this.setupPriceFieldDetection();
            this.setupEventListeners();
        });
    }
    
    /**
     * Wait for form field detector to be loaded
     */
    async waitForFormFieldDetector() {
        return new Promise((resolve) => {
            const checkForDetector = () => {
                if (typeof FormFieldDetector !== 'undefined') {
                    resolve();
                } else {
                    setTimeout(checkForDetector, 100);
                }
            };
            checkForDetector();
        });
    }
    
    /**
     * Setup price field detection and monitoring
     */
    setupPriceFieldDetection() {
        // Detect existing price fields
        this.detectPriceFields();
        
        // Monitor for dynamically added fields
        const observer = new MutationObserver((mutations) => {
            let shouldRedetect = false;
            
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList') {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            const hasFormFields = node.querySelectorAll('input, textarea, select').length > 0;
                            if (hasFormFields) {
                                shouldRedetect = true;
                            }
                        }
                    });
                }
            });
            
            if (shouldRedetect) {
                setTimeout(() => this.detectPriceFields(), 500);
            }
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }
    
    /**
     * Detect price-related form fields
     */
    detectPriceFields() {
        const priceSelectors = [
            'input[name*="price"]',
            'input[id*="price"]',
            'input[placeholder*="price"]',
            'input[name*="cost"]',
            'input[id*="cost"]',
            'input[data-field*="price"]',
            'input[class*="price"]',
            // VendorCentre specific selectors
            'input[name="global_price"]',
            'input[name="sale_price"]',
            'input[id="global_price"]',
            'input[id="sale_price"]',
            '.price-input input',
            '.global-price input'
        ];
        
        const priceFields = [];
        
        priceSelectors.forEach(selector => {
            const fields = document.querySelectorAll(selector);
            fields.forEach(field => {
                if (!priceFields.find(f => f === field)) {
                    priceFields.push(field);
                }
            });
        });
        
        console.log(`Found ${priceFields.length} price fields`);
        
        // Setup pricing integration for each field
        priceFields.forEach(field => this.setupPriceField(field));
    }
    
    /**
     * Setup pricing integration for a specific field
     */
    setupPriceField(field) {
        // Skip if already setup
        if (field.dataset.pricingIntegrated) {
            return;
        }
        
        field.dataset.pricingIntegrated = 'true';
        field.dataset.priceField = 'true';
        
        // Add event listeners
        field.addEventListener('focus', this.handleFieldFocus);
        field.addEventListener('blur', this.handleFieldBlur);
        field.addEventListener('input', this.handleFormChange);
        
        // Add visual indicator
        this.addPricingIndicator(field);
        
        console.log('Setup pricing integration for field:', field);
    }
    
    /**
     * Add visual indicator for pricing-enabled fields
     */
    addPricingIndicator(field) {
        // Create indicator element
        const indicator = document.createElement('div');
        indicator.className = 'pricing-indicator';
        indicator.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2v20m9-9H3"/>
                <circle cx="12" cy="12" r="3"/>
            </svg>
            <span>AI Pricing</span>
        `;
        
        // Add styles if not already added
        if (!document.getElementById('pricing-indicator-styles')) {
            const style = document.createElement('style');
            style.id = 'pricing-indicator-styles';
            style.textContent = `
                .pricing-indicator {
                    position: absolute;
                    right: 8px;
                    top: 50%;
                    transform: translateY(-50%);
                    display: flex;
                    align-items: center;
                    gap: 4px;
                    font-size: 11px;
                    color: #059669;
                    pointer-events: none;
                    opacity: 0.7;
                    transition: opacity 0.2s ease;
                }
                
                .pricing-indicator svg {
                    width: 12px;
                    height: 12px;
                }
                
                .pricing-field-container {
                    position: relative;
                }
                
                .pricing-field-container:hover .pricing-indicator {
                    opacity: 1;
                }
                
                @media (max-width: 768px) {
                    .pricing-indicator span {
                        display: none;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Wrap field in container if not already wrapped
        if (!field.parentElement.classList.contains('pricing-field-container')) {
            const container = document.createElement('div');
            container.className = 'pricing-field-container';
            field.parentNode.insertBefore(container, field);
            container.appendChild(field);
            container.appendChild(indicator);
        }
    }
    
    /**
     * Setup global event listeners
     */
    setupEventListeners() {
        // Listen for form changes to update recommendations
        document.addEventListener('input', this.handleFormChange);
        
        // Listen for pricing application events
        document.addEventListener('pricing-applied', (event) => {
            this.handlePricingApplied(event.detail);
        });
        
        // Listen for page navigation to cleanup
        window.addEventListener('beforeunload', () => {
            this.cleanup();
        });
    }
    
    /**
     * Handle field focus - show pricing dropdown
     */
    async handleFieldFocus(event) {
        const field = event.target;
        
        if (!field.dataset.priceField) {
            return;
        }
        
        console.log('Price field focused, showing recommendations...');
        
        try {
            // Create or get existing dropdown
            let dropdown = this.activeDropdowns.get(field);
            if (!dropdown) {
                dropdown = new PricingDropdown({
                    element: field,
                    type: 'pricing'
                }, {
                    currencySymbol: this.detectCurrencySymbol()
                });
                this.activeDropdowns.set(field, dropdown);
            }
            
            // Show loading state
            dropdown.showLoading();
            
            // Get pricing recommendations
            const analysisResult = await this.getPricingRecommendations(field);
            
            // Hide loading and show recommendations
            dropdown.hideLoading();
            dropdown.showPricingRecommendations(analysisResult);
            
        } catch (error) {
            console.error('Error showing pricing recommendations:', error);
            
            // Show error in dropdown
            const dropdown = this.activeDropdowns.get(field);
            if (dropdown) {
                dropdown.hideLoading();
                dropdown.showError('Failed to load pricing recommendations');
            }
        }
    }
    
    /**
     * Handle field blur - hide dropdown after delay
     */
    handleFieldBlur(event) {
        const field = event.target;
        const dropdown = this.activeDropdowns.get(field);
        
        if (dropdown) {
            // Delay hiding to allow for dropdown interaction
            setTimeout(() => {
                if (!dropdown.element.matches(':hover')) {
                    dropdown.hide();
                }
            }, 150);
        }
    }
    
    /**
     * Handle form changes - update context for recommendations
     */
    handleFormChange(event) {
        // Debounce form changes
        clearTimeout(this.formChangeTimeout);
        this.formChangeTimeout = setTimeout(() => {
            this.updateRecommendationContext();
        }, 500);
    }
    
    /**
     * Get pricing recommendations from backend
     */
    async getPricingRecommendations(field) {
        try {
            // Extract product context from form
            const productContext = this.extractProductContext();
            
            // Create cache key
            const cacheKey = this.createCacheKey(productContext);
            
            // Check cache first
            const cached = this.requestCache.get(cacheKey);
            if (cached && Date.now() - cached.timestamp < this.cacheTimeout) {
                console.log('Using cached pricing recommendations');
                return cached.data;
            }
            
            // Prepare request data
            const requestData = {
                productData: productContext,
                region: this.detectRegion(),
                userId: await this.getUserId(),
                costPrice: this.extractCostPrice(),
                targetMargin: this.extractTargetMargin()
            };
            
            console.log('Requesting pricing recommendations:', requestData);
            
            // Make API request through background script
            const response = await this.makeAPIRequest('/api/pricing-recommendations', requestData);
            
            if (!response.success) {
                throw new Error(response.error || 'Failed to get pricing recommendations');
            }
            
            // Cache the result
            this.requestCache.set(cacheKey, {
                data: response.data,
                timestamp: Date.now()
            });
            
            return response.data;
            
        } catch (error) {
            console.error('Error getting pricing recommendations:', error);
            throw error;
        }
    }
    
    /**
     * Extract product context from current form
     */
    extractProductContext() {
        const context = {
            title: '',
            description: '',
            price: 0,
            brand: '',
            category: '',
            color: '',
            model: '',
            specifications: {},
            images: []
        };
        
        // Extract title
        const titleFields = document.querySelectorAll('input[name*="title"], input[name*="name"], textarea[name*="title"]');
        if (titleFields.length > 0) {
            context.title = titleFields[0].value.trim();
        }
        
        // Extract description
        const descFields = document.querySelectorAll('textarea[name*="description"], textarea[name*="desc"]');
        if (descFields.length > 0) {
            context.description = descFields[0].value.trim();
        }
        
        // Extract current price
        const priceFields = document.querySelectorAll('input[name*="price"], input[id*="price"]');
        if (priceFields.length > 0) {
            const priceValue = priceFields[0].value.replace(/[^\d]/g, '');
            context.price = parseInt(priceValue) || 0;
        }
        
        // Extract brand
        const brandFields = document.querySelectorAll('input[name*="brand"], select[name*="brand"]');
        if (brandFields.length > 0) {
            context.brand = brandFields[0].value.trim();
        }
        
        // Extract category
        const categoryFields = document.querySelectorAll('select[name*="category"], input[name*="category"]');
        if (categoryFields.length > 0) {
            context.category = categoryFields[0].value.trim();
        }
        
        return context;
    }
    
    /**
     * Detect currency symbol based on page content or region
     */
    detectCurrencySymbol() {
        // Look for existing currency symbols on the page
        const currencyPatterns = {
            '₦': /₦|NGN|Nigeria/i,
            'KSh': /KSh|KES|Kenya/i,
            'UGX': /UGX|Uganda/i,
            'GH₵': /GH₵|GHS|Ghana/i,
            'EGP': /EGP|Egypt/i,
            'MAD': /MAD|Morocco/i,
            'DZD': /DZD|Algeria/i,
            'XOF': /XOF|Senegal|Ivory.Coast/i
        };
        
        const pageText = document.body.textContent;
        
        for (const [symbol, pattern] of Object.entries(currencyPatterns)) {
            if (pattern.test(pageText)) {
                return symbol;
            }
        }
        
        // Default to Naira
        return '₦';
    }
    
    /**
     * Detect region based on domain or page content
     */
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
        
        return regionMap[hostname] || 'nigeria';
    }
    
    /**
     * Extract cost price from form if available
     */
    extractCostPrice() {
        const costFields = document.querySelectorAll('input[name*="cost"], input[id*="cost"], input[name*="buying"]');
        if (costFields.length > 0) {
            const costValue = costFields[0].value.replace(/[^\d]/g, '');
            return parseInt(costValue) || undefined;
        }
        return undefined;
    }
    
    /**
     * Extract target margin from form if available
     */
    extractTargetMargin() {
        const marginFields = document.querySelectorAll('input[name*="margin"], input[id*="margin"]');
        if (marginFields.length > 0) {
            const marginValue = marginFields[0].value.replace(/[^\d]/g, '');
            return parseInt(marginValue) || undefined;
        }
        return undefined;
    }
    
    /**
     * Get user ID from extension storage or session
     */
    async getUserId() {
        return new Promise((resolve) => {
            if (typeof chrome !== 'undefined' && chrome.storage) {
                chrome.storage.local.get(['userId'], (result) => {
                    resolve(result.userId || null);
                });
            } else {
                // Fallback to localStorage
                resolve(localStorage.getItem('userId') || null);
            }
        });
    }
    
    /**
     * Make API request through background script
     */
    async makeAPIRequest(endpoint, data) {
        return new Promise((resolve, reject) => {
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                // Use extension messaging
                chrome.runtime.sendMessage({
                    type: 'API_REQUEST',
                    endpoint,
                    data
                }, (response) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else if (response && response.error) {
                        reject(new Error(response.error));
                    } else {
                        resolve(response);
                    }
                });
            } else {
                // Direct fetch as fallback (for development/testing)
                fetch(`${this.apiBaseUrl}${endpoint}`, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'Accept': 'application/json'
                    },
                    body: JSON.stringify(data),
                    credentials: 'include' // Include cookies for authentication
                })
                .then(async response => {
                    const result = await response.json();
                    if (!response.ok) {
                        throw new Error(result.error || `HTTP ${response.status}: ${response.statusText}`);
                    }
                    resolve(result);
                })
                .catch(reject);
            }
        });
    }
    
    /**
     * Create cache key for request
     */
    createCacheKey(productContext) {
        const keyData = {
            title: productContext.title,
            category: productContext.category,
            price: productContext.price,
            brand: productContext.brand
        };
        
        return btoa(JSON.stringify(keyData));
    }
    
    /**
     * Update recommendation context when form changes
     */
    updateRecommendationContext() {
        // Clear cache when form changes significantly
        this.requestCache.clear();
        
        // Update any visible dropdowns
        this.activeDropdowns.forEach((dropdown, field) => {
            if (dropdown.isVisible) {
                // Refresh recommendations
                this.handleFieldFocus({ target: field });
            }
        });
    }
    
    /**
     * Handle pricing application event
     */
    handlePricingApplied(detail) {
        console.log('Pricing applied:', detail);
        
        // Track analytics
        this.trackPricingUsage(detail);
        
        // Store successful pricing for future reference
        this.storePricingFeedback(detail);
    }
    
    /**
     * Track pricing usage for analytics
     */
    trackPricingUsage(detail) {
        const event = {
            type: 'pricing_applied',
            data: {
                priceType: detail.priceType,
                confidence: detail.confidence,
                dataSource: detail.dataSource,
                timestamp: detail.timestamp
            }
        };
        
        // Send to background script for analytics
        if (typeof chrome !== 'undefined' && chrome.runtime) {
            chrome.runtime.sendMessage({
                type: 'TRACK_EVENT',
                event
            });
        }
    }
    
    /**
     * Store pricing feedback for improvement
     */
    storePricingFeedback(detail) {
        const feedback = {
            timestamp: Date.now(),
            priceType: detail.priceType,
            confidence: detail.confidence,
            applied: true
        };
        
        // Store in local storage for now
        const existingFeedback = JSON.parse(localStorage.getItem('pricingFeedback') || '[]');
        existingFeedback.push(feedback);
        
        // Keep only last 100 entries
        if (existingFeedback.length > 100) {
            existingFeedback.splice(0, existingFeedback.length - 100);
        }
        
        localStorage.setItem('pricingFeedback', JSON.stringify(existingFeedback));
    }
    
    /**
     * Cleanup resources
     */
    cleanup() {
        // Destroy all active dropdowns
        this.activeDropdowns.forEach((dropdown) => {
            dropdown.destroy();
        });
        this.activeDropdowns.clear();
        
        // Clear cache
        this.requestCache.clear();
        
        // Clear timeouts
        if (this.formChangeTimeout) {
            clearTimeout(this.formChangeTimeout);
        }
    }
}

// Initialize pricing integration when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        new PricingIntegration();
    });
} else {
    new PricingIntegration();
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PricingIntegration;
} else if (typeof window !== 'undefined') {
    window.PricingIntegration = PricingIntegration;
}