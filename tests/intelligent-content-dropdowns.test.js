/**
 * Test suite for Intelligent Content Dropdowns
 * Tests the data-driven approach for title and description generation
 */

// Mock Chrome APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn(),
    getManifest: () => ({ version: '1.0.0' })
  },
  storage: {
    sync: {
      get: jest.fn(),
      set: jest.fn()
    }
  }
};

// Mock window and document without JSDOM
global.window = {
  location: { hostname: 'vendorcenter.jumia.com.ng' },
  getDropdownManager: jest.fn(),
  AIRecommendationDropdown: jest.fn(),
  getIntelligentContentDropdowns: jest.fn()
};

global.document = {
  readyState: 'complete',
  createElement: jest.fn(() => ({
    style: {},
    addEventListener: jest.fn(),
    appendChild: jest.fn(),
    querySelector: jest.fn(),
    querySelectorAll: jest.fn(() => []),
    getBoundingClientRect: () => ({ width: 100, height: 30 }),
    matches: jest.fn(() => false)
  })),
  querySelector: jest.fn(),
  querySelectorAll: jest.fn(() => []),
  body: {
    appendChild: jest.fn(),
    contains: jest.fn(() => false)
  },
  addEventListener: jest.fn(),
  dispatchEvent: jest.fn()
};

// Mock dropdown manager
global.window.getDropdownManager = jest.fn(() => ({
  createDropdown: jest.fn(() => ({
    id: 'test-dropdown',
    field: { element: document.createElement('input') }
  })),
  showDropdown: jest.fn(),
  hideDropdown: jest.fn(),
  showDropdownLoading: jest.fn(),
  hideDropdownLoading: jest.fn()
}));

// Mock AI recommendation dropdown
global.window.AIRecommendationDropdown = jest.fn();

