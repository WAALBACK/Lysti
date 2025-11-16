/**
 * VendorCentre Form Field Detector Service
 * Automatically detects and classifies form fields on VendorCentre pages
 */

// Field types and utilities will be initialized in constructor

/**
 * FormFieldDetector class for detecting and classifying form fields
 */
class FormFieldDetector {
  constructor(fieldTypesModule = null) {
    this.detectedFields = new Map();
    this.observers = [];
    this.isMonitoring = false;
    this.debounceTimeout = null;
    this.debounceDelay = 300; // ms
    
    // Initialize field types and patterns
    this.initializeFieldTypes(fieldTypesModule);
    
    // Bind methods to maintain context
    this.handleMutation = this.handleMutation.bind(this);
    this.debouncedFieldScan = this.debouncedFieldScan.bind(this);
  }

  /**
   * Initialize field types and patterns
   * @param {Object} fieldTypesModule - Optional field types module
   */
  initializeFieldTypes(fieldTypesModule) {
    if (fieldTypesModule) {
      this.FieldType = fieldTypesModule.FieldType;
      this.FieldPatterns = fieldTypesModule.FieldPatterns;
      this.createDetectedField = fieldTypesModule.createDetectedField;
      this.createFieldContext = fieldTypesModule.createFieldContext;
      this.validateDetectedField = fieldTypesModule.validateDetectedField;
      this.getFieldPatterns = fieldTypesModule.getFieldPatterns;
    } else if (typeof window !== 'undefined' && window.FieldTypes) {
      const { FieldType: FT, FieldPatterns: FP, createDetectedField: CDF, createFieldContext: CFC, validateDetectedField: VDF, getFieldPatterns: GFP } = window.FieldTypes;
      this.FieldType = FT;
      this.FieldPatterns = FP;
      this.createDetectedField = CDF;
      this.createFieldContext = CFC;
      this.validateDetectedField = VDF;
      this.getFieldPatterns = GFP;
    } else if (typeof require !== 'undefined') {
      try {
        const { FieldType: FT, FieldPatterns: FP, createDetectedField: CDF, createFieldContext: CFC, validateDetectedField: VDF, getFieldPatterns: GFP } = require('./fieldTypes.js');
        this.FieldType = FT;
        this.FieldPatterns = FP;
        this.createDetectedField = CDF;
        this.createFieldContext = CFC;
        this.validateDetectedField = VDF;
        this.getFieldPatterns = GFP;
      } catch (error) {
        console.error('[FormFieldDetector] Failed to load field types:', error);
      }
    }
  }

  /**
   * Detects all form fields on the current page
   * @returns {Promise<Array>} Array of DetectedField objects
   */
  async detectFields() {
    try {
      console.log('[FormFieldDetector] Starting field detection...');
      
      const detectedFields = [];
      const formElements = this.getAllFormElements();
      
      console.log(`[FormFieldDetector] Found ${formElements.length} form elements to analyze`);
      
      for (const element of formElements) {
        const fieldType = this.classifyField(element);
        if (fieldType) {
          const context = this.extractFieldContext(element);
          const confidence = this.calculateConfidence(element, fieldType);
          
          const detectedField = this.createDetectedField(element, fieldType, context, confidence);
          
          if (this.validateDetectedField(detectedField)) {
            detectedFields.push(detectedField);
            this.detectedFields.set(detectedField.id, detectedField);
            console.log(`[FormFieldDetector] Detected ${fieldType} field with confidence ${confidence}%`);
          }
        }
      }
      
      console.log(`[FormFieldDetector] Detection complete. Found ${detectedFields.length} classified fields`);
      return detectedFields;
      
    } catch (error) {
      console.error('[FormFieldDetector] Error during field detection:', error);
      return [];
    }
  }

  /**
   * Monitors dynamic changes to the page and detects new form fields
   */
  monitorDynamicChanges() {
    if (this.isMonitoring) {
      console.log('[FormFieldDetector] Already monitoring dynamic changes');
      return;
    }
    
    try {
      console.log('[FormFieldDetector] Starting dynamic content monitoring...');
      
      // Check if MutationObserver is available
      if (typeof MutationObserver === 'undefined') {
        console.warn('[FormFieldDetector] MutationObserver not available');
        return;
      }
      
      // Create MutationObserver for DOM changes
      const observer = new MutationObserver(this.handleMutation);
      
      // Configure observer to watch for added nodes and attribute changes
      const config = {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ['id', 'name', 'class', 'placeholder', 'type', 'data-*']
      };
      
      // Start observing
      observer.observe(document.body, config);
      this.observers.push(observer);
      
      this.isMonitoring = true;
      console.log('[FormFieldDetector] Dynamic monitoring started');
      
    } catch (error) {
      console.error('[FormFieldDetector] Error starting dynamic monitoring:', error);
    }
  }

