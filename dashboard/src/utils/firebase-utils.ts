import { DocumentReference, Timestamp, FieldValue } from "firebase-admin/firestore";
import { 
  User, 
  Product, 
  Category, 
  ScrapingSession, 
  SellerListing, 
  Recommendation,
  COLLECTIONS 
} from "../types/firebase-schema";

/**
 * Firebase Utility Functions
 * 
 * This file contains utility functions for working with Firebase collections,
 * type conversions, and common operations.
 */

// Type-safe document reference creators
export const createUserRef = (firestore: FirebaseFirestore.Firestore, userId: string): DocumentReference<User> => {
  return firestore.collection(COLLECTIONS.USERS).doc(userId) as DocumentReference<User>;
};

export const createProductRef = (firestore: FirebaseFirestore.Firestore, productId: string): DocumentReference<Product> => {
  return firestore.collection(COLLECTIONS.PRODUCTS).doc(productId) as DocumentReference<Product>;
};

export const createCategoryRef = (firestore: FirebaseFirestore.Firestore, categoryId: string): DocumentReference<Category> => {
  return firestore.collection(COLLECTIONS.CATEGORIES).doc(categoryId) as DocumentReference<Category>;
};

export const createScrapingSessionRef = (firestore: FirebaseFirestore.Firestore, sessionId: string): DocumentReference<ScrapingSession> => {
  return firestore.collection(COLLECTIONS.SCRAPING_SESSIONS).doc(sessionId) as DocumentReference<ScrapingSession>;
};

export const createSellerListingRef = (firestore: FirebaseFirestore.Firestore, listingId: string): DocumentReference<SellerListing> => {
  return firestore.collection(COLLECTIONS.SELLER_LISTINGS).doc(listingId) as DocumentReference<SellerListing>;
};

export const createRecommendationRef = (firestore: FirebaseFirestore.Firestore, recommendationId: string): DocumentReference<Recommendation> => {
  return firestore.collection(COLLECTIONS.RECOMMENDATIONS).doc(recommendationId) as DocumentReference<Recommendation>;
};

// Timestamp utilities
export const now = (): Timestamp => Timestamp.now();

export const fromDate = (date: Date): Timestamp => Timestamp.fromDate(date);

export const fromMillis = (milliseconds: number): Timestamp => Timestamp.fromMillis(milliseconds);

export const toDate = (timestamp: Timestamp): Date => timestamp.toDate();

export const toMillis = (timestamp: Timestamp): number => timestamp.toMillis();

// Data transformation utilities
export const sanitizeForFirestore = <T extends Record<string, any>>(data: T): T => {
  const sanitized = { ...data };
  
  // Remove undefined values (Firestore doesn't allow undefined)
  Object.keys(sanitized).forEach(key => {
    if (sanitized[key] === undefined) {
      delete sanitized[key];
    }
  });
  
  return sanitized;
};

export const prepareUserData = (userData: Partial<User>): Partial<User> => {
  const data = sanitizeForFirestore(userData);
  
  // Ensure createdAt is set for new users
  if (!data.createdAt) {
    data.createdAt = now();
  }
  
  return data;
};

export const prepareProductData = (productData: Partial<Product>): Partial<Product> => {
  const data = sanitizeForFirestore(productData);
  
  // Ensure createdAt is set for new products
  if (!data.createdAt) {
    data.createdAt = now();
  }
  
  return data;
};

export const prepareCategoryData = (categoryData: Partial<Category>): Partial<Category> => {
  const data = sanitizeForFirestore(categoryData);
  
  // Ensure createdAt is set for new categories
  if (!data.createdAt) {
    data.createdAt = now();
  }
  
  return data;
};

export const prepareScrapingSessionData = (sessionData: Partial<ScrapingSession>): Partial<ScrapingSession> => {
  const data = sanitizeForFirestore(sessionData);
  
  // Ensure timestamps are set for new sessions
  if (!data.createdAt) {
    data.createdAt = now();
  }
  if (!data.startTime) {
    data.startTime = now();
  }
  
  return data;
};

export const prepareSellerListingData = (listingData: Partial<SellerListing>): Partial<SellerListing> => {
  const data = sanitizeForFirestore(listingData);
  
  // Ensure createdAt is set for new listings
  if (!data.createdAt) {
    data.createdAt = now();
  }
  
  return data;
};

