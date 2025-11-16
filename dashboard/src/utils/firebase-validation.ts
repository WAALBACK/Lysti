import { DocumentReference, Timestamp } from "firebase-admin/firestore";
import {
  User,
  Product,
  Category,
  ScrapingSession,
  SellerListing,
  Recommendation,
  UserRole,
  SubscriptionTier,
  ScrapingStatus,
  RecommendationType
} from "../types/firebase-schema";

/**
 * Firebase Schema Validation Utilities
 * 
 * This file contains validation functions and type guards for Firebase collections
 * to ensure data integrity and type safety.
 */

// Type guard utilities
export const isTimestamp = (value: any): value is Timestamp => {
  return value instanceof Timestamp;
};

export const isDocumentReference = (value: any): value is DocumentReference => {
  return value && typeof value.path === 'string' && typeof value.id === 'string';
};

export const isValidEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

export const isValidCountryCode = (country: string): boolean => {
  // ISO 3166-1 alpha-2 country codes (simplified validation)
  const countryRegex = /^[A-Z]{2}$/;
  return countryRegex.test(country);
};

export const isValidUrl = (url: string): boolean => {
  try {
    new URL(url);
    return true;
  } catch {
    return false;
  }
};

// User validation
export const validateUserData = (data: any): data is User => {
  if (!data || typeof data !== 'object') return false;
  
  return (
    typeof data.email === "string" &&
    isValidEmail(data.email) &&
    typeof data.displayName === "string" &&
    data.displayName.length > 0 &&
    typeof data.country === "string" &&
    isValidCountryCode(data.country) &&
    typeof data.role === "string" &&
    Object.values(UserRole).includes(data.role as UserRole) &&
    typeof data.subscriptionTier === "string" &&
    Object.values(SubscriptionTier).includes(data.subscriptionTier as SubscriptionTier) &&
    isTimestamp(data.createdAt) &&
    (data.currencyPreference === undefined || typeof data.currencyPreference === "string") &&
    (data.photoUrl === undefined || (typeof data.photoUrl === "string" && isValidUrl(data.photoUrl)))
  );
};

// Product validation
export const validateProductData = (data: any): data is Product => {
  if (!data || typeof data !== 'object') return false;
  
  return (
    typeof data.title === "string" &&
    data.title.length > 0 &&
    typeof data.sku === "string" &&
    data.sku.length > 0 &&
    typeof data.marketplaceURL === "string" &&
    isValidUrl(data.marketplaceURL) &&
    isTimestamp(data.createdAt) &&
    (data.description === undefined || typeof data.description === "string") &&
    (data.price === undefined || (typeof data.price === "number" && data.price >= 0)) &&
    (data.imageUrl === undefined || (typeof data.imageUrl === "string" && isValidUrl(data.imageUrl))) &&
    (data.category === undefined || isDocumentReference(data.category)) &&
    (data.sellerName === undefined || typeof data.sellerName === "string") &&
    (data.rating === undefined || (typeof data.rating === "number" && data.rating >= 0 && data.rating <= 5)) &&
    (data.reviewCount === undefined || (typeof data.reviewCount === "number" && data.reviewCount >= 0))
  );
};

// Category validation
export const validateCategoryData = (data: any): data is Category => {
  if (!data || typeof data !== 'object') return false;
  
  return (
    typeof data.name === "string" &&
    data.name.length > 0 &&
    typeof data.commissionRate === "number" &&
    data.commissionRate >= 0 &&
    data.commissionRate <= 1 &&
    typeof data.country === "string" &&
    isValidCountryCode(data.country) &&
    isTimestamp(data.createdAt) &&
    (data.description === undefined || typeof data.description === "string")
  );
};

// ScrapingSession validation
export const validateScrapingSessionData = (data: any): data is ScrapingSession => {
  if (!data || typeof data !== 'object') return false;
  
  return (
    typeof data.status === "string" &&
    Object.values(ScrapingStatus).includes(data.status as ScrapingStatus) &&
    isTimestamp(data.startTime) &&
    typeof data.country === "string" &&
    isValidCountryCode(data.country) &&
    isTimestamp(data.createdAt) &&
    isDocumentReference(data.user) &&
    (data.endTime === undefined || isTimestamp(data.endTime)) &&
    (data.itemsScraped === undefined || (typeof data.itemsScraped === "number" && data.itemsScraped >= 0)) &&
    (data.durationMinutes === undefined || (typeof data.durationMinutes === "number" && data.durationMinutes >= 0)) &&
    (data.errors === undefined || (Array.isArray(data.errors) && data.errors.every(e => typeof e === "string")))
  );
};

