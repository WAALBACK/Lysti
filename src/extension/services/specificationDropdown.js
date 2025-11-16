/**
 * Specification Dropdown Service
 * Provides AI-powered specification recommendations with categorized suggestions
 * Handles content application without duplication and consistent formatting
 */

class SpecificationDropdown {
    constructor() {
        this.cache = new Map();
        this.CACHE_TTL = 15 * 60 * 1000; // 15 minutes
        this.activeRequests = new Map();
        
        // Configuration for specification categories
        this.categories = {
            feature: {
                label: 'Features',
                icon: '⚡',
                priority: 1,
                description: 'Key product features and capabilities'
            },
            benefit: {
                label: 'Benefits',
                icon: '✨',
                priority: 2,
                description: 'Customer benefits and advantages'
            },
            technical: {
                label: 'Technical',
                icon: '🔧',
                priority: 3,
                description: 'Technical specifications and details'
            }
        };
    }
    
    /**
     * Detects if an element is a specification-related field
     */
    detectSpecificationField(element) {
        if (!element || !element.tagName) {
            return null;
        }
        
        const tagName = element.tagName.toLowerCase();
        if (tagName !== 'input' && tagName !== 'textarea') {
            return null;
        }
        
        // Check for specification field patterns
        const specPatterns = [
            'specification', 'specs', 'details', 'attributes',
            'highlights', 'features', 'benefits', 'key-features'
        ];
        
        const elementText = [
            element.name || '',
            element.id || '',
            element.className || '',
            element.placeholder || ''
        ].join(' ').toLowerCase();
        
        for (const pattern of specPatterns) {
            if (elementText.includes(pattern)) {
                const fieldType = elementText.includes('highlight') || elementText.includes('feature') || elementText.includes('benefit')
                    ? 'highlights'
                    : 'specifications';
                
                return {
                    element,
                    type: fieldType,
                    context: this.extractFieldContext(element),
                    confidence: 80
                };
            }
        }
        
        return null;
    }
    
    /**
     * Extracts context information from a field element
     */
    extractFieldContext(element) {
        return {
            section: 'product-details',
            label: '',
            placeholder: element.placeholder || '',
            required: element.required || false,
            currentValue: element.value || ''
        };
    }
    
    /**
     * Checks if a specification is already present in the current value
     */
    isDuplicateSpecification(currentValue, newSpecification) {
        if (!currentValue || !newSpecification) {
            return false;
        }
        
        const normalizedCurrent = currentValue.toLowerCase().replace(/[^\w\s]/g, ' ');
        const normalizedNew = newSpecification.toLowerCase().replace(/[^\w\s]/g, ' ');
        
        // Check for exact match
        if (normalizedCurrent.includes(normalizedNew)) {
            return true;
        }
        
        // Check for similar specifications (extract key terms)
        const newTerms = normalizedNew.split(/\s+/).filter(term => term.length > 3);
        const currentTerms = normalizedCurrent.split(/\s+/);
        
        // If most key terms are already present, consider it a duplicate
        const matchingTerms = newTerms.filter(term => currentTerms.includes(term));
        return matchingTerms.length >= Math.ceil(newTerms.length * 0.7);
    }
    
    /**
     * Formats specification for field with consistent formatting
     */
    formatSpecificationForField(currentValue, newSpecification, suggestion) {
        const trimmedCurrent = currentValue.trim();
        const trimmedNew = newSpecification.trim();
        
        if (!trimmedCurrent) {
            return `• ${trimmedNew}`;
        }
        
        // Determine current format
        const usesBullets = /^[•·\-\*]/.test(trimmedCurrent);
        const usesNumbers = /^\d+\./.test(trimmedCurrent);
        
        let separator = '\n';
        let prefix = '• ';
        
        if (usesNumbers) {
            const numberMatches = trimmedCurrent.match(/^\d+\./gm);
            const nextNumber = numberMatches ? numberMatches.length + 1 : 1;
            prefix = `${nextNumber}. `;
        } else if (usesBullets) {
            const bulletMatch = trimmedCurrent.match(/^[•·\-\*]/);
            if (bulletMatch) {
                prefix = `${bulletMatch[0]} `;
            }
        } else {
            prefix = '';
        }
        
        return `${trimmedCurrent}${separator}${prefix}${trimmedNew}`;
    }
    
    /**
     * Applies specification to field with proper formatting and duplication prevention
     */
    applySpecificationToField(fieldElement, suggestion) {
        if (!fieldElement || !suggestion) {
            return;
        }
        
        const currentValue = fieldElement.value || '';
        const newSpecification = suggestion.text;
        
        // Check for duplication
        if (this.isDuplicateSpecification(currentValue, newSpecification)) {
            return;
        }
        
        // Format and append the specification
        const formattedValue = this.formatSpecificationForField(currentValue, newSpecification, suggestion);
        
        // Apply to field
        fieldElement.value = formattedValue;
        
        // Trigger events if available
        if (typeof Event !== 'undefined') {
            fieldElement.dispatchEvent(new Event('input', { bubbles: true }));
            fieldElement.dispatchEvent(new Event('change', { bubbles: true }));
        }
    }
    
