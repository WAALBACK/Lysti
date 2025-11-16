/**
 * Pricing Recommendation Dropdown Component
 * Specialized dropdown for displaying AI-powered pricing recommendations
 * Extends the base AIRecommendationDropdown with pricing-specific features
 */

class PricingDropdown extends AIRecommendationDropdown {
    constructor(field, options = {}) {
        const pricingOptions = {
            maxSuggestions: 4,
            showConfidence: true,
            showReasoning: true,
            showImpactMetrics: true,
            showMarketPosition: true,
            currencySymbol: '₦',
            ...options
        };
        
        super(field, pricingOptions);
        
        this.fieldType = 'pricing';
        this.marketAnalysis = null;
        this.dataQuality = null;
        
        // Override dropdown creation for pricing-specific UI
        this.createPricingDropdown();
        this.attachEventListeners();
    }
    
    /**
     * Creates pricing-specific dropdown structure
     */
    createPricingDropdown() {
        // Remove the existing dropdown content and recreate with pricing layout
        if (this.element) {
            this.element.innerHTML = '';
        } else {
            this.element = document.createElement('div');
            this.element.id = this.id;
            this.element.className = 'ai-recommendation-dropdown pricing-dropdown';
        }
        
        this.element.setAttribute('role', 'listbox');
        this.element.setAttribute('aria-label', 'AI pricing recommendations');
        this.element.setAttribute('aria-expanded', 'false');
        
        this.element.innerHTML = `
            <div class="ai-dropdown-header pricing-header">
                <span class="ai-dropdown-title">
                    <svg class="ai-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M12 2v20m9-9H3"/>
                        <circle cx="12" cy="12" r="3"/>
                    </svg>
                    Smart Pricing
                </span>
                <div class="pricing-data-source" style="display: none;">
                    <span class="data-source-badge">Database</span>
                </div>
            </div>
            <div class="pricing-market-summary" style="display: none;">
                <div class="market-stats">
                    <div class="market-stat">
                        <span class="stat-label">Market Avg</span>
                        <span class="stat-value">--</span>
                    </div>
                    <div class="market-stat">
                        <span class="stat-label">Range</span>
                        <span class="stat-value">--</span>
                    </div>
                    <div class="market-stat">
                        <span class="stat-label">Competitors</span>
                        <span class="stat-value">--</span>
                    </div>
                </div>
            </div>
            <div class="ai-dropdown-content">
                <div class="ai-dropdown-loading" style="display: none;">
                    <div class="loading-spinner"></div>
                    <span class="loading-text">Analyzing market prices...</span>
                </div>
                <div class="ai-dropdown-suggestions pricing-suggestions">
                    <div class="no-suggestions" style="display: none;">
                        <span>No pricing recommendations available</span>
                        <small>Try adding product details for better suggestions</small>
                    </div>
                </div>
                <div class="ai-dropdown-footer pricing-footer">
                    <span class="keyboard-hint">Use ↑↓ to navigate, Enter to apply price, Esc to close</span>
                </div>
            </div>
        `;
        
        this.addPricingStyles();
    }
    
