/**
 * Dropdown Manager
 * Manages multiple AI recommendation dropdowns and their interactions
 * Handles dropdown lifecycle, positioning, and event coordination
 */

class DropdownManager {
    constructor() {
        this.dropdowns = new Map(); // dropdownId -> AIRecommendationDropdown
        this.activeDropdown = null;
        this.fieldDropdownMap = new Map(); // field element -> dropdown
        
        // Configuration
        this.config = {
            maxConcurrentDropdowns: 3,
            hideOthersOnShow: true,
            repositionOnScroll: true,
            repositionOnResize: true
        };
        
        // Bind methods
        this.handleGlobalKeydown = this.handleGlobalKeydown.bind(this);
        this.handleGlobalClick = this.handleGlobalClick.bind(this);
        this.handleWindowResize = this.handleWindowResize.bind(this);
        this.handleWindowScroll = this.handleWindowScroll.bind(this);
        
        this.initializeGlobalEventListeners();
    }
    
    /**
     * Creates a new dropdown for the specified field
     * @param {Object} field - Detected field object with element and type
     * @param {Object} options - Dropdown configuration options
     * @returns {AIRecommendationDropdown} Created dropdown instance
     */
    createDropdown(field, options = {}) {
        // Check if dropdown already exists for this field
        if (this.fieldDropdownMap.has(field.element)) {
            return this.fieldDropdownMap.get(field.element);
        }
        
        // Enforce maximum concurrent dropdowns
        if (this.dropdowns.size >= this.config.maxConcurrentDropdowns) {
            this.cleanupOldestDropdown();
        }
        
        // Import AIRecommendationDropdown if not available
        if (typeof AIRecommendationDropdown === 'undefined') {
            console.error('AIRecommendationDropdown not available');
            return null;
        }
        
        // Create new dropdown
        const dropdown = new AIRecommendationDropdown(field, {
            ...options,
            manager: this
        });
        
        // Register dropdown
        this.dropdowns.set(dropdown.id, dropdown);
        this.fieldDropdownMap.set(field.element, dropdown);
        
        // Set up dropdown-specific event listeners
        this.setupDropdownEventListeners(dropdown);
        
        console.log(`Created dropdown ${dropdown.id} for field type: ${field.type}`);
        
        return dropdown;
    }
    
    /**
     * Shows a dropdown with the specified suggestions
     * @param {string} dropdownId - ID of the dropdown to show
     * @param {Array} suggestions - Array of suggestion objects
     */
    showDropdown(dropdownId, suggestions = []) {
        const dropdown = this.dropdowns.get(dropdownId);
        if (!dropdown) {
            console.warn(`Dropdown ${dropdownId} not found`);
            return;
        }
        
        // Hide other dropdowns if configured to do so
        if (this.config.hideOthersOnShow) {
            this.hideAllDropdowns(dropdownId);
        }
        
        // Show the dropdown
        dropdown.show(suggestions);
        this.activeDropdown = dropdown;
        
        // Dispatch manager event
        this.dispatchEvent('dropdown-shown', {
            dropdownId,
            fieldType: dropdown.fieldType,
            suggestionsCount: suggestions.length
        });
    }
    
    /**
     * Hides a specific dropdown
     * @param {string} dropdownId - ID of the dropdown to hide
     */
    hideDropdown(dropdownId) {
        const dropdown = this.dropdowns.get(dropdownId);
        if (!dropdown) {
            return;
        }
        
        dropdown.hide();
        
        if (this.activeDropdown === dropdown) {
            this.activeDropdown = null;
        }
        
        // Dispatch manager event
        this.dispatchEvent('dropdown-hidden', {
            dropdownId,
            fieldType: dropdown.fieldType
        });
    }
    
    /**
     * Hides all dropdowns except the specified one
     * @param {string} exceptDropdownId - ID of dropdown to keep visible
     */
    hideAllDropdowns(exceptDropdownId = null) {
        this.dropdowns.forEach((dropdown, dropdownId) => {
            if (dropdownId !== exceptDropdownId && dropdown.isVisible) {
                this.hideDropdown(dropdownId);
            }
        });
    }
    
