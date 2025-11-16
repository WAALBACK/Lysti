/**
 * Tests for Form Field Detection System
 * Tests the FormFieldDetector and DynamicContentMonitor services
 */

// Add polyfills for Node.js environment
global.TextEncoder = require('util').TextEncoder;
global.TextDecoder = require('util').TextDecoder;

// Mock DOM environment for testing
const { JSDOM } = require('jsdom');
const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.window = dom.window;
global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement;
global.Node = dom.window.Node;
global.MutationObserver = dom.window.MutationObserver;
global.IntersectionObserver = dom.window.IntersectionObserver;
global.ResizeObserver = dom.window.ResizeObserver;

// Import the modules
const fieldTypesModule = require('../src/extension/services/fieldTypes.js');
const { FieldType, FieldPatterns, createDetectedField, createFieldContext, validateDetectedField } = fieldTypesModule;

// Make sure the modules are available globally for the FormFieldDetector
global.FieldTypes = fieldTypesModule;

const FormFieldDetector = require('../src/extension/services/formFieldDetector.js');
const DynamicContentMonitor = require('../src/extension/services/dynamicContentMonitor.js');

describe('Field Types and Utilities', () => {
  test('FieldType enum contains all expected types', () => {
    expect(FieldType.PRICE).toBe('price');
    expect(FieldType.SELLER_SKU).toBe('seller_sku');
    expect(FieldType.HIGHLIGHTS).toBe('highlights');
    expect(FieldType.SPECIFICATIONS).toBe('specifications');
    expect(FieldType.TITLE).toBe('title');
    expect(FieldType.DESCRIPTION).toBe('description');
  });

  test('createDetectedField creates valid field object', () => {
    const element = document.createElement('input');
    element.type = 'text';
    element.name = 'price';
    
    const context = createFieldContext('pricing', 'Price', 'Enter price', true, '100');
    const field = createDetectedField(element, FieldType.PRICE, context, 85);
    
    expect(field.element).toBe(element);
    expect(field.type).toBe(FieldType.PRICE);
    expect(field.context).toBe(context);
    expect(field.confidence).toBe(85);
    expect(field.id).toContain('price');
    expect(field.timestamp).toBeGreaterThan(0);
  });

  test('validateDetectedField validates correctly', () => {
    const element = document.createElement('input');
    const context = createFieldContext('test', 'Test', '', false, '');
    const validField = createDetectedField(element, FieldType.PRICE, context, 50);
    
    expect(validateDetectedField(validField)).toBe(true);
    expect(validateDetectedField(null)).toBe(false);
    expect(validateDetectedField({})).toBe(false);
    
    const invalidField = { ...validField, confidence: 150 };
    expect(validateDetectedField(invalidField)).toBe(false);
  });

  test('FieldPatterns contains patterns for all field types', () => {
    Object.values(FieldType).forEach(fieldType => {
      expect(FieldPatterns[fieldType]).toBeDefined();
      expect(FieldPatterns[fieldType].names).toBeInstanceOf(Array);
      expect(FieldPatterns[fieldType].ids).toBeInstanceOf(Array);
      expect(FieldPatterns[fieldType].placeholders).toBeInstanceOf(Array);
    });
  });
});

