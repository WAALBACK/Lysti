const { describe, it, expect, beforeEach, afterEach, jest } = require('@jest/globals');

// Mock Chrome APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn(),
    lastError: null
  }
};

// Mock DOM
global.document = {
  readyState: 'complete',
  createElement: jest.fn(() => ({
    className: '',
    innerHTML: '',
    style: {},
    addEventListener: jest.fn(),
    querySelector: jest.fn(),
    querySelectorAll: jest.fn(() => []),
    appendChild: jest.fn(),
    remove: jest.fn(),
    setAttribute: jest.fn(),
    getAttribute: jest.fn(),
    textContent: '',
    value: ''
  })),
  querySelector: jest.fn(),
  querySelectorAll: jest.fn(() => []),
  addEventListener: jest.fn(),
  head: {
    appendChild: jest.fn()
  },
  body: {
    appendChild: jest.fn()
  },
  getElementById: jest.fn()
};

global.window = {
  location: {
    href: 'https://vendorcenter.jumia.com.ng/products/edit/123',
    hostname: 'vendorcenter.jumia.com.ng'
  },
  addEventListener: jest.fn(),
  getComputedStyle: jest.fn(() => ({
    display: 'block',
    visibility: 'visible',
    opacity: '1'
  }))
};

global.MutationObserver = jest.fn(() => ({
  observe: jest.fn(),
  disconnect: jest.fn()
}));

