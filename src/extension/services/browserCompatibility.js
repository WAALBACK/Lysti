/**
 * Browser Compatibility Layer
 * Handles cross-browser compatibility for dropdown positioning and interactions
 * Ensures consistent behavior across Chrome, Firefox, Safari, and Edge
 */

class BrowserCompatibility {
    constructor() {
        this.browser = this.detectBrowser();
        this.version = this.detectBrowserVersion();
        this.features = this.detectFeatures();
        
        console.log(`Browser detected: ${this.browser} ${this.version}`);
    }
    
    /**
     * Detects the current browser
     * @returns {string} Browser name
     */
    detectBrowser() {
        const userAgent = navigator.userAgent.toLowerCase();
        
        if (userAgent.includes('chrome') && !userAgent.includes('edge')) {
            return 'chrome';
        } else if (userAgent.includes('firefox')) {
            return 'firefox';
        } else if (userAgent.includes('safari') && !userAgent.includes('chrome')) {
            return 'safari';
        } else if (userAgent.includes('edge')) {
            return 'edge';
        } else {
            return 'unknown';
        }
    }
    
    /**
     * Detects browser version
     * @returns {string} Browser version
     */
    detectBrowserVersion() {
        const userAgent = navigator.userAgent;
        let version = 'unknown';
        
        try {
            switch (this.browser) {
                case 'chrome':
                    version = userAgent.match(/chrome\/(\d+)/i)?.[1] || 'unknown';
                    break;
                case 'firefox':
                    version = userAgent.match(/firefox\/(\d+)/i)?.[1] || 'unknown';
                    break;
                case 'safari':
                    version = userAgent.match(/version\/(\d+)/i)?.[1] || 'unknown';
                    break;
                case 'edge':
                    version = userAgent.match(/edge\/(\d+)/i)?.[1] || 'unknown';
                    break;
            }
        } catch (e) {
            console.warn('Could not detect browser version:', e);
        }
        
        return version;
    }
    
    /**
     * Detects browser feature support
     * @returns {Object} Feature support object
     */
    detectFeatures() {
        return {
            // CSS features
            cssGrid: this.supportsCSSGrid(),
            cssFlexbox: this.supportsCSSFlexbox(),
            cssCustomProperties: this.supportsCSSCustomProperties(),
            cssScrollBehavior: this.supportsCSSScrollBehavior(),
            
            // JavaScript features
            intersectionObserver: this.supportsIntersectionObserver(),
            mutationObserver: this.supportsMutationObserver(),
            requestAnimationFrame: this.supportsRequestAnimationFrame(),
            
            // DOM features
            shadowDOM: this.supportsShadowDOM(),
            customElements: this.supportsCustomElements(),
            
            // Event features
            passiveEvents: this.supportsPassiveEvents(),
            touchEvents: this.supportsTouchEvents(),
            
            // Positioning features
            visualViewport: this.supportsVisualViewport(),
            scrollIntoView: this.supportsScrollIntoView()
        };
    }
    
    /**
     * Gets browser-specific positioning adjustments
     * @param {DOMRect} fieldRect - Field bounding rectangle
     * @param {DOMRect} dropdownRect - Dropdown bounding rectangle
     * @returns {Object} Position adjustments
     */
    getBrowserSpecificAdjustments(fieldRect, dropdownRect) {
        const adjustments = {
            top: 0,
            left: 0,
            zIndex: 10000
        };
        
        switch (this.browser) {
            case 'firefox':
                // Firefox has different scrollbar handling
                adjustments.top += this.getFirefoxScrollbarAdjustment();
                break;
                
            case 'safari':
                // Safari has different viewport calculations
                adjustments.top += this.getSafariViewportAdjustment();
                break;
                
            case 'edge':
                // Edge legacy compatibility
                adjustments.zIndex = 9999; // Lower z-index for Edge compatibility
                break;
        }
        
        return adjustments;
    }
    