describe('FormFieldDetector', () => {
  let detector;
  
  beforeEach(() => {
    detector = new FormFieldDetector(fieldTypesModule);
    document.body.innerHTML = '';
  });
  
  afterEach(() => {
    if (detector) {
      detector.destroy();
    }
  });

  test('constructor initializes correctly', () => {
    expect(detector.detectedFields).toBeInstanceOf(Map);
    expect(detector.observers).toBeInstanceOf(Array);
    expect(detector.isMonitoring).toBe(false);
  });

  test('detectFields finds and classifies form elements', async () => {
    // Create test form elements
    document.body.innerHTML = `
      <form>
        <input type="text" name="price" placeholder="Enter price" />
        <input type="text" id="seller-sku" placeholder="Enter SKU" />
        <textarea name="highlights" placeholder="Enter highlights"></textarea>
        <input type="text" class="title" placeholder="Product title" />
      </form>
    `;
    
    const fields = await detector.detectFields();
    
    expect(fields.length).toBeGreaterThan(0);
    
    // Check that different field types were detected
    const fieldTypes = fields.map(f => f.type);
    expect(fieldTypes).toContain(FieldType.PRICE);
    expect(fieldTypes).toContain(FieldType.SELLER_SKU);
    expect(fieldTypes).toContain(FieldType.HIGHLIGHTS);
    expect(fieldTypes).toContain(FieldType.TITLE);
  });

  test('classifyField correctly identifies field types', () => {
    // Test price field
    const priceInput = document.createElement('input');
    priceInput.type = 'text';
    priceInput.name = 'price';
    expect(detector.classifyField(priceInput)).toBe(FieldType.PRICE);
    
    // Test SKU field
    const skuInput = document.createElement('input');
    skuInput.id = 'seller-sku';
    expect(detector.classifyField(skuInput)).toBe(FieldType.SELLER_SKU);
    
    // Test highlights field
    const highlightsTextarea = document.createElement('textarea');
    highlightsTextarea.placeholder = 'Enter highlights';
    expect(detector.classifyField(highlightsTextarea)).toBe(FieldType.HIGHLIGHTS);
    
    // Test non-form element
    const div = document.createElement('div');
    expect(detector.classifyField(div)).toBe(null);
  });

  test('calculateConfidence returns appropriate scores', () => {
    const element = document.createElement('input');
    element.name = 'price';
    element.id = 'price';
    element.placeholder = 'Enter price';
    
    const confidence = detector.calculateConfidence(element, FieldType.PRICE);
    expect(confidence).toBeGreaterThan(50);
    expect(confidence).toBeLessThanOrEqual(100);
  });

  test('extractFieldContext extracts correct context', () => {
    document.body.innerHTML = `
      <div class="pricing-section">
        <label for="price">Product Price</label>
        <input type="text" id="price" name="price" placeholder="Enter price" required />
      </div>
    `;
    
    const element = document.getElementById('price');
    const context = detector.extractFieldContext(element);
    
    expect(context.label).toBe('Product Price');
    expect(context.placeholder).toBe('Enter price');
    expect(context.required).toBe(true);
    expect(context.section).toContain('pricing-section');
  });

  test('getFieldsByType filters correctly', async () => {
    document.body.innerHTML = `
      <form>
        <input type="text" name="price" />
        <input type="text" name="another-price" />
        <input type="text" name="sku" />
      </form>
    `;
    
    await detector.detectFields();
    const priceFields = detector.getFieldsByType(FieldType.PRICE);
    
    expect(priceFields.length).toBeGreaterThan(0);
    priceFields.forEach(field => {
      expect(field.type).toBe(FieldType.PRICE);
    });
  });

  test('monitorDynamicChanges starts monitoring', () => {
    detector.monitorDynamicChanges();
    expect(detector.isMonitoring).toBe(true);
    expect(detector.observers.length).toBeGreaterThan(0);
  });

  test('stopMonitoring cleans up correctly', () => {
    detector.monitorDynamicChanges();
    detector.stopMonitoring();
    
    expect(detector.isMonitoring).toBe(false);
    expect(detector.observers.length).toBe(0);
  });
});

describe('DynamicContentMonitor', () => {
  let monitor;
  let callbackSpy;
  
  beforeEach(() => {
    monitor = new DynamicContentMonitor({ debounceDelay: 50 });
    callbackSpy = jest.fn();
    document.body.innerHTML = '';
  });
  
  afterEach(() => {
    if (monitor) {
      monitor.destroy();
    }
  });

  test('constructor initializes with default options', () => {
    expect(monitor.options.debounceDelay).toBe(50);
    expect(monitor.isMonitoring).toBe(false);
    expect(monitor.callbacks).toBeInstanceOf(Set);
    expect(monitor.observers).toBeInstanceOf(Array);
  });

  test('startMonitoring accepts callback and starts monitoring', () => {
    const result = monitor.startMonitoring(callbackSpy);
    
    expect(result).toBe(true);
    expect(monitor.isMonitoring).toBe(true);
    expect(monitor.callbacks.has(callbackSpy)).toBe(true);
    expect(monitor.observers.length).toBeGreaterThan(0);
  });

  test('startMonitoring rejects invalid callback', () => {
    const result = monitor.startMonitoring('not a function');
    expect(result).toBe(false);
  });

  test('addCallback and removeCallback work correctly', () => {
    const callback1 = jest.fn();
    const callback2 = jest.fn();
    
    expect(monitor.addCallback(callback1)).toBe(true);
    expect(monitor.addCallback(callback2)).toBe(true);
    expect(monitor.callbacks.size).toBe(2);
    
    expect(monitor.removeCallback(callback1)).toBe(true);
    expect(monitor.callbacks.size).toBe(1);
    
    expect(monitor.removeCallback(callback1)).toBe(false); // Already removed
  });

  test('isFormElement correctly identifies form elements', () => {
    const input = document.createElement('input');
    const textarea = document.createElement('textarea');
    const select = document.createElement('select');
    const div = document.createElement('div');
    
    expect(monitor.isFormElement(input)).toBe(true);
    expect(monitor.isFormElement(textarea)).toBe(true);
    expect(monitor.isFormElement(select)).toBe(true);
    expect(monitor.isFormElement(div)).toBe(false);
  });

  test('getStats returns monitoring statistics', () => {
    const stats = monitor.getStats();
    
    expect(stats).toHaveProperty('isMonitoring');
    expect(stats).toHaveProperty('observerCount');
    expect(stats).toHaveProperty('callbackCount');
    expect(stats).toHaveProperty('retryCount');
  });

  test('pauseMonitoring and resumeMonitoring work correctly', () => {
    monitor.startMonitoring(callbackSpy);
    expect(monitor.isMonitoring).toBe(true);
    
    monitor.pauseMonitoring();
    expect(monitor.isMonitoring).toBe(false);
    
    monitor.resumeMonitoring();
    expect(monitor.isMonitoring).toBe(true);
  });

  test('triggerCallbacks manually executes callbacks', async () => {
    monitor.addCallback(callbackSpy);
    monitor.triggerCallbacks('test');
    
    // Wait for async execution
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(callbackSpy).toHaveBeenCalledWith(
      expect.objectContaining({
        triggerType: 'manual',
        details: { reason: 'test' }
      })
    );
  });

  test('stopMonitoring cleans up all resources', () => {
    monitor.startMonitoring(callbackSpy);
    monitor.stopMonitoring();
    
    expect(monitor.isMonitoring).toBe(false);
    expect(monitor.observers.length).toBe(0);
    expect(monitor.callbacks.size).toBe(0);
  });
});

