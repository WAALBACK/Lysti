/**
 * Responsive Positioning Utility
 * Handles responsive dropdown positioning across different screen sizes and orientations
 * Provides adaptive layouts for desktop, tablet, and mobile devices
 */

class ResponsivePositioning {
    constructor() {
        this.breakpoints = {
            mobile: 768,
            tablet: 1024,
            desktop: 1200,
            largeDesktop: 1600
        };
        
        this.currentBreakpoint = this.getCurrentBreakpoint();
        this.orientation = this.getOrientation();
        
        // Listen for viewport changes
        this.setupViewportListeners();
    }
    
    /**
     * Gets the current breakpoint based on screen width
     * @returns {string} Current breakpoint name
     */
    getCurrentBreakpoint() {
        const width = window.innerWidth;
        
        if (width <= this.breakpoints.mobile) {
            return 'mobile';
        } else if (width <= this.breakpoints.tablet) {
            return 'tablet';
        } else if (width <= this.breakpoints.desktop) {
            return 'desktop';
        } else {
            return 'largeDesktop';
        }
    }
    
    /**
     * Gets the current screen orientation
     * @returns {string} Orientation ('portrait' or 'landscape')
     */
    getOrientation() {
        if (screen.orientation) {
            return screen.orientation.angle === 0 || screen.orientation.angle === 180 ? 'portrait' : 'landscape';
        }
        return window.innerHeight > window.innerWidth ? 'portrait' : 'landscape';
    }
    
    /**
     * Sets up viewport change listeners
     */
    setupViewportListeners() {
        // Debounced resize handler
        const handleResize = this.debounce(() => {
            const newBreakpoint = this.getCurrentBreakpoint();
            const newOrientation = this.getOrientation();
            
            if (newBreakpoint !== this.currentBreakpoint || newOrientation !== this.orientation) {
                this.currentBreakpoint = newBreakpoint;
                this.orientation = newOrientation;
                
                // Dispatch breakpoint change event
                this.dispatchBreakpointChange();
            }
        }, 150);
        
        window.addEventListener('resize', handleResize);
        
        // Orientation change listener
        if (screen.orientation) {
            screen.orientation.addEventListener('change', () => {
                setTimeout(() => {
                    this.orientation = this.getOrientation();
                    this.dispatchBreakpointChange();
                }, 100); // Small delay to ensure viewport has updated
            });
        }
    }
    
    /**
     * Gets responsive positioning configuration for current breakpoint
     * @param {string} fieldType - Type of field being positioned
     * @returns {Object} Positioning configuration
     */
    getPositioningConfig(fieldType = 'default') {
        const baseConfig = {
            maxWidth: 400,
            maxHeight: 350,
            margin: 10,
            preferredPosition: 'below',
            adaptiveWidth: true,
            collisionDetection: true,
            animationDuration: 200
        };
        
        // Breakpoint-specific configurations
        const breakpointConfigs = {
            mobile: {
                maxWidth: Math.min(window.innerWidth - 32, 300),
                maxHeight: Math.min(window.innerHeight * 0.4, 250),
                margin: 16,
                preferredPosition: this.orientation === 'portrait' ? 'below' : 'overlay',
                adaptiveWidth: true,
                fullWidthOnSmall: true,
                touchOptimized: true
            },
            
            tablet: {
                maxWidth: Math.min(window.innerWidth * 0.5, 350),
                maxHeight: Math.min(window.innerHeight * 0.5, 300),
                margin: 12,
                preferredPosition: 'below',
                adaptiveWidth: true,
                touchOptimized: true
            },
            
            desktop: {
                maxWidth: 400,
                maxHeight: 350,
                margin: 10,
                preferredPosition: 'below',
                adaptiveWidth: false
            },
            
            largeDesktop: {
                maxWidth: 450,
                maxHeight: 400,
                margin: 10,
                preferredPosition: 'below',
                adaptiveWidth: false,
                showMoreSuggestions: true
            }
        };
        
        // Field-type specific adjustments
        const fieldTypeAdjustments = {
            price: {
                maxHeight: Math.min(breakpointConfigs[this.currentBreakpoint].maxHeight, 200)
            },
            sku: {
                maxHeight: Math.min(breakpointConfigs[this.currentBreakpoint].maxHeight, 180)
            },
            highlights: {
                maxHeight: breakpointConfigs[this.currentBreakpoint].maxHeight + 50
            },
            specifications: {
                maxHeight: breakpointConfigs[this.currentBreakpoint].maxHeight + 50
            }
        };
        
        return {
            ...baseConfig,
            ...breakpointConfigs[this.currentBreakpoint],
            ...(fieldTypeAdjustments[fieldType] || {})
        };
    }
    
