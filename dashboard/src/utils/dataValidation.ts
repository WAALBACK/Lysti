import { 
  ValidationRule, 
  ValidationResult, 
  ValidationError, 
  ValidationWarning,
  VendorCenterData,
  MarketplaceData,
  MarketplaceProduct,
  JumiaRegion,
  JUMIA_CURRENCIES
} from '@/types/scraped-data';

export class DataValidator {
  private errors: ValidationError[] = [];
  private warnings: ValidationWarning[] = [];
  private results: ValidationResult[] = [];

  // Main validation methods
  validateVendorCenterData(data: any): { isValid: boolean; errors: ValidationError[]; warnings: ValidationWarning[]; results: ValidationResult[] } {
    this.reset();
    
    const rules: ValidationRule[] = [
      { field: 'userId', rule: 'required' },
      { field: 'orders', rule: 'array' },
      { field: 'products', rule: 'array' },
      { field: 'scrapedAt', rule: 'date' }
    ];

    // Validate basic structure
    this.validateRequired(data, 'userId');
    this.validateArray(data, 'orders');
    this.validateArray(data, 'products');
    this.validateDate(data, 'scrapedAt');

    // Validate orders array
    if (Array.isArray(data.orders)) {
      data.orders.forEach((order: any, index: number) => {
        this.validateOrderData(order, index);
      });
    }

    // Validate products array
    if (Array.isArray(data.products)) {
      data.products.forEach((product: any, index: number) => {
        this.validateVendorCenterProduct(product, index);
      });
    }

    // Validate promotions if present
    if (data.promotions) {
      this.validatePromotionsData(data.promotions);
    }

    return {
      isValid: this.errors.length === 0,
      errors: this.errors,
      warnings: this.warnings,
      results: this.results
    };
  }

  validateMarketplaceData(data: any): { isValid: boolean; errors: ValidationError[]; warnings: ValidationWarning[]; results: ValidationResult[] } {
    this.reset();

    // Validate basic structure
    this.validateRequired(data, 'region');
    this.validateRequired(data, 'domain');
    this.validateArray(data, 'products');
    this.validateDate(data, 'scrapedAt');

    // Validate region
    if (data.region) {
      this.validateJumiaRegion(data.region);
    }

    // Validate products array
    if (Array.isArray(data.products)) {
      data.products.forEach((product: any, index: number) => {
        this.validateMarketplaceProduct(product, index);
      });
    }

    return {
      isValid: this.errors.length === 0,
      errors: this.errors,
      warnings: this.warnings,
      results: this.results
    };
  }

  validateMarketplaceProduct(product: any, index?: number): { isValid: boolean; errors: ValidationError[]; warnings: ValidationWarning[]; results: ValidationResult[] } {
    const prefix = index !== undefined ? `products[${index}]` : '';
    
    // Required fields
    this.validateRequired(product, 'title', prefix);
    this.validateRequired(product, 'originalPrice', prefix);
    this.validateRequired(product, 'currency', prefix);
    this.validateRequired(product, 'sourceUrl', prefix);

    // Validate price fields
    this.validateNumber(product, 'originalPrice', prefix, { min: 0 });
    if (product.discountedPrice !== undefined) {
      this.validateNumber(product, 'discountedPrice', prefix, { min: 0 });
      
      // Check if discounted price is less than original price
      if (product.originalPrice && product.discountedPrice && product.discountedPrice >= product.originalPrice) {
        this.addWarning(`${prefix}.discountedPrice`, 'Discounted price should be less than original price', 'INVALID_DISCOUNT');
      }
    }

    // Validate rating
    if (product.verifiedRating !== undefined) {
      this.validateNumber(product, 'verifiedRating', prefix, { min: 0, max: 5 });
    }

    // Validate review count
    if (product.reviewCount !== undefined) {
      this.validateNumber(product, 'reviewCount', prefix, { min: 0, integer: true });
    }

    // Validate currency
    if (product.currency) {
      this.validateCurrency(product.currency, prefix);
    }

    // Validate URL
    if (product.sourceUrl) {
      this.validateUrl(product.sourceUrl, `${prefix}.sourceUrl`);
    }

    // Validate arrays if present
    if (product.mainFeatures) {
      this.validateArray(product, 'mainFeatures', prefix);
    }
    if (product.keyFeatures) {
      this.validateArray(product, 'keyFeatures', prefix);
    }
    if (product.images) {
      this.validateArray(product, 'images', prefix);
      if (Array.isArray(product.images)) {
        product.images.forEach((url: string, imgIndex: number) => {
          this.validateUrl(url, `${prefix}.images[${imgIndex}]`);
        });
      }
    }

    return {
      isValid: this.errors.length === 0,
      errors: this.errors,
      warnings: this.warnings,
      results: this.results
    };
  }

  // Helper validation methods
  private validateRequired(data: any, field: string, prefix = '') {
    const fullField = prefix ? `${prefix}.${field}` : field;
    const value = data[field];
    const passed = value !== undefined && value !== null && value !== '';
    
    this.results.push({
      field: fullField,
      rule: 'required',
      passed,
      value
    });

    if (!passed) {
      this.addError(fullField, `${field} is required`, 'REQUIRED_FIELD');
    }
  }

  private validateArray(data: any, field: string, prefix = '') {
    const fullField = prefix ? `${prefix}.${field}` : field;
    const value = data[field];
    const passed = Array.isArray(value);
    
    this.results.push({
      field: fullField,
      rule: 'array',
      passed,
      value
    });

    if (!passed) {
      this.addError(fullField, `${field} must be an array`, 'INVALID_TYPE');
    }
  }

