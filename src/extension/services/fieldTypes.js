/**
 * Field Types and Interfaces for VendorCentre Form Field Detection
 * Defines the core types used for form field classification and detection
 */

/**
 * Enum for different field types that can be detected on VendorCentre pages
 */
const FieldType = {
  PRICE: 'price',
  SELLER_SKU: 'seller_sku',
  HIGHLIGHTS: 'highlights',
  SPECIFICATIONS: 'specifications',
  TITLE: 'title',
  DESCRIPTION: 'description',
  CATEGORY: 'category'
};

/**
 * Creates a DetectedField object
 * @param {HTMLElement} element - The DOM element
 * @param {string} type - Field type from FieldType enum
 * @param {Object} context - Field context information
 * @param {number} confidence - Confidence score (0-100)
 * @returns {Object} DetectedField object
 */
function createDetectedField(element, type, context, confidence) {
  return {
    element,
    type,
    context,
    confidence,
    id: generateFieldId(element, type),
    timestamp: Date.now()
  };
}

/**
 * Creates a FieldContext object
 * @param {string} section - The section/area where the field is located
 * @param {string} label - Associated label text
 * @param {string} placeholder - Placeholder text
 * @param {boolean} required - Whether the field is required
 * @param {string} currentValue - Current field value
 * @returns {Object} FieldContext object
 */
function createFieldContext(section, label, placeholder, required, currentValue) {
  return {
    section: section || '',
    label: label || '',
    placeholder: placeholder || '',
    required: required || false,
    currentValue: currentValue || ''
  };
}

/**
 * Generates a unique ID for a detected field
 * @param {HTMLElement} element - The DOM element
 * @param {string} type - Field type
 * @returns {string} Unique field ID
 */
function generateFieldId(element, type) {
  const elementId = element.id || element.name || element.className || 'unknown';
  const timestamp = Date.now();
  return `${type}_${elementId}_${timestamp}`;
}

/**
 * Field classification patterns for different field types
 */
const FieldPatterns = {
  [FieldType.PRICE]: {
    names: ['price', 'cost', 'amount', 'value', 'pricing', 'globalprice', 'global_price', 'selling_price', 'sellingprice'],
    ids: ['price', 'global-price', 'product-price', 'selling-price', 'globalprice', 'global_price', 'selling_price', 'sellingprice'],
    placeholders: ['enter price', 'price', 'amount', 'cost', 'global price', 'selling price'],
    dataAttributes: ['price', 'cost', 'amount', 'global-price', 'selling-price'],
    classes: ['price', 'cost', 'amount', 'currency', 'global-price', 'selling-price'],
    labels: ['price', 'global price', 'selling price', 'cost', 'amount', 'product price']
  },
  
  [FieldType.SELLER_SKU]: {
    names: ['sku', 'seller-sku', 'product-sku', 'item-code', 'sellersku', 'seller_sku', 'productsku', 'product_sku', 'itemcode', 'item_code'],
    ids: ['sku', 'seller-sku', 'product-sku', 'item-sku', 'sellersku', 'seller_sku', 'productsku', 'product_sku', 'itemsku', 'item_sku'],
    placeholders: ['enter sku', 'sku', 'product code', 'item code', 'seller sku', 'product sku'],
    dataAttributes: ['sku', 'product-code', 'item-code', 'seller-sku', 'product-sku'],
    classes: ['sku', 'product-code', 'item-code', 'seller-sku', 'product-sku'],
    labels: ['sku', 'seller sku', 'product sku', 'item code', 'product code']
  },
  
  [FieldType.HIGHLIGHTS]: {
    names: ['highlights', 'features', 'key-features', 'benefits', 'keyfeatures', 'key_features', 'producthighlights', 'product_highlights', 'highlight'],
    ids: ['highlights', 'product-highlights', 'key-features', 'keyfeatures', 'key_features', 'producthighlights', 'product_highlights', 'highlight'],
    placeholders: ['enter highlights', 'key features', 'product benefits', 'highlights', 'product highlights'],
    dataAttributes: ['highlights', 'features', 'benefits', 'key-features', 'product-highlights'],
    classes: ['highlights', 'features', 'benefits', 'key-features', 'product-highlights'],
    labels: ['highlights', 'key features', 'product highlights', 'benefits', 'features']
  },
  
  [FieldType.SPECIFICATIONS]: {
    names: ['specifications', 'specs', 'details', 'attributes', 'specification', 'productspecs', 'product_specs', 'productdetails', 'product_details'],
    ids: ['specifications', 'product-specs', 'details', 'specification', 'productspecs', 'product_specs', 'productdetails', 'product_details'],
    placeholders: ['enter specifications', 'product details', 'specs', 'specifications', 'product specifications'],
    dataAttributes: ['specifications', 'specs', 'details', 'product-specs', 'product-details'],
    classes: ['specifications', 'specs', 'details', 'product-specs', 'product-details'],
    labels: ['specifications', 'product specifications', 'details', 'specs', 'specification']
  },
  
  [FieldType.TITLE]: {
    names: ['title', 'name', 'product-name', 'product-title'],
    ids: ['title', 'product-title', 'product-name'],
    placeholders: ['enter title', 'product name', 'title'],
    dataAttributes: ['title', 'name', 'product-name'],
    classes: ['title', 'product-name', 'name'],
    labels: ['title', 'product title', 'product name', 'name']
  },
  
  [FieldType.DESCRIPTION]: {
    names: ['description', 'desc', 'product-description', 'details'],
    ids: ['description', 'product-description', 'desc'],
    placeholders: ['enter description', 'product description', 'describe your product'],
    dataAttributes: ['description', 'desc', 'product-desc'],
    classes: ['description', 'desc', 'product-desc'],
    labels: ['description', 'product description', 'details']
  },
  
  [FieldType.CATEGORY]: {
    names: ['category', 'product-category', 'item-category', 'type'],
    ids: ['category', 'product-category', 'item-category', 'category-select'],
    placeholders: ['select category', 'choose category', 'product category'],
    dataAttributes: ['category', 'product-category', 'item-type'],
    classes: ['category', 'product-category', 'category-select'],
    labels: ['category', 'product category', 'item category', 'type']
  }
};

