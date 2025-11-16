/**
 * Test for Pricing Dropdown Display and Application (Task 4.3)
 * Tests the pricing suggestion display and application functionality
 */

const { JSDOM } = require('jsdom');

describe('Pricing Dropdown Display and Application', () => {
  let dom, document, window, PricingDropdown;
  
  beforeEach(() => {
    // Set up DOM environment
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head><title>Test</title></head>
        <body>
          <form>
            <input type="text" id="global_price" name="global_price" placeholder="Enter price" />
            <input type="text" id="product_title" name="title" value="Samsung Galaxy A54" />
            <select id="category" name="category">
              <option value="Electronics">Electronics</option>
            </select>
          </form>
        </body>
      </html>
    `, {
      url: 'https://vendorcenter.jumia.com.ng',
      pretendToBeVisual: true,
      resources: 'usable'
    });
    
    document = dom.window.document;
    window = dom.window;
    
    // Make DOM globals available
    global.document = document;
    global.window = window;
    global.HTMLElement = window.HTMLElement;
    global.Event = window.Event;
    global.CustomEvent = window.CustomEvent;
    global.requestAnimationFrame = (cb) => setTimeout(cb, 0);
    
    // Mock AIRecommendationDropdown base class
    global.AIRecommendationDropdown = class {
      constructor(field, options) {
        this.field = field;
        this.options = options;
        this.id = `dropdown-${Date.now()}`;
        this.element = null;
        this.isVisible = false;
        this.suggestions = [];
        this.selectedIndex = -1;
      }
      
      show(suggestions) {
        this.suggestions = suggestions;
        this.isVisible = true;
      }
      
      hide() {
        this.isVisible = false;
      }
      
      updateSelection() {
        // Mock implementation
      }
      
      escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
      }
      
      getConfidenceClass(confidence) {
        if (confidence >= 80) return 'high';
        if (confidence >= 60) return 'medium';
        return 'low';
      }
    };
    
    // Load the PricingDropdown class
    delete require.cache[require.resolve('../src/extension/services/pricingDropdown.js')];
    PricingDropdown = require('../src/extension/services/pricingDropdown.js');
  });
  
  afterEach(() => {
    dom.window.close();
    delete global.document;
    delete global.window;
    delete global.HTMLElement;
    delete global.Event;
    delete global.CustomEvent;
    delete global.requestAnimationFrame;
    delete global.AIRecommendationDropdown;
  });
  
  describe('Pricing Dropdown Creation', () => {
    test('should create pricing dropdown with correct structure', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj, {
        currencySymbol: '₦'
      });
      
      expect(dropdown).toBeDefined();
      expect(dropdown.fieldType).toBe('pricing');
      expect(dropdown.options.currencySymbol).toBe('₦');
      expect(dropdown.options.maxSuggestions).toBe(4);
      expect(dropdown.options.showConfidence).toBe(true);
      expect(dropdown.options.showReasoning).toBe(true);
      expect(dropdown.options.showImpactMetrics).toBe(true);
    });
    
    test('should create dropdown element with pricing-specific structure', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj);
      
      expect(dropdown.element).toBeDefined();
      expect(dropdown.element.classList.contains('pricing-dropdown')).toBe(true);
      
      // Check for pricing-specific elements
      const header = dropdown.element.querySelector('.pricing-header');
      const marketSummary = dropdown.element.querySelector('.pricing-market-summary');
      const dataSourceBadge = dropdown.element.querySelector('.data-source-badge');
      
      expect(header).toBeDefined();
      expect(marketSummary).toBeDefined();
      expect(dataSourceBadge).toBeDefined();
    });
  });
  
  describe('Pricing Recommendations Display', () => {
    test('should display pricing recommendations with formatted prices', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj, {
        currencySymbol: '₦'
      });
      
      const mockAnalysisResult = {
        recommendations: [
          {
            price: 250000,
            priceType: 'recommended',
            reasoning: 'Based on market analysis of similar products',
            confidence: 85,
            expectedImpact: {
              visibility: 75,
              conversion: 70,
              profit: 60
            },
            dataSource: 'database',
            competitorCount: 15,
            marketPosition: 'competitive'
          },
          {
            price: 230000,
            priceType: 'competitive',
            reasoning: 'Priced 8% below market average for better competitiveness',
            confidence: 80,
            expectedImpact: {
              visibility: 80,
              conversion: 75,
              profit: 55
            },
            dataSource: 'database',
            competitorCount: 15,
            marketPosition: 'competitive'
          }
        ],
        marketAnalysis: {
          averagePrice: 270000,
          medianPrice: 260000,
          priceRange: { min: 200000, max: 350000 },
          competitorCount: 15,
          marketPosition: 'competitive',
          priceDistribution: {
            budget: 30,
            midRange: 50,
            premium: 20
          }
        },
        dataQuality: {
          source: 'database',
          freshness: 1,
          confidence: 85,
          sampleSize: 15
        },
        generatedAt: Date.now()
      };
      
      dropdown.showPricingRecommendations(mockAnalysisResult);
      
      expect(dropdown.suggestions).toHaveLength(2);
      expect(dropdown.suggestions[0].text).toBe('₦250,000');
      expect(dropdown.suggestions[0].metadata.priceType).toBe('recommended');
      expect(dropdown.suggestions[0].metadata.rawPrice).toBe(250000);
      expect(dropdown.selectedIndex).toBe(0); // First suggestion should be selected
    });
    
    test('should update market summary with analysis data', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj, {
        currencySymbol: '₦'
      });
      
      const mockAnalysisResult = {
        recommendations: [],
        marketAnalysis: {
          averagePrice: 270000,
          priceRange: { min: 200000, max: 350000 },
          competitorCount: 15
        },
        dataQuality: {
          source: 'database',
          confidence: 85
        }
      };
      
      dropdown.showPricingRecommendations(mockAnalysisResult);
      
      const marketSummary = dropdown.element.querySelector('.pricing-market-summary');
      expect(marketSummary.style.display).toBe('block');
      
      const statValues = dropdown.element.querySelectorAll('.stat-value');
      expect(statValues[0].textContent).toBe('₦270,000'); // Average price
      expect(statValues[1].textContent).toBe('₦200,000 - ₦350,000'); // Price range
      expect(statValues[2].textContent).toBe('15'); // Competitor count
    });
    
    test('should update data source badge correctly', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj);
      
      const mockAnalysisResult = {
        recommendations: [],
        marketAnalysis: {},
        dataQuality: {
          source: 'hybrid',
          confidence: 75
        }
      };
      
      dropdown.showPricingRecommendations(mockAnalysisResult);
      
      const badge = dropdown.element.querySelector('.data-source-badge');
      const container = dropdown.element.querySelector('.pricing-data-source');
      
      expect(badge.textContent).toBe('HYBRID');
      expect(badge.classList.contains('hybrid')).toBe(true);
      expect(container.style.display).toBe('flex');
    });
  });
  
  describe('Price Application', () => {
    test('should apply price to input field with proper formatting', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj);
      
      const mockSuggestion = {
        id: 'pricing-recommended-123',
        text: '₦250,000',
        reasoning: 'Market-based recommendation',
        confidence: 85,
        metadata: {
          priceType: 'recommended',
          rawPrice: 250000,
          dataSource: 'database'
        }
      };
      
      // Mock the feedback methods to avoid DOM manipulation issues in tests
      dropdown.showApplicationFeedback = jest.fn();
      dropdown.showSuccessMessage = jest.fn();
      dropdown.trackPricingApplication = jest.fn();
      
      dropdown.applySuggestionToField(mockSuggestion);
      
      expect(priceField.value).toBe('250000');
      expect(dropdown.showApplicationFeedback).toHaveBeenCalledWith(priceField, mockSuggestion);
      expect(dropdown.showSuccessMessage).toHaveBeenCalledWith(mockSuggestion);
      expect(dropdown.trackPricingApplication).toHaveBeenCalledWith(mockSuggestion);
    });
    
    test('should dispatch price-updated event with full context', (done) => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj);
      
      const mockSuggestion = {
        text: '₦300,000',
        reasoning: 'Premium pricing strategy',
        confidence: 75,
        metadata: {
          priceType: 'premium',
          rawPrice: 300000,
          dataSource: 'ai'
        }
      };
      
      // Mock feedback methods
      dropdown.showApplicationFeedback = jest.fn();
      dropdown.showSuccessMessage = jest.fn();
      dropdown.trackPricingApplication = jest.fn();
      
      // Listen for the custom event
      priceField.addEventListener('price-updated', (event) => {
        expect(event.detail.price).toBe(300000);
        expect(event.detail.suggestion.priceType).toBe('premium');
        expect(event.detail.confidence).toBe(75);
        expect(event.detail.reasoning).toBe('Premium pricing strategy');
        expect(event.detail.appliedAt).toBeDefined();
        done();
      });
      
      dropdown.applySuggestionToField(mockSuggestion);
    });
  });
  
  describe('Tooltip Generation', () => {
    test('should generate detailed tooltip text with confidence explanation', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj);
      
      const mockSuggestion = {
        confidence: 85,
        reasoning: 'Market analysis'
      };
      
      const mockMetadata = {
        dataSource: 'database',
        competitorCount: 12,
        marketPosition: 'competitive',
        expectedImpact: {
          visibility: 75,
          conversion: 70,
          profit: 60
        }
      };
      
      const tooltipText = dropdown.generateTooltipText(mockSuggestion, mockMetadata);
      
      expect(tooltipText).toContain('High confidence (85%)');
      expect(tooltipText).toContain('Based on real competitor data from 12 similar products');
      expect(tooltipText).toContain('Balanced pricing that competes well with similar products');
      expect(tooltipText).toContain('Expected impact: +75% visibility, +70% conversion, +60% profit margin');
    });
    
    test('should handle different confidence levels appropriately', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj);
      
      // Test medium confidence
      let tooltipText = dropdown.generateTooltipText({ confidence: 65 }, {});
      expect(tooltipText).toContain('Medium confidence (65%)');
      
      // Test low confidence
      tooltipText = dropdown.generateTooltipText({ confidence: 45 }, {});
      expect(tooltipText).toContain('Lower confidence (45%)');
      expect(tooltipText).toContain('use with caution');
    });
    
    test('should explain different data sources correctly', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj);
      
      // Test AI source
      let tooltipText = dropdown.generateTooltipText({ confidence: 70 }, { dataSource: 'ai' });
      expect(tooltipText).toContain('Generated using AI analysis when market data was insufficient');
      
      // Test hybrid source
      tooltipText = dropdown.generateTooltipText({ confidence: 80 }, { 
        dataSource: 'hybrid', 
        competitorCount: 5 
      });
      expect(tooltipText).toContain('Combines real market data (5 products) with AI insights');
    });
  });
  
  describe('Price Formatting', () => {
    test('should format prices with currency symbol and proper locale', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj, {
        currencySymbol: '₦'
      });
      
      expect(dropdown.formatPrice(250000)).toBe('₦250,000');
      expect(dropdown.formatPrice(1500000)).toBe('₦1,500,000');
      expect(dropdown.formatPrice(0)).toBe('₦0');
    });
    
    test('should handle invalid price values gracefully', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj, {
        currencySymbol: 'KSh'
      });
      
      expect(dropdown.formatPrice(null)).toBe('KSh0');
      expect(dropdown.formatPrice(undefined)).toBe('KSh0');
      expect(dropdown.formatPrice(NaN)).toBe('KSh0');
      expect(dropdown.formatPrice('invalid')).toBe('KSh0');
    });
  });
  
  describe('Price Value Extraction', () => {
    test('should extract numeric price from formatted text', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj);
      
      expect(dropdown.extractPriceValue('₦250,000')).toBe(250000);
      expect(dropdown.extractPriceValue('KSh 1,500,000')).toBe(1500000);
      expect(dropdown.extractPriceValue('$99.99')).toBe(9999);
      expect(dropdown.extractPriceValue('invalid')).toBe(0);
    });
  });
  
  describe('Error Handling', () => {
    test('should display error state when pricing analysis fails', () => {
      const priceField = document.getElementById('global_price');
      const fieldObj = { element: priceField, type: 'pricing' };
      
      const dropdown = new PricingDropdown(fieldObj);
      
      dropdown.showError('Failed to load pricing recommendations');
      
      const errorElement = dropdown.element.querySelector('.pricing-error');
      expect(errorElement).toBeDefined();
      expect(errorElement.querySelector('.error-message').textContent)
        .toBe('Failed to load pricing recommendations');
      expect(dropdown.isVisible).toBe(true);
    });
  });
});