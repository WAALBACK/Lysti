/**
 * AI Recommendation Dropdown Component
 * Creates and manages dropdown UI components for AI-powered recommendations
 * Integrates seamlessly with VendorCentre design and provides responsive positioning
 */

class AIRecommendationDropdown {
    constructor(field, options = {}) {
        this.id = `ai-dropdown-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
        this.field = field;
        this.fieldType = field.type;
        this.element = null;
        this.isVisible = false;
        this.suggestions = [];
        this.loadingState = false;
        this.selectedIndex = -1;
        
        // Configuration options
        this.options = {
            maxSuggestions: 5,
            showConfidence: true,
            showReasoning: true,
            animationDuration: 200,
            ...options
        };
        
        // Bind methods
        this.handleKeydown = this.handleKeydown.bind(this);
        this.handleClickOutside = this.handleClickOutside.bind(this);
        this.handleSuggestionClick = this.handleSuggestionClick.bind(this);
        this.handleSuggestionHover = this.handleSuggestionHover.bind(this);
        
        this.createDropdown();
    }
    
    /**
     * Creates the dropdown HTML structure with loading states and suggestion lists
     */
    createDropdown() {
        const dropdown = document.createElement('div');
        dropdown.id = this.id;
        dropdown.className = 'ai-recommendation-dropdown';
        dropdown.setAttribute('role', 'listbox');
        dropdown.setAttribute('aria-label', `AI recommendations for ${this.fieldType}`);
        dropdown.setAttribute('aria-expanded', 'false');
        
        dropdown.innerHTML = `
            <div class="ai-dropdown-header">
                <span class="ai-dropdown-title">
                    <svg class="ai-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z"/>
                    </svg>
                    AI Suggestions
                </span>
                <div class="ai-dropdown-confidence" style="display: none;">
                    <span class="confidence-label">Confidence:</span>
                    <span class="confidence-value">--</span>
                </div>
            </div>
            <div class="ai-dropdown-content">
                <div class="ai-dropdown-loading" style="display: none;">
                    <div class="loading-spinner"></div>
                    <span class="loading-text">Generating recommendations...</span>
                </div>
                <div class="ai-dropdown-suggestions">
                    <div class="no-suggestions" style="display: none;">
                        <span>No recommendations available</span>
                    </div>
                </div>
                <div class="ai-dropdown-footer">
                    <span class="keyboard-hint">Use ↑↓ to navigate, Enter to select, Esc to close</span>
                </div>
            </div>
        `;
        
        this.element = dropdown;
        this.addStyles();
        this.attachEventListeners();
        
        return dropdown;
    }
    
    /**
     * Adds CSS styles that integrate seamlessly with VendorCentre design
     */
    addStyles() {
        if (document.getElementById('ai-dropdown-styles')) {
            return; // Styles already added
        }
        
        const style = document.createElement('style');
        style.id = 'ai-dropdown-styles';
        style.textContent = `
            .ai-recommendation-dropdown {
                position: absolute;
                background: #ffffff;
                border: 1px solid #e1e5e9;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                z-index: 10000;
                min-width: 280px;
                max-width: 400px;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-size: 14px;
                opacity: 0;
                transform: translateY(-10px);
                transition: opacity 0.2s ease, transform 0.2s ease;
                pointer-events: none;
            }
            
            .ai-recommendation-dropdown.visible {
                opacity: 1;
                transform: translateY(0);
                pointer-events: auto;
            }
            
            .ai-dropdown-header {
                display: flex;
                justify-content: space-between;
                align-items: center;
                padding: 12px 16px;
                border-bottom: 1px solid #f0f2f5;
                background: #f8f9fa;
                border-radius: 8px 8px 0 0;
            }
            
            .ai-dropdown-title {
                display: flex;
                align-items: center;
                gap: 8px;
                font-weight: 600;
                color: #1a1a1a;
            }
            
            .ai-icon {
                color: #4f46e5;
            }
            
            .ai-dropdown-confidence {
                display: flex;
                align-items: center;
                gap: 4px;
                font-size: 12px;
                color: #6b7280;
            }
            
            .confidence-value {
                font-weight: 600;
                color: #059669;
            }
            
            .ai-dropdown-content {
                max-height: 300px;
                overflow-y: auto;
            }
            
            .ai-dropdown-loading {
                display: flex;
                align-items: center;
                gap: 12px;
                padding: 20px 16px;
                color: #6b7280;
            }
            
            .loading-spinner {
                width: 16px;
                height: 16px;
                border: 2px solid #e5e7eb;
                border-top: 2px solid #4f46e5;
                border-radius: 50%;
                animation: spin 1s linear infinite;
            }
            
            @keyframes spin {
                0% { transform: rotate(0deg); }
                100% { transform: rotate(360deg); }
            }
            
            .ai-dropdown-suggestions {
                padding: 8px 0;
            }
            
            .suggestion-item {
                display: flex;
                flex-direction: column;
                padding: 12px 16px;
                cursor: pointer;
                border-bottom: 1px solid #f0f2f5;
                transition: background-color 0.15s ease;
                position: relative;
            }
            
            .suggestion-item:last-child {
                border-bottom: none;
            }
            
            .suggestion-item:hover,
            .suggestion-item.selected {
                background-color: #f3f4f6;
            }
            
            .suggestion-item.selected::before {
                content: '';
                position: absolute;
                left: 0;
                top: 0;
                bottom: 0;
                width: 3px;
                background-color: #4f46e5;
            }
            
            .suggestion-text {
                font-weight: 500;
                color: #1a1a1a;
                margin-bottom: 4px;
                line-height: 1.4;
            }
            
            .suggestion-meta {
                display: flex;
                justify-content: space-between;
                align-items: center;
                gap: 8px;
            }
            
            .suggestion-reasoning {
                font-size: 12px;
                color: #6b7280;
                flex: 1;
                line-height: 1.3;
            }
            
            .suggestion-confidence {
                font-size: 11px;
                font-weight: 600;
                padding: 2px 6px;
                border-radius: 4px;
                background-color: #ecfdf5;
                color: #059669;
            }
            
            .suggestion-confidence.medium {
                background-color: #fef3c7;
                color: #d97706;
            }
            
            .suggestion-confidence.low {
                background-color: #fee2e2;
                color: #dc2626;
            }
            
            .no-suggestions {
                padding: 20px 16px;
                text-align: center;
                color: #6b7280;
                font-style: italic;
            }
            
            .ai-dropdown-footer {
                padding: 8px 16px;
                border-top: 1px solid #f0f2f5;
                background: #f8f9fa;
                border-radius: 0 0 8px 8px;
            }
            
            .keyboard-hint {
                font-size: 11px;
                color: #9ca3af;
            }
            
            /* Responsive positioning adjustments */
            @media (max-width: 768px) {
                .ai-recommendation-dropdown {
                    min-width: 260px;
                    max-width: calc(100vw - 32px);
                }
                
                .ai-dropdown-content {
                    max-height: 250px;
                }
                
                .suggestion-item {
                    padding: 10px 12px;
                }
                
                .ai-dropdown-header {
                    padding: 10px 12px;
                }
            }
            
            /* High contrast mode support */
            @media (prefers-contrast: high) {
                .ai-recommendation-dropdown {
                    border: 2px solid #000;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
                }
                
                .suggestion-item.selected {
                    background-color: #000;
                    color: #fff;
                }
            }
            
            /* Category headers for specification dropdowns */
            .category-header {
                display: flex;
                align-items: center;
                gap: 8px;
                padding: 8px 16px;
                background-color: #f8f9fa;
                border-bottom: 1px solid #e5e7eb;
                font-weight: 600;
                font-size: 12px;
                color: #374151;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            
            .category-icon {
                font-size: 14px;
            }
            
            .category-label {
                flex: 1;
            }
            
            .categorized-suggestion {
                border-left: 3px solid transparent;
                margin-left: 12px;
                border-radius: 0 4px 4px 0;
            }
            
            .categorized-suggestion:hover,
            .categorized-suggestion.selected {
                border-left-color: #4f46e5;
                background-color: #f8fafc;
            }
            
            /* Category-specific colors */
            .category-header:has(+ .categorized-suggestion[data-category="feature"]) {
                border-left: 3px solid #10b981;
            }
            
            .category-header:has(+ .categorized-suggestion[data-category="benefit"]) {
                border-left: 3px solid #f59e0b;
            }
            
            .category-header:has(+ .categorized-suggestion[data-category="technical"]) {
                border-left: 3px solid #6366f1;
            }
            
            /* Reduced motion support */
            @media (prefers-reduced-motion: reduce) {
                .ai-recommendation-dropdown {
                    transition: none;
                }
                
                .loading-spinner {
                    animation: none;
                }
            }
        `;
        
        document.head.appendChild(style);
    }
    
    /**
     * Implements dropdown positioning algorithm that adapts to page layout
     */
    positionDropdown() {
        if (!this.element || !this.field.element) {
            return;
        }
        
        // Use browser compatibility layer for enhanced positioning
        if (typeof getBrowserCompatibility === 'function') {
            const browserCompat = getBrowserCompatibility();
            browserCompat.positionDropdown(this.element, this.field.element, this.options);
            browserCompat.addBrowserClasses(this.element);
            return;
        }
        
        // Fallback to basic positioning if compatibility layer not available
        this.basicPositionDropdown();
    }
    
    /**
     * Basic positioning fallback for when browser compatibility layer is not available
     */
    basicPositionDropdown() {
        const fieldRect = this.field.element.getBoundingClientRect();
        const dropdownRect = this.element.getBoundingClientRect();
        const viewportHeight = window.innerHeight;
        const viewportWidth = window.innerWidth;
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
        
        // Calculate preferred position (below the field)
        let top = fieldRect.bottom + scrollTop + 4;
        let left = fieldRect.left + scrollLeft;
        
        // Collision detection and adjustment
        const spaceBelow = viewportHeight - fieldRect.bottom;
        const spaceAbove = fieldRect.top;
        const dropdownHeight = Math.min(dropdownRect.height || 300, 300);
        
        // Vertical positioning with collision detection
        if (spaceBelow < dropdownHeight + 20 && spaceAbove > dropdownHeight + 20) {
            // Position above the field
            top = fieldRect.top + scrollTop - dropdownHeight - 4;
            this.element.classList.add('positioned-above');
        } else {
            this.element.classList.remove('positioned-above');
        }
        
        // Horizontal positioning with collision detection
        const dropdownWidth = Math.min(dropdownRect.width || 280, 400);
        if (left + dropdownWidth > viewportWidth - 20) {
            // Align to the right edge of the field or viewport
            left = Math.min(
                fieldRect.right + scrollLeft - dropdownWidth,
                viewportWidth + scrollLeft - dropdownWidth - 20
            );
        }
        
        // Ensure dropdown doesn't go off-screen
        left = Math.max(scrollLeft + 10, left);
        top = Math.max(scrollTop + 10, top);
        
        // Apply positioning
        this.element.style.position = 'absolute';
        this.element.style.top = `${top}px`;
        this.element.style.left = `${left}px`;
        this.element.style.zIndex = '10000';
        
        // Store positioning info for responsive updates
        this.positionInfo = {
            fieldRect,
            preferredPosition: spaceBelow >= dropdownHeight + 20 ? 'below' : 'above'
        };
    }
    
    /**
     * Attaches event listeners for dropdown interactions
     */
    attachEventListeners() {
        // Keyboard navigation
        document.addEventListener('keydown', this.handleKeydown);
        
        // Click outside to close
        document.addEventListener('click', this.handleClickOutside);
        
        // Window resize for repositioning
        window.addEventListener('resize', () => {
            if (this.isVisible) {
                this.positionDropdown();
            }
        });
        
        // Scroll repositioning
        window.addEventListener('scroll', () => {
            if (this.isVisible) {
                this.positionDropdown();
            }
        }, { passive: true });
    }
    
    /**
     * Handles keyboard navigation (arrow keys, enter, escape)
     */
    handleKeydown(event) {
        if (!this.isVisible || this.suggestions.length === 0) {
            return;
        }
        
        switch (event.key) {
            case 'ArrowDown':
                event.preventDefault();
                this.selectedIndex = Math.min(this.selectedIndex + 1, this.suggestions.length - 1);
                this.updateSelection();
                break;
                
            case 'ArrowUp':
                event.preventDefault();
                this.selectedIndex = Math.max(this.selectedIndex - 1, -1);
                this.updateSelection();
                break;
                
            case 'Enter':
                event.preventDefault();
                if (this.selectedIndex >= 0 && this.selectedIndex < this.suggestions.length) {
                    this.selectSuggestion(this.suggestions[this.selectedIndex]);
                }
                break;
                
            case 'Escape':
                event.preventDefault();
                this.hide();
                this.field.element.focus();
                break;
                
            case 'Tab':
                // Allow tab to close dropdown and move to next field
                this.hide();
                break;
        }
    }
    
    /**
     * Handles click outside dropdown to close
     */
    handleClickOutside(event) {
        if (!this.isVisible) {
            return;
        }
        
        if (!this.element.contains(event.target) && !this.field.element.contains(event.target)) {
            this.hide();
        }
    }
    
    /**
     * Handles suggestion click events
     */
    handleSuggestionClick(event) {
        const suggestionElement = event.currentTarget;
        const suggestionId = suggestionElement.dataset.suggestionId;
        const suggestion = this.suggestions.find(s => s.id === suggestionId);
        
        if (suggestion) {
            this.selectSuggestion(suggestion);
        }
    }
    
    /**
     * Handles suggestion hover events
     */
    handleSuggestionHover(event) {
        const suggestionElement = event.currentTarget;
        const suggestionId = suggestionElement.dataset.suggestionId;
        const index = this.suggestions.findIndex(s => s.id === suggestionId);
        
        if (index >= 0) {
            this.selectedIndex = index;
            this.updateSelection();
        }
    }
    
    /**
     * Updates visual selection state
     */
    updateSelection() {
        const suggestionElements = this.element.querySelectorAll('.suggestion-item');
        
        suggestionElements.forEach((element, index) => {
            if (index === this.selectedIndex) {
                element.classList.add('selected');
                element.setAttribute('aria-selected', 'true');
                // Scroll into view if needed
                element.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
            } else {
                element.classList.remove('selected');
                element.setAttribute('aria-selected', 'false');
            }
        });
    }
    
    /**
     * Selects a suggestion and applies it to the field
     */
    selectSuggestion(suggestion) {
        // Dispatch custom event for suggestion selection
        const selectEvent = new CustomEvent('ai-suggestion-selected', {
            detail: {
                suggestion,
                fieldType: this.fieldType,
                field: this.field
            }
        });
        
        document.dispatchEvent(selectEvent);
        
        // Apply suggestion to field (this will be handled by the dropdown manager)
        this.applySuggestionToField(suggestion);
        
        // Hide dropdown
        this.hide();
        
        // Focus back to field
        this.field.element.focus();
    }
    
    /**
     * Applies suggestion to the target field
     */
    applySuggestionToField(suggestion) {
        const field = this.field.element;
        
        if (field.tagName.toLowerCase() === 'input') {
            field.value = suggestion.text;
            field.dispatchEvent(new Event('input', { bubbles: true }));
            field.dispatchEvent(new Event('change', { bubbles: true }));
        } else if (field.tagName.toLowerCase() === 'textarea') {
            // For textarea, use specification dropdown service if available for proper formatting
            if ((this.fieldType === 'highlights' || this.fieldType === 'specifications') && 
                window.getSpecificationDropdown) {
                const specService = window.getSpecificationDropdown();
                specService.applySpecificationToField(field, suggestion);
            } else if (this.fieldType === 'highlights' || this.fieldType === 'specifications') {
                // Fallback formatting for specification fields
                const currentValue = field.value.trim();
                const separator = currentValue ? '\n• ' : '• ';
                field.value = currentValue + separator + suggestion.text;
                field.dispatchEvent(new Event('input', { bubbles: true }));
                field.dispatchEvent(new Event('change', { bubbles: true }));
            } else {
                // Replace content for other field types
                field.value = suggestion.text;
                field.dispatchEvent(new Event('input', { bubbles: true }));
                field.dispatchEvent(new Event('change', { bubbles: true }));
            }
        }
    }
    
    /**
     * Shows the dropdown with suggestions
     */
    show(suggestions = []) {
        this.suggestions = suggestions.slice(0, this.options.maxSuggestions);
        this.selectedIndex = -1;
        
        // Update suggestions display
        this.updateSuggestionsDisplay();
        
        // Position and show dropdown
        if (!document.body.contains(this.element)) {
            document.body.appendChild(this.element);
        }
        
        this.positionDropdown();
        
        // Show with animation
        requestAnimationFrame(() => {
            this.element.classList.add('visible');
            this.element.setAttribute('aria-expanded', 'true');
        });
        
        this.isVisible = true;
        
        // Dispatch show event
        const showEvent = new CustomEvent('ai-dropdown-shown', {
            detail: { dropdown: this, suggestions: this.suggestions }
        });
        document.dispatchEvent(showEvent);
    }
    
    /**
     * Hides the dropdown
     */
    hide() {
        if (!this.isVisible) {
            return;
        }
        
        this.element.classList.remove('visible');
        this.element.setAttribute('aria-expanded', 'false');
        this.isVisible = false;
        this.selectedIndex = -1;
        
        // Dispatch hide event
        const hideEvent = new CustomEvent('ai-dropdown-hidden', {
            detail: { dropdown: this }
        });
        document.dispatchEvent(hideEvent);
    }
    
    /**
     * Shows loading state
     */
    showLoading() {
        this.loadingState = true;
        const loadingElement = this.element.querySelector('.ai-dropdown-loading');
        const suggestionsElement = this.element.querySelector('.ai-dropdown-suggestions');
        
        if (loadingElement && suggestionsElement) {
            loadingElement.style.display = 'flex';
            suggestionsElement.style.display = 'none';
        }
        
        // Show dropdown if not visible
        if (!this.isVisible) {
            if (!document.body.contains(this.element)) {
                document.body.appendChild(this.element);
            }
            this.positionDropdown();
            this.element.classList.add('visible');
            this.element.setAttribute('aria-expanded', 'true');
            this.isVisible = true;
        }
    }
    
    /**
     * Hides loading state
     */
    hideLoading() {
        this.loadingState = false;
        const loadingElement = this.element.querySelector('.ai-dropdown-loading');
        const suggestionsElement = this.element.querySelector('.ai-dropdown-suggestions');
        
        if (loadingElement && suggestionsElement) {
            loadingElement.style.display = 'none';
            suggestionsElement.style.display = 'block';
        }
    }
    
    /**
     * Updates the suggestions display
     */
    updateSuggestionsDisplay() {
        const suggestionsContainer = this.element.querySelector('.ai-dropdown-suggestions');
        const noSuggestionsElement = suggestionsContainer.querySelector('.no-suggestions');
        
        // Clear existing suggestions
        const existingSuggestions = suggestionsContainer.querySelectorAll('.suggestion-item, .category-header');
        existingSuggestions.forEach(el => el.remove());
        
        if (this.suggestions.length === 0) {
            noSuggestionsElement.style.display = 'block';
            return;
        }
        
        noSuggestionsElement.style.display = 'none';
        
        // Check if suggestions should be categorized
        if (this.options.categorized && this.hasCategorizedSuggestions()) {
            this.createCategorizedSuggestions(suggestionsContainer);
        } else {
            // Create regular suggestion elements
            this.suggestions.forEach((suggestion, index) => {
                const suggestionElement = this.createSuggestionElement(suggestion, index);
                suggestionsContainer.appendChild(suggestionElement);
            });
        }
        
        // Update overall confidence if available
        this.updateOverallConfidence();
    }
    
    /**
     * Creates a suggestion element
     */
    createSuggestionElement(suggestion, index) {
        const element = document.createElement('div');
        element.className = 'suggestion-item';
        element.dataset.suggestionId = suggestion.id;
        element.setAttribute('role', 'option');
        element.setAttribute('aria-selected', 'false');
        element.setAttribute('tabindex', '-1');
        
        // Add category data attribute for styling
        if (suggestion.category) {
            element.dataset.category = suggestion.category;
        }
        
        const confidenceClass = this.getConfidenceClass(suggestion.confidence);
        const confidenceText = `${Math.round(suggestion.confidence)}%`;
        
        element.innerHTML = `
            <div class="suggestion-text">${this.escapeHtml(suggestion.text)}</div>
            <div class="suggestion-meta">
                ${this.options.showReasoning && suggestion.reasoning ? 
                    `<div class="suggestion-reasoning">${this.escapeHtml(suggestion.reasoning)}</div>` : 
                    ''
                }
                ${this.options.showConfidence ? 
                    `<div class="suggestion-confidence ${confidenceClass}">${confidenceText}</div>` : 
                    ''
                }
            </div>
        `;
        
        // Add event listeners
        element.addEventListener('click', this.handleSuggestionClick);
        element.addEventListener('mouseenter', this.handleSuggestionHover);
        
        return element;
    }
    
    /**
     * Gets confidence class based on confidence score
     */
    getConfidenceClass(confidence) {
        if (confidence >= 80) return 'high';
        if (confidence >= 60) return 'medium';
        return 'low';
    }
    
    /**
     * Updates overall confidence display
     */
    updateOverallConfidence() {
        if (!this.options.showConfidence || this.suggestions.length === 0) {
            return;
        }
        
        const avgConfidence = this.suggestions.reduce((sum, s) => sum + s.confidence, 0) / this.suggestions.length;
        const confidenceElement = this.element.querySelector('.ai-dropdown-confidence');
        const confidenceValue = this.element.querySelector('.confidence-value');
        
        if (confidenceElement && confidenceValue) {
            confidenceValue.textContent = `${Math.round(avgConfidence)}%`;
            confidenceElement.style.display = 'flex';
        }
    }
    
    /**
     * Checks if suggestions have category information
     * @returns {boolean} True if suggestions are categorized
     */
    hasCategorizedSuggestions() {
        return this.suggestions.some(s => s.category && s.categoryLabel);
    }
    
    /**
     * Creates categorized suggestions display
     * @param {HTMLElement} container - The suggestions container
     */
    createCategorizedSuggestions(container) {
        // Group suggestions by category
        const categorized = this.groupSuggestionsByCategory();
        
        // Create sections for each category
        Object.entries(categorized).forEach(([category, suggestions]) => {
            if (suggestions.length === 0) return;
            
            // Create category header
            const categoryHeader = this.createCategoryHeader(category, suggestions[0]);
            container.appendChild(categoryHeader);
            
            // Create suggestions for this category
            suggestions.forEach((suggestion, index) => {
                const suggestionElement = this.createSuggestionElement(suggestion, index);
                suggestionElement.classList.add('categorized-suggestion');
                container.appendChild(suggestionElement);
            });
        });
    }
    
    /**
     * Groups suggestions by category
     * @returns {Object} Suggestions grouped by category
     */
    groupSuggestionsByCategory() {
        const grouped = {};
        
        this.suggestions.forEach(suggestion => {
            const category = suggestion.category || 'general';
            if (!grouped[category]) {
                grouped[category] = [];
            }
            grouped[category].push(suggestion);
        });
        
        // Sort categories by priority if available
        const sortedCategories = {};
        const categoryOrder = Object.keys(grouped).sort((a, b) => {
            const aPriority = grouped[a][0]?.priority || 999;
            const bPriority = grouped[b][0]?.priority || 999;
            return aPriority - bPriority;
        });
        
        categoryOrder.forEach(category => {
            sortedCategories[category] = grouped[category];
        });
        
        return sortedCategories;
    }
    
    /**
     * Creates a category header element
     * @param {string} category - Category name
     * @param {Object} sampleSuggestion - Sample suggestion for category info
     * @returns {HTMLElement} Category header element
     */
    createCategoryHeader(category, sampleSuggestion) {
        const header = document.createElement('div');
        header.className = 'category-header';
        
        const icon = sampleSuggestion.categoryIcon || '📋';
        const label = sampleSuggestion.categoryLabel || category;
        
        header.innerHTML = `
            <span class="category-icon">${icon}</span>
            <span class="category-label">${this.escapeHtml(label)}</span>
        `;
        
        return header;
    }
    
    /**
     * Escapes HTML to prevent XSS
     */
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }
    
    /**
     * Destroys the dropdown and cleans up resources
     */
    destroy() {
        // Remove event listeners
        document.removeEventListener('keydown', this.handleKeydown);
        document.removeEventListener('click', this.handleClickOutside);
        
        // Remove from DOM
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
        
        // Clear references
        this.element = null;
        this.suggestions = [];
        this.field = null;
        
        // Dispatch destroy event
        const destroyEvent = new CustomEvent('ai-dropdown-destroyed', {
            detail: { dropdownId: this.id }
        });
        document.dispatchEvent(destroyEvent);
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AIRecommendationDropdown;
} else if (typeof window !== 'undefined') {
    window.AIRecommendationDropdown = AIRecommendationDropdown;
}