    /**
     * Gets responsive positioning strategy based on screen size and browser
     * @param {number} screenWidth - Screen width
     * @param {number} screenHeight - Screen height
     * @returns {Object} Positioning strategy
     */
    getResponsivePositioningStrategy(screenWidth, screenHeight) {
        const strategy = {
            preferredPosition: 'below',
            maxWidth: 400,
            maxHeight: 300,
            margin: 10,
            collisionDetection: true,
            adaptiveWidth: true
        };
        
        // Mobile/tablet adjustments
        if (screenWidth <= 768) {
            strategy.maxWidth = Math.min(screenWidth - 32, 320);
            strategy.maxHeight = Math.min(screenHeight * 0.4, 250);
            strategy.margin = 16;
            strategy.adaptiveWidth = true;
        }
        
        // Small desktop adjustments
        if (screenWidth > 768 && screenWidth <= 1024) {
            strategy.maxWidth = Math.min(screenWidth * 0.4, 350);
            strategy.maxHeight = Math.min(screenHeight * 0.5, 280);
        }
        
        // Large desktop adjustments
        if (screenWidth > 1024) {
            strategy.maxWidth = 400;
            strategy.maxHeight = 350;
        }
        
        // Browser-specific adjustments
        switch (this.browser) {
            case 'firefox':
                // Firefox handles overflow differently
                strategy.maxHeight -= 20;
                break;
                
            case 'safari':
                // Safari has different scrolling behavior
                strategy.margin += 5;
                break;
        }
        
        return strategy;
    }
    
    /**
     * Enhanced positioning algorithm with browser compatibility
     * @param {HTMLElement} dropdown - Dropdown element
     * @param {HTMLElement} field - Field element
     * @param {Object} options - Positioning options
     */
    positionDropdown(dropdown, field, options = {}) {
        if (!dropdown || !field) {
            return;
        }
        
        const fieldRect = field.getBoundingClientRect();
        const dropdownRect = dropdown.getBoundingClientRect();
        const viewport = this.getViewportDimensions();
        const scroll = this.getScrollPosition();
        
        // Get responsive strategy
        const strategy = this.getResponsivePositioningStrategy(viewport.width, viewport.height);
        
        // Get browser-specific adjustments
        const adjustments = this.getBrowserSpecificAdjustments(fieldRect, dropdownRect);
        
        // Calculate base position
        let position = this.calculateBasePosition(fieldRect, dropdownRect, viewport, scroll, strategy);
        
        // Apply browser adjustments
        position.top += adjustments.top;
        position.left += adjustments.left;
        
        // Apply collision detection
        if (strategy.collisionDetection) {
            position = this.applyCollisionDetection(position, dropdownRect, viewport, scroll, strategy);
        }
        
        // Apply responsive width
        if (strategy.adaptiveWidth) {
            this.applyResponsiveWidth(dropdown, position, viewport, strategy);
        }
        
        // Set position with browser compatibility
        this.setElementPosition(dropdown, position, adjustments.zIndex);
        
        // Apply browser-specific styles
        this.applyBrowserSpecificStyles(dropdown);
    }
    
    /**
     * Calculates base dropdown position
     */
    calculateBasePosition(fieldRect, dropdownRect, viewport, scroll, strategy) {
        const dropdownHeight = Math.min(dropdownRect.height || strategy.maxHeight, strategy.maxHeight);
        const dropdownWidth = Math.min(dropdownRect.width || strategy.maxWidth, strategy.maxWidth);
        
        // Calculate vertical position
        let top = fieldRect.bottom + scroll.top + 4;
        const spaceBelow = viewport.height - fieldRect.bottom;
        const spaceAbove = fieldRect.top;
        
        if (spaceBelow < dropdownHeight + strategy.margin && spaceAbove > dropdownHeight + strategy.margin) {
            // Position above
            top = fieldRect.top + scroll.top - dropdownHeight - 4;
        }
        
        // Calculate horizontal position
        let left = fieldRect.left + scroll.left;
        
        // Ensure dropdown doesn't go off-screen horizontally
        if (left + dropdownWidth > viewport.width + scroll.left - strategy.margin) {
            left = Math.max(
                fieldRect.right + scroll.left - dropdownWidth,
                scroll.left + strategy.margin
            );
        }
        
        return { top, left, width: dropdownWidth, height: dropdownHeight };
    }
    
