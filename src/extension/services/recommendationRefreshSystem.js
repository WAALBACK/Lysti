/**
 * Recommendation Refresh and Update System
 * 
 * This service manages the intelligent refresh of recommendations when form data changes.
 * It implements smart update triggers, debouncing, and confidence adjustment based on
 * data completeness and significance of changes.
 */

class RecommendationRefreshSystem {
    constructor() {
        this.refreshCallbacks = new Map();
        this.debounceTimers = new Map();
        this.lastFormState = new Map();
        this.refreshHistory = new Map();
        this.confidenceAdjustments = new Map();
        
        // Configuration
        this.debounceDelay = 1500; // 1.5 seconds
        this.significantChangeThreshold = 0.3; // 30% change threshold
        this.maxRefreshRate = 5000; // Maximum 1 refresh per 5 seconds
        this.confidenceDecayRate = 0.1; // 10% confidence decay for incomplete data
        
        // Field weights for change significance calculation
        this.fieldWeights = {
            name: 0.4,
            category: 0.3,
            brand: 0.2,
            price: 0.15,
            description: 0.1,
            color: 0.05,
            model: 0.05
        };
        
        console.log('RecommendationRefreshSystem initialized');
    }

    /**
     * Initialize the refresh system for a specific form
     */
    initializeForForm(formId, contextAnalyzer, dropdownManager) {
        console.log(`Initializing refresh system for form: ${formId}`);
        
        this.refreshCallbacks.set(formId, {
            contextAnalyzer: contextAnalyzer,
            dropdownManager: dropdownManager,
            lastRefresh: 0,
            refreshCount: 0
        });
        
        this.lastFormState.set(formId, {});
        this.refreshHistory.set(formId, []);
        this.confidenceAdjustments.set(formId, new Map());
        
        // Set up form monitoring
        this.setupFormMonitoring(formId);
    }

    /**
     * Set up form field monitoring for changes
     */
    setupFormMonitoring(formId) {
        try {
            // Monitor all form inputs
            const formElements = document.querySelectorAll('input, textarea, select');
            
            formElements.forEach(element => {
                // Add change listeners
                element.addEventListener('input', (event) => {
                    this.handleFieldChange(formId, event.target);
                });
                
                element.addEventListener('change', (event) => {
                    this.handleFieldChange(formId, event.target);
                });
                
                element.addEventListener('blur', (event) => {
                    this.handleFieldBlur(formId, event.target);
                });
            });
            
            // Monitor dynamic content changes
            this.setupMutationObserver(formId);
            
            console.log(`Form monitoring set up for ${formElements.length} elements`);
            
        } catch (error) {
            console.error('Error setting up form monitoring:', error);
        }
    }

    /**
     * Set up mutation observer for dynamic content
     */
    setupMutationObserver(formId) {
        const observer = new MutationObserver((mutations) => {
            let hasSignificantChange = false;
            
            mutations.forEach(mutation => {
                if (mutation.type === 'childList' || mutation.type === 'attributes') {
                    // Check if new form fields were added
                    const addedNodes = Array.from(mutation.addedNodes);
                    const hasNewFormFields = addedNodes.some(node => 
                        node.nodeType === Node.ELEMENT_NODE && 
                        (node.matches('input, textarea, select') || 
                         node.querySelector('input, textarea, select'))
                    );
                    
                    if (hasNewFormFields) {
                        hasSignificantChange = true;
                    }
                }
            });
            
            if (hasSignificantChange) {
                console.log('Dynamic form changes detected, triggering refresh');
                this.triggerRefresh(formId, 'dynamic_content_change');
            }
        });
        
        observer.observe(document.body, {
            childList: true,
            subtree: true,
            attributes: true,
            attributeFilter: ['value', 'data-value']
        });
    }