/**
 * Validates a detected field object
 * @param {Object} detectedField - The detected field to validate
 * @returns {boolean} True if valid, false otherwise
 */
function validateDetectedField(detectedField) {
  if (!detectedField || typeof detectedField !== 'object') {
    return false;
  }
  
  const requiredProps = ['element', 'type', 'context', 'confidence', 'id'];
  for (const prop of requiredProps) {
    if (!(prop in detectedField)) {
      return false;
    }
  }
  
  // Validate element is a DOM element (works in both browser and JSDOM)
  if (!detectedField.element || 
      !detectedField.element.tagName || 
      typeof detectedField.element.tagName !== 'string') {
    return false;
  }
  
  // Validate type is valid FieldType
  if (!Object.values(FieldType).includes(detectedField.type)) {
    return false;
  }
  
  // Validate confidence is number between 0 and 100
  if (typeof detectedField.confidence !== 'number' || 
      detectedField.confidence < 0 || 
      detectedField.confidence > 100) {
    return false;
  }
  
  return true;
}

/**
 * Gets field patterns for a specific field type
 * @param {string} fieldType - The field type from FieldType enum
 * @returns {Object|null} Field patterns or null if not found
 */
function getFieldPatterns(fieldType) {
  return FieldPatterns[fieldType] || null;
}

/**
 * Gets all available field types
 * @returns {Array<string>} Array of field type values
 */
function getAllFieldTypes() {
  return Object.values(FieldType);
}

// Export the types and utility functions
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment
  module.exports = {
    FieldType,
    FieldPatterns,
    createDetectedField,
    createFieldContext,
    generateFieldId,
    validateDetectedField,
    getFieldPatterns,
    getAllFieldTypes
  };
} else {
  // Browser environment
  window.FieldTypes = {
    FieldType,
    FieldPatterns,
    createDetectedField,
    createFieldContext,
    generateFieldId,
    validateDetectedField,
    getFieldPatterns,
    getAllFieldTypes
  };
}