    /**
     * Calculates responsive position for dropdown
     * @param {HTMLElement} dropdown - Dropdown element
     * @param {HTMLElement} field - Field element
     * @param {Object} options - Positioning options
     * @returns {Object} Position coordinates and dimensions
     */
    calculateResponsivePosition(dropdown, field, options = {}) {
        const config = this.getPositioningConfig(options.fieldType);
        const fieldRect = field.getBoundingClientRect();
        const viewport = this.getViewportInfo();
        const scroll = this.getScrollInfo();
        
        let position = {
            top: 0,
            left: 0,
            width: config.maxWidth,
            height: config.maxHeight,
            position: 'absolute'
        };
        
        // Calculate position based on breakpoint
        switch (this.currentBreakpoint) {
            case 'mobile':
                position = this.calculateMobilePosition(fieldRect, viewport, scroll, config);
                break;
                
            case 'tablet':
                position = this.calculateTabletPosition(fieldRect, viewport, scroll, config);
                break;
                
            case 'desktop':
            case 'largeDesktop':
                position = this.calculateDesktopPosition(fieldRect, viewport, scroll, config);
                break;
        }
        
        // Apply collision detection
        if (config.collisionDetection) {
            position = this.applyCollisionDetection(position, viewport, scroll, config);
        }
        
        return position;
    }
    
    /**
     * Calculates mobile-specific positioning
     */
    calculateMobilePosition(fieldRect, viewport, scroll, config) {
        const position = {
            width: config.maxWidth,
            height: config.maxHeight,
            position: 'absolute'
        };
        
        if (config.preferredPosition === 'overlay' || this.orientation === 'landscape') {
            // Overlay positioning for landscape or when space is limited
            position.top = viewport.height * 0.2 + scroll.top;
            position.left = (viewport.width - config.maxWidth) / 2 + scroll.left;
            position.position = 'fixed';
        } else {
            // Standard below-field positioning
            position.top = fieldRect.bottom + scroll.top + 8;
            position.left = Math.max(config.margin, fieldRect.left + scroll.left);
            
            // Ensure full width utilization on small screens
            if (config.fullWidthOnSmall && viewport.width <= 480) {
                position.left = config.margin + scroll.left;
                position.width = viewport.width - (config.margin * 2);
            }
        }
        
        return position;
    }
    
    /**
     * Calculates tablet-specific positioning
     */
    calculateTabletPosition(fieldRect, viewport, scroll, config) {
        const position = {
            width: config.maxWidth,
            height: config.maxHeight,
            position: 'absolute'
        };
        
        // Standard below-field positioning with responsive width
        position.top = fieldRect.bottom + scroll.top + 6;
        position.left = fieldRect.left + scroll.left;
        
        // Adjust width based on available space
        const availableWidth = viewport.width - position.left + scroll.left - config.margin;
        position.width = Math.min(config.maxWidth, availableWidth);
        
        return position;
    }
    
    /**
     * Calculates desktop-specific positioning
     */
    calculateDesktopPosition(fieldRect, viewport, scroll, config) {
        const position = {
            width: config.maxWidth,
            height: config.maxHeight,
            position: 'absolute'
        };
        
        // Standard below-field positioning
        position.top = fieldRect.bottom + scroll.top + 4;
        position.left = fieldRect.left + scroll.left;
        
        // Check if there's space below, otherwise position above
        const spaceBelow = viewport.height - fieldRect.bottom;
        const spaceAbove = fieldRect.top;
        
        if (spaceBelow < config.maxHeight + config.margin && spaceAbove > config.maxHeight + config.margin) {
            position.top = fieldRect.top + scroll.top - config.maxHeight - 4;
        }
        
        return position;
    }
    
    /**
     * Applies collision detection and boundary constraints
     */
    applyCollisionDetection(position, viewport, scroll, config) {
        const adjusted = { ...position };
        
        // Horizontal boundaries
        if (adjusted.left < scroll.left + config.margin) {
            adjusted.left = scroll.left + config.margin;
        }
        
        if (adjusted.left + adjusted.width > viewport.width + scroll.left - config.margin) {
            adjusted.left = viewport.width + scroll.left - adjusted.width - config.margin;
            
            // If still doesn't fit, reduce width
            if (adjusted.left < scroll.left + config.margin) {
                adjusted.left = scroll.left + config.margin;
                adjusted.width = viewport.width - (config.margin * 2);
            }
        }
        
        // Vertical boundaries
        if (adjusted.top < scroll.top + config.margin) {
            adjusted.top = scroll.top + config.margin;
        }
        
        if (adjusted.top + adjusted.height > viewport.height + scroll.top - config.margin) {
            adjusted.top = viewport.height + scroll.top - adjusted.height - config.margin;
            
            // If still doesn't fit, reduce height
            if (adjusted.top < scroll.top + config.margin) {
                adjusted.top = scroll.top + config.margin;
                adjusted.height = viewport.height - (config.margin * 2);
            }
        }
        
        return adjusted;
    }
    
    /**
     * Applies responsive styles to dropdown element
     */
    applyResponsiveStyles(dropdown, position, config) {
        // Set position and dimensions
        dropdown.style.position = position.position;
        dropdown.style.top = `${position.top}px`;
        dropdown.style.left = `${position.left}px`;
        dropdown.style.width = `${position.width}px`;
        dropdown.style.maxHeight = `${position.height}px`;
        
        // Add responsive classes
        dropdown.classList.add(`breakpoint-${this.currentBreakpoint}`);
        dropdown.classList.add(`orientation-${this.orientation}`);
        
        // Apply breakpoint-specific styles
        this.applyBreakpointStyles(dropdown, config);
    }
    