    /**
     * Extracts product context from the current page
     */
    extractProductContext(field) {
        return {
            title: '',
            category: '',
            brand: '',
            model: '',
            region: 'kenya'
        };
    }
    
    /**
     * Parses current specifications from field value
     */
    parseCurrentSpecifications(currentValue) {
        if (!currentValue || typeof currentValue !== 'string') {
            return {};
        }
        
        const specifications = {};
        const lines = currentValue.split(/[\n\r•·\-\*]/).filter(line => line.trim());
        
        lines.forEach((line, index) => {
            const trimmed = line.trim();
            if (trimmed) {
                const colonIndex = trimmed.indexOf(':');
                if (colonIndex > 0 && colonIndex < trimmed.length - 1) {
                    const key = trimmed.substring(0, colonIndex).trim();
                    const value = trimmed.substring(colonIndex + 1).trim();
                    specifications[key] = value;
                } else {
                    specifications[`spec_${index + 1}`] = trimmed;
                }
            }
        });
        
        return specifications;
    }
    
    /**
     * Gets cache key for a field
     */
    getCacheKey(field) {
        const context = this.extractProductContext(field);
        return `spec_${field.type}_${context.title}_${context.category}_${context.brand}`;
    }
    
    /**
     * Creates and shows specification dropdown for a detected field
     * @param {Object} field - Detected field object
     * @returns {Promise<string>} Dropdown ID
     */
    async createSpecificationDropdown(field) {
        try {
            // Get dropdown manager
            const dropdownManager = window.getDropdownManager ? window.getDropdownManager() : null;
            if (!dropdownManager) {
                throw new Error('DropdownManager not available');
            }
            
            // Create dropdown with categorized options
            const dropdown = dropdownManager.createDropdown(field, {
                categorized: true,
                maxSuggestions: 8,
                showConfidence: true,
                showReasoning: true
            });
            
            if (!dropdown) {
                throw new Error('Failed to create dropdown');
            }
            
            // Show loading state
            dropdownManager.showDropdownLoading(dropdown.id);
            
            // Generate recommendations
            const suggestions = await this.generateSpecificationRecommendations(field);
            
            // Hide loading and show suggestions
            dropdownManager.hideDropdownLoading(dropdown.id);
            dropdownManager.showDropdown(dropdown.id, suggestions);
            
            // Log analytics
            this.logSpecificationAnalytics('dropdown_created', {
                fieldType: field.type,
                suggestionsCount: suggestions.length,
                dropdownId: dropdown.id
            });
            
            return dropdown.id;
            
        } catch (error) {
            console.error('[SpecificationDropdown] Error creating dropdown:', error);
            throw error;
        }
    }
    
    /**
     * Generates specification recommendations using API
     * @param {Object} field - Detected field object
     * @returns {Promise<Array>} Array of formatted suggestions
     */
    async generateSpecificationRecommendations(field) {
        const cacheKey = this.getCacheKey(field);
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) {
            console.log('[SpecificationDropdown] Using cached recommendations');
            return cached;
        }
        
        // Check for active request to prevent duplicates
        if (this.activeRequests.has(cacheKey)) {
            return this.activeRequests.get(cacheKey);
        }
        
        // Create new request
        const requestPromise = this.fetchSpecificationRecommendations(field);
        this.activeRequests.set(cacheKey, requestPromise);
        