describe('Intelligent Content Dropdowns', () => {
  let IntelligentContentDropdowns;
  let service;

  beforeAll(() => {
    // Load the service
    const fs = require('fs');
    const path = require('path');
    const servicePath = path.join(__dirname, '../src/extension/services/intelligentContentDropdowns.js');
    const serviceCode = fs.readFileSync(servicePath, 'utf8');
    
    // Execute the service code in the global context
    eval(serviceCode);
    
    IntelligentContentDropdowns = global.window.IntelligentContentDropdowns;
  });

  beforeEach(() => {
    service = new IntelligentContentDropdowns();
    jest.clearAllMocks();
  });

  describe('Initialization', () => {
    test('should create service instance', () => {
      expect(service).toBeDefined();
      expect(service.isInitialized).toBe(false);
    });

    test('should initialize with dropdown manager', async () => {
      await service.initialize();
      expect(service.isInitialized).toBe(true);
    });

    test('should handle initialization without dropdown manager', async () => {
      global.window.getDropdownManager = undefined;
      await service.initialize();
      expect(service.isInitialized).toBe(true);
    });
  });

  describe('Field Detection', () => {
    test('should detect title fields', () => {
      // Create a title input field
      const titleInput = document.createElement('input');
      titleInput.name = 'product-name';
      titleInput.placeholder = 'Enter product name';
      document.body.appendChild(titleInput);

      service.monitorTitleFields();
      
      expect(service.titleDropdown).toBeDefined();
    });

    test('should detect description fields', () => {
      // Create a description textarea field
      const descTextarea = document.createElement('textarea');
      descTextarea.name = 'product-description';
      descTextarea.placeholder = 'Enter product description';
      document.body.appendChild(descTextarea);

      service.monitorDescriptionFields();
      
      expect(service.descriptionDropdown).toBeDefined();
    });

    test('should check element visibility', () => {
      const visibleElement = document.createElement('input');
      visibleElement.getBoundingClientRect = () => ({ width: 100, height: 30 });
      visibleElement.style = { display: 'block', visibility: 'visible', opacity: '1' };
      
      const hiddenElement = document.createElement('input');
      hiddenElement.getBoundingClientRect = () => ({ width: 0, height: 0 });
      hiddenElement.style = { display: 'none' };

      // Mock getComputedStyle
      global.window.getComputedStyle = jest.fn((element) => element.style);

      expect(service.isElementVisible(visibleElement)).toBe(true);
      expect(service.isElementVisible(hiddenElement)).toBe(false);
    });
  });

  describe('Data Analysis', () => {
    test('should extract top keywords from texts', () => {
      const texts = [
        'Samsung Galaxy A54 Smartphone Premium Quality',
        'iPhone 14 Pro Max Premium Mobile Phone',
        'Tecno Spark 10 Pro Smartphone Quality Device'
      ];

      const keywords = service.extractTopKeywords(texts);
      
      expect(keywords).toContain('premium');
      expect(keywords).toContain('smartphone');
      expect(keywords).toContain('quality');
    });

    test('should calculate average length', () => {
      const texts = ['short', 'medium length', 'this is a longer text'];
      const avgLength = service.calculateAverageLength(texts);
      
      expect(avgLength).toBeGreaterThan(0);
      expect(avgLength).toBe((5 + 13 + 22) / 3);
    });

    test('should extract common features', () => {
      const texts = [
        'Wireless Bluetooth HD Camera',
        'Smart Premium Wireless Device',
        'HD Quality Bluetooth Speaker'
      ];

      const features = service.extractCommonFeatures(texts);
      
      expect(features).toContain('wireless');
      expect(features).toContain('bluetooth');
      expect(features).toContain('hd');
    });

    test('should analyze title patterns', () => {
      const competitorTitles = [
        { title: 'Samsung Galaxy A54 Premium Smartphone', rating: 4.5, reviewCount: 100 },
        { title: 'iPhone 14 Pro Max Quality Phone', rating: 4.8, reviewCount: 200 },
        { title: 'Tecno Spark 10 Pro Smart Device', rating: 4.2, reviewCount: 50 }
      ];

      const patterns = service.analyzeTitlePatterns(competitorTitles);
      
      expect(patterns.topKeywords).toBeDefined();
      expect(patterns.averageLength).toBeGreaterThan(0);
      expect(patterns.commonFeatures).toBeDefined();
      expect(patterns.successfulFormat).toBeDefined();
    });
  });

  describe('Suggestion Generation', () => {
    test('should generate title suggestions from competitor data', () => {
      const competitorTitles = [
        { title: 'Samsung Galaxy A54 Premium Smartphone', rating: 4.5, reviewCount: 100 },
        { title: 'iPhone 14 Pro Max Quality Phone', rating: 4.8, reviewCount: 200 }
      ];

      const productData = {
        userProduct: { name: 'Test Product' },
        category: 'Electronics',
        region: 'nigeria'
      };

      const suggestions = service.generateTitleSuggestionsFromCompetitorData(
        competitorTitles, 
        productData
      );
      
      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
      
      if (suggestions.length > 0) {
        expect(suggestions[0]).toHaveProperty('id');
        expect(suggestions[0]).toHaveProperty('text');
        expect(suggestions[0]).toHaveProperty('confidence');
        expect(suggestions[0]).toHaveProperty('reasoning');
      }
    });

    test('should generate description suggestions from competitor data', () => {
      const competitorDescriptions = [
        { 
          description: 'Premium smartphone with advanced features and high-quality camera',
          rating: 4.5, 
          reviewCount: 100 
        },
        { 
          description: 'Professional device perfect for daily use with excellent performance',
          rating: 4.8, 
          reviewCount: 200 
        }
      ];

      const productData = {
        userProduct: { name: 'Test Product' },
        category: 'Electronics',
        region: 'nigeria'
      };

      const suggestions = service.generateDescriptionSuggestionsFromCompetitorData(
        competitorDescriptions, 
        productData
      );
      
      expect(suggestions).toBeDefined();
      expect(Array.isArray(suggestions)).toBe(true);
      
      if (suggestions.length > 0) {
        expect(suggestions[0]).toHaveProperty('id');
        expect(suggestions[0]).toHaveProperty('text');
        expect(suggestions[0]).toHaveProperty('confidence');
        expect(suggestions[0]).toHaveProperty('reasoning');
      }
    });
  });

  describe('Brand and Model Extraction', () => {
    test('should extract brand from product name', () => {
      expect(service.extractBrand('Samsung Galaxy A54')).toBe('Samsung');
      expect(service.extractBrand('iPhone 14 Pro')).toBe('iPhone');
      expect(service.extractBrand('Tecno Spark 10')).toBe('Tecno');
      expect(service.extractBrand('Unknown Product')).toBe('Unknown');
    });

    test('should extract model from product name', () => {
      expect(service.extractModel('Samsung Galaxy A54')).toBe('Galaxy');
      expect(service.extractModel('iPhone 14 Pro')).toBe('14');
      expect(service.extractModel('Tecno Spark10')).toBe('Spark10');
    });
  });

  describe('Region and Currency Detection', () => {
    test('should detect region from URL', () => {
      // Mock window.location
      delete window.location;
      window.location = { hostname: 'vendorcenter.jumia.com.ng' };
      
      expect(service.detectRegion()).toBe('nigeria');
      
      window.location = { hostname: 'vendorcenter.jumia.co.ke' };
      expect(service.detectRegion()).toBe('kenya');
    });

    test('should detect currency from region', () => {
      expect(service.detectCurrency('nigeria')).toBe('NGN');
      expect(service.detectCurrency('kenya')).toBe('KES');
      expect(service.detectCurrency('unknown')).toBe('NGN');
    });
  });

  describe('Cache Management', () => {
    test('should store and retrieve from cache', () => {
      const testData = { test: 'data' };
      service.setCache('test-key', testData);
      
      const retrieved = service.getFromCache('test-key');
      expect(retrieved).toEqual(testData);
    });

    test('should return null for expired cache', () => {
      const testData = { test: 'data' };
      service.config.cacheTimeout = -1; // Expired immediately
      service.setCache('test-key', testData);
      
      const retrieved = service.getFromCache('test-key');
      expect(retrieved).toBeNull();
    });
  });

  describe('Message Handling', () => {
    test('should send message via Chrome runtime', async () => {
      const mockResponse = { success: true, data: 'test' };
      chrome.runtime.sendMessage.mockImplementation((message, callback) => {
        callback(mockResponse);
      });

      const response = await service.sendMessage({ type: 'TEST' });
      expect(response).toEqual(mockResponse);
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
        { type: 'TEST' },
        expect.any(Function)
      );
    });

    test('should handle Chrome runtime errors', async () => {
      chrome.runtime.lastError = { message: 'Test error' };
      chrome.runtime.sendMessage.mockImplementation((message, callback) => {
        callback(null);
      });

      await expect(service.sendMessage({ type: 'TEST' }))
        .rejects
        .toThrow('Test error');
        
      delete chrome.runtime.lastError;
    });
  });

  describe('Product Data Extraction', () => {
    test('should get current product data from form', async () => {
      // Create form fields
      const nameInput = document.createElement('input');
      nameInput.name = 'product-name';
      nameInput.value = 'Test Product';
      document.body.appendChild(nameInput);

      const priceInput = document.createElement('input');
      priceInput.name = 'price';
      priceInput.value = '100';
      document.body.appendChild(priceInput);

      // Mock window.location for region detection
      delete window.location;
      window.location = { hostname: 'vendorcenter.jumia.com.ng' };

      const productData = await service.getCurrentProductData();
      
      expect(productData.userProduct.name).toBe('Test Product');
      expect(productData.userProduct.salePrice).toBe(100);
      expect(productData.region).toBe('nigeria');
      expect(productData.userProduct.currency).toBe('NGN');
    });
  });

  describe('Error Handling', () => {
    test('should handle missing dropdown manager gracefully', async () => {
      global.window.getDropdownManager = undefined;
      
      const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();
      
      await service.initialize();
      
      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringContaining('DropdownManager not available')
      );
      
      consoleSpy.mockRestore();
    });

    test('should handle API errors gracefully', async () => {
      chrome.runtime.sendMessage.mockImplementation((message, callback) => {
        callback({ success: false, error: 'API Error' });
      });

      const mockDropdown = { id: 'test-dropdown' };
      
      await service.loadTitleSuggestions(mockDropdown);
      
      // Should not throw error, should handle gracefully
      expect(true).toBe(true);
    });
  });
});