  private validateNumber(data: any, field: string, prefix = '', options: { min?: number; max?: number; integer?: boolean } = {}) {
    const fullField = prefix ? `${prefix}.${field}` : field;
    const value = data[field];
    const isNumber = typeof value === 'number' && !isNaN(value);
    
    this.results.push({
      field: fullField,
      rule: 'number',
      passed: isNumber,
      value
    });

    if (!isNumber) {
      this.addError(fullField, `${field} must be a valid number`, 'INVALID_TYPE');
      return;
    }

    // Check min/max constraints
    if (options.min !== undefined && value < options.min) {
      this.addError(fullField, `${field} must be at least ${options.min}`, 'MIN_VALUE');
    }

    if (options.max !== undefined && value > options.max) {
      this.addError(fullField, `${field} must be at most ${options.max}`, 'MAX_VALUE');
    }

    // Check integer constraint
    if (options.integer && !Number.isInteger(value)) {
      this.addError(fullField, `${field} must be an integer`, 'INVALID_TYPE');
    }
  }

  private validateDate(data: any, field: string, prefix = '') {
    const fullField = prefix ? `${prefix}.${field}` : field;
    const value = data[field];
    const isValidDate = value instanceof Date || (typeof value === 'string' && !isNaN(Date.parse(value)));
    
    this.results.push({
      field: fullField,
      rule: 'date',
      passed: isValidDate,
      value
    });

    if (!isValidDate) {
      this.addError(fullField, `${field} must be a valid date`, 'INVALID_DATE');
    }
  }

  private validateUrl(url: string, field: string) {
    try {
      new URL(url);
      this.results.push({
        field,
        rule: 'url',
        passed: true,
        value: url
      });
    } catch {
      this.results.push({
        field,
        rule: 'url',
        passed: false,
        value: url
      });
      this.addError(field, 'Must be a valid URL', 'INVALID_URL');
    }
  }

  private validateJumiaRegion(region: string) {
    const validRegions: JumiaRegion[] = [
      'nigeria', 'kenya', 'uganda', 'ivory-coast', 'egypt', 
      'ghana', 'senegal', 'morocco', 'algeria'
    ];
    
    const passed = validRegions.includes(region as JumiaRegion);
    
    this.results.push({
      field: 'region',
      rule: 'jumia_region',
      passed,
      value: region
    });

    if (!passed) {
      this.addError('region', `Invalid Jumia region: ${region}`, 'INVALID_REGION');
    }
  }

  private validateCurrency(currency: string, prefix = '') {
    const validCurrencies = Object.values(JUMIA_CURRENCIES);
    const fullField = prefix ? `${prefix}.currency` : 'currency';
    const passed = validCurrencies.includes(currency);
    
    this.results.push({
      field: fullField,
      rule: 'currency',
      passed,
      value: currency
    });

    if (!passed) {
      this.addWarning(fullField, `Unexpected currency: ${currency}`, 'UNEXPECTED_CURRENCY');
    }
  }

  private validateOrderData(order: any, index: number) {
    const prefix = `orders[${index}]`;
    
    this.validateRequired(order, 'orderNumber', prefix);
    this.validateRequired(order, 'price', prefix);
    this.validateRequired(order, 'currency', prefix);
    this.validateNumber(order, 'price', prefix, { min: 0 });
    
    if (order.currency) {
      this.validateCurrency(order.currency, prefix);
    }
  }

  private validateVendorCenterProduct(product: any, index: number) {
    const prefix = `products[${index}]`;
    
    this.validateRequired(product, 'name', prefix);
    this.validateRequired(product, 'salePrice', prefix);
    this.validateRequired(product, 'currency', prefix);
    this.validateNumber(product, 'salePrice', prefix, { min: 0 });
    this.validateNumber(product, 'originalPrice', prefix, { min: 0 });
    this.validateNumber(product, 'quantity', prefix, { min: 0, integer: true });
    
    if (product.currency) {
      this.validateCurrency(product.currency, prefix);
    }
  }

  private validatePromotionsData(promotions: any) {
    const prefix = 'promotions';
    
    if (promotions.revenue !== undefined) {
      this.validateNumber(promotions, 'revenue', prefix, { min: 0 });
    }
    
    if (promotions.topContributors) {
      this.validateArray(promotions, 'topContributors', prefix);
    }
    
    if (promotions.highlightProducts) {
      this.validateArray(promotions, 'highlightProducts', prefix);
      if (Array.isArray(promotions.highlightProducts)) {
        promotions.highlightProducts.forEach((product: any, index: number) => {
          const productPrefix = `${prefix}.highlightProducts[${index}]`;
          this.validateRequired(product, 'product', productPrefix);
          this.validateRequired(product, 'sellerSKU', productPrefix);
          this.validateNumber(product, 'pageViews', productPrefix, { min: 0, integer: true });
          this.validateNumber(product, 'itemsSold', productPrefix, { min: 0, integer: true });
          this.validateNumber(product, 'revenue', productPrefix, { min: 0 });
        });
      }
    }
  }

  private addError(field: string, message: string, code: string) {
    this.errors.push({ field, message, code });
  }

  private addWarning(field: string, message: string, code: string) {
    this.warnings.push({ field, message, code });
  }

  private reset() {
    this.errors = [];
    this.warnings = [];
    this.results = [];
  }
}

export const dataValidator = new DataValidator();

// Utility functions for common validations
export function validateScrapedData(data: any, type: 'vendorcenter' | 'marketplace') {
  const validator = new DataValidator();
  
  if (type === 'vendorcenter') {
    return validator.validateVendorCenterData(data);
  } else {
    return validator.validateMarketplaceData(data);
  }
}

export function validateProductData(product: any) {
  const validator = new DataValidator();
  return validator.validateMarketplaceProduct(product);
}