  /**
   * Classifies a form field element by type
   * @param {HTMLElement} element - The form element to classify
   * @returns {string|null} FieldType or null if not classifiable
   */
  classifyField(element) {
    if (!element || !(element instanceof HTMLElement)) {
      return null;
    }
    
    // Skip non-form elements
    if (!this.isFormElement(element)) {
      return null;
    }
    
    // Try to classify using multiple strategies
    const strategies = [
      () => this.classifyByName(element),
      () => this.classifyById(element),
      () => this.classifyByPlaceholder(element),
      () => this.classifyByDataAttributes(element),
      () => this.classifyByClass(element),
      () => this.classifyByLabel(element),
      () => this.classifyByContext(element)
    ];
    
    for (const strategy of strategies) {
      const result = strategy();
      if (result) {
        return result;
      }
    }
    
    return null;
  }

  /**
   * Gets all form elements on the page
   * @returns {Array<HTMLElement>} Array of form elements
   */
  getAllFormElements() {
    const selectors = [
      'input[type="text"]',
      'input[type="number"]',
      'input[type="email"]',
      'input[type="tel"]',
      'input:not([type])',
      'textarea',
      'select'
    ];
    
    const elements = [];
    for (const selector of selectors) {
      const found = document.querySelectorAll(selector);
      elements.push(...Array.from(found));
    }
    
    return elements;
  }

  /**
   * Checks if an element is a form element
   * @param {HTMLElement} element - Element to check
   * @returns {boolean} True if it's a form element
   */
  isFormElement(element) {
    if (!element || !element.tagName) return false;
    const formTags = ['INPUT', 'TEXTAREA', 'SELECT'];
    return formTags.includes(element.tagName.toUpperCase());
  }

  /**
   * Classifies field by name attribute
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} FieldType or null
   */
  classifyByName(element) {
    const name = (element.name || '').toLowerCase();
    if (!name) return null;
    
    if (!this.FieldPatterns) {
      return null;
    }
    
    for (const [fieldType, patterns] of Object.entries(this.FieldPatterns)) {
      if (patterns.names.some(pattern => name.includes(pattern))) {
        return fieldType;
      }
    }
    
    return null;
  }

  /**
   * Classifies field by id attribute
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} FieldType or null
   */
  classifyById(element) {
    const id = (element.id || '').toLowerCase();
    if (!id) return null;
    
    for (const [fieldType, patterns] of Object.entries(this.FieldPatterns)) {
      if (patterns.ids.some(pattern => id.includes(pattern))) {
        return fieldType;
      }
    }
    
    return null;
  }

  /**
   * Classifies field by placeholder attribute
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} FieldType or null
   */
  classifyByPlaceholder(element) {
    const placeholder = (element.placeholder || '').toLowerCase();
    if (!placeholder) return null;
    
    for (const [fieldType, patterns] of Object.entries(this.FieldPatterns)) {
      if (patterns.placeholders.some(pattern => placeholder.includes(pattern))) {
        return fieldType;
      }
    }
    
    return null;
  }

  /**
   * Classifies field by data attributes
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} FieldType or null
   */
  classifyByDataAttributes(element) {
    const dataAttrs = Array.from(element.attributes)
      .filter(attr => attr.name.startsWith('data-'))
      .map(attr => attr.name.toLowerCase());
    
    if (dataAttrs.length === 0) return null;
    
    for (const [fieldType, patterns] of Object.entries(this.FieldPatterns)) {
      for (const dataAttr of dataAttrs) {
        if (patterns.dataAttributes.some(pattern => dataAttr.includes(pattern))) {
          return fieldType;
        }
      }
    }
    
    return null;
  }

  /**
   * Classifies field by class attribute
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} FieldType or null
   */
  classifyByClass(element) {
    const className = (element.className || '').toLowerCase();
    if (!className) return null;
    
    for (const [fieldType, patterns] of Object.entries(this.FieldPatterns)) {
      if (patterns.classes.some(pattern => className.includes(pattern))) {
        return fieldType;
      }
    }
    
    return null;
  }