        try {
            const suggestions = await requestPromise;
            
            // Cache the results
            this.setCache(cacheKey, suggestions, this.CACHE_TTL);
            
            return suggestions;
            
        } finally {
            // Clean up active request
            this.activeRequests.delete(cacheKey);
        }
    }
    
    /**
     * Fetches specification recommendations from API
     * @param {Object} field - Detected field object
     * @returns {Promise<Array>} Array of formatted suggestions
     */
    async fetchSpecificationRecommendations(field) {
        try {
            const context = this.extractProductContext(field);
            const currentSpecs = this.parseCurrentSpecifications(field.context.currentValue);
            
            // Prepare API request
            const requestData = {
                userProduct: {
                    name: context.title || 'Product',
                    category: context.category,
                    brand: context.brand,
                    model: context.model,
                    currentSpecifications: currentSpecs
                },
                region: context.region,
                competitorLimit: 20
            };
            
            console.log('[SpecificationDropdown] Fetching recommendations:', requestData);
            
            // Make API request
            const response = await fetch('/api/ai-recommendations/specifications', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(requestData)
            });
            
            if (!response.ok) {
                throw new Error(`API request failed: ${response.status} ${response.statusText}`);
            }
            
            const result = await response.json();
            
            if (!result.success) {
                throw new Error(result.error || 'API request failed');
            }
            
            // Format recommendations for dropdown
            return this.formatRecommendationsForDropdown(result.data.recommendations);
            
        } catch (error) {
            console.error('[SpecificationDropdown] API request failed:', error);
            
            // Return fallback suggestions
            return this.getFallbackSuggestions(field);
        }
    }
    
    /**
     * Formats API recommendations for dropdown display
     * @param {Array} recommendations - Raw API recommendations
     * @returns {Array} Formatted suggestions for dropdown
     */
    formatRecommendationsForDropdown(recommendations) {
        return recommendations.map(rec => ({
            id: `spec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            text: rec.value ? `${rec.specification}: ${rec.value}` : rec.specification,
            confidence: rec.confidence || 50,
            reasoning: rec.reasoning || 'AI-generated specification',
            category: rec.category || 'feature',
            categoryLabel: this.categories[rec.category]?.label || 'Features',
            categoryIcon: this.categories[rec.category]?.icon || '⚡',
            priority: rec.priority || 'medium',
            metadata: {
                specification: rec.specification,
                value: rec.value,
                competitorFrequency: rec.competitorFrequency || 0,
                successScore: rec.successScore || 50
            }
        })).sort((a, b) => {
            // Sort by category priority, then by confidence
            const categoryPriorityA = this.categories[a.category]?.priority || 999;
            const categoryPriorityB = this.categories[b.category]?.priority || 999;
            
            if (categoryPriorityA !== categoryPriorityB) {
                return categoryPriorityA - categoryPriorityB;
            }
            
            return b.confidence - a.confidence;
        });
    }
    
    /**
     * Gets fallback suggestions when API fails
     * @param {Object} field - Detected field object
     * @returns {Array} Fallback suggestions
     */
    getFallbackSuggestions(field) {
        const fallbackSpecs = [
            {
                text: 'High-quality materials',
                category: 'feature',
                reasoning: 'Commonly highlighted feature'
            },
            {
                text: 'Durable construction',
                category: 'benefit',
                reasoning: 'Important product benefit'
            },
            {
                text: 'Easy to use',
                category: 'benefit',
                reasoning: 'User-friendly design'
            },
            {
                text: 'Warranty included',
                category: 'feature',
                reasoning: 'Standard product feature'
            },
            {
                text: 'Compact design',
                category: 'technical',
                reasoning: 'Space-efficient specification'
            }
        ];
        
        return fallbackSpecs.map((spec, index) => ({
            id: `fallback_${index}`,
            text: spec.text,
            confidence: 60,
            reasoning: spec.reasoning,
            category: spec.category,
            categoryLabel: this.categories[spec.category]?.label || 'Features',
            categoryIcon: this.categories[spec.category]?.icon || '⚡',
            priority: 'medium',
            metadata: {
                isFallback: true
            }
        }));
    }
    
    /**
     * Cache management methods
     */
    getFromCache(key) {
        const cached = this.cache.get(key);
        if (cached && Date.now() - cached.timestamp < cached.ttl) {
            return cached.data;
        }
        this.cache.delete(key);
        return null;
    }
    
    setCache(key, data, ttl) {
        this.cache.set(key, {
            data,
            timestamp: Date.now(),
            ttl
        });
    }
    
    /**
     * Logs analytics for specification interactions
     */
    logSpecificationAnalytics(action, data) {
        const analyticsData = {
            action,
            component: 'specification_dropdown',
            timestamp: Date.now(),
            ...data
        };
        
        console.log('Specification Analytics:', analyticsData);
        
        // Dispatch analytics event
        if (typeof document !== 'undefined') {
            document.dispatchEvent(new CustomEvent('ai-analytics', {
                detail: analyticsData
            }));
        }
    }
    
    /**
     * Destroys the specification dropdown service
     */
    destroy() {
        this.cache.clear();
        this.activeRequests.clear();
    }
}

// Create singleton instance
let specificationDropdownInstance = null;

/**
 * Gets the singleton specification dropdown instance
 */
function getSpecificationDropdown() {
    if (!specificationDropdownInstance) {
        specificationDropdownInstance = new SpecificationDropdown();
    }
    return specificationDropdownInstance;
}

// Export for Node.js
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { SpecificationDropdown, getSpecificationDropdown };
}

// Export for browser
if (typeof window !== 'undefined') {
    window.SpecificationDropdown = SpecificationDropdown;
    window.getSpecificationDropdown = getSpecificationDropdown;
}