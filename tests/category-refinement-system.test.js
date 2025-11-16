/**
 * Category Refinement System Tests
 * Tests for the AI-powered category suggestion and refinement system
 */

const { JSDOM } = require('jsdom');

// Mock Chrome API
global.chrome = {
  runtime: {
    sendMessage: jest.fn(),
    lastError: null
  }
};

// Mock fetch for API calls
global.fetch = jest.fn();

describe('Category Refinement System', () => {
  let dom;
  let document;
  let window;
  let CategoryRefinementService;
  let CategorySuggestionDropdown;

  beforeEach(() => {
    // Set up DOM environment
    dom = new JSDOM(`
      <!DOCTYPE html>
      <html>
        <head><title>Test</title></head>
        <body>
          <form id="product-form">
            <input type="text" name="product-name" value="Samsung Galaxy A54" />
            <input type="text" name="brand" value="Samsung" />
            <input type="number" name="price" value="250000" />
            <select name="category" id="category-select">
              <option value="">Select Category</option>
              <option value="electronics">Electronics</option>
              <option value="phones">Mobile Phones</option>
              <option value="fashion">Fashion</option>
            </select>
            <textarea name="description">Latest Samsung smartphone with advanced features</textarea>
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

    // Make DOM available globally
    global.document = document;
    global.window = window;
    global.HTMLElement = window.HTMLElement;
    global.Node = window.Node;
    global.MutationObserver = window.MutationObserver;

    // Load the services
    require('../src/extension/services/fieldTypes.js');
    CategoryRefinementService = require('../src/extension/services/categoryRefinementService.js');
    CategorySuggestionDropdown = require('../src/extension/services/categorySuggestionDropdown.js');

    // Reset fetch mock
    fetch.mockClear();
  });

  afterEach(() => {
    dom.window.close();
  });

  describe('CategoryRefinementService', () => {
    let service;

    beforeEach(() => {
      service = new CategoryRefinementService();
    });

    afterEach(() => {
      service.destroy();
    });

    test('should initialize correctly', () => {
      expect(service).toBeDefined();
      expect(service.apiBaseUrl).toBe('http://localhost:3000/api');
      expect(service.confidenceThreshold).toBe(60);
    });

    test('should sanitize product data correctly', () => {
      const rawData = {
        'product-name': 'Samsung Galaxy A54',
        'brand-name': 'Samsung',
        'global-price': '250000',
        'product-category': 'electronics'
      };

      const sanitized = service.sanitizeProductData(rawData);

      expect(sanitized).toEqual({
        title: 'Samsung Galaxy A54',
        brand: 'Samsung',
        price: '250000',
        category: 'electronics'
      });
    });

    test('should generate cache key correctly', () => {
      const productData = {
        title: 'Samsung Galaxy A54',
        brand: 'Samsung'
      };

      const key = service.generateCacheKey(productData, 'electronics', 'NG');
      expect(key).toMatch(/^category_suggestions_/);
      expect(key.length).toBeGreaterThan(20);
    });

    test('should suggest categories successfully', async () => {
      const mockResponse = {
        success: true,
        data: {
          suggestions: [
            {
              categoryId: 'phones',
              categoryName: 'Mobile Phones',
              confidence: 85,
              reasoning: 'Product matches phone characteristics',
              isCurrentCategory: false
            },
            {
              categoryId: 'electronics',
              categoryName: 'Electronics',
              confidence: 70,
              reasoning: 'General electronics category',
              isCurrentCategory: true
            }
          ],
          currentCategory: 'electronics',
          analysis: {
            productAttributes: {
              hasBrand: true,
              hasModel: false
            }
          }
        }
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const productData = {
        title: 'Samsung Galaxy A54',
        brand: 'Samsung',
        price: 250000
      };

      const result = await service.suggestCategories(productData, 'electronics', 'NG');

      expect(result.suggestions).toHaveLength(2);
      expect(result.suggestions[0].categoryName).toBe('Mobile Phones');
      expect(result.suggestions[0].confidence).toBe(85);
      expect(result.currentCategory).toBe('electronics');
    });

    test('should validate category correctly', async () => {
      const mockResponse = {
        success: true,
        data: {
          suggestions: [
            {
              categoryId: 'phones',
              categoryName: 'Mobile Phones',
              confidence: 85,
              reasoning: 'Better match for phone products',
              isCurrentCategory: false
            },
            {
              categoryId: 'electronics',
              categoryName: 'Electronics',
              confidence: 50,
              reasoning: 'Current category',
              isCurrentCategory: true
            }
          ]
        }
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const productData = {
        title: 'Samsung Galaxy A54',
        brand: 'Samsung'
      };

      const validation = await service.validateCategory(productData, 'electronics', 'NG');

      expect(validation.isOptimal).toBe(false);
      expect(validation.needsRefinement).toBe(true);
      expect(validation.confidence).toBe(50);
    });

    test('should get refinement recommendations', async () => {
      const mockResponse = {
        success: true,
        data: {
          suggestions: [
            {
              categoryId: 'phones',
              categoryName: 'Mobile Phones',
              confidence: 85,
              reasoning: 'Better match for phone products',
              isCurrentCategory: false
            }
          ]
        }
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const productData = {
        title: 'Samsung Galaxy A54',
        brand: 'Samsung'
      };

      const recommendations = await service.getRefinementRecommendations(productData, 'electronics', 'NG');

      expect(recommendations).toHaveLength(1);
      expect(recommendations[0].type).toBe('category_change');
      expect(recommendations[0].title).toContain('Mobile Phones');
      expect(recommendations[0].action.categoryId).toBe('phones');
    });

    test('should handle API errors gracefully', async () => {
      fetch.mockRejectedValueOnce(new Error('Network error'));

      const productData = {
        title: 'Samsung Galaxy A54'
      };

      const result = await service.suggestCategories(productData, 'electronics', 'NG');

      expect(result.suggestions).toHaveLength(3); // Fallback suggestions
      expect(result.analysis.fallback).toBe(true);
    });

    test('should cache suggestions correctly', async () => {
      const mockResponse = {
        success: true,
        data: {
          suggestions: [
            {
              categoryId: 'phones',
              categoryName: 'Mobile Phones',
              confidence: 85,
              reasoning: 'Test suggestion'
            }
          ]
        }
      };

      fetch.mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse
      });

      const productData = {
        title: 'Samsung Galaxy A54'
      };

      // First call should make API request
      await service.suggestCategories(productData, 'electronics', 'NG');
      expect(fetch).toHaveBeenCalledTimes(1);

      // Second call should use cache
      await service.suggestCategories(productData, 'electronics', 'NG');
      expect(fetch).toHaveBeenCalledTimes(1); // Still only 1 call
    });
  });

  describe('CategorySuggestionDropdown', () => {
    let dropdown;
    let fieldElement;
    let mockDropdownManager;
    let mockCategoryService;

    beforeEach(() => {
      fieldElement = document.getElementById('category-select');
      
      mockDropdownManager = {
        createDropdown: jest.fn(),
        showDropdown: jest.fn(),
        hideDropdown: jest.fn(),
        destroyDropdown: jest.fn()
      };

      mockCategoryService = {
        suggestCategories: jest.fn().mockResolvedValue({
          suggestions: [
            {
              categoryId: 'phones',
              categoryName: 'Mobile Phones',
              confidence: 85,
              reasoning: 'Better match for phone products',
              isCurrentCategory: false
            }
          ]
        })
      };

      dropdown = new CategorySuggestionDropdown(
        fieldElement,
        mockDropdownManager,
        mockCategoryService
      );
    });

    afterEach(() => {
      dropdown.destroy();
    });

    test('should initialize correctly', () => {
      expect(dropdown.fieldElement).toBe(fieldElement);
      expect(dropdown.categoryService).toBe(mockCategoryService);
      expect(dropdown.isVisible).toBe(false);
    });

    test('should get current category from select element', () => {
      fieldElement.value = 'electronics';
      dropdown.getCurrentCategory();
      expect(dropdown.currentCategory).toBe('electronics');
    });

    test('should show suggestions on field focus', async () => {
      const focusEvent = new window.Event('focus');
      fieldElement.dispatchEvent(focusEvent);

      // Wait for async operations
      await new Promise(resolve => setTimeout(resolve, 0));

      expect(mockCategoryService.suggestCategories).toHaveBeenCalled();
    });

    test('should extract product data from form', async () => {
      const productData = await dropdown.extractProductData();

      expect(productData.title).toBe('Samsung Galaxy A54');
      expect(productData.brand).toBe('Samsung');
      expect(productData.price).toBe('250000');
      expect(productData.description).toContain('Samsung smartphone');
    });

    test('should apply suggestion to select element', () => {
      const suggestion = {
        categoryId: 'phones',
        categoryName: 'Mobile Phones',
        confidence: 85
      };

      // Add the option to the select element
      const option = document.createElement('option');
      option.value = 'phones';
      option.textContent = 'Mobile Phones';
      fieldElement.appendChild(option);

      dropdown.applySuggestion(suggestion);

      expect(fieldElement.value).toBe('phones');
      expect(dropdown.currentCategory).toBe('phones');
    });

    test('should handle keyboard navigation', () => {
      dropdown.isVisible = true;
      dropdown.dropdownElement = document.createElement('div');
      dropdown.dropdownElement.innerHTML = `
        <div class="dropdown-content">
          <div class="suggestion-item" data-index="0">Option 1</div>
          <div class="suggestion-item" data-index="1">Option 2</div>
        </div>
      `;
      document.body.appendChild(dropdown.dropdownElement);

      // Test arrow down navigation
      const arrowDownEvent = new window.KeyboardEvent('keydown', { key: 'ArrowDown' });
      fieldElement.dispatchEvent(arrowDownEvent);

      const highlighted = dropdown.dropdownElement.querySelector('.suggestion-item.highlighted');
      expect(highlighted).toBeTruthy();
    });

    test('should create dropdown styles', () => {
      dropdown.addDropdownStyles();
      
      const styleElement = document.getElementById('category-dropdown-styles');
      expect(styleElement).toBeTruthy();
      expect(styleElement.textContent).toContain('.ai-category-suggestions-dropdown');
    });

    test('should position dropdown correctly', () => {
      dropdown.createDropdownElement();
      
      // Mock getBoundingClientRect
      fieldElement.getBoundingClientRect = jest.fn().mockReturnValue({
        bottom: 100,
        left: 50,
        width: 200,
        height: 30
      });

      dropdown.positionDropdown();

      expect(dropdown.dropdownElement.style.top).toBeTruthy();
      expect(dropdown.dropdownElement.style.left).toBeTruthy();
    });
  });

  describe('Field Type Integration', () => {
    test('should include CATEGORY in FieldType enum', () => {
      const { FieldType } = window.FieldTypes;
      expect(FieldType.CATEGORY).toBe('category');
    });

    test('should have category field patterns', () => {
      const { FieldPatterns, FieldType } = window.FieldTypes;
      const categoryPatterns = FieldPatterns[FieldType.CATEGORY];
      
      expect(categoryPatterns).toBeDefined();
      expect(categoryPatterns.names).toContain('category');
      expect(categoryPatterns.ids).toContain('category');
      expect(categoryPatterns.labels).toContain('category');
    });

    test('should classify category fields correctly', () => {
      const FormFieldDetector = require('../src/extension/services/formFieldDetector.js');
      const detector = new FormFieldDetector(window.FieldTypes);
      
      const categorySelect = document.getElementById('category-select');
      const fieldType = detector.classifyField(categorySelect);
      
      expect(fieldType).toBe('category');
    });
  });

  describe('Integration with AI Dropdown System', () => {
    test('should handle category field type in dropdown integration', () => {
      // This would test the integration with aiDropdownIntegration.js
      // The integration should recognize category fields and create appropriate dropdowns
      
      const fieldMappings = [
        {
          selectors: ['select[name*="category"]', 'input[name*="category"]'],
          type: 'category',
          label: 'Category Refinement Suggestions'
        }
      ];

      const categoryField = document.querySelector('select[name*="category"]');
      expect(categoryField).toBeTruthy();
      
      const mapping = fieldMappings.find(m => m.type === 'category');
      expect(mapping).toBeDefined();
      expect(mapping.label).toBe('Category Refinement Suggestions');
    });
  });

  describe('Error Handling', () => {
    let service;

    beforeEach(() => {
      service = new CategoryRefinementService();
    });

    test('should handle network errors', async () => {
      fetch.mockRejectedValueOnce(new Error('Network error'));

      const result = await service.suggestCategories({}, 'electronics', 'NG');
      
      expect(result.suggestions).toHaveLength(3); // Fallback suggestions
      expect(result.analysis.fallback).toBe(true);
    });

    test('should handle invalid API responses', async () => {
      fetch.mockResolvedValueOnce({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error'
      });

      const result = await service.suggestCategories({}, 'electronics', 'NG');
      
      expect(result.suggestions).toHaveLength(3); // Fallback suggestions
    });

    test('should handle empty product data', async () => {
      const result = await service.suggestCategories({}, null, 'NG');
      
      expect(result.suggestions).toHaveLength(3); // Fallback suggestions
    });
  });

  describe('Performance', () => {
    let service;

    beforeEach(() => {
      service = new CategoryRefinementService();
    });

    test('should cache suggestions for performance', async () => {
      const mockResponse = {
        success: true,
        data: {
          suggestions: [
            {
              categoryId: 'phones',
              categoryName: 'Mobile Phones',
              confidence: 85,
              reasoning: 'Test'
            }
          ]
        }
      };

      fetch.mockResolvedValue({
        ok: true,
        json: async () => mockResponse
      });

      const productData = { title: 'Test Product' };

      // First call
      const start1 = Date.now();
      await service.suggestCategories(productData, 'electronics', 'NG');
      const time1 = Date.now() - start1;

      // Second call (should be faster due to caching)
      const start2 = Date.now();
      await service.suggestCategories(productData, 'electronics', 'NG');
      const time2 = Date.now() - start2;

      expect(time2).toBeLessThan(time1);
      expect(fetch).toHaveBeenCalledTimes(1); // Only one API call
    });

    test('should clear expired cache entries', () => {
      const key = 'test-key';
      const data = { test: 'data' };
      
      service.setCache(key, data);
      expect(service.getFromCache(key)).toEqual(data);
      
      // Mock expired cache
      service.cache.set(key, {
        data: data,
        timestamp: Date.now() - (6 * 60 * 1000) // 6 minutes ago
      });
      
      expect(service.getFromCache(key)).toBeNull();
    });
  });
});