    /**
     * Adds pricing-specific CSS styles
     */
    addPricingStyles() {
        if (document.getElementById('pricing-dropdown-styles')) {
            return;
        }
        
        const style = document.createElement('style');
        style.id = 'pricing-dropdown-styles';
        style.textContent = `
            .pricing-dropdown {
                min-width: 320px;
                max-width: 450px;
            }
            
            .pricing-header {
                background: linear-gradient(135deg, #f8fafc 0%, #e2e8f0 100%);
            }
            
            .pricing-header .ai-icon {
                color: #059669;
            }
            
            .data-source-badge {
                font-size: 10px;
                font-weight: 600;
                padding: 2px 6px;
                border-radius: 4px;
                background-color: #dcfce7;
                color: #166534;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            
            .data-source-badge.ai {
                background-color: #ddd6fe;
                color: #5b21b6;
            }
            
            .data-source-badge.hybrid {
                background-color: #fed7aa;
                color: #9a3412;
            }
            
            .pricing-market-summary {
                padding: 12px 16px;
                background: #f8fafc;
                border-bottom: 1px solid #e2e8f0;
            }
            
            .market-stats {
                display: flex;
                justify-content: space-between;
                gap: 16px;
            }
            
            .market-stat {
                display: flex;
                flex-direction: column;
                align-items: center;
                flex: 1;
            }
            
            .stat-label {
                font-size: 11px;
                color: #64748b;
                font-weight: 500;
                margin-bottom: 2px;
            }
            
            .stat-value {
                font-size: 13px;
                font-weight: 600;
                color: #1e293b;
            }
            
            .pricing-suggestion-item {
                display: flex;
                flex-direction: column;
                padding: 14px 16px;
                cursor: pointer;
                border-bottom: 1px solid #f1f5f9;
                transition: all 0.15s ease;
                position: relative;
            }
            
            .pricing-suggestion-item:last-child {
                border-bottom: none;
            }
            
            .pricing-suggestion-item:hover,
            .pricing-suggestion-item.selected {
                background-color: #f1f5f9;
                transform: translateX(2px);
            }
            
            .pricing-suggestion-item.selected::before {
                content: '';
                position: absolute;
                left: 0;
                top: 0;
                bottom: 0;
                width: 3px;
                background-color: #059669;
            }
            
            .pricing-main {
                display: flex;
                justify-content: space-between;
                align-items: center;
                margin-bottom: 8px;
            }
            
            .pricing-value {
                display: flex;
                align-items: center;
                gap: 8px;
            }
            
            .price-amount {
                font-size: 18px;
                font-weight: 700;
                color: #059669;
            }
            
            .price-type {
                font-size: 11px;
                font-weight: 600;
                padding: 2px 6px;
                border-radius: 4px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            
            .price-type.recommended {
                background-color: #dcfce7;
                color: #166534;
            }
            
            .price-type.competitive {
                background-color: #dbeafe;
                color: #1e40af;
            }
            
            .price-type.premium {
                background-color: #fef3c7;
                color: #92400e;
            }
            
            .price-type.budget {
                background-color: #fee2e2;
                color: #991b1b;
            }
            
            .pricing-confidence {
                font-size: 11px;
                font-weight: 600;
                padding: 2px 6px;
                border-radius: 4px;
                background-color: #ecfdf5;
                color: #059669;
            }
            
            .pricing-reasoning {
                font-size: 12px;
                color: #64748b;
                line-height: 1.4;
                margin-bottom: 8px;
            }
            
            .pricing-impact {
                display: flex;
                gap: 12px;
                margin-top: 6px;
            }
            
            .impact-metric {
                display: flex;
                flex-direction: column;
                align-items: center;
                flex: 1;
            }
            
            .impact-label {
                font-size: 10px;
                color: #64748b;
                font-weight: 500;
                margin-bottom: 2px;
                text-transform: uppercase;
                letter-spacing: 0.5px;
            }
            
            .impact-value {
                font-size: 12px;
                font-weight: 600;
                color: #1e293b;
            }
            
            .impact-value.positive {
                color: #059669;
            }
            
            .impact-value.negative {
                color: #dc2626;
            }
            
            .market-position {
                font-size: 11px;
                color: #64748b;
                font-style: italic;
                margin-top: 4px;
            }
            
            /* Tooltip styles for detailed explanations */
            .pricing-tooltip {
                position: absolute;
                background: #1f2937;
                color: white;
                padding: 8px 12px;
                border-radius: 6px;
                font-size: 12px;
                line-height: 1.4;
                max-width: 250px;
                z-index: 10001;
                opacity: 0;
                pointer-events: none;
                transition: opacity 0.2s ease;
                box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            }
            
            .pricing-tooltip.visible {
                opacity: 1;
            }
            
            .pricing-tooltip::before {
                content: '';
                position: absolute;
                top: -4px;
                left: 50%;
                transform: translateX(-50%);
                border-left: 4px solid transparent;
                border-right: 4px solid transparent;
                border-bottom: 4px solid #1f2937;
            }
            
            /* Responsive adjustments */
            @media (max-width: 768px) {
                .pricing-dropdown {
                    min-width: 280px;
                    max-width: calc(100vw - 32px);
                }
                
                .market-stats {
                    gap: 8px;
                }
                
                .pricing-impact {
                    gap: 8px;
                }
                
                .price-amount {
                    font-size: 16px;
                }
            }
        `;
        
        document.head.appendChild(style);
    }
    
