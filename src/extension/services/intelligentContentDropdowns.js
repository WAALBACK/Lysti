/**
 * Intelligent Content Dropdowns Service
 * Creates "Optimized Title Suggestions" and "Optimized Description Suggestions" dropdowns
 * with data-driven approach: Query Firebase → Analyze patterns → AI fallback → Store results
 */

class IntelligentContentDropdowns {
    constructor() {
        this.dropdownManager = null;
        this.titleDropdown = null;
        this.descriptionDropdown = null;
        this.cache = new Map();
        this.isInitialized = false;
        
        // Configuration
        this.config = {
            minCompetitorData: 3,
            maxSuggestions: 5,
            cacheTimeout: 15 * 60 * 1000, // 15 minutes
            confidenceThreshold: 70
        };
    }

    /**
     * Initialize the intelligent content dropdowns
     */
    async initialize() {
        if (this.isInitialized) {
            return;
        }

        try {
            // Get dropdown manager instance
            this.dropdownManager = window.getDropdownManager ? window.getDropdownManager() : null;
            
            if (!this.dropdownManager) {
                console.warn('DropdownManager not available, using fallback initialization');
                await this.initializeFallback();
                return;
            }

            // Set up mutation observer to detect title and description fields
            this.setupFieldDetection();
            
            this.isInitialized = true;
            console.log('Intelligent Content Dropdowns initialized successfully');
            
        } catch (error) {
            console.error('Failed to initialize Intelligent Content Dropdowns:', error);
        }
    }

    /**
     * Set up field detection for title and description fields
     */
    setupFieldDetection() {
        // Monitor for title fields
        this.monitorTitleFields();
        
        // Monitor for description fields
        this.monitorDescriptionFields();
        
        // Set up mutation observer for dynamic content
        const observer = new MutationObserver((mutations) => {
            let shouldRecheck = false;
            
            mutations.forEach((mutation) => {
                if (mutation.type === 'childList' && mutation.addedNodes.length > 0) {
                    mutation.addedNodes.forEach((node) => {
                        if (node.nodeType === Node.ELEMENT_NODE) {
                            const hasFormElements = node.querySelector('input, textarea') || 
                                                  node.matches('input, textarea');
                            if (hasFormElements) {
                                shouldRecheck = true;
                            }
                        }
                    });
                }
            });

            if (shouldRecheck) {
                setTimeout(() => {
                    this.monitorTitleFields();
                    this.monitorDescriptionFields();
                }, 500);
            }
        });

        observer.observe(document.body, {
            childList: true,
            subtree: true
        });
    }

    /**
     * Monitor for title fields and inject dropdowns
     */
    monitorTitleFields() {
        const titleSelectors = [
            'input[name*="name"]',
            'input[name*="title"]',
            'input[id*="name"]',
            'input[id*="title"]',
            'input[placeholder*="name"]',
            'input[placeholder*="title"]',
            'input[placeholder*="product name"]',
            '[data-testid*="product-name"]',
            '[data-testid*="product-title"]'
        ];

        const titleField = this.findFormField(titleSelectors);
        if (titleField && !this.titleDropdown) {
            this.createTitleDropdown(titleField);
        }
    }