  /**
   * Classifies field by associated label
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} FieldType or null
   */
  classifyByLabel(element) {
    const label = this.findAssociatedLabel(element);
    if (!label) return null;
    
    const labelText = label.textContent.toLowerCase();
    
    for (const [fieldType, patterns] of Object.entries(this.FieldPatterns)) {
      if (patterns.labels.some(pattern => labelText.includes(pattern))) {
        return fieldType;
      }
    }
    
    return null;
  }

  /**
   * Classifies field by surrounding context
   * @param {HTMLElement} element - The element to classify
   * @returns {string|null} FieldType or null
   */
  classifyByContext(element) {
    const contextText = this.getContextText(element).toLowerCase();
    if (!contextText) return null;
    
    // Look for context clues in surrounding text
    if (contextText.includes('price') || contextText.includes('cost')) {
      return this.FieldType.PRICE;
    }
    if (contextText.includes('sku') || contextText.includes('product code')) {
      return this.FieldType.SELLER_SKU;
    }
    if (contextText.includes('highlight') || contextText.includes('feature')) {
      return this.FieldType.HIGHLIGHTS;
    }
    if (contextText.includes('specification') || contextText.includes('detail')) {
      return this.FieldType.SPECIFICATIONS;
    }
    if (contextText.includes('title') || contextText.includes('name')) {
      return this.FieldType.TITLE;
    }
    if (contextText.includes('description')) {
      return this.FieldType.DESCRIPTION;
    }
    if (contextText.includes('category') || contextText.includes('type') || contextText.includes('classification')) {
      return this.FieldType.CATEGORY;
    }
    
    return null;
  }

  /**
   * Finds the associated label for a form element
   * @param {HTMLElement} element - The form element
   * @returns {HTMLElement|null} Associated label or null
   */
  findAssociatedLabel(element) {
    // Try label[for] association
    if (element.id) {
      const label = document.querySelector(`label[for="${element.id}"]`);
      if (label) return label;
    }
    
    // Try parent label
    let parent = element.parentElement;
    while (parent && parent.tagName !== 'BODY') {
      if (parent.tagName === 'LABEL') {
        return parent;
      }
      parent = parent.parentElement;
    }
    
    // Try sibling labels
    const siblings = Array.from(element.parentElement?.children || []);
    for (const sibling of siblings) {
      if (sibling.tagName === 'LABEL') {
        return sibling;
      }
    }
    
    return null;
  }

  /**
   * Gets context text around an element
   * @param {HTMLElement} element - The element
   * @returns {string} Context text
   */
  getContextText(element) {
    const contextElements = [];
    
    // Get parent container text
    let parent = element.parentElement;
    if (parent) {
      contextElements.push(parent.textContent || '');
    }
    
    // Get sibling text
    const siblings = Array.from(element.parentElement?.children || []);
    for (const sibling of siblings) {
      if (sibling !== element && sibling.textContent) {
        contextElements.push(sibling.textContent);
      }
    }
    
    return contextElements.join(' ').trim();
  }

  /**
   * Extracts context information for a field
   * @param {HTMLElement} element - The form element
   * @returns {Object} FieldContext object
   */
  extractFieldContext(element) {
    const section = this.findFieldSection(element);
    const label = this.findAssociatedLabel(element);
    const labelText = label ? label.textContent.trim() : '';
    const placeholder = element.placeholder || '';
    const required = element.required || element.hasAttribute('required');
    const currentValue = element.value || '';
    
    return this.createFieldContext(section, labelText, placeholder, required, currentValue);
  }

  /**
   * Finds the section/area where a field is located
   * @param {HTMLElement} element - The form element
   * @returns {string} Section name
   */
  findFieldSection(element) {
    let parent = element.parentElement;
    
    while (parent && parent.tagName !== 'BODY') {
      // Look for section indicators
      const className = parent.className || '';
      const id = parent.id || '';
      
      if (className.includes('section') || className.includes('group') || 
          id.includes('section') || id.includes('group')) {
        return className || id;
      }
      
      // Look for heading elements
      const heading = parent.querySelector('h1, h2, h3, h4, h5, h6');
      if (heading) {
        return heading.textContent.trim();
      }
      
      parent = parent.parentElement;
    }
    
    return 'unknown';
  }