    /**
     * Handle individual field changes
     */
    handleFieldChange(formId, fieldElement) {
        try {
            const fieldInfo = this.extractFieldInfo(fieldElement);
            const currentFormState = this.getCurrentFormState(formId);
            const lastState = this.lastFormState.get(formId) || {};
            
            // Calculate change significance
            const changeSignificance = this.calculateChangeSignificance(
                fieldInfo,
                currentFormState,
                lastState
            );
            
            console.log(`Field change detected: ${fieldInfo.type}, significance: ${changeSignificance}`);
            
            // Trigger refresh if change is significant
            if (changeSignificance >= this.significantChangeThreshold) {
                this.triggerRefresh(formId, 'significant_field_change', {
                    field: fieldInfo.type,
                    significance: changeSignificance
                });
            } else {
                // Queue for potential batch refresh
                this.queueMinorChange(formId, fieldInfo, changeSignificance);
            }
            
        } catch (error) {
            console.error('Error handling field change:', error);
        }
    }

    /**
     * Handle field blur events (when user leaves a field)
     */
    handleFieldBlur(formId, fieldElement) {
        try {
            const fieldInfo = this.extractFieldInfo(fieldElement);
            
            // Always trigger refresh on blur for important fields
            const importantFields = ['name', 'category', 'brand', 'price'];
            
            if (importantFields.includes(fieldInfo.type)) {
                this.triggerRefresh(formId, 'important_field_blur', {
                    field: fieldInfo.type
                });
            }
            
        } catch (error) {
            console.error('Error handling field blur:', error);
        }
    }

    /**
     * Extract field information from DOM element
     */
    extractFieldInfo(fieldElement) {
        const fieldInfo = {
            element: fieldElement,
            type: 'unknown',
            value: fieldElement.value || '',
            name: fieldElement.name || '',
            id: fieldElement.id || '',
            placeholder: fieldElement.placeholder || ''
        };
        
        // Classify field type
        fieldInfo.type = this.classifyFieldType(fieldElement);
        
        return fieldInfo;
    }

    /**
     * Classify field type based on element attributes
     */
    classifyFieldType(element) {
        const name = (element.name || '').toLowerCase();
        const id = (element.id || '').toLowerCase();
        const placeholder = (element.placeholder || '').toLowerCase();
        const className = (element.className || '').toLowerCase();
        
        // Field type patterns
        const patterns = {
            name: ['name', 'title', 'product'],
            category: ['category', 'type', 'class'],
            brand: ['brand', 'manufacturer', 'make'],
            price: ['price', 'cost', 'amount', 'value'],
            description: ['description', 'desc', 'detail', 'summary'],
            color: ['color', 'colour'],
            model: ['model', 'version', 'variant'],
            sku: ['sku', 'code', 'id'],
            specifications: ['spec', 'feature', 'attribute']
        };
        
        for (const [type, keywords] of Object.entries(patterns)) {
            if (keywords.some(keyword => 
                name.includes(keyword) || 
                id.includes(keyword) || 
                placeholder.includes(keyword) ||
                className.includes(keyword)
            )) {
                return type;
            }
        }
        
        return 'unknown';
    }

    /**
     * Get current form state
     */
    getCurrentFormState(formId) {
        const formState = {};
        
        try {
            const formElements = document.querySelectorAll('input, textarea, select');
            
            formElements.forEach(element => {
                const fieldInfo = this.extractFieldInfo(element);
                if (fieldInfo.type !== 'unknown' && fieldInfo.value) {
                    formState[fieldInfo.type] = {
                        value: fieldInfo.value,
                        timestamp: Date.now()
                    };
                }
            });
            
        } catch (error) {
            console.error('Error getting current form state:', error);
        }
        
        return formState;
    }

    /**
     * Calculate significance of changes between form states
     */
    calculateChangeSignificance(fieldInfo, currentState, lastState) {
        let significance = 0;
        
        try {
            const fieldType = fieldInfo.type;
            const fieldWeight = this.fieldWeights[fieldType] || 0.05;
            
            // Check if field value changed
            const currentValue = currentState[fieldType]?.value || '';
            const lastValue = lastState[fieldType]?.value || '';
            
            if (currentValue !== lastValue) {
                // Calculate text similarity for text fields
                if (typeof currentValue === 'string' && typeof lastValue === 'string') {
                    const similarity = this.calculateTextSimilarity(currentValue, lastValue);
                    const changeMagnitude = 1 - similarity;
                    significance = changeMagnitude * fieldWeight;
                } else {
                    // For non-text fields, any change is significant
                    significance = fieldWeight;
                }
                
                // Boost significance for empty to filled or vice versa
                if ((currentValue && !lastValue) || (!currentValue && lastValue)) {
                    significance *= 1.5;
                }
                
                // Boost significance for important fields
                const importantFields = ['name', 'category', 'brand'];
                if (importantFields.includes(fieldType)) {
                    significance *= 1.3;
                }
            }
            
        } catch (error) {
            console.error('Error calculating change significance:', error);
        }
        
        return Math.min(significance, 1.0); // Cap at 1.0
    }

