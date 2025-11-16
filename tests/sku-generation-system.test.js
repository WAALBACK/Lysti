/**
 * SKU Generation System Tests
 * Tests for ProductAttributeExtractor, SKUGenerator, and SKUSuggestionDropdown
 */

// Mock DOM environment for testing
global.window = {
  HTMLElement: class HTMLElement {
    constructor() {
      this.tagName = 'INPUT';
      this.name = '';
      this.id = '';
      this.value = '';
      this.className = '';
      this.placeholder = '';
      this.attributes = [];
    }
  },
  Node: {
    ELEMENT_NODE: 1
  }
};

global.document = {
  createElement: (tag) => {
    const element = new global.window.HTMLElement();
    element.tagName = tag.toUpperCase();
    return element;
  },
  querySelector: () => null,
  querySelectorAll: () => [],
  body: {
    appendChild: () => {},
    innerHTML: ''
  }
};

global.HTMLElement = global.window.HTMLElement;
global.Node = global.window.Node;

// Import the modules to test
const ProductAttributeExtractor = require('../src/extension/services/productAttributeExtractor.js');
const SKUGenerator = require('../src/extension/services/skuGenerator.js');
const SKUSuggestionDropdown = require('../src/extension/services/skuSuggestionDropdown.js');

describe('SKU Generation System', () => {
  let productAttributeExtractor;
  let skuGenerator;
  let skuSuggestionDropdown;

  beforeEach(() => {
    productAttributeExtractor = new ProductAttributeExtractor();
    skuGenerator = new SKUGenerator();
    skuSuggestionDropdown = new SKUSuggestionDropdown();
    
    // Clear any existing DOM content
    document.body.innerHTML = '';
  });

  afterEach(() => {
    // Clean up
    if (productAttributeExtractor) {
      productAttributeExtractor.clearCache();
    }
    if (skuGenerator) {
      skuGenerator.clearCache();
    }
    if (skuSuggestionDropdown) {
      skuSuggestionDropdown.destroy();
    }
  });

  describe('ProductAttributeExtractor', () => {
    test('should initialize with default patterns', () => {
      expect(productAttributeExtractor.attributePatterns).toBeDefined();
      expect(productAttributeExtractor.brandMappings).toBeDefined();
      expect(productAttributeExtractor.colorMappings).toBeDefined();
    });

    test('should extract brand from form elements', () => {
      // Create mock form element
      const brandInput = document.createElement('input');
      brandInput.name = 'brand';
      brandInput.value = 'Samsung';
      document.body.appendChild(brandInput);

      const attributeType = productAttributeExtractor.classifyElementForAttribute(brandInput);
      expect(attributeType).toBe('brand');
    });

    test('should extract model from form elements', () => {
      const modelInput = document.createElement('input');
      modelInput.name = 'model';
      modelInput.value = 'Galaxy A54';
      document.body.appendChild(modelInput);

      const attributeType = productAttributeExtractor.classifyElementForAttribute(modelInput);
      expect(attributeType).toBe('model');
    });

    test('should extract color from form elements', () => {
      const colorInput = document.createElement('input');
      colorInput.name = 'color';
      colorInput.value = 'Black';
      document.body.appendChild(colorInput);

      const attributeType = productAttributeExtractor.classifyElementForAttribute(colorInput);
      expect(attributeType).toBe('color');
    });

    test('should extract brand from product title', () => {
      const brand = productAttributeExtractor.extractBrandFromText('Samsung Galaxy A54 Smartphone');
      expect(brand).toBe('Samsung');
    });

    test('should extract model from product title', () => {
      const model = productAttributeExtractor.extractModelFromText('Samsung Galaxy A54 Smartphone');
      expect(model).toBe('A54');
    });

    test('should extract color from product title', () => {
      const color = productAttributeExtractor.extractColorFromText('Samsung Galaxy A54 Black Smartphone');
      expect(color).toBe('Black');
    });

    test('should normalize brand names correctly', () => {
      expect(productAttributeExtractor.normalizeBrand('samsung')).toBe('Samsung');
      expect(productAttributeExtractor.normalizeBrand('APPLE')).toBe('Apple');
      expect(productAttributeExtractor.normalizeBrand('lg')).toBe('LG');
    });

    test('should get brand codes correctly', () => {
      expect(productAttributeExtractor.getBrandCode('Samsung')).toBe('SAM');
      expect(productAttributeExtractor.getBrandCode('Apple')).toBe('APL');
      expect(productAttributeExtractor.getBrandCode('Unknown Brand')).toBe('UNK');
    });

    test('should get color codes correctly', () => {
      expect(productAttributeExtractor.getColorCode('Black')).toBe('BLK');
      expect(productAttributeExtractor.getColorCode('White')).toBe('WHT');
      expect(productAttributeExtractor.getColorCode('Rose Gold')).toBe('RGD');
    });

    test('should infer category from title', () => {
      expect(productAttributeExtractor.inferCategoryFromTitle('Samsung Galaxy A54 Smartphone')).toBe('Electronics');
      expect(productAttributeExtractor.inferCategoryFromTitle('Nike Air Max Running Shoes')).toBe('Fashion');
      expect(productAttributeExtractor.inferCategoryFromTitle('IKEA Office Chair')).toBe('Home & Garden');
    });

    test('should validate extracted attributes', () => {
      const validAttributes = {
        brand: 'Samsung',
        model: 'A54',
        color: 'Black',
        extractedAt: Date.now(),
        confidence: {}
      };
      
      expect(productAttributeExtractor.validateAttributes(validAttributes)).toBe(true);
      
      const invalidAttributes = {
        brand: 'Samsung'
        // Missing required properties
      };
      
      expect(productAttributeExtractor.validateAttributes(invalidAttributes)).toBe(false);
    });
  });

  describe('SKUGenerator', () => {
    test('should initialize with default patterns', () => {
      expect(skuGenerator.skuPatterns).toBeDefined();
      expect(skuGenerator.skuPatterns.length).toBeGreaterThan(0);
      expect(skuGenerator.reservedPrefixes).toBeDefined();
    });

    test('should generate brand codes correctly', () => {
      expect(skuGenerator.getBrandCode('Samsung')).toBe('SAM');
      expect(skuGenerator.getBrandCode('Apple')).toBe('APL');
      expect(skuGenerator.getBrandCode('Unknown')).toBe('UNK');
    });

    test('should generate model codes correctly', () => {
      expect(skuGenerator.getModelCode('Galaxy A54')).toBe('GALAXYA54');
      expect(skuGenerator.getModelCode('iPhone 14')).toBe('IPHONE14');
      expect(skuGenerator.getModelCode('A54-5G')).toBe('A545G');
    });

    test('should generate color codes correctly', () => {
      expect(skuGenerator.getColorCode('Black')).toBe('BLK');
      expect(skuGenerator.getColorCode('Space Gray')).toBe('SGR');
      expect(skuGenerator.getColorCode('Custom Color')).toBe('CUS');
    });

    test('should generate category codes correctly', () => {
      expect(skuGenerator.getCategoryCode('Electronics')).toBe('ELEC');
      expect(skuGenerator.getCategoryCode('Fashion')).toBe('FASH');
      expect(skuGenerator.getCategoryCode('Unknown Category')).toBe('UNK');
    });

    test('should validate SKU format correctly', () => {
      expect(skuGenerator.validateSKU('SAM-A54-BLK')).toBe(true);
      expect(skuGenerator.validateSKU('PROD-123456')).toBe(true);
      expect(skuGenerator.validateSKU('invalid-sku!')).toBe(false);
      expect(skuGenerator.validateSKU('ABC')).toBe(false); // Too short
      expect(skuGenerator.validateSKU('A'.repeat(25))).toBe(false); // Too long
    });

    test('should clean SKU strings correctly', () => {
      expect(skuGenerator.cleanSKU('sam-a54-blk!')).toBe('SAM-A54-BLK');
      expect(skuGenerator.cleanSKU('PROD--123')).toBe('PROD-123');
      expect(skuGenerator.cleanSKU('-PROD-123-')).toBe('PROD-123');
    });

    test('should generate SKU suggestions', async () => {
      const attributes = {
        brand: 'Samsung',
        model: 'A54',
        color: 'Black',
        category: 'Electronics'
      };

      const suggestions = await skuGenerator.generateSKUSuggestions(attributes);
      
      expect(suggestions).toBeDefined();
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions[0]).toHaveProperty('sku');
      expect(suggestions[0]).toHaveProperty('pattern');
      expect(suggestions[0]).toHaveProperty('confidence');
      expect(suggestions[0]).toHaveProperty('uniqueness');
    });

    test('should generate different SKU patterns', async () => {
      const attributes = {
        brand: 'Samsung',
        model: 'A54',
        color: 'Black',
        category: 'Electronics'
      };

      const suggestions = await skuGenerator.generateSKUSuggestions(attributes, { maxSuggestions: 5 });
      
      // Should have multiple different patterns
      const patterns = suggestions.map(s => s.pattern);
      const uniquePatterns = [...new Set(patterns)];
      expect(uniquePatterns.length).toBeGreaterThan(1);
    });

    test('should handle missing attributes gracefully', async () => {
      const attributes = {
        brand: null,
        model: null,
        color: null,
        category: null
      };

      const suggestions = await skuGenerator.generateSKUSuggestions(attributes);
      
      expect(suggestions).toBeDefined();
      expect(suggestions.length).toBeGreaterThan(0);
      // Should still generate valid SKUs even with missing attributes
      suggestions.forEach(suggestion => {
        expect(skuGenerator.validateSKU(suggestion.sku)).toBe(true);
      });
    });

    test('should calculate confidence scores correctly', () => {
      const pattern = { name: 'Brand-Model-Color', priority: 1 };
      const attributes = {
        brand: 'Samsung',
        model: 'A54',
        color: 'Black',
        category: 'Electronics'
      };

      const confidence = skuGenerator.calculateSKUConfidence('SAM-A54-BLK', pattern, attributes);
      expect(confidence).toBeGreaterThan(0);
      expect(confidence).toBeLessThanOrEqual(100);
    });

    test('should calculate uniqueness scores correctly', () => {
      const uniqueness1 = skuGenerator.calculateUniqueness('SAM-A54-BLK-12345');
      const uniqueness2 = skuGenerator.calculateUniqueness('PROD-123');
      
      expect(uniqueness1).toBeGreaterThan(uniqueness2); // Longer, more complex SKU should be more unique
    });
  });

  describe('SKUSuggestionDropdown', () => {
    test('should initialize correctly', async () => {
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null // Mock or null for testing
      };

      await skuSuggestionDropdown.initialize(mockDependencies);
      expect(skuSuggestionDropdown.isInitialized).toBe(true);
    });

    test('should generate SKU suggestions with validation', async () => {
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      const attributes = {
        brand: 'Samsung',
        model: 'A54',
        color: 'Black',
        category: 'Electronics'
      };

      const suggestions = await skuSuggestionDropdown.generateSKUSuggestions(attributes);
      
      expect(suggestions).toBeDefined();
      expect(suggestions.length).toBeGreaterThan(0);
      expect(suggestions[0]).toHaveProperty('id');
      expect(suggestions[0]).toHaveProperty('type', 'sku');
      expect(suggestions[0]).toHaveProperty('displayText');
      expect(suggestions[0]).toHaveProperty('metadata');
    });

    test('should validate SKU suggestions', async () => {
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      const suggestions = [
        { sku: 'SAM-A54-BLK', confidence: 85 },
        { sku: 'invalid-sku!', confidence: 60 },
        { sku: 'PROD-123456', confidence: 70 }
      ];

      const validatedSuggestions = await skuSuggestionDropdown.validateSuggestions(suggestions);
      
      expect(validatedSuggestions).toBeDefined();
      expect(validatedSuggestions.length).toBe(3);
      
      // First suggestion should be valid
      expect(validatedSuggestions[0].isValid).toBe(true);
      
      // Second suggestion should be invalid due to special characters
      const invalidSuggestion = validatedSuggestions.find(s => s.sku === 'invalid-sku!');
      expect(invalidSuggestion.isValid).toBe(false);
      expect(invalidSuggestion.validationIssues.length).toBeGreaterThan(0);
    });

    test('should validate individual SKUs correctly', async () => {
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      // Valid SKU
      const validResult = await skuSuggestionDropdown.validateSKU('SAM-A54-BLK');
      expect(validResult.isValid).toBe(true);
      expect(validResult.issues.length).toBe(0);

      // Invalid SKU with special characters
      const invalidResult = await skuSuggestionDropdown.validateSKU('invalid-sku!');
      expect(invalidResult.isValid).toBe(false);
      expect(invalidResult.issues.length).toBeGreaterThan(0);

      // Short SKU (should have warnings)
      const shortResult = await skuSuggestionDropdown.validateSKU('ABC');
      expect(shortResult.isValid).toBe(false); // Too short
    });

    test('should format suggestions for dropdown display', async () => {
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      const suggestions = [
        {
          id: 'test-1',
          sku: 'SAM-A54-BLK',
          pattern: 'Brand-Model-Color',
          description: 'Brand code + Model + Color code',
          confidence: 85,
          uniqueness: 90,
          isValid: true,
          validation: { isValid: true, issues: [] }
        }
      ];

      const formatted = skuSuggestionDropdown.formatSuggestionsForDropdown(suggestions);
      
      expect(formatted).toBeDefined();
      expect(formatted.length).toBe(1);
      expect(formatted[0]).toHaveProperty('id');
      expect(formatted[0]).toHaveProperty('text', 'SAM-A54-BLK');
      expect(formatted[0]).toHaveProperty('html');
      expect(formatted[0]).toHaveProperty('onClick');
    });

    test('should create suggestion HTML correctly', async () => {
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      const suggestion = {
        sku: 'SAM-A54-BLK',
        pattern: 'Brand-Model-Color',
        description: 'Brand code + Model + Color code',
        confidence: 85,
        isValid: true,
        validationIssues: []
      };

      const html = skuSuggestionDropdown.createSuggestionHTML(suggestion);
      
      expect(html).toContain('SAM-A54-BLK');
      expect(html).toContain('Brand-Model-Color');
      expect(html).toContain('85%');
      expect(html).toContain('validation-icon valid');
    });

    test('should create confidence bar HTML correctly', async () => {
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      const highConfidenceBar = skuSuggestionDropdown.createConfidenceBar(85);
      expect(highConfidenceBar).toContain('width: 85%');
      expect(highConfidenceBar).toContain('high');

      const mediumConfidenceBar = skuSuggestionDropdown.createConfidenceBar(65);
      expect(mediumConfidenceBar).toContain('width: 65%');
      expect(mediumConfidenceBar).toContain('medium');

      const lowConfidenceBar = skuSuggestionDropdown.createConfidenceBar(45);
      expect(lowConfidenceBar).toContain('width: 45%');
      expect(lowConfidenceBar).toContain('low');
    });

    test('should find SKU field correctly', async () => {
      // Create mock SKU field
      const skuInput = document.createElement('input');
      skuInput.name = 'seller-sku';
      skuInput.id = 'sku-field';
      document.body.appendChild(skuInput);

      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      const foundField = skuSuggestionDropdown.findSKUField();
      expect(foundField).toBe(skuInput);
    });

    test('should format SKU for application correctly', async () => {
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      expect(skuSuggestionDropdown.formatSKUForApplication('sam-a54-blk')).toBe('SAM-A54-BLK');
      expect(skuSuggestionDropdown.formatSKUForApplication('  PROD-123  ')).toBe('PROD-123');
    });

    test('should handle validation cache correctly', async () => {
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      // First validation should cache the result
      const result1 = await skuSuggestionDropdown.validateSKU('SAM-A54-BLK');
      expect(result1).toBeDefined();

      // Second validation should use cached result
      const result2 = await skuSuggestionDropdown.validateSKU('SAM-A54-BLK');
      expect(result2).toEqual(result1);

      // Clear cache
      skuSuggestionDropdown.clearValidationCache();
      
      // Should work after cache clear
      const result3 = await skuSuggestionDropdown.validateSKU('SAM-A54-BLK');
      expect(result3).toBeDefined();
    });
  });

  describe('Integration Tests', () => {
    test('should work together to generate and validate SKUs', async () => {
      // Create mock form with product data
      const brandInput = document.createElement('input');
      brandInput.name = 'brand';
      brandInput.value = 'Samsung';
      document.body.appendChild(brandInput);

      const modelInput = document.createElement('input');
      modelInput.name = 'model';
      modelInput.value = 'Galaxy A54';
      document.body.appendChild(modelInput);

      const colorInput = document.createElement('input');
      colorInput.name = 'color';
      colorInput.value = 'Black';
      document.body.appendChild(colorInput);

      const skuInput = document.createElement('input');
      skuInput.name = 'seller-sku';
      document.body.appendChild(skuInput);

      // Mock form field detector
      const mockFormFieldDetector = {
        getDetectedFields: () => [
          { element: brandInput, type: 'brand', confidence: 90 },
          { element: modelInput, type: 'model', confidence: 85 },
          { element: colorInput, type: 'color', confidence: 80 }
        ]
      };

      // Initialize dropdown system
      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      // Extract attributes
      const attributes = await productAttributeExtractor.extractProductAttributes(mockFormFieldDetector);
      expect(attributes.brand).toBe('Samsung');
      expect(attributes.model).toBe('Galaxy A54');
      expect(attributes.color).toBe('Black');

      // Generate SKU suggestions
      const suggestions = await skuGenerator.generateSKUSuggestions(attributes);
      expect(suggestions.length).toBeGreaterThan(0);

      // Validate suggestions
      const validatedSuggestions = await skuSuggestionDropdown.validateSuggestions(suggestions);
      expect(validatedSuggestions.length).toBeGreaterThan(0);

      // Check that at least one suggestion is valid
      const validSuggestions = validatedSuggestions.filter(s => s.isValid);
      expect(validSuggestions.length).toBeGreaterThan(0);

      // Check that SKUs contain expected elements
      const firstValidSKU = validSuggestions[0].sku;
      expect(firstValidSKU).toMatch(/SAM|SAMSUNG/i); // Should contain brand code
    });

    test('should handle edge cases gracefully', async () => {
      // Test with minimal data
      const mockFormFieldDetector = {
        getDetectedFields: () => []
      };

      const mockDependencies = {
        productAttributeExtractor: productAttributeExtractor,
        skuGenerator: skuGenerator,
        dropdownManager: null
      };

      await skuSuggestionDropdown.initialize(mockDependencies);

      // Should still work with no form data
      const attributes = await productAttributeExtractor.extractProductAttributes(mockFormFieldDetector);
      expect(attributes).toBeDefined();

      const suggestions = await skuGenerator.generateSKUSuggestions(attributes);
      expect(suggestions.length).toBeGreaterThan(0);

      // Should generate fallback SKUs
      const fallbackSKUs = suggestions.filter(s => s.pattern === 'Sequential' || s.pattern === 'Fallback');
      expect(fallbackSKUs.length).toBeGreaterThan(0);
    });
  });
});