    /**
     * Monitor for description fields and inject dropdowns
     */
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
            'div[contenteditable="true"][data-placeholder*="description"]'
        ];

        const descriptionField = this.findFormField(descriptionSelectors);
        if (descriptionField && !this.descriptionDropdown) {
            this.createDescriptionDropdown(descriptionField);
        }
    }

    /**
     * Find form field using selectors
     */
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

    /**
     * Check if element is visible
     */
    isElementVisible(element) {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        
        return rect.width > 0 && 
               rect.height > 0 && 
               style.display !== 'none' && 
               style.visibility !== 'hidden' && 
               style.opacity !== '0';
    }

    /**
     * Create title dropdown with data-driven approach
     */
    createTitleDropdown(titleField) {
        const field = {
            element: titleField,
            type: 'title',
            context: {
                placeholder: titleField.placeholder || '',
                currentValue: titleField.value || '',
                label: 'Optimized Title Suggestions'
            },
            confidence: 90
        };

        if (this.dropdownManager && window.AIRecommendationDropdown) {
            this.titleDropdown = this.dropdownManager.createDropdown(field, {
                maxSuggestions: this.config.maxSuggestions,
                showConfidence: true,
                showReasoning: true,
                categorized: false
            });

            // Set up title-specific event handling
            this.setupTitleDropdownEvents(this.titleDropdown, titleField);
            
            console.log('Intelligent title dropdown created');
        } else {
            // Fallback to basic dropdown
            this.createBasicTitleDropdown(titleField);
        }
    }

    /**
     * Create description dropdown with data-driven approach
     */
    createDescriptionDropdown(descriptionField) {
        const field = {
            element: descriptionField,
            type: 'description',
            context: {
                placeholder: descriptionField.placeholder || '',
                currentValue: descriptionField.value || '',
                label: 'Optimized Description Suggestions'
            },
            confidence: 90
        };

        if (this.dropdownManager && window.AIRecommendationDropdown) {
            this.descriptionDropdown = this.dropdownManager.createDropdown(field, {
                maxSuggestions: this.config.maxSuggestions,
                showConfidence: true,
                showReasoning: true,
                categorized: false
            });

            // Set up description-specific event handling
            this.setupDescriptionDropdownEvents(this.descriptionDropdown, descriptionField);
            
            console.log('Intelligent description dropdown created');
        } else {
            // Fallback to basic dropdown
            this.createBasicDescriptionDropdown(descriptionField);
        }
    }

    /**
     * Set up title dropdown event handling
     */
    setupTitleDropdownEvents(dropdown, titleField) {
        // Listen for field focus to trigger suggestion loading
        titleField.addEventListener('focus', () => {
            this.loadTitleSuggestions(dropdown);
        });

        // Listen for field input changes to refresh suggestions
        let inputTimeout;
        titleField.addEventListener('input', () => {
            clearTimeout(inputTimeout);
            inputTimeout = setTimeout(() => {
                this.refreshTitleSuggestions(dropdown);
            }, 1000); // Debounce input changes
        });

        // Listen for suggestion selection events
        document.addEventListener('ai-suggestion-selected', (event) => {
            if (event.detail.field === dropdown.field) {
                this.applyTitleSuggestion(titleField, event.detail.suggestion);
            }
        });
    }

    /**
     * Set up description dropdown event handling
     */
    setupDescriptionDropdownEvents(dropdown, descriptionField) {
        // Listen for field focus to trigger suggestion loading
        descriptionField.addEventListener('focus', () => {
            this.loadDescriptionSuggestions(dropdown);
        });

        // Listen for field input changes to refresh suggestions
        let inputTimeout;
        descriptionField.addEventListener('input', () => {
            clearTimeout(inputTimeout);
            inputTimeout = setTimeout(() => {
                this.refreshDescriptionSuggestions(dropdown);
            }, 1500); // Longer debounce for descriptions
        });

        // Listen for suggestion selection events
        document.addEventListener('ai-suggestion-selected', (event) => {
            if (event.detail.field === dropdown.field) {
                this.applyDescriptionSuggestion(descriptionField, event.detail.suggestion);
            }
        });
    }

    /**
     * Load title suggestions with data-driven approach
     */
    async loadTitleSuggestions(dropdown) {
        try {
            // Show loading state
            if (this.dropdownManager) {
                this.dropdownManager.showDropdownLoading(dropdown.id);
            }

            // Get current product data
            const productData = await this.getCurrentProductData();
            
            // Step 1: Query scraped competitor titles from Firebase
            const competitorTitles = await this.queryCompetitorTitles(productData);
            
            let suggestions = [];
            let source = 'competitor_data';
            
            // Step 2: Check if we have sufficient competitor data
            if (competitorTitles && competitorTitles.length >= this.config.minCompetitorData) {
                console.log(`Found ${competitorTitles.length} competitor titles, analyzing patterns`);
                
                // Generate suggestions from competitor data
                suggestions = this.generateTitleSuggestionsFromCompetitorData(
                    competitorTitles, 
                    productData
                );
            }
            
            // Step 3: If insufficient data, fallback to AI generation
            if (suggestions.length < 2) {
                console.log('Insufficient competitor data, using AI fallback for titles');
                const aiSuggestions = await this.generateAITitleSuggestions(productData);
                
                if (aiSuggestions && aiSuggestions.length > 0) {
                    suggestions = aiSuggestions;
                    source = 'ai_generated';
                    
                    // Step 4: Store AI results back to Firebase
                    await this.storeAIGeneratedContent('title', aiSuggestions, productData);
                }
            }
            
            // Display suggestions
            if (suggestions.length > 0) {
                // Add source information to suggestions
                suggestions.forEach(suggestion => {
                    suggestion.source = source;
                    suggestion.reasoning = suggestion.reasoning || 
                        (source === 'competitor_data' ? 'Based on competitor analysis' : 'AI generated');
                });
                
                if (this.dropdownManager) {
                    this.dropdownManager.showDropdown(dropdown.id, suggestions);
                }
            } else {
                // Show no suggestions message
                if (this.dropdownManager) {
                    this.dropdownManager.showDropdown(dropdown.id, [{
                        id: 'no-suggestions',
                        text: 'No suggestions available',
                        confidence: 0,
                        reasoning: 'Unable to generate suggestions with current data'
                    }]);
                }
            }
            
        } catch (error) {
            console.error('Failed to load title suggestions:', error);
            
            // Show error state
            if (this.dropdownManager) {
                this.dropdownManager.showDropdown(dropdown.id, [{
                    id: 'error',
                    text: 'Error loading suggestions',
                    confidence: 0,
                    reasoning: 'Please try again later'
                }]);
            }
        } finally {
            // Hide loading state
            if (this.dropdownManager) {
                this.dropdownManager.hideDropdownLoading(dropdown.id);
            }
        }
    }

    /**
     * Load description suggestions with data-driven approach
     */
    async loadDescriptionSuggestions(dropdown) {
        try {
            // Show loading state
            if (this.dropdownManager) {
                this.dropdownManager.showDropdownLoading(dropdown.id);
            }

            // Get current product data
            const productData = await this.getCurrentProductData();
            
            // Step 1: Query scraped competitor descriptions from Firebase
            const competitorDescriptions = await this.queryCompetitorDescriptions(productData);
            
            let suggestions = [];
            let source = 'competitor_data';
            
            // Step 2: Check if we have sufficient competitor data
            if (competitorDescriptions && competitorDescriptions.length >= this.config.minCompetitorData) {
                console.log(`Found ${competitorDescriptions.length} competitor descriptions, analyzing patterns`);
                
                // Generate suggestions from competitor data
                suggestions = this.generateDescriptionSuggestionsFromCompetitorData(
                    competitorDescriptions, 
                    productData
                );
            }
            
            // Step 3: If insufficient data, fallback to AI generation
            if (suggestions.length < 2) {
                console.log('Insufficient competitor data, using AI fallback for descriptions');
                const aiSuggestions = await this.generateAIDescriptionSuggestions(productData);
                
                if (aiSuggestions && aiSuggestions.length > 0) {
                    suggestions = aiSuggestions;
                    source = 'ai_generated';
                    
                    // Step 4: Store AI results back to Firebase
                    await this.storeAIGeneratedContent('description', aiSuggestions, productData);
                }
            }
            
            // Display suggestions
            if (suggestions.length > 0) {
                // Add source information to suggestions
                suggestions.forEach(suggestion => {
                    suggestion.source = source;
                    suggestion.reasoning = suggestion.reasoning || 
                        (source === 'competitor_data' ? 'Based on competitor analysis' : 'AI generated');
                });
                
                if (this.dropdownManager) {
                    this.dropdownManager.showDropdown(dropdown.id, suggestions);
                }
            } else {
                // Show no suggestions message
                if (this.dropdownManager) {
                    this.dropdownManager.showDropdown(dropdown.id, [{
                        id: 'no-suggestions',
                        text: 'No suggestions available',
                        confidence: 0,
                        reasoning: 'Unable to generate suggestions with current data'
                    }]);
                }
            }
            
        } catch (error) {
            console.error('Failed to load description suggestions:', error);
            
            // Show error state
            if (this.dropdownManager) {
                this.dropdownManager.showDropdown(dropdown.id, [{
                    id: 'error',
                    text: 'Error loading suggestions',
                    confidence: 0,
                    reasoning: 'Please try again later'
                }]);
            }
        } finally {
            // Hide loading state
            if (this.dropdownManager) {
                this.dropdownManager.hideDropdownLoading(dropdown.id);
            }
        }
    }

    /**
     * Query competitor titles from Firebase database
     */
    async queryCompetitorTitles(productData) {
        const cacheKey = `competitor_titles_${productData.category}_${productData.region}`;
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) {
            return cached;
        }

        try {
            // Query scraped data via background script
            const response = await this.sendMessage({
                type: 'QUERY_SCRAPED_DATA',
                data: {
                    type: 'competitor_titles',
                    category: productData.category,
                    region: productData.region,
                    limit: 50
                }
            });

            if (response && response.success && response.data) {
                const titles = this.extractTitlesFromScrapedData(response.data);
                
                // Cache for future use
                this.setCache(cacheKey, titles);
                
                return titles;
            }
            
            return [];
            
        } catch (error) {
            console.error('Failed to query competitor titles:', error);
            return [];
        }
    }

    /**
     * Query competitor descriptions from Firebase database
     */
    async queryCompetitorDescriptions(productData) {
        const cacheKey = `competitor_descriptions_${productData.category}_${productData.region}`;
        
        // Check cache first
        const cached = this.getFromCache(cacheKey);
        if (cached) {
            return cached;
        }

        try {
            // Query scraped data via background script
            const response = await this.sendMessage({
                type: 'QUERY_SCRAPED_DATA',
                data: {
                    type: 'competitor_descriptions',
                    category: productData.category,
                    region: productData.region,
                    limit: 30
                }
            });

            if (response && response.success && response.data) {
                const descriptions = this.extractDescriptionsFromScrapedData(response.data);
                
                // Cache for future use
                this.setCache(cacheKey, descriptions);
                
                return descriptions;
            }
            
            return [];
            
        } catch (error) {
            console.error('Failed to query competitor descriptions:', error);
            return [];
        }
    }

    /**
     * Extract titles from scraped data
     */
    extractTitlesFromScrapedData(scrapedData) {
        const titles = [];
        
        if (Array.isArray(scrapedData)) {
            scrapedData.forEach(item => {
                if (item.data && Array.isArray(item.data.products)) {
                    item.data.products.forEach(product => {
                        if (product.title || product.name) {
                            titles.push({
                                title: product.title || product.name,
                                rating: product.verifiedRating || 0,
                                reviewCount: product.reviewCount || 0,
                                category: product.category,
                                brand: product.brand,
                                price: product.discountedPrice || product.originalPrice
                            });
                        }
                    });
                }
            });
        }
        
        // Filter and sort by quality
        return titles
            .filter(t => t.title && t.title.length > 10)
            .filter(t => t.rating >= 3.5 && t.reviewCount >= 5)
            .sort((a, b) => {
                const scoreA = a.rating * Math.log(a.reviewCount + 1);
                const scoreB = b.rating * Math.log(b.reviewCount + 1);
                return scoreB - scoreA;
            })
            .slice(0, 20);
    }

    /**
     * Extract descriptions from scraped data
     */
    extractDescriptionsFromScrapedData(scrapedData) {
        const descriptions = [];
        
        if (Array.isArray(scrapedData)) {
            scrapedData.forEach(item => {
                if (item.data && Array.isArray(item.data.products)) {
                    item.data.products.forEach(product => {
                        if (product.description) {
                            descriptions.push({
                                description: product.description,
                                title: product.title || product.name,
                                rating: product.verifiedRating || 0,
                                reviewCount: product.reviewCount || 0,
                                category: product.category,
                                features: product.keyFeatures || [],
                                specifications: product.specifications || {}
                            });
                        }
                    });
                }
            });
        }
        
        // Filter and sort by quality
        return descriptions
            .filter(d => d.description && d.description.length > 50)
            .filter(d => d.rating >= 3.5 && d.reviewCount >= 5)
            .sort((a, b) => {
                const scoreA = a.rating * Math.log(a.reviewCount + 1);
                const scoreB = b.rating * Math.log(b.reviewCount + 1);
                return scoreB - scoreA;
            })
            .slice(0, 15);
    }

    /**
     * Generate title suggestions from competitor data
     */
    generateTitleSuggestionsFromCompetitorData(competitorTitles, productData) {
        const suggestions = [];
        
        try {
            // Analyze competitor title patterns
            const patterns = this.analyzeTitlePatterns(competitorTitles);
            
            // Generate suggestions based on patterns
            const userProductName = productData.userProduct.name || 'Product';
            
            // Suggestion 1: Brand + Model + Top Keywords
            if (patterns.topKeywords.length > 0) {
                const brand = this.extractBrand(userProductName);
                const model = this.extractModel(userProductName);
                const keywords = patterns.topKeywords.slice(0, 2).join(' ');
                
                let optimizedTitle = '';
                if (brand) optimizedTitle += brand + ' ';
                if (model) optimizedTitle += model + ' ';
                optimizedTitle += keywords;
                
                if (optimizedTitle.trim().length > 10) {
                    suggestions.push({
                        id: 'competitor-pattern-1',
                        text: optimizedTitle.trim(),
                        confidence: 85,
                        reasoning: `Based on top-performing competitor titles using keywords: ${patterns.topKeywords.slice(0, 2).join(', ')}`
                    });
                }
            }
            
            // Suggestion 2: Most successful title format
            if (patterns.successfulFormat && patterns.successfulFormat.example) {
                const adaptedTitle = this.adaptTitleFormat(
                    patterns.successfulFormat.example,
                    userProductName,
                    patterns.topKeywords
                );
                
                if (adaptedTitle && adaptedTitle !== userProductName) {
                    suggestions.push({
                        id: 'competitor-format-1',
                        text: adaptedTitle,
                        confidence: 80,
                        reasoning: `Adapted from successful competitor format with ${patterns.successfulFormat.count} high-rated products`
                    });
                }
            }
            
            // Suggestion 3: Feature-focused title
            if (patterns.commonFeatures.length > 0) {
                const features = patterns.commonFeatures.slice(0, 2).join(' ');
                const featureTitle = `${userProductName} - ${features}`;
                
                suggestions.push({
                    id: 'competitor-features-1',
                    text: featureTitle,
                    confidence: 75,
                    reasoning: `Highlighting features commonly mentioned in successful competitor titles: ${patterns.commonFeatures.slice(0, 2).join(', ')}`
                });
            }
            
        } catch (error) {
            console.error('Error generating title suggestions from competitor data:', error);
        }
        
        return suggestions.slice(0, this.config.maxSuggestions);
    }

    /**
     * Generate description suggestions from competitor data
     */
    generateDescriptionSuggestionsFromCompetitorData(competitorDescriptions, productData) {
        const suggestions = [];
        
        try {
            // Analyze competitor description patterns
            const patterns = this.analyzeDescriptionPatterns(competitorDescriptions);
            
            const userProductName = productData.userProduct.name || 'Product';
            
            // Suggestion 1: Feature-focused description
            if (patterns.commonFeatures.length > 0) {
                const featureDesc = this.generateFeatureDescription(
                    userProductName,
                    patterns.commonFeatures,
                    patterns.averageLength
                );
                
                suggestions.push({
                    id: 'competitor-features-desc',
                    text: featureDesc,
                    confidence: 85,
                    reasoning: `Based on features commonly highlighted in ${competitorDescriptions.length} competitor descriptions`
                });
            }
            
            // Suggestion 2: Benefit-focused description
            if (patterns.commonBenefits.length > 0) {
                const benefitDesc = this.generateBenefitDescription(
                    userProductName,
                    patterns.commonBenefits,
                    patterns.averageLength
                );
                
                suggestions.push({
                    id: 'competitor-benefits-desc',
                    text: benefitDesc,
                    confidence: 80,
                    reasoning: `Emphasizing benefits found in top-rated competitor products`
                });
            }
            
            // Suggestion 3: Structured description based on successful patterns
            if (patterns.successfulStructure) {
                const structuredDesc = this.generateStructuredDescription(
                    userProductName,
                    patterns.successfulStructure,
                    patterns
                );
                
                suggestions.push({
                    id: 'competitor-structure-desc',
                    text: structuredDesc,
                    confidence: 75,
                    reasoning: `Following structure patterns from high-performing competitor descriptions`
                });
            }
            
        } catch (error) {
            console.error('Error generating description suggestions from competitor data:', error);
        }
        
        return suggestions.slice(0, this.config.maxSuggestions);
    }

    /**
     * Generate AI title suggestions as fallback
     */
    async generateAITitleSuggestions(productData) {
        try {
            const response = await this.sendMessage({
                type: 'AI_CONTENT_GENERATION',
                action: 'optimize-title',
                data: {
                    userProduct: productData.userProduct,
                    category: productData.category,
                    region: productData.region,
                    currentTitle: productData.currentTitle
                }
            });

            if (response && response.success && response.data) {
                const aiResult = response.data;
                
                // Convert AI response to suggestions format
                const suggestions = [];
                
                if (aiResult.optimizedTitle) {
                    suggestions.push({
                        id: 'ai-optimized-title',
                        text: aiResult.optimizedTitle,
                        confidence: aiResult.confidence || 70,
                        reasoning: 'AI-generated optimized title'
                    });
                }
                
                // Add variations if available
                if (aiResult.keywordImprovements && aiResult.keywordImprovements.length > 0) {
                    aiResult.keywordImprovements.slice(0, 2).forEach((improvement, index) => {
                        suggestions.push({
                            id: `ai-keyword-${index}`,
                            text: improvement,
                            confidence: (aiResult.confidence || 70) - 5,
                            reasoning: 'AI-generated keyword-optimized variation'
                        });
                    });
                }
                
                return suggestions;
            }
            
            return [];
            
        } catch (error) {
            console.error('Failed to generate AI title suggestions:', error);
            return [];
        }
    }

    /**
     * Generate AI description suggestions as fallback
     */
    async generateAIDescriptionSuggestions(productData) {
        try {
            const response = await this.sendMessage({
                type: 'AI_CONTENT_GENERATION',
                action: 'generate-description',
                data: {
                    userProduct: productData.userProduct,
                    category: productData.category,
                    region: productData.region,
                    currentDescription: productData.currentDescription,
                    includeFeatures: true,
                    includeSpecifications: true
                }
            });

            if (response && response.success && response.data) {
                const aiResult = response.data;
                
                // Convert AI response to suggestions format
                const suggestions = [];
                
                if (aiResult.optimizedDescription) {
                    suggestions.push({
                        id: 'ai-optimized-description',
                        text: aiResult.optimizedDescription,
                        confidence: aiResult.confidence || 70,
                        reasoning: 'AI-generated optimized description'
                    });
                }
                
                // Add feature-focused variation
                if (aiResult.keyFeatures && aiResult.keyFeatures.length > 0) {
                    const featureDesc = this.createFeatureBasedDescription(
                        productData.userProduct.name,
                        aiResult.keyFeatures
                    );
                    
                    suggestions.push({
                        id: 'ai-feature-description',
                        text: featureDesc,
                        confidence: (aiResult.confidence || 70) - 5,
                        reasoning: 'AI-generated feature-focused description'
                    });
                }
                
                return suggestions;
            }
            
            return [];
            
        } catch (error) {
            console.error('Failed to generate AI description suggestions:', error);
            return [];
        }
    }

    /**
     * Store AI-generated content back to Firebase
     */
    async storeAIGeneratedContent(contentType, suggestions, productData) {
        try {
            // Only store high-confidence suggestions
            const highConfidenceSuggestions = suggestions.filter(s => s.confidence >= this.config.confidenceThreshold);
            
            if (highConfidenceSuggestions.length === 0) {
                return;
            }

            await this.sendMessage({
                type: 'STORE_AI_CONTENT',
                data: {
                    contentType,
                    suggestions: highConfidenceSuggestions,
                    productData: {
                        category: productData.category,
                        region: productData.region,
                        productName: productData.userProduct.name
                    },
                    timestamp: Date.now()
                }
            });
            
            console.log(`Stored ${highConfidenceSuggestions.length} AI-generated ${contentType} suggestions to Firebase`);
            
        } catch (error) {
            console.error(`Failed to store AI-generated ${contentType} content:`, error);
        }
    }

    /**
     * Refresh title suggestions
     */
    async refreshTitleSuggestions(dropdown) {
        // Clear cache for this product
        const productData = await this.getCurrentProductData();
        const cacheKey = `competitor_titles_${productData.category}_${productData.region}`;
        this.cache.delete(cacheKey);
        
        // Reload suggestions
        await this.loadTitleSuggestions(dropdown);
    }

    /**
     * Refresh description suggestions
     */
    async refreshDescriptionSuggestions(dropdown) {
        // Clear cache for this product
        const productData = await this.getCurrentProductData();
        const cacheKey = `competitor_descriptions_${productData.category}_${productData.region}`;
        this.cache.delete(cacheKey);
        
        // Reload suggestions
        await this.loadDescriptionSuggestions(dropdown);
    }

    /**
     * Apply title suggestion to field
     */
    async applyTitleSuggestion(titleField, suggestion) {
        if (suggestion.id === 'no-suggestions' || suggestion.id === 'error') {
            return;
        }
        
        const originalValue = titleField.value;
        titleField.value = suggestion.text;
        titleField.dispatchEvent(new Event('input', { bubbles: true }));
        titleField.dispatchEvent(new Event('change', { bubbles: true }));
        
        // Enhanced feedback tracking
        try {
            const productData = await this.getCurrentProductData();
            
            // Record application feedback
            await this.recordContentFeedback(suggestion.contentId || suggestion.id, 'applied', {
                productName: productData.userProduct?.name || 'Unknown',
                category: productData.category || 'Unknown',
                region: productData.region || 'nigeria'
            });
            
            // Store successful pattern for learning
            await this.storeSuccessfulPattern('title', {
                originalValue,
                appliedValue: suggestion.text,
                source: suggestion.source,
                confidence: suggestion.confidence,
                productData
            });
            
        } catch (error) {
            console.warn('Failed to record enhanced feedback:', error);
        }
        
        // Log analytics
        this.logAnalytics('title_suggestion_applied', {
            suggestionId: suggestion.id,
            source: suggestion.source,
            confidence: suggestion.confidence,
            originalLength: originalValue.length,
            newLength: suggestion.text.length
        });
    }

    /**
     * Apply description suggestion to field
     */
    async applyDescriptionSuggestion(descriptionField, suggestion) {
        if (suggestion.id === 'no-suggestions' || suggestion.id === 'error') {
            return;
        }
        
        const originalValue = descriptionField.value;
        descriptionField.value = suggestion.text;
        descriptionField.dispatchEvent(new Event('input', { bubbles: true }));
        descriptionField.dispatchEvent(new Event('change', { bubbles: true }));
        
        // Enhanced feedback tracking
        try {
            const productData = await this.getCurrentProductData();
            
            // Record application feedback
            await this.recordContentFeedback(suggestion.contentId || suggestion.id, 'applied', {
                productName: productData.userProduct?.name || 'Unknown',
                category: productData.category || 'Unknown',
                region: productData.region || 'nigeria'
            });
            
            // Store successful pattern for learning
            await this.storeSuccessfulPattern('description', {
                originalValue,
                appliedValue: suggestion.text,
                source: suggestion.source,
                confidence: suggestion.confidence,
                productData
            });
            
        } catch (error) {
            console.warn('Failed to record enhanced feedback:', error);
        }
        
        // Log analytics
        this.logAnalytics('description_suggestion_applied', {
            suggestionId: suggestion.id,
            source: suggestion.source,
            confidence: suggestion.confidence,
            originalLength: originalValue.length,
            newLength: suggestion.text.length
        });
    }

    // Utility methods for analysis and generation
    
    /**
     * Analyze title patterns from competitor data
     */
    analyzeTitlePatterns(competitorTitles) {
        const allTitles = competitorTitles.map(t => t.title);
        
        return {
            topKeywords: this.extractTopKeywords(allTitles),
            averageLength: this.calculateAverageLength(allTitles),
            commonFeatures: this.extractCommonFeatures(allTitles),
            successfulFormat: this.identifySuccessfulFormat(competitorTitles)
        };
    }

    /**
     * Analyze description patterns from competitor data
     */
    analyzeDescriptionPatterns(competitorDescriptions) {
        const allDescriptions = competitorDescriptions.map(d => d.description);
        
        return {
            averageLength: this.calculateAverageLength(allDescriptions),
            commonFeatures: this.extractCommonFeatures(allDescriptions),
            commonBenefits: this.extractCommonBenefits(allDescriptions),
            successfulStructure: this.identifySuccessfulStructure(allDescriptions)
        };
    }

    /**
     * Extract top keywords from text array
     */
    extractTopKeywords(texts) {
        const wordCount = new Map();
        const stopWords = new Set(['the', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by', 'a', 'an']);

        texts.forEach(text => {
            const words = text.toLowerCase().match(/\b\w+\b/g) || [];
            words.forEach(word => {
                if (word.length > 2 && !stopWords.has(word)) {
                    wordCount.set(word, (wordCount.get(word) || 0) + 1);
                }
            });
        });

        return Array.from(wordCount.entries())
            .sort((a, b) => b[1] - a[1])
            .slice(0, 10)
            .map(([word]) => word);
    }

    /**
     * Calculate average length of texts
     */
    calculateAverageLength(texts) {
        if (texts.length === 0) return 0;
        return texts.reduce((sum, text) => sum + text.length, 0) / texts.length;
    }

    /**
     * Extract common features from texts
     */
    extractCommonFeatures(texts) {
        const features = new Set();
        const featureKeywords = ['wireless', 'bluetooth', 'hd', '4k', 'smart', 'premium', 'pro', 'plus', 'max', 'ultra'];
        
        texts.forEach(text => {
            const lowerText = text.toLowerCase();
            featureKeywords.forEach(feature => {
                if (lowerText.includes(feature)) {
                    features.add(feature);
                }
            });
        });
        
        return Array.from(features);
    }

    /**
     * Extract common benefits from descriptions
     */
    extractCommonBenefits(descriptions) {
        const benefits = new Set();
        const benefitPatterns = [
            /perfect for \w+/gi,
            /ideal for \w+/gi,
            /great for \w+/gi,
            /excellent \w+/gi,
            /high quality/gi,
            /durable/gi,
            /reliable/gi,
            /efficient/gi
        ];
        
        descriptions.forEach(desc => {
            benefitPatterns.forEach(pattern => {
                const matches = desc.match(pattern);
                if (matches) {
                    matches.forEach(match => benefits.add(match.toLowerCase()));
                }
            });
        });
        
        return Array.from(benefits).slice(0, 5);
    }

    /**
     * Identify successful title format
     */
    identifySuccessfulFormat(competitorTitles) {
        // Group titles by format patterns
        const formats = new Map();
        
        competitorTitles.forEach(titleData => {
            const title = titleData.title;
            let format = 'simple';
            
            if (title.includes(' - ')) format = 'brand-dash-feature';
            else if (title.match(/\d+/)) format = 'includes-numbers';
            else if (title.split(' ').length > 5) format = 'descriptive-long';
            
            if (!formats.has(format)) {
                formats.set(format, { count: 0, examples: [], avgRating: 0 });
            }
            
            const formatData = formats.get(format);
            formatData.count++;
            formatData.examples.push(title);
            formatData.avgRating = (formatData.avgRating * (formatData.count - 1) + titleData.rating) / formatData.count;
        });
        
        // Find most successful format
        let bestFormat = null;
        let bestScore = 0;
        
        formats.forEach((data, format) => {
            const score = data.count * data.avgRating;
            if (score > bestScore) {
                bestScore = score;
                bestFormat = { format, ...data, example: data.examples[0] };
            }
        });
        
        return bestFormat;
    }

    /**
     * Identify successful description structure
     */
    identifySuccessfulStructure(descriptions) {
        // Analyze common structure patterns
        const structures = {
            bulletPoints: 0,
            paragraphs: 0,
            features: 0,
            benefits: 0
        };
        
        descriptions.forEach(desc => {
            if (desc.includes('•') || desc.includes('-')) structures.bulletPoints++;
            if (desc.split('\n').length > 2) structures.paragraphs++;
            if (desc.toLowerCase().includes('feature')) structures.features++;
            if (desc.toLowerCase().includes('benefit') || desc.toLowerCase().includes('perfect for')) structures.benefits++;
        });
        
        return structures;
    }

    /**
     * Adapt title format to user product
     */
    adaptTitleFormat(exampleTitle, userProductName, topKeywords) {
        try {
            // Extract brand and model from user product
            const brand = this.extractBrand(userProductName);
            const model = this.extractModel(userProductName);
            
            // Adapt the example format
            let adaptedTitle = exampleTitle;
            
            // Replace brand if found
            if (brand) {
                adaptedTitle = adaptedTitle.replace(/^\w+/, brand);
            }
            
            // Add relevant keywords
            if (topKeywords.length > 0) {
                const keyword = topKeywords[0];
                if (!adaptedTitle.toLowerCase().includes(keyword)) {
                    adaptedTitle += ` ${keyword}`;
                }
            }
            
            // Ensure reasonable length
            if (adaptedTitle.length > 80) {
                adaptedTitle = adaptedTitle.substring(0, 77) + '...';
            }
            
            return adaptedTitle;
            
        } catch (error) {
            console.error('Error adapting title format:', error);
            return userProductName;
        }
    }

    /**
     * Generate feature-based description
     */
    generateFeatureDescription(productName, features, targetLength) {
        let description = `${productName} - Premium Quality Product\n\n`;
        
        description += 'Key Features:\n';
        features.slice(0, 5).forEach(feature => {
            description += `• ${feature}\n`;
        });
        
        // Adjust length to match target
        if (description.length < targetLength * 0.8) {
            description += '\nPerfect for daily use and professional applications.';
        }
        
        return description.trim();
    }

    /**
     * Generate benefit-focused description
     */
    generateBenefitDescription(productName, benefits, targetLength) {
        let description = `Experience the benefits of ${productName}:\n\n`;
        
        benefits.slice(0, 4).forEach(benefit => {
            description += `• ${benefit}\n`;
        });
        
        description += '\nUpgrade your experience with this premium product.';
        
        return description.trim();
    }

    /**
     * Generate structured description
     */
    generateStructuredDescription(productName, structure, patterns) {
        let description = `${productName}\n\n`;
        
        if (structure.features > structure.benefits) {
            // Feature-focused structure
            description += 'Features:\n';
            patterns.commonFeatures.slice(0, 3).forEach(feature => {
                description += `• ${feature}\n`;
            });
        } else {
            // Benefit-focused structure
            description += 'Benefits:\n';
            patterns.commonBenefits.slice(0, 3).forEach(benefit => {
                description += `• ${benefit}\n`;
            });
        }
        
        return description.trim();
    }

    /**
     * Create feature-based description from AI features
     */
    createFeatureBasedDescription(productName, features) {
        let description = `${productName} - Key Features:\n\n`;
        
        features.slice(0, 4).forEach(feature => {
            description += `• ${feature}\n`;
        });
        
        return description.trim();
    }

    /**
     * Extract brand from product name
     */
    extractBrand(productName) {
        const commonBrands = ['iPhone', 'Samsung', 'Tecno', 'Infinix', 'Huawei', 'Nokia', 'Sony', 'LG', 'Apple'];
        const lowerName = productName.toLowerCase();
        
        for (const brand of commonBrands) {
            if (lowerName.includes(brand.toLowerCase())) {
                return brand;
            }
        }
        
        // Try first word as brand
        const firstWord = productName.split(' ')[0];
        if (firstWord && firstWord.length > 2) {
            return firstWord;
        }
        
        return null;
    }

    /**
     * Extract model from product name
     */
    extractModel(productName) {
        const words = productName.split(' ');
        
        // Look for model patterns (numbers, alphanumeric)
        for (let i = 1; i < words.length; i++) {
            const word = words[i];
            if (/\d/.test(word) || /^[A-Za-z]+\d+$/.test(word)) {
                return word;
            }
        }
        
        return words.length > 1 ? words[1] : null;
    }

    /**
     * Get current product data from form
     */
    async getCurrentProductData() {
        const productData = {
            name: this.getFieldValue('input[name*="name"], input[name*="title"]'),
            description: this.getFieldValue('textarea[name*="description"]'),
            price: this.getFieldValue('input[name*="price"]'),
            category: this.getFieldValue('select[name*="category"]'),
            brand: this.getFieldValue('input[name*="brand"], select[name*="brand"]')
        };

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
            brand: productData.brand
        };
    }

    /**
     * Get field value by selector
     */
    getFieldValue(selector) {
        const field = document.querySelector(selector);
        if (!field) return null;
        
        if (field.tagName === 'SELECT') {
            return field.options[field.selectedIndex]?.text || field.value;
        }
        
        return field.value || null;
    }

    /**
     * Detect region from URL
     */
    detectRegion() {
        const hostname = window.location.hostname.toLowerCase();
        const regionMap = {
            'jumia.com.ng': 'nigeria',
            'jumia.co.ke': 'kenya',
            'jumia.ug': 'uganda',
            'jumia.ci': 'ivory-coast',
            'jumia.com.eg': 'egypt',
            'jumia.com.gh': 'ghana'
        };

        for (const [domain, region] of Object.entries(regionMap)) {
            if (hostname.includes(domain)) {
                return region;
            }
        }

        return 'nigeria'; // Default
    }

    /**
     * Detect currency from region
     */
    detectCurrency(region) {
        const currencyMap = {
            'nigeria': 'NGN',
            'kenya': 'KES',
            'uganda': 'UGX',
            'ivory-coast': 'XOF',
            'egypt': 'EGP',
            'ghana': 'GHS'
        };

        return currencyMap[region] || 'NGN';
    }

    /**
     * Record content feedback for learning and improvement
     */
    async recordContentFeedback(contentId, action, contextData) {
        try {
            const response = await this.sendMessage({
                type: 'RECORD_CONTENT_FEEDBACK',
                data: {
                    contentId,
                    action,
                    contextData: {
                        ...contextData,
                        timestamp: new Date().toISOString()
                    }
                }
            });

            if (response && response.success) {
                console.log(`Content feedback recorded: ${action} for ${contentId}`);
            } else {
                console.warn('Failed to record content feedback:', response?.error);
            }

        } catch (error) {
            console.error('Error recording content feedback:', error);
        }
    }

    /**
     * Store successful pattern for future learning
     */
    async storeSuccessfulPattern(contentType, patternData) {
        try {
            const response = await this.sendMessage({
                type: 'STORE_SUCCESSFUL_PATTERN',
                data: {
                    contentType,
                    pattern: {
                        originalValue: patternData.originalValue,
                        appliedValue: patternData.appliedValue,
                        source: patternData.source,
                        confidence: patternData.confidence,
                        timestamp: new Date().toISOString(),
                        productContext: {
                            category: patternData.productData?.category,
                            region: patternData.productData?.region,
                            productName: patternData.productData?.userProduct?.name
                        }
                    }
                }
            });

            if (response && response.success) {
                console.log(`Successful pattern stored for ${contentType}`);
            }

        } catch (error) {
            console.error('Error storing successful pattern:', error);
        }
    }

    /**
     * Send message to background script
     */
    async sendMessage(message) {
        return new Promise((resolve, reject) => {
            if (typeof chrome !== 'undefined' && chrome.runtime) {
                chrome.runtime.sendMessage(message, (response) => {
                    if (chrome.runtime.lastError) {
                        reject(new Error(chrome.runtime.lastError.message));
                    } else {
                        resolve(response);
                    }
                });
            } else {
                reject(new Error('Chrome runtime not available'));
            }
        });
    }

    /**
     * Cache management
     */
    getFromCache(key) {
        const cached = this.cache.get(key);
        if (cached && Date.now() - cached.timestamp < this.config.cacheTimeout) {
            return cached.data;
        }
        this.cache.delete(key);
        return null;
    }

    setCache(key, data) {
        this.cache.set(key, {
            data,
            timestamp: Date.now()
        });
    }

    /**
     * Log analytics
     */
    logAnalytics(action, data) {
        console.log('Intelligent Content Dropdowns Analytics:', {
            action,
            ...data,
            timestamp: Date.now()
        });
    }

    /**
     * Fallback initialization for when DropdownManager is not available
     */
    async initializeFallback() {
        console.log('Initializing intelligent content dropdowns with fallback method');
        
        // Create basic dropdowns without DropdownManager
        setTimeout(() => {
            const titleField = this.findFormField([
                'input[name*="name"]', 'input[name*="title"]'
            ]);
            
            const descriptionField = this.findFormField([
                'textarea[name*="description"]'
            ]);
            
            if (titleField) {
                this.createBasicTitleDropdown(titleField);
            }
            
            if (descriptionField) {
                this.createBasicDescriptionDropdown(descriptionField);
            }
        }, 1000);
    }

    /**
     * Create basic title dropdown without DropdownManager
     */
    createBasicTitleDropdown(titleField) {
        // Implementation for basic dropdown would go here
        // This is a simplified version for when the full system isn't available
        console.log('Created basic title dropdown for field:', titleField);
    }

    /**
     * Create basic description dropdown without DropdownManager
     */
    createBasicDescriptionDropdown(descriptionField) {
        // Implementation for basic dropdown would go here
        // This is a simplified version for when the full system isn't available
        console.log('Created basic description dropdown for field:', descriptionField);
    }
}

// Create singleton instance
let intelligentContentDropdownsInstance = null;

/**
 * Get the singleton intelligent content dropdowns instance
 */
function getIntelligentContentDropdowns() {
    if (!intelligentContentDropdownsInstance) {
        intelligentContentDropdownsInstance = new IntelligentContentDropdowns();
    }
    return intelligentContentDropdownsInstance;
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
        const service = getIntelligentContentDropdowns();
        service.initialize();
    });
} else {
    // DOM is already ready
    setTimeout(() => {
        const service = getIntelligentContentDropdowns();
        service.initialize();
    }, 100);
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { IntelligentContentDropdowns, getIntelligentContentDropdowns };
} else if (typeof window !== 'undefined') {
    window.IntelligentContentDropdowns = IntelligentContentDropdowns;
    window.getIntelligentContentDropdowns = getIntelligentContentDropdowns;
}