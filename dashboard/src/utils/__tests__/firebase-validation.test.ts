import { Timestamp } from "firebase-admin/firestore";
import {
  validateUserData,
  validateProductData,
  validateCategoryData,
  validateScrapingSessionData,
  validateSellerListingData,
  validateRecommendationData,
  validateWithErrors,
  ValidationException,
  validateAndThrow,
  isValidEmail,
  isValidCountryCode,
  isValidUrl
} from "../firebase-validation";
import {
  UserRole,
  SubscriptionTier,
  ScrapingStatus,
  RecommendationType
} from "../../types/firebase-schema";

/**
 * Test suite for Firebase validation utilities
 */

describe('Firebase Validation Utilities', () => {
  
  describe('Basic validation utilities', () => {
    test('isValidEmail should validate email addresses correctly', () => {
      expect(isValidEmail('test@example.com')).toBe(true);
      expect(isValidEmail('user.name+tag@domain.co.uk')).toBe(true);
      expect(isValidEmail('invalid-email')).toBe(false);
      expect(isValidEmail('test@')).toBe(false);
      expect(isValidEmail('@example.com')).toBe(false);
    });

    test('isValidCountryCode should validate country codes correctly', () => {
      expect(isValidCountryCode('US')).toBe(true);
      expect(isValidCountryCode('GB')).toBe(true);
      expect(isValidCountryCode('FR')).toBe(true);
      expect(isValidCountryCode('us')).toBe(false); // lowercase
      expect(isValidCountryCode('USA')).toBe(false); // too long
      expect(isValidCountryCode('U')).toBe(false); // too short
    });

    test('isValidUrl should validate URLs correctly', () => {
      expect(isValidUrl('https://example.com')).toBe(true);
      expect(isValidUrl('http://test.org/path?query=1')).toBe(true);
      expect(isValidUrl('ftp://files.example.com')).toBe(true);
      expect(isValidUrl('invalid-url')).toBe(false);
      expect(isValidUrl('http://')).toBe(false);
    });
  });

  describe('User validation', () => {
    const validUser = {
      email: 'test@example.com',
      displayName: 'Test User',
      country: 'US',
      role: UserRole.SELLER,
      subscriptionTier: SubscriptionTier.BASIC,
      createdAt: Timestamp.now(),
      currencyPreference: 'USD',
      photoUrl: 'https://example.com/photo.jpg'
    };

    test('should validate correct user data', () => {
      expect(validateUserData(validUser)).toBe(true);
    });

    test('should reject user data with missing required fields', () => {
      const { email, ...userWithoutEmail } = validUser;
      expect(validateUserData(userWithoutEmail)).toBe(false);
      
      const { displayName, ...userWithoutDisplayName } = validUser;
      expect(validateUserData(userWithoutDisplayName)).toBe(false);
    });

    test('should reject user data with invalid email', () => {
      const userWithInvalidEmail = { ...validUser, email: 'invalid-email' };
      expect(validateUserData(userWithInvalidEmail)).toBe(false);
    });

    test('should reject user data with invalid country code', () => {
      const userWithInvalidCountry = { ...validUser, country: 'invalid' };
      expect(validateUserData(userWithInvalidCountry)).toBe(false);
    });

    test('should reject user data with invalid role', () => {
      const userWithInvalidRole = { ...validUser, role: 'invalid_role' };
      expect(validateUserData(userWithInvalidRole)).toBe(false);
    });

    test('should accept user data without optional fields', () => {
      const { currencyPreference, photoUrl, ...userWithoutOptionals } = validUser;
      expect(validateUserData(userWithoutOptionals)).toBe(true);
    });

    test('should provide detailed validation errors', () => {
      const invalidUser = {
        email: 'invalid-email',
        displayName: '',
        country: 'invalid',
        role: 'invalid_role',
        subscriptionTier: 'invalid_tier',
        createdAt: 'not-a-timestamp'
      };

      const errors = validateWithErrors.user(invalidUser);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some(e => e.field === 'email')).toBe(true);
      expect(errors.some(e => e.field === 'displayName')).toBe(true);
      expect(errors.some(e => e.field === 'country')).toBe(true);
    });
  });

  describe('Product validation', () => {
    const validProduct = {
      title: 'Test Product',
      sku: 'TEST-SKU-123',
      marketplaceURL: 'https://marketplace.com/product/123',
      createdAt: Timestamp.now(),
      description: 'Test product description',
      price: 29.99,
      imageUrl: 'https://example.com/image.jpg',
      sellerName: 'Test Seller',
      rating: 4.5,
      reviewCount: 100
    };

    test('should validate correct product data', () => {
      expect(validateProductData(validProduct)).toBe(true);
    });

    test('should reject product data with missing required fields', () => {
      const { title, ...productWithoutTitle } = validProduct;
      expect(validateProductData(productWithoutTitle)).toBe(false);
      
      const { sku, ...productWithoutSku } = validProduct;
      expect(validateProductData(productWithoutSku)).toBe(false);
    });

    test('should reject product data with invalid URL', () => {
      const productWithInvalidUrl = { ...validProduct, marketplaceURL: 'invalid-url' };
      expect(validateProductData(productWithInvalidUrl)).toBe(false);
    });

    test('should reject product data with negative price', () => {
      const productWithNegativePrice = { ...validProduct, price: -10 };
      expect(validateProductData(productWithNegativePrice)).toBe(false);
    });

    test('should reject product data with invalid rating', () => {
      const productWithInvalidRating = { ...validProduct, rating: 6 };
      expect(validateProductData(productWithInvalidRating)).toBe(false);
    });

    test('should accept product data without optional fields', () => {
      const { description, price, imageUrl, sellerName, rating, reviewCount, ...productWithoutOptionals } = validProduct;
      expect(validateProductData(productWithoutOptionals)).toBe(true);
    });
  });

  describe('Category validation', () => {
    const validCategory = {
      name: 'Electronics',
      commissionRate: 0.15,
      country: 'US',
      createdAt: Timestamp.now(),
      description: 'Electronic products category'
    };

    test('should validate correct category data', () => {
      expect(validateCategoryData(validCategory)).toBe(true);
    });

    test('should reject category data with invalid commission rate', () => {
      const categoryWithInvalidRate = { ...validCategory, commissionRate: 1.5 };
      expect(validateCategoryData(categoryWithInvalidRate)).toBe(false);
      
      const categoryWithNegativeRate = { ...validCategory, commissionRate: -0.1 };
      expect(validateCategoryData(categoryWithNegativeRate)).toBe(false);
    });

    test('should accept category data without optional fields', () => {
      const { description, ...categoryWithoutOptionals } = validCategory;
      expect(validateCategoryData(categoryWithoutOptionals)).toBe(true);
    });
  });

  describe('ScrapingSession validation', () => {
    const mockUserRef = { path: 'users/user123', id: 'user123' } as any;
    
    const validSession = {
      status: ScrapingStatus.RUNNING,
      startTime: Timestamp.now(),
      country: 'US',
      createdAt: Timestamp.now(),
      user: mockUserRef,
      endTime: Timestamp.now(),
      itemsScraped: 50,
      durationMinutes: 30,
      errors: ['Error 1', 'Error 2']
    };

    test('should validate correct scraping session data', () => {
      expect(validateScrapingSessionData(validSession)).toBe(true);
    });

    test('should reject session data with invalid status', () => {
      const sessionWithInvalidStatus = { ...validSession, status: 'invalid_status' };
      expect(validateScrapingSessionData(sessionWithInvalidStatus)).toBe(false);
    });

    test('should reject session data with negative values', () => {
      const sessionWithNegativeItems = { ...validSession, itemsScraped: -1 };
      expect(validateScrapingSessionData(sessionWithNegativeItems)).toBe(false);
    });

    test('should accept session data without optional fields', () => {
      const { endTime, itemsScraped, durationMinutes, errors, ...sessionWithoutOptionals } = validSession;
      expect(validateScrapingSessionData(sessionWithoutOptionals)).toBe(true);
    });
  });

  describe('SellerListing validation', () => {
    const mockUserRef = { path: 'users/user123', id: 'user123' } as any;
    const mockProductRef = { path: 'products/product123', id: 'product123' } as any;
    
    const validListing = {
      costBuying: 20.00,
      createdAt: Timestamp.now(),
      user: mockUserRef,
      product: mockProductRef,
      costShipping: 5.00,
      costPackaging: 2.00,
      targetPrice: 35.00,
      currentPrice: 32.00,
      activeStatus: true
    };

    test('should validate correct seller listing data', () => {
      expect(validateSellerListingData(validListing)).toBe(true);
    });

    test('should reject listing data with negative costs', () => {
      const listingWithNegativeCost = { ...validListing, costBuying: -10 };
      expect(validateSellerListingData(listingWithNegativeCost)).toBe(false);
    });

    test('should accept listing data without optional fields', () => {
      const { costShipping, costPackaging, targetPrice, currentPrice, activeStatus, ...listingWithoutOptionals } = validListing;
      expect(validateSellerListingData(listingWithoutOptionals)).toBe(true);
    });
  });

  describe('Recommendation validation', () => {
    const mockListingRef = { path: 'sellerListings/listing123', id: 'listing123' } as any;
    
    const validRecommendation = {
      recommendationType: RecommendationType.PRICE_OPTIMIZATION,
      value: 'Reduce price by 10%',
      confidenceScore: 0.85,
      createdAt: Timestamp.now(),
      sellerListing: mockListingRef,
      reasoning: 'Market analysis suggests lower price will increase sales',
      alternativeSuggestions: ['Improve product description', 'Add more images']
    };

    test('should validate correct recommendation data', () => {
      expect(validateRecommendationData(validRecommendation)).toBe(true);
    });

    test('should reject recommendation data with invalid confidence score', () => {
      const recommendationWithInvalidScore = { ...validRecommendation, confidenceScore: 1.5 };
      expect(validateRecommendationData(recommendationWithInvalidScore)).toBe(false);
    });

    test('should reject recommendation data with invalid type', () => {
      const recommendationWithInvalidType = { ...validRecommendation, recommendationType: 'invalid_type' };
      expect(validateRecommendationData(recommendationWithInvalidType)).toBe(false);
    });

    test('should accept recommendation data without optional fields', () => {
      const { reasoning, alternativeSuggestions, ...recommendationWithoutOptionals } = validRecommendation;
      expect(validateRecommendationData(recommendationWithoutOptionals)).toBe(true);
    });
  });

  describe('ValidationException', () => {
    test('should throw ValidationException with detailed errors', () => {
      const invalidData = { email: 'invalid' };
      
      expect(() => {
        validateAndThrow(invalidData, validateUserData, validateWithErrors.user);
      }).toThrow(ValidationException);
      
      try {
        validateAndThrow(invalidData, validateUserData, validateWithErrors.user);
      } catch (error) {
        expect(error).toBeInstanceOf(ValidationException);
        expect((error as ValidationException).errors.length).toBeGreaterThan(0);
      }
    });

    test('should return valid data when validation passes', () => {
      const validUser = {
        email: 'test@example.com',
        displayName: 'Test User',
        country: 'US',
        role: UserRole.SELLER,
        subscriptionTier: SubscriptionTier.BASIC,
        createdAt: Timestamp.now()
      };

      const result = validateAndThrow(validUser, validateUserData);
      expect(result).toEqual(validUser);
    });
  });
});