    /**
     * Applies collision detection and adjustment
     */
    applyCollisionDetection(position, dropdownRect, viewport, scroll, strategy) {
        const adjusted = { ...position };
        
        // Horizontal collision detection
        if (adjusted.left < scroll.left + strategy.margin) {
            adjusted.left = scroll.left + strategy.margin;
        }
        
        if (adjusted.left + adjusted.width > viewport.width + scroll.left - strategy.margin) {
            adjusted.left = viewport.width + scroll.left - adjusted.width - strategy.margin;
        }
        
        // Vertical collision detection
        if (adjusted.top < scroll.top + strategy.margin) {
            adjusted.top = scroll.top + strategy.margin;
        }
        
        if (adjusted.top + adjusted.height > viewport.height + scroll.top - strategy.margin) {
            adjusted.top = viewport.height + scroll.top - adjusted.height - strategy.margin;
        }
        
        return adjusted;
    }
    
    /**
     * Applies responsive width based on available space
     */
    applyResponsiveWidth(dropdown, position, viewport, strategy) {
        const availableWidth = viewport.width - (position.left - this.getScrollPosition().left) - strategy.margin;
        const optimalWidth = Math.min(availableWidth, strategy.maxWidth);
        
        dropdown.style.width = `${optimalWidth}px`;
        dropdown.style.maxWidth = `${strategy.maxWidth}px`;
        dropdown.style.minWidth = '280px';
    }
    
    /**
     * Sets element position with browser compatibility
     */
    setElementPosition(element, position, zIndex) {
        // Use transform for better performance where supported
        if (this.features.cssCustomProperties) {
            element.style.setProperty('--dropdown-top', `${position.top}px`);
            element.style.setProperty('--dropdown-left', `${position.left}px`);
        }
        
        element.style.position = 'absolute';
        element.style.top = `${position.top}px`;
        element.style.left = `${position.left}px`;
        element.style.zIndex = zIndex.toString();
        
        // Browser-specific positioning fixes
        if (this.browser === 'safari') {
            // Safari sometimes needs explicit positioning context
            element.style.transform = 'translateZ(0)';
        }
    }
    