    /**
     * Destroys a specific dropdown and cleans up resources
     * @param {string} dropdownId - ID of the dropdown to destroy
     */
    destroyDropdown(dropdownId) {
        const dropdown = this.dropdowns.get(dropdownId);
        if (!dropdown) {
            return;
        }
        
        // Remove from field mapping
        this.fieldDropdownMap.delete(dropdown.field.element);
        
        // Hide if visible
        if (dropdown.isVisible) {
            dropdown.hide();
        }
        
        // Clear active reference
        if (this.activeDropdown === dropdown) {
            this.activeDropdown = null;
        }
        
        // Destroy dropdown
        dropdown.destroy();
        
        // Remove from registry
        this.dropdowns.delete(dropdownId);
        
        console.log(`Destroyed dropdown ${dropdownId}`);
        
        // Dispatch manager event
        this.dispatchEvent('dropdown-destroyed', {
            dropdownId,
            fieldType: dropdown.fieldType
        });
    }
    
    /**
     * Gets dropdown by field element
     * @param {HTMLElement} fieldElement - The field element
     * @returns {AIRecommendationDropdown|null} Associated dropdown or null
     */
    getDropdownByField(fieldElement) {
        return this.fieldDropdownMap.get(fieldElement) || null;
    }
    
    /**
     * Gets dropdown by ID
     * @param {string} dropdownId - The dropdown ID
     * @returns {AIRecommendationDropdown|null} Dropdown instance or null
     */
    getDropdownById(dropdownId) {
        return this.dropdowns.get(dropdownId) || null;
    }
    
    /**
     * Gets all active dropdowns
     * @returns {Array} Array of dropdown instances
     */
    getAllDropdowns() {
        return Array.from(this.dropdowns.values());
    }
    
    /**
     * Gets currently visible dropdowns
     * @returns {Array} Array of visible dropdown instances
     */
    getVisibleDropdowns() {
        return this.getAllDropdowns().filter(dropdown => dropdown.isVisible);
    }
    
    /**
     * Shows loading state for a dropdown
     * @param {string} dropdownId - ID of the dropdown
     */
    showDropdownLoading(dropdownId) {
        const dropdown = this.dropdowns.get(dropdownId);
        if (dropdown) {
            dropdown.showLoading();
            
            // Make it active and hide others if configured
            if (this.config.hideOthersOnShow) {
                this.hideAllDropdowns(dropdownId);
            }
            this.activeDropdown = dropdown;
        }
    }
    
    /**
     * Hides loading state for a dropdown
     * @param {string} dropdownId - ID of the dropdown
     */
    hideDropdownLoading(dropdownId) {
        const dropdown = this.dropdowns.get(dropdownId);
        if (dropdown) {
            dropdown.hideLoading();
        }
    }
    
    /**
     * Positions a dropdown relative to its field
     * @param {string} dropdownId - ID of the dropdown to position
     */
    positionDropdown(dropdownId) {
        const dropdown = this.dropdowns.get(dropdownId);
        if (dropdown) {
            dropdown.positionDropdown();
        }
    }
    
    /**
     * Repositions all visible dropdowns
     */
    repositionAllDropdowns() {
        this.getVisibleDropdowns().forEach(dropdown => {
            dropdown.positionDropdown();
        });
    }
    
    /**
     * Sets up dropdown-specific event listeners
     * @param {AIRecommendationDropdown} dropdown - The dropdown instance
     */
    setupDropdownEventListeners(dropdown) {
        // Listen for dropdown events
        document.addEventListener('ai-suggestion-selected', (event) => {
            if (event.detail.field === dropdown.field) {
                this.handleSuggestionSelected(dropdown, event.detail.suggestion);
            }
        });
        
        document.addEventListener('ai-dropdown-shown', (event) => {
            if (event.detail.dropdown === dropdown) {
                this.activeDropdown = dropdown;
            }
        });
        
        document.addEventListener('ai-dropdown-hidden', (event) => {
            if (event.detail.dropdown === dropdown && this.activeDropdown === dropdown) {
                this.activeDropdown = null;
            }
        });
        
        // Monitor field changes
        if (dropdown.field.element) {
            dropdown.field.element.addEventListener('focus', () => {
                this.handleFieldFocus(dropdown);
            });
            
            dropdown.field.element.addEventListener('blur', () => {
                this.handleFieldBlur(dropdown);
            });
            
            dropdown.field.element.addEventListener('input', () => {
                this.handleFieldInput(dropdown);
            });
        }
    }
    