    /**
     * Calculate text similarity using Jaccard similarity
     */
    calculateTextSimilarity(text1, text2) {
        if (!text1 || !text2) return 0;
        
        const words1 = new Set(text1.toLowerCase().split(/\s+/));
        const words2 = new Set(text2.toLowerCase().split(/\s+/));
        
        const intersection = new Set([...words1].filter(x => words2.has(x)));
        const union = new Set([...words1, ...words2]);
        
        return union.size > 0 ? intersection.size / union.size : 0;
    }

    /**
     * Queue minor changes for potential batch processing
     */
    queueMinorChange(formId, fieldInfo, significance) {
        const queueKey = `${formId}_minor_changes`;
        
        if (!this.debounceTimers.has(queueKey)) {
            this.debounceTimers.set(queueKey, []);
        }
        
        const queue = this.debounceTimers.get(queueKey);
        queue.push({
            field: fieldInfo.type,
            significance: significance,
            timestamp: Date.now()
        });
        
        // Set timer for batch processing
        setTimeout(() => {
            this.processBatchedChanges(formId);
        }, this.debounceDelay * 2); // Longer delay for minor changes
    }

    /**
     * Process batched minor changes
     */
    processBatchedChanges(formId) {
        const queueKey = `${formId}_minor_changes`;
        const queue = this.debounceTimers.get(queueKey) || [];
        
        if (queue.length === 0) return;
        
        // Calculate total significance of batched changes
        const totalSignificance = queue.reduce((sum, change) => sum + change.significance, 0);
        
        console.log(`Processing ${queue.length} batched changes, total significance: ${totalSignificance}`);
        
        // Trigger refresh if batched changes are significant
        if (totalSignificance >= this.significantChangeThreshold) {
            this.triggerRefresh(formId, 'batched_minor_changes', {
                changeCount: queue.length,
                totalSignificance: totalSignificance
            });
        }
        
        // Clear the queue
        this.debounceTimers.set(queueKey, []);
    }

    /**
     * Trigger recommendation refresh with debouncing
     */
    triggerRefresh(formId, reason, metadata = {}) {
        try {
            const now = Date.now();
            const callbacks = this.refreshCallbacks.get(formId);
            
            if (!callbacks) {
                console.warn(`No refresh callbacks found for form: ${formId}`);
                return;
            }
            
            // Check rate limiting
            if (now - callbacks.lastRefresh < this.maxRefreshRate) {
                console.log('Refresh rate limited, skipping');
                return;
            }
            
            // Clear existing debounce timer
            const debounceKey = `${formId}_refresh`;
            if (this.debounceTimers.has(debounceKey)) {
                clearTimeout(this.debounceTimers.get(debounceKey));
            }
            
            // Set new debounce timer
            const timer = setTimeout(async () => {
                await this.executeRefresh(formId, reason, metadata);
            }, this.debounceDelay);
            
            this.debounceTimers.set(debounceKey, timer);
            
            console.log(`Refresh triggered for ${formId}, reason: ${reason}`);
            
        } catch (error) {
            console.error('Error triggering refresh:', error);
        }
    }