describe('Integration Tests', () => {
  let detector;
  let monitor;
  
  beforeEach(() => {
    detector = new FormFieldDetector();
    monitor = new DynamicContentMonitor({ debounceDelay: 50 });
    document.body.innerHTML = '';
  });
  
  afterEach(() => {
    if (detector) detector.destroy();
    if (monitor) monitor.destroy();
  });

  test('detector and monitor work together', async () => {
    const callback = jest.fn(async () => {
      await detector.detectFields();
    });
    
    monitor.startMonitoring(callback);
    
    // Add initial form
    document.body.innerHTML = `
      <form>
        <input type="text" name="price" />
      </form>
    `;
    
    await detector.detectFields();
    expect(detector.getDetectedFields().length).toBe(1);
    
    // Simulate dynamic content addition
    const newInput = document.createElement('input');
    newInput.name = 'sku';
    newInput.type = 'text';
    document.querySelector('form').appendChild(newInput);
    
    // Wait for debounced callback
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(callback).toHaveBeenCalled();
  });

  test('system handles complex form structures', async () => {
    document.body.innerHTML = `
      <div class="product-form">
        <section class="pricing-section">
          <label for="global-price">Global Price</label>
          <input type="number" id="global-price" name="price" placeholder="Enter price in USD" required />
        </section>
        
        <section class="product-details">
          <label for="seller-sku">Seller SKU</label>
          <input type="text" id="seller-sku" name="sku" placeholder="Enter unique SKU" />
          
          <label for="product-title">Product Title</label>
          <input type="text" id="product-title" name="title" placeholder="Enter product title" />
          
          <label for="highlights">Key Features</label>
          <textarea id="highlights" name="highlights" placeholder="Enter key product highlights"></textarea>
        </section>
      </div>
    `;
    
    const fields = await detector.detectFields();
    
    expect(fields.length).toBe(4);
    
    const fieldTypes = fields.map(f => f.type);
    expect(fieldTypes).toContain(FieldType.PRICE);
    expect(fieldTypes).toContain(FieldType.SELLER_SKU);
    expect(fieldTypes).toContain(FieldType.TITLE);
    expect(fieldTypes).toContain(FieldType.HIGHLIGHTS);
    
    // Check confidence scores
    fields.forEach(field => {
      expect(field.confidence).toBeGreaterThan(0);
      expect(field.confidence).toBeLessThanOrEqual(100);
    });
    
    // Check context extraction
    const priceField = fields.find(f => f.type === FieldType.PRICE);
    expect(priceField.context.label).toBe('Global Price');
    expect(priceField.context.required).toBe(true);
    expect(priceField.context.section).toContain('pricing-section');
  });
});

describe('Error Handling', () => {
  test('FormFieldDetector handles invalid elements gracefully', () => {
    const detector = new FormFieldDetector();
    
    expect(detector.classifyField(null)).toBe(null);
    expect(detector.classifyField(undefined)).toBe(null);
    expect(detector.classifyField({})).toBe(null);
    
    detector.destroy();
  });

  test('DynamicContentMonitor handles callback errors', async () => {
    const monitor = new DynamicContentMonitor({ debounceDelay: 10, maxRetries: 1 });
    const errorCallback = jest.fn(() => {
      throw new Error('Test error');
    });
    
    monitor.addCallback(errorCallback);
    monitor.triggerCallbacks('test');
    
    // Wait for execution and retry
    await new Promise(resolve => setTimeout(resolve, 100));
    
    expect(errorCallback).toHaveBeenCalled();
    
    monitor.destroy();
  });

  test('validateDetectedField catches invalid fields', () => {
    expect(validateDetectedField(null)).toBe(false);
    expect(validateDetectedField(undefined)).toBe(false);
    expect(validateDetectedField({})).toBe(false);
    expect(validateDetectedField({ element: 'not an element' })).toBe(false);
    expect(validateDetectedField({ 
      element: document.createElement('div'),
      type: 'invalid_type',
      context: {},
      confidence: 50,
      id: 'test'
    })).toBe(false);
  });
});