    /**
     * Applies browser-specific styles
     */
    applyBrowserSpecificStyles(dropdown) {
        switch (this.browser) {
            case 'firefox':
                // Firefox scrollbar styling
                dropdown.style.scrollbarWidth = 'thin';
                break;
                
            case 'safari':
                // Safari webkit scrollbar styling
                dropdown.style.webkitOverflowScrolling = 'touch';
                break;
                
            case 'edge':
                // Edge legacy compatibility
                dropdown.style.msOverflowStyle = 'scrollbar';
                break;
        }
        
        // High contrast mode support
        if (window.matchMedia && window.matchMedia('(prefers-contrast: high)').matches) {
            dropdown.classList.add('high-contrast');
        }
        
        // Reduced motion support
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            dropdown.classList.add('reduced-motion');
        }
    }
    
    /**
     * Gets viewport dimensions with browser compatibility
     */
    getViewportDimensions() {
        if (this.features.visualViewport && window.visualViewport) {
            return {
                width: window.visualViewport.width,
                height: window.visualViewport.height
            };
        }
        
        return {
            width: window.innerWidth || document.documentElement.clientWidth,
            height: window.innerHeight || document.documentElement.clientHeight
        };
    }
    
    /**
     * Gets scroll position with browser compatibility
     */
    getScrollPosition() {
        return {
            top: window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0,
            left: window.pageXOffset || document.documentElement.scrollLeft || document.body.scrollLeft || 0
        };
    }
    
    /**
     * Creates a throttled function for performance
     */
    throttle(func, limit) {
        let inThrottle;
        return function() {
            const args = arguments;
            const context = this;
            if (!inThrottle) {
                func.apply(context, args);
                inThrottle = true;
                setTimeout(() => inThrottle = false, limit);
            }
        };
    }
    
    /**
     * Creates a debounced function for performance
     */
    debounce(func, wait) {
        let timeout;
        return function() {
            const context = this;
            const args = arguments;
            clearTimeout(timeout);
            timeout = setTimeout(() => func.apply(context, args), wait);
        };
    }
    
    // Feature detection methods
    supportsCSSGrid() {
        return CSS.supports('display', 'grid');
    }
    
    supportsCSSFlexbox() {
        return CSS.supports('display', 'flex');
    }
    
    supportsCSSCustomProperties() {
        return CSS.supports('--custom', 'property');
    }
    
    supportsCSSScrollBehavior() {
        return CSS.supports('scroll-behavior', 'smooth');
    }
    
    supportsIntersectionObserver() {
        return 'IntersectionObserver' in window;
    }
    
    supportsMutationObserver() {
        return 'MutationObserver' in window;
    }
    
    supportsRequestAnimationFrame() {
        return 'requestAnimationFrame' in window;
    }
    
    supportsShadowDOM() {
        return 'attachShadow' in Element.prototype;
    }
    
    supportsCustomElements() {
        return 'customElements' in window;
    }
    
    supportsPassiveEvents() {
        let supportsPassive = false;
        try {
            const opts = Object.defineProperty({}, 'passive', {
                get: function() {
                    supportsPassive = true;
                }
            });
            window.addEventListener('testPassive', null, opts);
            window.removeEventListener('testPassive', null, opts);
        } catch (e) {}
        return supportsPassive;
    }
    
    supportsTouchEvents() {
        return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
    }
    
    supportsVisualViewport() {
        return 'visualViewport' in window;
    }
    
    supportsScrollIntoView() {
        return 'scrollIntoView' in Element.prototype;
    }
    
    // Browser-specific adjustment methods
    getFirefoxScrollbarAdjustment() {
        // Firefox scrollbar width calculation
        const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
        return scrollbarWidth > 0 ? 2 : 0;
    }
    
    getSafariViewportAdjustment() {
        // Safari viewport calculation differences
        if (this.supportsTouchEvents()) {
            return 5; // Account for Safari mobile viewport quirks
        }
        return 0;
    }
    
    /**
     * Gets browser-specific event options
     */
    getEventOptions(passive = true) {
        if (this.features.passiveEvents) {
            return { passive };
        }
        return false;
    }
    
    /**
     * Adds browser-specific CSS classes to dropdown
     */
    addBrowserClasses(dropdown) {
        dropdown.classList.add(`browser-${this.browser}`);
        dropdown.classList.add(`browser-version-${this.version}`);
        
        // Feature classes
        Object.entries(this.features).forEach(([feature, supported]) => {
            if (supported) {
                dropdown.classList.add(`supports-${feature.replace(/([A-Z])/g, '-$1').toLowerCase()}`);
            }
        });
    }
}

// Create singleton instance
let browserCompatibilityInstance = null;

/**
 * Gets the singleton browser compatibility instance
 * @returns {BrowserCompatibility} The browser compatibility instance
 */
function getBrowserCompatibility() {
    if (!browserCompatibilityInstance) {
        browserCompatibilityInstance = new BrowserCompatibility();
    }
    return browserCompatibilityInstance;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { BrowserCompatibility, getBrowserCompatibility };
} else if (typeof window !== 'undefined') {
    window.BrowserCompatibility = BrowserCompatibility;
    window.getBrowserCompatibility = getBrowserCompatibility;
}