    /**
     * Execute the actual recommendation refresh
     */
    async executeRefresh(formId, reason, metadata = {}) {
        try {
            console.log(`Executing refresh for ${formId}, reason: ${reason}`);
            
            const callbacks = this.refreshCallbacks.get(formId);
            if (!callbacks) return;
            
            const now = Date.now();
            callbacks.lastRefresh = now;
            callbacks.refreshCount++;
            
            // Get current form state
            const currentFormState = this.getCurrentFormState(formId);
            
            // Extract product data from form
            const productData = this.extractProductDataFromForm(currentFormState);
            
            // Calculate data completeness
            const completeness = this.calculateDataCompleteness(productData);
            
            // Adjust confidence based on completeness
            const confidenceAdjustment = this.calculateConfidenceAdjustment(completeness);
            
            // Analyze product context with updated data
            const contextAnalysis = await callbacks.contextAnalyzer.analyzeProductContext(
                productData,
                { refreshReason: reason, ...metadata }
            );
            
            // Apply confidence adjustment
            if (contextAnalysis.success) {
                contextAnalysis.confidence = Math.max(
                    0,
                    contextAnalysis.confidence - confidenceAdjustment
                );
            }
            
            // Update dropdowns with new recommendations
            await this.updateDropdownRecommendations(
                formId,
                callbacks.dropdownManager,
                contextAnalysis
            );
            
            // Update form state tracking
            this.lastFormState.set(formId, currentFormState);
            
            // Record refresh in history
            this.recordRefreshHistory(formId, reason, metadata, contextAnalysis);
            
            console.log(`Refresh completed for ${formId}, confidence: ${contextAnalysis.confidence}`);
            
        } catch (error) {
            console.error('Error executing refresh:', error);
        }
    }

    /**
     * Extract product data from current form state
     */
    extractProductDataFromForm(formState) {
        const productData = {
            name: formState.name?.value || '',
            category: formState.category?.value || '',
            brand: formState.brand?.value || '',
            price: parseFloat(formState.price?.value) || 0,
            salePrice: parseFloat(formState.price?.value) || 0,
            description: formState.description?.value || '',
            color: formState.color?.value || '',
            model: formState.model?.value || '',
            sku: formState.sku?.value || '',
            specifications: formState.specifications?.value || '',
            currency: 'NGN',
            region: 'nigeria'
        };
        
        return productData;
    }

    /**
     * Calculate data completeness score
     */
    calculateDataCompleteness(productData) {
        const requiredFields = ['name', 'category', 'price'];
        const optionalFields = ['brand', 'description', 'color', 'model'];
        
        let completeness = 0;
        let totalWeight = 0;
        
        // Required fields (70% weight)
        requiredFields.forEach(field => {
            const weight = 0.7 / requiredFields.length;
            totalWeight += weight;
            
            if (productData[field] && productData[field].toString().trim().length > 0) {
                completeness += weight;
            }
        });
        
        // Optional fields (30% weight)
        optionalFields.forEach(field => {
            const weight = 0.3 / optionalFields.length;
            totalWeight += weight;
            
            if (productData[field] && productData[field].toString().trim().length > 0) {
                completeness += weight;
            }
        });
        
        return Math.round((completeness / totalWeight) * 100);
    }

    /**
     * Calculate confidence adjustment based on data completeness
     */
    calculateConfidenceAdjustment(completeness) {
        // Reduce confidence for incomplete data
        if (completeness >= 80) return 0; // No adjustment for complete data
        if (completeness >= 60) return 5; // Small adjustment
        if (completeness >= 40) return 15; // Medium adjustment
        return 25; // Large adjustment for very incomplete data
    }

    /**
     * Update dropdown recommendations with new context analysis
     */
    async updateDropdownRecommendations(formId, dropdownManager, contextAnalysis) {
        try {
            if (!contextAnalysis.success || !contextAnalysis.recommendations) {
                console.warn('No valid recommendations to update dropdowns');
                return;
            }
            
            const recommendations = contextAnalysis.recommendations;
            
            // Update title recommendations
            if (recommendations.titleRecommendations) {
                await dropdownManager.updateDropdownSuggestions(
                    'title',
                    recommendations.titleRecommendations
                );
            }
            
            // Update description recommendations
            if (recommendations.descriptionRecommendations) {
                await dropdownManager.updateDropdownSuggestions(
                    'description',
                    recommendations.descriptionRecommendations
                );
            }
            
            // Update pricing recommendations
            if (recommendations.pricingRecommendations) {
                await dropdownManager.updateDropdownSuggestions(
                    'pricing',
                    recommendations.pricingRecommendations
                );
            }
            
            // Update feature recommendations
            if (recommendations.featureRecommendations) {
                await dropdownManager.updateDropdownSuggestions(
                    'specifications',
                    recommendations.featureRecommendations
                );
            }
            
            console.log('Dropdown recommendations updated successfully');
            
        } catch (error) {
            console.error('Error updating dropdown recommendations:', error);
        }
    }