    /**
     * Applies breakpoint-specific styles
     */
    applyBreakpointStyles(dropdown, config) {
        // Remove existing breakpoint classes
        dropdown.classList.remove('mobile-optimized', 'tablet-optimized', 'desktop-optimized', 'touch-optimized');
        
        switch (this.currentBreakpoint) {
            case 'mobile':
                dropdown.classList.add('mobile-optimized');
                if (config.touchOptimized) {
                    dropdown.classList.add('touch-optimized');
                }
                break;
                
            case 'tablet':
                dropdown.classList.add('tablet-optimized');
                if (config.touchOptimized) {
                    dropdown.classList.add('touch-optimized');
                }
                break;
                
            case 'desktop':
            case 'largeDesktop':
                dropdown.classList.add('desktop-optimized');
                break;
        }
    }
    
    /**
     * Gets viewport information
     */
    getViewportInfo() {
        return {
            width: window.innerWidth,
            height: window.innerHeight,
            availableWidth: window.innerWidth,
            availableHeight: window.innerHeight
        };
    }
    
    /**
     * Gets scroll information
     */
    getScrollInfo() {
        return {
            top: window.pageYOffset || document.documentElement.scrollTop || 0,
            left: window.pageXOffset || document.documentElement.scrollLeft || 0
        };
    }
    
    /**
     * Dispatches breakpoint change event
     */
    dispatchBreakpointChange() {
        const event = new CustomEvent('responsive-breakpoint-change', {
            detail: {
                breakpoint: this.currentBreakpoint,
                orientation: this.orientation,
                viewport: this.getViewportInfo()
            }
        });
        
        document.dispatchEvent(event);
    }
    
    /**
     * Debounce utility function
     */
    debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }
    
    /**
     * Gets responsive CSS for injection
     */
    getResponsiveCSS() {
        return `
            /* Mobile optimizations */
            .ai-recommendation-dropdown.mobile-optimized {
                font-size: 16px; /* Prevent zoom on iOS */
                border-radius: 12px;
            }
            
            .ai-recommendation-dropdown.mobile-optimized .suggestion-item {
                padding: 16px 12px;
                min-height: 44px; /* Touch target size */
            }
            
            .ai-recommendation-dropdown.mobile-optimized .ai-dropdown-header {
                padding: 16px 12px;
            }
            
            /* Tablet optimizations */
            .ai-recommendation-dropdown.tablet-optimized {
                border-radius: 10px;
            }
            
            .ai-recommendation-dropdown.tablet-optimized .suggestion-item {
                padding: 14px 12px;
                min-height: 40px;
            }
            
            /* Touch optimizations */
            .ai-recommendation-dropdown.touch-optimized .suggestion-item {
                min-height: 44px;
                cursor: pointer;
            }
            
            .ai-recommendation-dropdown.touch-optimized .suggestion-item:hover {
                background-color: #f3f4f6;
            }
            
            /* Desktop optimizations */
            .ai-recommendation-dropdown.desktop-optimized {
                border-radius: 8px;
            }
            
            .ai-recommendation-dropdown.desktop-optimized .suggestion-item {
                padding: 12px 16px;
            }
            
            /* Orientation-specific styles */
            .ai-recommendation-dropdown.orientation-landscape.mobile-optimized {
                max-height: 60vh;
            }
            
            .ai-recommendation-dropdown.orientation-portrait.mobile-optimized {
                max-height: 40vh;
            }
            
            /* Breakpoint-specific animations */
            @media (max-width: 768px) {
                .ai-recommendation-dropdown {
                    transition: opacity 0.3s ease, transform 0.3s ease;
                }
            }
            
            @media (min-width: 769px) {
                .ai-recommendation-dropdown {
                    transition: opacity 0.2s ease, transform 0.2s ease;
                }
            }
            
            /* High DPI display optimizations */
            @media (-webkit-min-device-pixel-ratio: 2), (min-resolution: 192dpi) {
                .ai-recommendation-dropdown {
                    border-width: 0.5px;
                }
            }
        `;
    }
    
    /**
     * Injects responsive CSS if not already present
     */
    injectResponsiveCSS() {
        if (!document.getElementById('responsive-positioning-styles')) {
            const style = document.createElement('style');
            style.id = 'responsive-positioning-styles';
            style.textContent = this.getResponsiveCSS();
            document.head.appendChild(style);
        }
    }
}

// Create singleton instance
let responsivePositioningInstance = null;

/**
 * Gets the singleton responsive positioning instance
 * @returns {ResponsivePositioning} The responsive positioning instance
 */
function getResponsivePositioning() {
    if (!responsivePositioningInstance) {
        responsivePositioningInstance = new ResponsivePositioning();
        responsivePositioningInstance.injectResponsiveCSS();
    }
    return responsivePositioningInstance;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { ResponsivePositioning, getResponsivePositioning };
} else if (typeof window !== 'undefined') {
    window.ResponsivePositioning = ResponsivePositioning;
    window.getResponsivePositioning = getResponsivePositioning;
}