// SellerListing validation
export const validateSellerListingData = (data: any): data is SellerListing => {
  if (!data || typeof data !== 'object') return false;
  
  return (
    typeof data.costBuying === "number" &&
    data.costBuying >= 0 &&
    isTimestamp(data.createdAt) &&
    isDocumentReference(data.user) &&
    isDocumentReference(data.product) &&
    (data.costShipping === undefined || (typeof data.costShipping === "number" && data.costShipping >= 0)) &&
    (data.costPackaging === undefined || (typeof data.costPackaging === "number" && data.costPackaging >= 0)) &&
    (data.targetPrice === undefined || (typeof data.targetPrice === "number" && data.targetPrice >= 0)) &&
    (data.currentPrice === undefined || (typeof data.currentPrice === "number" && data.currentPrice >= 0)) &&
    (data.activeStatus === undefined || typeof data.activeStatus === "boolean")
  );
};

// Recommendation validation
export const validateRecommendationData = (data: any): data is Recommendation => {
  if (!data || typeof data !== 'object') return false;
  
  return (
    typeof data.recommendationType === "string" &&
    Object.values(RecommendationType).includes(data.recommendationType as RecommendationType) &&
    typeof data.value === "string" &&
    data.value.length > 0 &&
    typeof data.confidenceScore === "number" &&
    data.confidenceScore >= 0 &&
    data.confidenceScore <= 1 &&
    isTimestamp(data.createdAt) &&
    isDocumentReference(data.sellerListing) &&
    (data.reasoning === undefined || typeof data.reasoning === "string") &&
    (data.alternativeSuggestions === undefined || 
     (Array.isArray(data.alternativeSuggestions) && 
      data.alternativeSuggestions.every(s => typeof s === "string")))
  );
};

// Validation error types
export interface ValidationError {
  field: string;
  message: string;
}

export class ValidationException extends Error {
  public errors: ValidationError[];
  
  constructor(errors: ValidationError[]) {
    super(`Validation failed: ${errors.map(e => `${e.field}: ${e.message}`).join(', ')}`);
    this.errors = errors;
    this.name = 'ValidationException';
  }
}

// Comprehensive validation with detailed error reporting
export const validateWithErrors = {
  user: (data: any): ValidationError[] => {
    const errors: ValidationError[] = [];
    
    if (!data || typeof data !== 'object') {
      errors.push({ field: 'root', message: 'Data must be an object' });
      return errors;
    }
    
    if (typeof data.email !== "string" || !isValidEmail(data.email)) {
      errors.push({ field: 'email', message: 'Must be a valid email address' });
    }
    
    if (typeof data.displayName !== "string" || data.displayName.length === 0) {
      errors.push({ field: 'displayName', message: 'Must be a non-empty string' });
    }
    
    if (typeof data.country !== "string" || !isValidCountryCode(data.country)) {
      errors.push({ field: 'country', message: 'Must be a valid ISO 3166-1 alpha-2 country code' });
    }
    
    if (typeof data.role !== "string" || !Object.values(UserRole).includes(data.role as UserRole)) {
      errors.push({ field: 'role', message: `Must be one of: ${Object.values(UserRole).join(', ')}` });
    }
    
    if (typeof data.subscriptionTier !== "string" || !Object.values(SubscriptionTier).includes(data.subscriptionTier as SubscriptionTier)) {
      errors.push({ field: 'subscriptionTier', message: `Must be one of: ${Object.values(SubscriptionTier).join(', ')}` });
    }
    
    if (!isTimestamp(data.createdAt)) {
      errors.push({ field: 'createdAt', message: 'Must be a valid Firestore Timestamp' });
    }
    
    if (data.photoUrl !== undefined && (typeof data.photoUrl !== "string" || !isValidUrl(data.photoUrl))) {
      errors.push({ field: 'photoUrl', message: 'Must be a valid URL if provided' });
    }
    
    return errors;
  },
  
  // Add similar detailed validation for other types as needed
};

// Utility function to throw validation errors
export const validateAndThrow = <T>(
  data: any,
  validator: (data: any) => data is T,
  validatorWithErrors?: (data: any) => ValidationError[]
): T => {
  if (validator(data)) {
    return data as T;
  }
  
  if (validatorWithErrors) {
    const errors = validatorWithErrors(data);
    throw new ValidationException(errors);
  }
  
  throw new ValidationException([{ field: 'root', message: 'Validation failed' }]);
};