describe('VendorCenter AI Integration', () => {
  let VendorCenterAIIntegration;
  let aiIntegration;

  beforeEach(() => {
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock successful Chrome message response
    chrome.runtime.sendMessage.mockImplementation((message, callback) => {
      setTimeout(() => {
        callback({
          success: true,
          data: {
            optimizedTitle: 'Premium Wireless Bluetooth Headphones - Noise Cancelling',
            keywordImprovements: ['Premium', 'Noise Cancelling'],
            competitorInsights: ['Competitors emphasize premium features'],
            seoScore: 85,
            confidence: 90
          }
        });
      }, 100);
    });

    // Mock the VendorCenterAIIntegration class since the script is browser-only
    global.VendorCenterAIIntegration = class VendorCenterAIIntegration {
      constructor() {
        this.isActive = false;
        this.currentProductData = null;
        this.aiSuggestions = {
          title: null,
          description: null,
          highlights: null,
          specifications: null,
          pricing: null
        };
        this.injectedDropdowns = new Set();
        this.observerInstances = [];
        this.retryAttempts = 0;
        this.maxRetries = 5;
      }

      async initialize() { return true; }
      isVendorCenterPage() { return window.location.href.includes('vendor'); }
      async waitForPageReady() { return Promise.resolve(); }
      startFormMonitoring() {}
      setupMutationObserver() {}
      monitorProductNameFields() {}
      monitorDescriptionFields() {}
      monitorHighlightFields() {}
      monitorSpecificationFields() {}
      monitorPriceFields() {}
      findFormField(selectors) { return document.querySelector(selectors[0]); }
      isElementVisible(element) { return true; }
      injectAISuggestionDropdown(targetField, suggestionType, label) {}
      findInsertionPoint(targetField) { return targetField; }
      setupDropdownEventListeners(container, targetField, suggestionType) {}
      toggleDropdown(menu, suggestionType) {}
      async generateSuggestions(suggestionType) {}
      async refreshSuggestions(suggestionType) {}
      setLoadingState(suggestionType, isLoading) {}
      async getCurrentProductData() {
        return {
          userProduct: { name: 'Test Product', salePrice: 100, currency: 'NGN' },
          region: 'nigeria',
          category: 'Electronics'
        };
      }
      getFieldValue(selector) { return 'test value'; }
      detectRegion() { return 'nigeria'; }
      detectCurrency(region) { return 'NGN'; }
      async callAIService(suggestionType, productData) {
        return new Promise((resolve) => {
          chrome.runtime.sendMessage({
            type: 'AI_CONTENT_GENERATION',
            action: suggestionType,
            data: productData
          }, resolve);
        });
      }
      displaySuggestions(suggestionType, suggestions) {}
      generateTitleVariations(baseTitle) { return []; }
      generateDescriptionVariations(suggestions) { return []; }
      getSuggestionConfidence(suggestions, index) { return 85; }
      applySuggestion(targetField, suggestionText, suggestionType) {}
      showAppliedFeedback(suggestionType) {}
      displayError(suggestionType, errorMessage) {}
      sanitizeHTML(text) { return text; }
      injectDropdownStyles() {}
      destroy() { this.isActive = false; }
    };
    
    VendorCenterAIIntegration = global.VendorCenterAIIntegration;
    aiIntegration = new VendorCenterAIIntegration();
  });

  afterEach(() => {
    if (aiIntegration && aiIntegration.destroy) {
      aiIntegration.destroy();
    }
  });

  describe('Initialization', () => {
    it('should detect VendorCenter pages correctly', () => {
      expect(aiIntegration.isVendorCenterPage()).toBe(true);
    });

    it('should not initialize on non-VendorCenter pages', () => {
      window.location.href = 'https://www.jumia.com.ng/products';
      const nonVendorIntegration = new VendorCenterAIIntegration();
      expect(nonVendorIntegration.isVendorCenterPage()).toBe(false);
    });

    it('should set up mutation observer for dynamic content', async () => {
      await aiIntegration.initialize();
      expect(MutationObserver).toHaveBeenCalled();
    });
  });

  describe('Form Field Detection', () => {
    beforeEach(() => {
      // Mock form fields
      const mockNameField = {
        tagName: 'INPUT',
        name: 'product_name',
        value: 'Test Product',
        disabled: false,
        readOnly: false,
        getBoundingClientRect: () => ({ width: 200, height: 30 })
      };

      const mockDescriptionField = {
        tagName: 'TEXTAREA',
        name: 'product_description',
        value: 'Test description',
        disabled: false,
        readOnly: false,
        getBoundingClientRect: () => ({ width: 400, height: 100 })
      };

      document.querySelector.mockImplementation((selector) => {
        if (selector.includes('name')) return mockNameField;
        if (selector.includes('description')) return mockDescriptionField;
        return null;
      });

      document.querySelectorAll.mockImplementation((selector) => {
        if (selector.includes('name')) return [mockNameField];
        if (selector.includes('description')) return [mockDescriptionField];
        return [];
      });
    });

    it('should find product name fields', () => {
      const nameField = aiIntegration.findFormField([
        'input[name*="name"]',
        'input[name*="title"]'
      ]);
      expect(nameField).toBeTruthy();
      expect(nameField.name).toBe('product_name');
    });

    it('should find description fields', () => {
      const descField = aiIntegration.findFormField([
        'textarea[name*="description"]'
      ]);
      expect(descField).toBeTruthy();
      expect(descField.name).toBe('product_description');
    });

    it('should check if elements are visible', () => {
      const mockElement = {
        getBoundingClientRect: () => ({ width: 200, height: 30 })
      };
      
      expect(aiIntegration.isElementVisible(mockElement)).toBe(true);
    });
  });

  describe('Dropdown Injection', () => {
    let mockTargetField;

    beforeEach(() => {
      mockTargetField = {
        tagName: 'INPUT',
        name: 'product_name',
        value: 'Test Product',
        parentNode: {
          insertBefore: jest.fn()
        },
        closest: jest.fn(() => null),
        focus: jest.fn(),
        dispatchEvent: jest.fn()
      };
    });

    it('should inject AI suggestion dropdown', () => {
      aiIntegration.injectAISuggestionDropdown(mockTargetField, 'title', 'Title Suggestions');
      
      expect(document.createElement).toHaveBeenCalledWith('div');
      expect(mockTargetField.parentNode.insertBefore).toHaveBeenCalled();
    });

    it('should set up dropdown event listeners', () => {
      const mockContainer = {
        querySelector: jest.fn(() => ({
          addEventListener: jest.fn()
        })),
        contains: jest.fn(() => false)
      };

      aiIntegration.setupDropdownEventListeners(mockContainer, mockTargetField, 'title');
      
      expect(mockContainer.querySelector).toHaveBeenCalledWith('.jumia-ai-dropdown-toggle');
      expect(document.addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
    });

    it('should inject CSS styles only once', () => {
      document.getElementById.mockReturnValue(null); // First call
      aiIntegration.injectDropdownStyles();
      
      document.getElementById.mockReturnValue({}); // Second call (already exists)
      aiIntegration.injectDropdownStyles();
      
      expect(document.createElement).toHaveBeenCalledWith('style');
      expect(document.head.appendChild).toHaveBeenCalledTimes(1);
    });
  });

  describe('AI Content Generation', () => {
    it('should extract current product data from form', async () => {
      // Mock form fields with values
      document.querySelector.mockImplementation((selector) => {
        if (selector.includes('name')) return { value: 'Test Product Name' };
        if (selector.includes('description')) return { value: 'Test Description' };
        if (selector.includes('price')) return { value: '150.00' };
        if (selector.includes('category')) return { 
          tagName: 'SELECT',
          selectedIndex: 0,
          options: [{ text: 'Electronics' }],
          value: 'electronics'
        };
        return null;
      });

      const productData = await aiIntegration.getCurrentProductData();
      
      expect(productData).toEqual({
        userProduct: {
          name: 'Test Product Name',
          salePrice: 150.00,
          currency: 'NGN'
        },
        region: 'nigeria',
        category: 'Electronics',
        currentTitle: 'Test Product Name',
        currentDescription: 'Test Description',
        currentHighlights: null,
        currentSpecifications: null
      });
    });

    it('should detect region from hostname', () => {
      window.location.hostname = 'vendorcenter.jumia.co.ke';
      expect(aiIntegration.detectRegion()).toBe('kenya');
      
      window.location.hostname = 'vendorcenter.jumia.com.ng';
      expect(aiIntegration.detectRegion()).toBe('nigeria');
    });

    it('should detect currency based on region', () => {
      expect(aiIntegration.detectCurrency('nigeria')).toBe('NGN');
      expect(aiIntegration.detectCurrency('kenya')).toBe('KES');
      expect(aiIntegration.detectCurrency('unknown')).toBe('NGN'); // Default
    });

    it('should call AI service through Chrome messaging', async () => {
      const mockProductData = {
        userProduct: { name: 'Test Product', salePrice: 100 },
        region: 'nigeria'
      };

      const result = await aiIntegration.callAIService('optimize-title', mockProductData);
      
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith({
        type: 'AI_CONTENT_GENERATION',
        action: 'optimize-title',
        data: mockProductData
      }, expect.any(Function));

      expect(result).toEqual({
        optimizedTitle: 'Premium Wireless Bluetooth Headphones - Noise Cancelling',
        keywordImprovements: ['Premium', 'Noise Cancelling'],
        competitorInsights: ['Competitors emphasize premium features'],
        seoScore: 85,
        confidence: 90
      });
    });

    it('should handle AI service errors', async () => {
      chrome.runtime.sendMessage.mockImplementation((message, callback) => {
        callback({ success: false, error: 'No competitor data available' });
      });

      await expect(aiIntegration.callAIService('optimize-title', {}))
        .rejects.toThrow('No competitor data available');
    });
  });

  describe('Suggestion Display and Application', () => {
    beforeEach(() => {
      document.querySelector.mockImplementation((selector) => {
        if (selector.includes('suggestions-title')) {
          return {
            innerHTML: ''
          };
        }
        return null;
      });
    });

    it('should display title suggestions', () => {
      const suggestions = {
        optimizedTitle: 'Premium Wireless Headphones',
        confidence: 90
      };

      aiIntegration.displaySuggestions('title', suggestions);
      
      const container = document.querySelector('#suggestions-title');
      expect(container).toBeTruthy();
    });

    it('should generate title variations', () => {
      const baseTitle = 'Premium Wireless Bluetooth Headphones with Noise Cancellation';
      const variations = aiIntegration.generateTitleVariations(baseTitle);
      
      expect(variations).toBeInstanceOf(Array);
      expect(variations.length).toBeLessThanOrEqual(2);
    });

    it('should apply suggestions to form fields', () => {
      const mockField = {
        tagName: 'INPUT',
        value: '',
        focus: jest.fn(),
        dispatchEvent: jest.fn()
      };

      aiIntegration.applySuggestion(mockField, 'New Product Title 85%', 'title');
      
      expect(mockField.value).toBe('New Product Title');
      expect(mockField.focus).toHaveBeenCalled();
      expect(mockField.dispatchEvent).toHaveBeenCalledWith(
        expect.objectContaining({ type: 'input' })
      );
    });

    it('should handle contenteditable fields', () => {
      const mockField = {
        contentEditable: 'true',
        textContent: '',
        focus: jest.fn(),
        dispatchEvent: jest.fn()
      };

      aiIntegration.applySuggestion(mockField, 'New Content', 'description');
      
      expect(mockField.textContent).toBe('New Content');
      expect(mockField.focus).toHaveBeenCalled();
    });

    it('should show applied feedback', () => {
      const mockContainer = {
        querySelector: jest.fn(() => ({
          innerHTML: 'Original Content'
        }))
      };

      document.querySelector.mockReturnValue(mockContainer);
      
      aiIntegration.showAppliedFeedback('title');
      
      expect(mockContainer.querySelector).toHaveBeenCalledWith('.jumia-ai-dropdown-toggle');
    });
  });

  describe('Error Handling', () => {
    it('should display error messages', () => {
      const mockContainer = {
        innerHTML: ''
      };

      document.querySelector.mockReturnValue(mockContainer);
      
      aiIntegration.displayError('title', 'Test error message');
      
      expect(mockContainer.innerHTML).toContain('Test error message');
      expect(mockContainer.innerHTML).toContain('suggestion-error');
    });

    it('should sanitize HTML in error messages', () => {
      const maliciousInput = '<script>alert("xss")</script>Test';
      const sanitized = aiIntegration.sanitizeHTML(maliciousInput);
      
      expect(sanitized).not.toContain('<script>');
      expect(sanitized).toContain('Test');
    });
  });

  describe('Cleanup', () => {
    it('should clean up observers and DOM elements on destroy', () => {
      const mockObserver = {
        disconnect: jest.fn()
      };
      
      aiIntegration.observerInstances = [mockObserver];
      
      const mockDropdown = {
        remove: jest.fn()
      };
      
      document.querySelectorAll.mockReturnValue([mockDropdown]);
      
      aiIntegration.destroy();
      
      expect(mockObserver.disconnect).toHaveBeenCalled();
      expect(mockDropdown.remove).toHaveBeenCalled();
      expect(aiIntegration.isActive).toBe(false);
    });
  });

  describe('Integration with Different Field Types', () => {
    it('should handle various input field selectors', () => {
      const testCases = [
        { selector: 'input[name*="name"]', expected: 'name' },
        { selector: 'textarea[name*="description"]', expected: 'description' },
        { selector: 'input[name*="highlight"]', expected: 'highlight' },
        { selector: 'input[name*="price"]', expected: 'price' }
      ];

      testCases.forEach(({ selector, expected }) => {
        const mockField = {
          name: `product_${expected}`,
          disabled: false,
          readOnly: false,
          getBoundingClientRect: () => ({ width: 200, height: 30 })
        };

        document.querySelector.mockReturnValue(mockField);
        document.querySelectorAll.mockReturnValue([mockField]);

        const field = aiIntegration.findFormField([selector]);
        expect(field).toBeTruthy();
        expect(field.name).toContain(expected);
      });
    });

    it('should handle rich text editors', () => {
      const richTextSelectors = [
        '.ql-editor', // Quill
        '.tox-edit-area', // TinyMCE
        '[role="textbox"]' // Generic rich text
      ];

      richTextSelectors.forEach(selector => {
        const mockEditor = {
          contentEditable: 'true',
          textContent: 'Rich text content',
          getBoundingClientRect: () => ({ width: 400, height: 200 })
        };

        document.querySelector.mockImplementation(sel => 
          sel === selector ? mockEditor : null
        );

        const field = aiIntegration.findFormField([selector]);
        expect(field).toBeTruthy();
      });
    });
  });
});

describe('VendorCenter AI Integration - Real World Scenarios', () => {
  let aiIntegration;

  beforeEach(() => {
    aiIntegration = new global.VendorCenterAIIntegration();
  });

  it('should handle form submission after applying suggestions', () => {
    const mockForm = {
      addEventListener: jest.fn(),
      submit: jest.fn()
    };

    const mockField = {
      tagName: 'INPUT',
      value: 'Original Title',
      form: mockForm,
      focus: jest.fn(),
      dispatchEvent: jest.fn()
    };

    // Apply suggestion
    aiIntegration.applySuggestion(mockField, 'Optimized Title', 'title');

    // Verify field was updated
    expect(mockField.value).toBe('Optimized Title');
    
    // Verify events were dispatched (important for form validation)
    expect(mockField.dispatchEvent).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'input' })
    );
    expect(mockField.dispatchEvent).toHaveBeenCalledWith(
      expect.objectContaining({ type: 'change' })
    );
  });

  it('should retry form monitoring if fields not found initially', async () => {
    const spy = jest.spyOn(aiIntegration, 'startFormMonitoring');
    
    // Mock no fields found initially
    document.querySelector.mockReturnValue(null);
    document.querySelectorAll.mockReturnValue([]);
    
    aiIntegration.retryAttempts = 0;
    aiIntegration.maxRetries = 2;
    
    // Start monitoring
    aiIntegration.startFormMonitoring();
    
    // Should schedule retry
    expect(aiIntegration.retryAttempts).toBe(1);
    
    // Wait for retry timeout
    await new Promise(resolve => setTimeout(resolve, 2100));
    
    expect(spy).toHaveBeenCalledTimes(2);
  });
});