    /**
     * Shows pricing recommendations with market analysis
     */
    showPricingRecommendations(analysisResult) {
        this.marketAnalysis = analysisResult.marketAnalysis;
        this.dataQuality = analysisResult.dataQuality;
        
        // Update market summary
        this.updateMarketSummary();
        
        // Update data source badge
        this.updateDataSourceBadge();
        
        // Convert pricing recommendations to suggestion format
        const suggestions = analysisResult.recommendations.map((rec, index) => ({
            id: `pricing-${rec.priceType}-${Date.now()}-${index}`,
            text: this.formatPrice(rec.price),
            reasoning: rec.reasoning,
            confidence: rec.confidence,
            metadata: {
                priceType: rec.priceType,
                expectedImpact: rec.expectedImpact,
                marketPosition: rec.marketPosition,
                competitorCount: rec.competitorCount,
                dataSource: rec.dataSource,
                rawPrice: rec.price
            }
        }));
        
        // Show dropdown with suggestions
        this.show(suggestions);
        
        // Focus first suggestion for keyboard navigation
        if (suggestions.length > 0) {
            this.selectedIndex = 0;
            this.updateSelection();
        }
    }
    
    /**
     * Updates market summary display
     */
    updateMarketSummary() {
        if (!this.marketAnalysis) return;
        
        const summaryElement = this.element.querySelector('.pricing-market-summary');
        const stats = this.element.querySelectorAll('.market-stat .stat-value');
        
        if (summaryElement && stats.length >= 3) {
            // Market average
            stats[0].textContent = this.formatPrice(this.marketAnalysis.averagePrice);
            
            // Price range
            const range = `${this.formatPrice(this.marketAnalysis.priceRange.min)} - ${this.formatPrice(this.marketAnalysis.priceRange.max)}`;
            stats[1].textContent = range;
            
            // Competitor count
            stats[2].textContent = this.marketAnalysis.competitorCount.toString();
            
            summaryElement.style.display = 'block';
        }
    }
    
    /**
     * Updates data source badge
     */
    updateDataSourceBadge() {
        if (!this.dataQuality) return;
        
        const badgeElement = this.element.querySelector('.data-source-badge');
        const containerElement = this.element.querySelector('.pricing-data-source');
        
        if (badgeElement && containerElement) {
            badgeElement.textContent = this.dataQuality.source.toUpperCase();
            badgeElement.className = `data-source-badge ${this.dataQuality.source}`;
            containerElement.style.display = 'flex';
        }
    }
    