    /**
     * Handles suggestion selection
     * @param {AIRecommendationDropdown} dropdown - The dropdown instance
     * @param {Object} suggestion - The selected suggestion
     */
    handleSuggestionSelected(dropdown, suggestion) {
        // Log analytics
        this.logAnalytics('suggestion_selected', {
            dropdownId: dropdown.id,
            fieldType: dropdown.fieldType,
            suggestionId: suggestion.id,
            confidence: suggestion.confidence
        });
        
        // Dispatch manager event
        this.dispatchEvent('suggestion-applied', {
            dropdownId: dropdown.id,
            fieldType: dropdown.fieldType,
            suggestion: suggestion
        });
    }
    
    /**
     * Handles field focus events
     * @param {AIRecommendationDropdown} dropdown - The dropdown instance
     */
    handleFieldFocus(dropdown) {
        // Could trigger recommendation loading here
        this.dispatchEvent('field-focused', {
            dropdownId: dropdown.id,
            fieldType: dropdown.fieldType
        });
    }
    
    /**
     * Handles field blur events
     * @param {AIRecommendationDropdown} dropdown - The dropdown instance
     */
    handleFieldBlur(dropdown) {
        // Delay hiding to allow for dropdown interaction
        setTimeout(() => {
            if (dropdown.isVisible && !dropdown.element.matches(':hover')) {
                this.hideDropdown(dropdown.id);
            }
        }, 150);
    }
    
    /**
     * Handles field input events
     * @param {AIRecommendationDropdown} dropdown - The dropdown instance
     */
    handleFieldInput(dropdown) {
        // Could trigger recommendation refresh here
        this.dispatchEvent('field-changed', {
            dropdownId: dropdown.id,
            fieldType: dropdown.fieldType,
            value: dropdown.field.element.value
        });
    }
    
    /**
     * Initializes global event listeners
     */
    initializeGlobalEventListeners() {
        // Global keyboard handling
        document.addEventListener('keydown', this.handleGlobalKeydown);
        
        // Global click handling
        document.addEventListener('click', this.handleGlobalClick);
        
        // Window resize handling
        if (this.config.repositionOnResize) {
            window.addEventListener('resize', this.handleWindowResize);
        }
        
        // Window scroll handling
        if (this.config.repositionOnScroll) {
            window.addEventListener('scroll', this.handleWindowScroll, { passive: true });
        }
    }
    
    /**
     * Handles global keyboard events
     * @param {KeyboardEvent} event - The keyboard event
     */
    handleGlobalKeydown(event) {
        // Handle global shortcuts
        if (event.key === 'Escape') {
            // Close all dropdowns on Escape
            this.hideAllDropdowns();
        }
        
        // Handle tab navigation between fields with dropdowns
        if (event.key === 'Tab' && this.activeDropdown) {
            // Let the active dropdown handle tab if it wants to
            if (!event.defaultPrevented) {
                this.hideDropdown(this.activeDropdown.id);
            }
        }
    }
    
    /**
     * Handles global click events
     * @param {MouseEvent} event - The click event
     */
    handleGlobalClick(event) {
        // This is handled by individual dropdowns, but we can add global logic here
        // For example, analytics or coordination between dropdowns
    }
    
    /**
     * Handles window resize events
     */
    handleWindowResize() {
        // Debounce resize handling
        clearTimeout(this.resizeTimeout);
        this.resizeTimeout = setTimeout(() => {
            this.repositionAllDropdowns();
        }, 100);
    }
    