  /**
   * Calculates confidence score for field classification
   * @param {HTMLElement} element - The form element
   * @param {string} fieldType - The classified field type
   * @returns {number} Confidence score (0-100)
   */
  calculateConfidence(element, fieldType) {
    let confidence = 0;
    const patterns = this.getFieldPatterns(fieldType);
    
    if (!patterns) return 0;
    
    // Check each classification method and add confidence points
    if (this.classifyByName(element) === fieldType) confidence += 25;
    if (this.classifyById(element) === fieldType) confidence += 25;
    if (this.classifyByPlaceholder(element) === fieldType) confidence += 20;
    if (this.classifyByDataAttributes(element) === fieldType) confidence += 15;
    if (this.classifyByClass(element) === fieldType) confidence += 10;
    if (this.classifyByLabel(element) === fieldType) confidence += 20;
    if (this.classifyByContext(element) === fieldType) confidence += 10;
    
    // Bonus points for exact matches
    const name = (element.name || '').toLowerCase();
    const id = (element.id || '').toLowerCase();
    
    if (patterns.names.includes(name)) confidence += 15;
    if (patterns.ids.includes(id)) confidence += 15;
    
    return Math.min(confidence, 100);
  }

  /**
   * Handles MutationObserver events
   * @param {Array} mutations - Array of MutationRecord objects
   */
  handleMutation(mutations) {
    let shouldRescan = false;
    
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        // Check if new form elements were added
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (this.isFormElement(node) || node.querySelector('input, textarea, select')) {
              shouldRescan = true;
              break;
            }
          }
        }
        
        // Check if form elements were removed
        for (const node of mutation.removedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            if (this.isFormElement(node)) {
              this.cleanupRemovedField(node);
            }
          }
        }
      } else if (mutation.type === 'attributes') {
        // Check if attributes changed on form elements
        if (this.isFormElement(mutation.target)) {
          shouldRescan = true;
        }
      }
    }
    
    if (shouldRescan) {
      this.debouncedFieldScan();
    }
  }

  /**
   * Debounced field scanning to avoid excessive processing
   */
  debouncedFieldScan() {
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }
    
    this.debounceTimeout = setTimeout(async () => {
      console.log('[FormFieldDetector] Rescanning fields due to DOM changes...');
      await this.detectFields();
    }, this.debounceDelay);
  }

  /**
   * Cleans up data for removed form fields
   * @param {HTMLElement} element - The removed element
   */
  cleanupRemovedField(element) {
    // Find and remove from detected fields
    for (const [id, field] of this.detectedFields.entries()) {
      if (field.element === element) {
        this.detectedFields.delete(id);
        console.log(`[FormFieldDetector] Cleaned up removed field: ${id}`);
        break;
      }
    }
  }

  /**
   * Stops monitoring dynamic changes and cleans up
   */
  stopMonitoring() {
    console.log('[FormFieldDetector] Stopping dynamic monitoring...');
    
    // Disconnect all observers
    for (const observer of this.observers) {
      observer.disconnect();
    }
    this.observers = [];
    
    // Clear debounce timeout
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
      this.debounceTimeout = null;
    }
    
    this.isMonitoring = false;
    console.log('[FormFieldDetector] Dynamic monitoring stopped');
  }

  /**
   * Gets all currently detected fields
   * @returns {Array} Array of DetectedField objects
   */
  getDetectedFields() {
    return Array.from(this.detectedFields.values());
  }

  /**
   * Gets detected fields by type
   * @param {string} fieldType - The field type to filter by
   * @returns {Array} Array of DetectedField objects
   */
  getFieldsByType(fieldType) {
    return this.getDetectedFields().filter(field => field.type === fieldType);
  }

  /**
   * Clears all detected fields
   */
  clearDetectedFields() {
    this.detectedFields.clear();
    console.log('[FormFieldDetector] Cleared all detected fields');
  }

  /**
   * Destroys the detector and cleans up all resources
   */
  destroy() {
    console.log('[FormFieldDetector] Destroying detector...');
    this.stopMonitoring();
    this.clearDetectedFields();
  }
}

// Export the class
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment
  module.exports = FormFieldDetector;
} else {
  // Browser environment
  window.FormFieldDetector = FormFieldDetector;
}