    /**
     * Creates a pricing-specific suggestion element
     */
    createSuggestionElement(suggestion, index) {
        const element = document.createElement('div');
        element.className = 'suggestion-item pricing-suggestion-item';
        element.dataset.suggestionId = suggestion.id;
        element.setAttribute('role', 'option');
        element.setAttribute('aria-selected', 'false');
        element.setAttribute('tabindex', '-1');
        
        const metadata = suggestion.metadata || {};
        const priceType = metadata.priceType || 'recommended';
        const expectedImpact = metadata.expectedImpact || {};
        const marketPosition = metadata.marketPosition || '';
        
        const confidenceClass = this.getConfidenceClass(suggestion.confidence);
        const confidenceText = `${Math.round(suggestion.confidence)}%`;
        
        element.innerHTML = `
            <div class="pricing-main">
                <div class="pricing-value">
                    <span class="price-amount">${this.escapeHtml(suggestion.text)}</span>
                    <span class="price-type ${priceType}">${priceType}</span>
                </div>
                <div class="pricing-confidence ${confidenceClass}">${confidenceText}</div>
            </div>
            <div class="pricing-reasoning">${this.escapeHtml(suggestion.reasoning)}</div>
            ${this.options.showImpactMetrics && Object.keys(expectedImpact).length > 0 ? `
                <div class="pricing-impact">
                    ${expectedImpact.visibility !== undefined ? `
                        <div class="impact-metric">
                            <span class="impact-label">Visibility</span>
                            <span class="impact-value ${expectedImpact.visibility > 0 ? 'positive' : 'negative'}">
                                ${expectedImpact.visibility > 0 ? '+' : ''}${expectedImpact.visibility}%
                            </span>
                        </div>
                    ` : ''}
                    ${expectedImpact.conversion !== undefined ? `
                        <div class="impact-metric">
                            <span class="impact-label">Conversion</span>
                            <span class="impact-value ${expectedImpact.conversion > 0 ? 'positive' : 'negative'}">
                                ${expectedImpact.conversion > 0 ? '+' : ''}${expectedImpact.conversion}%
                            </span>
                        </div>
                    ` : ''}
                    ${expectedImpact.profit !== undefined ? `
                        <div class="impact-metric">
                            <span class="impact-label">Profit</span>
                            <span class="impact-value ${expectedImpact.profit > 0 ? 'positive' : 'negative'}">
                                ${expectedImpact.profit > 0 ? '+' : ''}${expectedImpact.profit}%
                            </span>
                        </div>
                    ` : ''}
                </div>
            ` : ''}
            ${this.options.showMarketPosition && marketPosition ? `
                <div class="market-position">Market position: ${this.escapeHtml(marketPosition)}</div>
            ` : ''}
        `;
        
        // Add event listeners
        element.addEventListener('click', this.handleSuggestionClick);
        element.addEventListener('mouseenter', this.handleSuggestionHover);
        
        // Add tooltip for detailed explanation
        this.addTooltipToElement(element, suggestion);
        
        return element;
    }
    
    /**
     * Adds tooltip with detailed explanation
     */
    addTooltipToElement(element, suggestion) {
        const metadata = suggestion.metadata || {};
        const tooltipText = this.generateTooltipText(suggestion, metadata);
        
        if (!tooltipText) return;
        
        let tooltip = null;
        
        element.addEventListener('mouseenter', (e) => {
            // Create tooltip
            tooltip = document.createElement('div');
            tooltip.className = 'pricing-tooltip';
            tooltip.textContent = tooltipText;
            document.body.appendChild(tooltip);
            
            // Position tooltip
            const rect = element.getBoundingClientRect();
            const tooltipRect = tooltip.getBoundingClientRect();
            
            let left = rect.left + (rect.width / 2) - (tooltipRect.width / 2);
            let top = rect.top - tooltipRect.height - 8;
            
            // Adjust if tooltip goes off screen
            if (left < 10) left = 10;
            if (left + tooltipRect.width > window.innerWidth - 10) {
                left = window.innerWidth - tooltipRect.width - 10;
            }
            if (top < 10) {
                top = rect.bottom + 8;
                tooltip.style.transform = 'rotate(180deg)';
            }
            
            tooltip.style.left = `${left}px`;
            tooltip.style.top = `${top}px`;
            
            // Show tooltip
            requestAnimationFrame(() => {
                tooltip.classList.add('visible');
            });
        });
        
        element.addEventListener('mouseleave', () => {
            if (tooltip) {
                tooltip.remove();
                tooltip = null;
            }
        });
    }
    