export const prepareRecommendationData = (recommendationData: Partial<Recommendation>): Partial<Recommendation> => {
  const data = sanitizeForFirestore(recommendationData);
  
  // Ensure createdAt is set for new recommendations
  if (!data.createdAt) {
    data.createdAt = now();
  }
  
  return data;
};

// Query helper utilities
export interface QueryOptions {
  limit?: number;
  offset?: number;
  orderBy?: string;
  orderDirection?: 'asc' | 'desc';
}

export interface FilterOptions {
  country?: string;
  status?: string;
  userId?: string;
  category?: string;
  active?: boolean;
  dateFrom?: Timestamp;
  dateTo?: Timestamp;
}

// Batch operation utilities
export const BATCH_SIZE = 500; // Firestore batch limit

export const createBatches = <T>(items: T[], batchSize: number = BATCH_SIZE): T[][] => {
  const batches: T[][] = [];
  for (let i = 0; i < items.length; i += batchSize) {
    batches.push(items.slice(i, i + batchSize));
  }
  return batches;
};

// Error handling utilities
export interface FirestoreError extends Error {
  code: string;
  details?: string;
}

export const isFirestoreError = (error: any): error is FirestoreError => {
  return error && typeof error.code === 'string';
};

export const getErrorMessage = (error: unknown): string => {
  if (isFirestoreError(error)) {
    switch (error.code) {
      case 'permission-denied':
        return 'Access denied. Please check your permissions.';
      case 'not-found':
        return 'The requested document was not found.';
      case 'already-exists':
        return 'A document with this ID already exists.';
      case 'failed-precondition':
        return 'The operation failed due to a precondition check.';
      case 'aborted':
        return 'The operation was aborted due to a conflict.';
      case 'out-of-range':
        return 'The operation was attempted past the valid range.';
      case 'unimplemented':
        return 'This operation is not implemented or supported.';
      case 'internal':
        return 'An internal error occurred.';
      case 'unavailable':
        return 'The service is currently unavailable.';
      case 'data-loss':
        return 'Unrecoverable data loss or corruption.';
      case 'unauthenticated':
        return 'Authentication is required for this operation.';
      default:
        return error.message || 'An unknown Firestore error occurred.';
    }
  }
  
  if (error instanceof Error) {
    return error.message;
  }
  
  return 'An unknown error occurred.';
};

// Collection path utilities
export const getUserPath = (userId: string): string => `${COLLECTIONS.USERS}/${userId}`;
export const getProductPath = (productId: string): string => `${COLLECTIONS.PRODUCTS}/${productId}`;
export const getCategoryPath = (categoryId: string): string => `${COLLECTIONS.CATEGORIES}/${categoryId}`;
export const getScrapingSessionPath = (sessionId: string): string => `${COLLECTIONS.SCRAPING_SESSIONS}/${sessionId}`;
export const getSellerListingPath = (listingId: string): string => `${COLLECTIONS.SELLER_LISTINGS}/${listingId}`;
export const getRecommendationPath = (recommendationId: string): string => `${COLLECTIONS.RECOMMENDATIONS}/${recommendationId}`;

// ID generation utilities
export const generateId = (): string => {
  // Generate a random ID similar to Firestore's auto-generated IDs
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
  let result = '';
  for (let i = 0; i < 20; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
};

// Type conversion utilities
export const convertTimestampToISO = (timestamp: Timestamp): string => {
  return timestamp.toDate().toISOString();
};

export const convertISOToTimestamp = (isoString: string): Timestamp => {
  return Timestamp.fromDate(new Date(isoString));
};

// Document snapshot utilities
export const extractDocumentData = <T>(snapshot: FirebaseFirestore.DocumentSnapshot): T | null => {
  if (!snapshot.exists) {
    return null;
  }
  
  const data = snapshot.data();
  if (!data) {
    return null;
  }
  
  return {
    id: snapshot.id,
    ...data
  } as T;
};

export const extractCollectionData = <T>(snapshot: FirebaseFirestore.QuerySnapshot): T[] => {
  return snapshot.docs.map(doc => extractDocumentData<T>(doc)).filter(Boolean) as T[];
};