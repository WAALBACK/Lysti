const { describe, it, expect, beforeEach } = require('@jest/globals');

// Import the validation utilities
const { DataValidator, validateScrapedData, validateProductData } = require('../dashboard/src/utils/dataValidation');

describe('DataValidator', () => {
  let validator;

  beforeEach(() => {
    validator = new DataValidator();
  });

  describe('VendorCenter Data Validation', () => {
    const validVendorCenterData = {
      userId: 'user123',
      shopName: 'Test Shop',
      orders: [
        {
          orderNumber: 'ORD001',
          price: 1500,
          currency: 'NGN',
          date: new Date()
        }
      ],
      products: [
        {
          name: 'Test Product',
          salePrice: 2000,
          originalPrice: 2500,
          currency: 'NGN',
          quantity: 10,
          visible: true,
          active: true,
          sellerSKU: 'SKU001'
        }
      ],
      scrapedAt: new Date()
    };

    it('should validate valid vendor center data', () => {
      const result = validator.validateVendorCenterData(validVendorCenterData);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
      expect(result.results.length).toBeGreaterThan(0);
    });

    it('should fail validation for missing required fields', () => {
      const invalidData = {
        // Missing userId
        orders: [],
        products: [],
        scrapedAt: new Date()
      };

      const result = validator.validateVendorCenterData(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'userId',
        message: 'userId is required',
        code: 'REQUIRED_FIELD'
      });
    });

    it('should validate order data structure', () => {
      const dataWithInvalidOrder = {
        ...validVendorCenterData,
        orders: [
          {
            orderNumber: 'ORD001',
            // Missing price
            currency: 'NGN'
          }
        ]
      };

      const result = validator.validateVendorCenterData(dataWithInvalidOrder);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'orders[0].price')).toBe(true);
    });

    it('should validate product data structure', () => {
      const dataWithInvalidProduct = {
        ...validVendorCenterData,
        products: [
          {
            name: 'Test Product',
            salePrice: -100, // Invalid negative price
            currency: 'NGN',
            quantity: 10
          }
        ]
      };

      const result = validator.validateVendorCenterData(dataWithInvalidProduct);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'products[0].salePrice' && e.code === 'MIN_VALUE')).toBe(true);
    });

    it('should validate promotions data if present', () => {
      const dataWithPromotions = {
        ...validVendorCenterData,
        promotions: {
          revenue: 5000,
          topContributors: ['Product A', 'Product B'],
          highlightProducts: [
            {
              product: 'Test Product',
              sellerSKU: 'SKU001',
              pageViews: 100,
              itemsSold: 5,
              revenue: 1000
            }
          ]
        }
      };

      const result = validator.validateVendorCenterData(dataWithPromotions);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Marketplace Data Validation', () => {
    const validMarketplaceData = {
      region: 'nigeria',
      domain: 'jumia.com.ng',
      products: [
        {
          title: 'Test Product',
          originalPrice: 5000,
          discountedPrice: 4000,
          currency: 'NGN',
          verifiedRating: 4.5,
          reviewCount: 100,
          sourceUrl: 'https://jumia.com.ng/test-product'
        }
      ],
      scrapedAt: new Date()
    };

    it('should validate valid marketplace data', () => {
      const result = validator.validateMarketplaceData(validMarketplaceData);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail validation for invalid region', () => {
      const invalidData = {
        ...validMarketplaceData,
        region: 'invalid-region'
      };

      const result = validator.validateMarketplaceData(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'region',
        message: 'Invalid Jumia region: invalid-region',
        code: 'INVALID_REGION'
      });
    });

    it('should validate product array structure', () => {
      const invalidData = {
        ...validMarketplaceData,
        products: 'not-an-array'
      };

      const result = validator.validateMarketplaceData(invalidData);

      expect(result.isValid).toBe(false);
      expect(result.errors).toContainEqual({
        field: 'products',
        message: 'products must be an array',
        code: 'INVALID_TYPE'
      });
    });
  });

  describe('Marketplace Product Validation', () => {
    const validProduct = {
      title: 'Test Product',
      originalPrice: 5000,
      discountedPrice: 4000,
      currency: 'NGN',
      verifiedRating: 4.5,
      reviewCount: 100,
      sourceUrl: 'https://jumia.com.ng/test-product',
      mainFeatures: ['Feature 1', 'Feature 2'],
      images: ['https://example.com/image1.jpg', 'https://example.com/image2.jpg']
    };

    it('should validate valid product data', () => {
      const result = validator.validateMarketplaceProduct(validProduct);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should fail validation for missing required fields', () => {
      const invalidProduct = {
        // Missing title
        originalPrice: 5000,
        currency: 'NGN'
        // Missing sourceUrl
      };

      const result = validator.validateMarketplaceProduct(invalidProduct);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'title')).toBe(true);
      expect(result.errors.some(e => e.field === 'sourceUrl')).toBe(true);
    });

    it('should validate price constraints', () => {
      const invalidProduct = {
        ...validProduct,
        originalPrice: -100, // Invalid negative price
        discountedPrice: 6000 // Higher than original price
      };

      const result = validator.validateMarketplaceProduct(invalidProduct);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'originalPrice' && e.code === 'MIN_VALUE')).toBe(true);
      expect(result.warnings.some(w => w.field === 'discountedPrice' && w.code === 'INVALID_DISCOUNT')).toBe(true);
    });

    it('should validate rating constraints', () => {
      const invalidProduct = {
        ...validProduct,
        verifiedRating: 6.0 // Rating above 5
      };

      const result = validator.validateMarketplaceProduct(invalidProduct);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'verifiedRating' && e.code === 'MAX_VALUE')).toBe(true);
    });

    it('should validate URL format', () => {
      const invalidProduct = {
        ...validProduct,
        sourceUrl: 'not-a-valid-url',
        images: ['invalid-url', 'https://example.com/valid.jpg']
      };

      const result = validator.validateMarketplaceProduct(invalidProduct);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'sourceUrl' && e.code === 'INVALID_URL')).toBe(true);
      expect(result.errors.some(e => e.field === 'images[0]' && e.code === 'INVALID_URL')).toBe(true);
    });

    it('should validate integer constraints', () => {
      const invalidProduct = {
        ...validProduct,
        reviewCount: 100.5 // Should be integer
      };

      const result = validator.validateMarketplaceProduct(invalidProduct);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'reviewCount' && e.code === 'INVALID_TYPE')).toBe(true);
    });

    it('should warn about unexpected currency', () => {
      const productWithUnexpectedCurrency = {
        ...validProduct,
        currency: 'USD' // Not a typical Jumia currency
      };

      const result = validator.validateMarketplaceProduct(productWithUnexpectedCurrency);

      expect(result.isValid).toBe(true); // Still valid, just a warning
      expect(result.warnings.some(w => w.field === 'currency' && w.code === 'UNEXPECTED_CURRENCY')).toBe(true);
    });
  });

  describe('Utility Functions', () => {
    it('should validate scraped data using utility function', () => {
      const validVendorData = {
        userId: 'user123',
        orders: [],
        products: [],
        scrapedAt: new Date()
      };

      const result = validateScrapedData(validVendorData, 'vendorcenter');

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should validate product data using utility function', () => {
      const validProduct = {
        title: 'Test Product',
        originalPrice: 5000,
        currency: 'NGN',
        sourceUrl: 'https://jumia.com.ng/test-product'
      };

      const result = validateProductData(validProduct);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });
  });

  describe('Edge Cases', () => {
    it('should handle empty arrays gracefully', () => {
      const dataWithEmptyArrays = {
        userId: 'user123',
        orders: [],
        products: [],
        scrapedAt: new Date()
      };

      const result = validator.validateVendorCenterData(dataWithEmptyArrays);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle null and undefined values', () => {
      const dataWithNulls = {
        userId: 'user123',
        shopName: null,
        orders: [],
        products: [],
        promotions: undefined,
        scrapedAt: new Date()
      };

      const result = validator.validateVendorCenterData(dataWithNulls);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle date strings', () => {
      const dataWithDateString = {
        userId: 'user123',
        orders: [],
        products: [],
        scrapedAt: '2023-12-01T10:00:00Z'
      };

      const result = validator.validateVendorCenterData(dataWithDateString);

      expect(result.isValid).toBe(true);
      expect(result.errors).toHaveLength(0);
    });

    it('should handle invalid date strings', () => {
      const dataWithInvalidDate = {
        userId: 'user123',
        orders: [],
        products: [],
        scrapedAt: 'invalid-date'
      };

      const result = validator.validateVendorCenterData(dataWithInvalidDate);

      expect(result.isValid).toBe(false);
      expect(result.errors.some(e => e.field === 'scrapedAt' && e.code === 'INVALID_DATE')).toBe(true);
    });
  });
});