    /**
     * Generates tooltip text for detailed explanation
     */
    generateTooltipText(suggestion, metadata) {
        const parts = [];
        
        // Add confidence explanation
        if (suggestion.confidence >= 80) {
            parts.push(`High confidence (${Math.round(suggestion.confidence)}%) - Strong market data supports this recommendation`);
        } else if (suggestion.confidence >= 60) {
            parts.push(`Medium confidence (${Math.round(suggestion.confidence)}%) - Good market indicators for this price`);
        } else {
            parts.push(`Lower confidence (${Math.round(suggestion.confidence)}%) - Limited data available, use with caution`);
        }
        
        // Add data source explanation
        if (metadata.dataSource === 'database') {
            parts.push(`Based on real competitor data from ${metadata.competitorCount || 0} similar products`);
        } else if (metadata.dataSource === 'ai') {
            parts.push('Generated using AI analysis when market data was insufficient');
        } else if (metadata.dataSource === 'hybrid') {
            parts.push(`Combines real market data (${metadata.competitorCount || 0} products) with AI insights`);
        }
        
        // Add market positioning explanation
        if (metadata.marketPosition) {
            const positionExplanations = {
                'budget': 'Targets price-conscious customers, may increase sales volume',
                'competitive': 'Balanced pricing that competes well with similar products',
                'premium': 'Higher-end positioning, targets customers willing to pay more for quality',
                'recommended': 'Optimal balance of competitiveness and profitability'
            };
            
            const explanation = positionExplanations[metadata.marketPosition] || 
                              `Positions you in the ${metadata.marketPosition} market segment`;
            parts.push(explanation);
        }
        
        // Add expected impact explanation
        if (metadata.expectedImpact) {
            const impact = metadata.expectedImpact;
            const impactParts = [];
            
            if (impact.visibility !== undefined) {
                impactParts.push(`${impact.visibility > 0 ? '+' : ''}${impact.visibility}% visibility`);
            }
            if (impact.conversion !== undefined) {
                impactParts.push(`${impact.conversion > 0 ? '+' : ''}${impact.conversion}% conversion`);
            }
            if (impact.profit !== undefined) {
                impactParts.push(`${impact.profit > 0 ? '+' : ''}${impact.profit}% profit margin`);
            }
            
            if (impactParts.length > 0) {
                parts.push(`Expected impact: ${impactParts.join(', ')}`);
            }
        }
        
        return parts.join('. ') + '.';
    }
    
    /**
     * Formats price with currency symbol
     */
    formatPrice(price) {
        if (typeof price !== 'number' || isNaN(price)) {
            return `${this.options.currencySymbol}0`;
        }
        
        return `${this.options.currencySymbol}${price.toLocaleString()}`;
    }
    
    /**
     * Applies pricing suggestion to field with proper formatting
     */
    applySuggestionToField(suggestion) {
        const field = this.field.element;
        const priceValue = suggestion.metadata?.rawPrice || this.extractPriceValue(suggestion.text);
        
        if (field.tagName.toLowerCase() === 'input') {
            // Store original value for potential undo
            const originalValue = field.value;
            
            // Apply the price value
            field.value = priceValue.toString();
            
            // Trigger events to notify form systems
            field.dispatchEvent(new Event('input', { bubbles: true }));
            field.dispatchEvent(new Event('change', { bubbles: true }));
            
            // Add visual feedback for successful application
            this.showApplicationFeedback(field, suggestion);
            
            // Trigger custom price update event with full context
            field.dispatchEvent(new CustomEvent('price-updated', {
                detail: { 
                    price: priceValue,
                    originalPrice: this.extractPriceValue(originalValue),
                    suggestion: suggestion.metadata,
                    confidence: suggestion.confidence,
                    reasoning: suggestion.reasoning,
                    appliedAt: Date.now()
                }
            }));
        }
        
        // Track pricing application for analytics
        this.trackPricingApplication(suggestion);
        
        // Show success message
        this.showSuccessMessage(suggestion);
    }
    
    /**
     * Extracts numeric price value from formatted text
     */
    extractPriceValue(formattedPrice) {
        // Remove currency symbol and commas, extract number
        const numericValue = formattedPrice.replace(/[^\d]/g, '');
        return parseInt(numericValue) || 0;
    }
    
    /**
     * Tracks pricing application for analytics
     */
    trackPricingApplication(suggestion) {
        const event = new CustomEvent('pricing-applied', {
            detail: {
                priceType: suggestion.metadata?.priceType,
                confidence: suggestion.confidence,
                dataSource: suggestion.metadata?.dataSource,
                fieldType: this.fieldType,
                timestamp: Date.now()
            }
        });
        
        document.dispatchEvent(event);
    }
    