describe('Integration Tests', () => {
  test('should integrate with existing dropdown system', () => {
    const mockDropdownManager = {
      createDropdown: jest.fn(() => ({ id: 'test-dropdown' })),
      showDropdown: jest.fn(),
      hideDropdown: jest.fn()
    };

    global.window.getDropdownManager = () => mockDropdownManager;
    global.window.AIRecommendationDropdown = jest.fn();

    const service = new IntelligentContentDropdowns();
    
    // Create a mock title field
    const titleField = document.createElement('input');
    titleField.name = 'product-name';
    
    service.createTitleDropdown(titleField);
    
    expect(mockDropdownManager.createDropdown).toHaveBeenCalled();
  });

  test('should work with existing AI content generation service', async () => {
    const mockAIResponse = {
      success: true,
      data: {
        optimizedTitle: 'AI Generated Title',
        confidence: 85,
        keywordImprovements: ['keyword1', 'keyword2']
      }
    };

    chrome.runtime.sendMessage.mockImplementation((message, callback) => {
      if (message.type === 'AI_CONTENT_GENERATION') {
        callback(mockAIResponse);
      }
    });

    const service = new IntelligentContentDropdowns();
    const productData = {
      userProduct: { name: 'Test Product' },
      category: 'Electronics',
      region: 'nigeria'
    };

    const suggestions = await service.generateAITitleSuggestions(productData);
    
    expect(suggestions).toBeDefined();
    expect(suggestions.length).toBeGreaterThan(0);
    expect(suggestions[0].text).toBe('AI Generated Title');
  });
});