    /**
     * Record refresh history for analytics
     */
    recordRefreshHistory(formId, reason, metadata, contextAnalysis) {
        const history = this.refreshHistory.get(formId) || [];
        
        const record = {
            timestamp: Date.now(),
            reason: reason,
            metadata: metadata,
            confidence: contextAnalysis.confidence || 0,
            success: contextAnalysis.success || false,
            similarProductsCount: contextAnalysis.similarProducts?.length || 0
        };
        
        history.push(record);
        
        // Keep only last 50 records
        if (history.length > 50) {
            history.splice(0, history.length - 50);
        }
        
        this.refreshHistory.set(formId, history);
    }

    /**
     * Get refresh statistics for a form
     */
    getRefreshStats(formId) {
        const callbacks = this.refreshCallbacks.get(formId);
        const history = this.refreshHistory.get(formId) || [];
        
        if (!callbacks) {
            return null;
        }
        
        const now = Date.now();
        const recentHistory = history.filter(record => now - record.timestamp < 3600000); // Last hour
        
        return {
            totalRefreshes: callbacks.refreshCount,
            recentRefreshes: recentHistory.length,
            lastRefresh: callbacks.lastRefresh,
            avgConfidence: recentHistory.length > 0 
                ? recentHistory.reduce((sum, r) => sum + r.confidence, 0) / recentHistory.length 
                : 0,
            successRate: recentHistory.length > 0 
                ? recentHistory.filter(r => r.success).length / recentHistory.length 
                : 0,
            commonReasons: this.getCommonRefreshReasons(recentHistory)
        };
    }

    /**
     * Get common refresh reasons from history
     */
    getCommonRefreshReasons(history) {
        const reasonCounts = {};
        
        history.forEach(record => {
            reasonCounts[record.reason] = (reasonCounts[record.reason] || 0) + 1;
        });
        
        return Object.entries(reasonCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 5)
            .map(([reason, count]) => ({ reason, count }));
    }

    /**
     * Cleanup resources for a form
     */
    cleanup(formId) {
        console.log(`Cleaning up refresh system for form: ${formId}`);
        
        // Clear timers
        const debounceKey = `${formId}_refresh`;
        const queueKey = `${formId}_minor_changes`;
        
        if (this.debounceTimers.has(debounceKey)) {
            clearTimeout(this.debounceTimers.get(debounceKey));
            this.debounceTimers.delete(debounceKey);
        }
        
        if (this.debounceTimers.has(queueKey)) {
            this.debounceTimers.delete(queueKey);
        }
        
        // Clear data
        this.refreshCallbacks.delete(formId);
        this.lastFormState.delete(formId);
        this.refreshHistory.delete(formId);
        this.confidenceAdjustments.delete(formId);
    }

    /**
     * Force refresh for a form (bypass debouncing and rate limiting)
     */
    async forceRefresh(formId, reason = 'manual_force') {
        console.log(`Force refresh triggered for ${formId}`);
        
        const callbacks = this.refreshCallbacks.get(formId);
        if (!callbacks) {
            console.warn(`No refresh callbacks found for form: ${formId}`);
            return;
        }
        
        // Clear any pending timers
        const debounceKey = `${formId}_refresh`;
        if (this.debounceTimers.has(debounceKey)) {
            clearTimeout(this.debounceTimers.get(debounceKey));
            this.debounceTimers.delete(debounceKey);
        }
        
        // Execute refresh immediately
        await this.executeRefresh(formId, reason, { forced: true });
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { RecommendationRefreshSystem };
} else if (typeof window !== 'undefined') {
    window.RecommendationRefreshSystem = RecommendationRefreshSystem;
}