    /**
     * Shows visual feedback when price is applied to field
     */
    showApplicationFeedback(field, suggestion) {
        // Add temporary success styling to the field
        field.classList.add('price-applied');
        
        // Create temporary success indicator
        const indicator = document.createElement('div');
        indicator.className = 'price-application-indicator';
        indicator.innerHTML = `
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="20,6 9,17 4,12"/>
            </svg>
            <span>Price Applied</span>
        `;
        
        // Position indicator near the field
        const fieldRect = field.getBoundingClientRect();
        indicator.style.position = 'absolute';
        indicator.style.top = `${fieldRect.top + window.scrollY - 30}px`;
        indicator.style.left = `${fieldRect.right + window.scrollX + 10}px`;
        indicator.style.zIndex = '10001';
        
        document.body.appendChild(indicator);
        
        // Add styles if not already added
        if (!document.getElementById('price-application-styles')) {
            const style = document.createElement('style');
            style.id = 'price-application-styles';
            style.textContent = `
                .price-applied {
                    border-color: #059669 !important;
                    box-shadow: 0 0 0 2px rgba(5, 150, 105, 0.2) !important;
                    transition: all 0.3s ease;
                }
                
                .price-application-indicator {
                    display: flex;
                    align-items: center;
                    gap: 6px;
                    background: #059669;
                    color: white;
                    padding: 6px 12px;
                    border-radius: 6px;
                    font-size: 12px;
                    font-weight: 500;
                    opacity: 0;
                    transform: translateY(-10px);
                    animation: slideInFade 0.3s ease forwards;
                    pointer-events: none;
                }
                
                .price-application-indicator svg {
                    width: 14px;
                    height: 14px;
                }
                
                @keyframes slideInFade {
                    to {
                        opacity: 1;
                        transform: translateY(0);
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Remove feedback after delay
        setTimeout(() => {
            field.classList.remove('price-applied');
            if (indicator.parentNode) {
                indicator.remove();
            }
        }, 2000);
    }
    
    /**
     * Shows success message after price application
     */
    showSuccessMessage(suggestion) {
        // Create success toast
        const toast = document.createElement('div');
        toast.className = 'pricing-success-toast';
        toast.innerHTML = `
            <div class="toast-content">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <polyline points="20,6 9,17 4,12"/>
                </svg>
                <div class="toast-text">
                    <div class="toast-title">Price Applied Successfully</div>
                    <div class="toast-subtitle">${suggestion.metadata?.priceType || 'Recommended'} pricing strategy</div>
                </div>
            </div>
            <button class="toast-close" aria-label="Close">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                </svg>
            </button>
        `;
        
        // Add toast styles if not already added
        if (!document.getElementById('pricing-toast-styles')) {
            const style = document.createElement('style');
            style.id = 'pricing-toast-styles';
            style.textContent = `
                .pricing-success-toast {
                    position: fixed;
                    top: 20px;
                    right: 20px;
                    background: white;
                    border: 1px solid #d1fae5;
                    border-left: 4px solid #059669;
                    border-radius: 8px;
                    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
                    z-index: 10002;
                    min-width: 300px;
                    max-width: 400px;
                    opacity: 0;
                    transform: translateX(100%);
                    transition: all 0.3s ease;
                }
                
                .pricing-success-toast.visible {
                    opacity: 1;
                    transform: translateX(0);
                }
                
                .toast-content {
                    display: flex;
                    align-items: flex-start;
                    gap: 12px;
                    padding: 16px;
                }
                
                .toast-content svg {
                    color: #059669;
                    flex-shrink: 0;
                    margin-top: 2px;
                }
                
                .toast-text {
                    flex: 1;
                }
                
                .toast-title {
                    font-weight: 600;
                    color: #1f2937;
                    margin-bottom: 2px;
                }
                
                .toast-subtitle {
                    font-size: 13px;
                    color: #6b7280;
                }
                
                .toast-close {
                    position: absolute;
                    top: 8px;
                    right: 8px;
                    background: none;
                    border: none;
                    cursor: pointer;
                    padding: 4px;
                    border-radius: 4px;
                    color: #9ca3af;
                    transition: all 0.2s ease;
                }
                
                .toast-close:hover {
                    background: #f3f4f6;
                    color: #6b7280;
                }
                
                @media (max-width: 768px) {
                    .pricing-success-toast {
                        top: 10px;
                        right: 10px;
                        left: 10px;
                        min-width: auto;
                        max-width: none;
                    }
                }
            `;
            document.head.appendChild(style);
        }
        
        // Add to DOM and show
        document.body.appendChild(toast);
        
        // Show toast
        requestAnimationFrame(() => {
            toast.classList.add('visible');
        });
        
        // Add close functionality
        const closeButton = toast.querySelector('.toast-close');
        const closeToast = () => {
            toast.classList.remove('visible');
            setTimeout(() => {
                if (toast.parentNode) {
                    toast.remove();
                }
            }, 300);
        };
        
        closeButton.addEventListener('click', closeToast);
        
        // Auto-close after 4 seconds
        setTimeout(closeToast, 4000);
    }
    
    /**
     * Shows error state when pricing analysis fails
     */
    showError(errorMessage) {
        const suggestionsContainer = this.element.querySelector('.ai-dropdown-suggestions');
        
        suggestionsContainer.innerHTML = `
            <div class="pricing-error">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <circle cx="12" cy="12" r="10"/>
                    <line x1="15" y1="9" x2="9" y2="15"/>
                    <line x1="9" y1="9" x2="15" y2="15"/>
                </svg>
                <span class="error-message">${this.escapeHtml(errorMessage)}</span>
                <small>Try refreshing or check your internet connection</small>
            </div>
        `;
        
        // Add error styles if not already added
        if (!document.getElementById('pricing-error-styles')) {
            const style = document.createElement('style');
            style.id = 'pricing-error-styles';
            style.textContent = `
                .pricing-error {
                    display: flex;
                    flex-direction: column;
                    align-items: center;
                    padding: 24px 16px;
                    text-align: center;
                    color: #dc2626;
                }
                
                .pricing-error svg {
                    margin-bottom: 8px;
                    color: #dc2626;
                }
                
                .error-message {
                    font-weight: 500;
                    margin-bottom: 4px;
                }
                
                .pricing-error small {
                    color: #6b7280;
                    font-size: 11px;
                }
            `;
            document.head.appendChild(style);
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
     * Attaches event listeners for pricing dropdown interactions
     */
    attachEventListeners() {
        // Add pricing-specific event listeners
        document.addEventListener('keydown', (event) => {
            if (this.isVisible && event.key === 'Enter' && this.selectedIndex >= 0) {
                event.preventDefault();
                const suggestion = this.suggestions[this.selectedIndex];
                if (suggestion) {
                    this.selectSuggestion(suggestion);
                }
            }
        });
        
        // Listen for pricing application events
        document.addEventListener('pricing-applied', (event) => {
            console.log('Pricing applied:', event.detail);
        });
    }
    
    /**
     * Positions the dropdown relative to the field
     */
    positionDropdown() {
        if (!this.element || !this.field.element) {
            return;
        }
        
        const fieldRect = this.field.element.getBoundingClientRect();
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const scrollLeft = window.pageXOffset || document.documentElement.scrollLeft;
        
        // Position below the field
        const top = fieldRect.bottom + scrollTop + 4;
        const left = fieldRect.left + scrollLeft;
        
        this.element.style.position = 'absolute';
        this.element.style.top = `${top}px`;
        this.element.style.left = `${left}px`;
        this.element.style.zIndex = '10000';
    }
    
    /**
     * Selects a suggestion and applies it
     */
    selectSuggestion(suggestion) {
        this.applySuggestionToField(suggestion);
        this.hide();
    }
    
    /**
     * Hides the dropdown
     */
    hide() {
        if (this.element) {
            this.element.classList.remove('visible');
            this.element.setAttribute('aria-expanded', 'false');
        }
        this.isVisible = false;
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PricingDropdown;
} else if (typeof window !== 'undefined') {
    window.PricingDropdown = PricingDropdown;
}