    /**
     * Handles window scroll events
     */
    handleWindowScroll() {
        // Throttle scroll handling
        if (!this.scrollThrottled) {
            this.scrollThrottled = true;
            requestAnimationFrame(() => {
                this.repositionAllDropdowns();
                this.scrollThrottled = false;
            });
        }
    }
    
    /**
     * Cleans up the oldest dropdown to make room for new ones
     */
    cleanupOldestDropdown() {
        let oldestDropdown = null;
        let oldestTime = Date.now();
        
        this.dropdowns.forEach((dropdown) => {
            if (dropdown.createdAt < oldestTime) {
                oldestTime = dropdown.createdAt;
                oldestDropdown = dropdown;
            }
        });
        
        if (oldestDropdown) {
            this.destroyDropdown(oldestDropdown.id);
        }
    }
    
    /**
     * Dispatches a manager event
     * @param {string} eventType - Type of event
     * @param {Object} detail - Event detail data
     */
    dispatchEvent(eventType, detail) {
        const event = new CustomEvent(`dropdown-manager-${eventType}`, {
            detail: {
                ...detail,
                timestamp: Date.now(),
                manager: this
            }
        });
        
        document.dispatchEvent(event);
    }
    
    /**
     * Logs analytics data
     * @param {string} action - The action being logged
     * @param {Object} data - Additional data to log
     */
    logAnalytics(action, data) {
        // This would integrate with your analytics system
        console.log('DropdownManager Analytics:', {
            action,
            ...data,
            timestamp: Date.now()
        });
        
        // Dispatch analytics event for external handling
        this.dispatchEvent('analytics', {
            action,
            data
        });
    }
    
    /**
     * Updates manager configuration
     * @param {Object} newConfig - New configuration options
     */
    updateConfig(newConfig) {
        this.config = {
            ...this.config,
            ...newConfig
        };
        
        // Reapply event listeners if needed
        if (newConfig.repositionOnResize !== undefined || newConfig.repositionOnScroll !== undefined) {
            this.removeGlobalEventListeners();
            this.initializeGlobalEventListeners();
        }
    }
    
    /**
     * Removes global event listeners
     */
    removeGlobalEventListeners() {
        document.removeEventListener('keydown', this.handleGlobalKeydown);
        document.removeEventListener('click', this.handleGlobalClick);
        window.removeEventListener('resize', this.handleWindowResize);
        window.removeEventListener('scroll', this.handleWindowScroll);
    }
    
    /**
     * Destroys all dropdowns and cleans up the manager
     */
    destroy() {
        // Destroy all dropdowns
        const dropdownIds = Array.from(this.dropdowns.keys());
        dropdownIds.forEach(id => this.destroyDropdown(id));
        
        // Remove global event listeners
        this.removeGlobalEventListeners();
        
        // Clear references
        this.dropdowns.clear();
        this.fieldDropdownMap.clear();
        this.activeDropdown = null;
        
        console.log('DropdownManager destroyed');
    }
    
    /**
     * Gets manager statistics
     * @returns {Object} Statistics about the manager state
     */
    getStats() {
        const visibleDropdowns = this.getVisibleDropdowns();
        
        return {
            totalDropdowns: this.dropdowns.size,
            visibleDropdowns: visibleDropdowns.length,
            activeDropdown: this.activeDropdown ? this.activeDropdown.id : null,
            fieldMappings: this.fieldDropdownMap.size,
            config: { ...this.config }
        };
    }
}

// Create singleton instance
let dropdownManagerInstance = null;

/**
 * Gets the singleton dropdown manager instance
 * @returns {DropdownManager} The dropdown manager instance
 */
function getDropdownManager() {
    if (!dropdownManagerInstance) {
        dropdownManagerInstance = new DropdownManager();
    }
    return dropdownManagerInstance;
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { DropdownManager, getDropdownManager };
} else if (typeof window !== 'undefined') {
    window.DropdownManager = DropdownManager;
    window.getDropdownManager = getDropdownManager;
}