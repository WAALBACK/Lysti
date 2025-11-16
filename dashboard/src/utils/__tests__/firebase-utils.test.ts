import { Timestamp } from "firebase-admin/firestore";
import {
  createUserRef,
  createProductRef,
  sanitizeForFirestore,
  prepareUserData,
  prepareProductData,
  createBatches,
  getErrorMessage,
  isFirestoreError,
  generateId,
  convertTimestampToISO,
  convertISOToTimestamp,
  extractDocumentData,
  extractCollectionData,
  BATCH_SIZE
} from "../firebase-utils";
import { COLLECTIONS } from "../../types/firebase-schema";

/**
 * Test suite for Firebase utility functions
 */

// Mock Firestore
const mockFirestore = {
  collection: jest.fn().mockReturnValue({
    doc: jest.fn().mockReturnValue({
      path: 'users/test-id',
      id: 'test-id'
    })
  })
} as any;

describe('Firebase Utility Functions', () => {
  
  describe('Document reference creators', () => {
    test('createUserRef should create correct user reference', () => {
      const userRef = createUserRef(mockFirestore, 'user123');
      expect(mockFirestore.collection).toHaveBeenCalledWith(COLLECTIONS.USERS);
    });

    test('createProductRef should create correct product reference', () => {
      const productRef = createProductRef(mockFirestore, 'product123');
      expect(mockFirestore.collection).toHaveBeenCalledWith(COLLECTIONS.PRODUCTS);
    });
  });

  describe('Data sanitization', () => {
    test('sanitizeForFirestore should remove undefined values', () => {
      const data = {
        name: 'Test',
        description: undefined,
        price: 10,
        category: null,
        active: false
      };

      const sanitized = sanitizeForFirestore(data);
      
      expect(sanitized).toEqual({
        name: 'Test',
        price: 10,
        category: null,
        active: false
      });
      expect(sanitized.description).toBeUndefined();
    });

    test('sanitizeForFirestore should preserve null and false values', () => {
      const data = {
        name: 'Test',
        category: null,
        active: false,
        rating: 0
      };

      const sanitized = sanitizeForFirestore(data);
      
      expect(sanitized.category).toBeNull();
      expect(sanitized.active).toBe(false);
      expect(sanitized.rating).toBe(0);
    });
  });

  describe('Data preparation functions', () => {
    test('prepareUserData should add createdAt if missing', () => {
      const userData = {
        email: 'test@example.com',
        displayName: 'Test User'
      };

      const prepared = prepareUserData(userData);
      
      expect(prepared.createdAt).toBeInstanceOf(Timestamp);
      expect(prepared.email).toBe(userData.email);
      expect(prepared.displayName).toBe(userData.displayName);
    });

    test('prepareUserData should preserve existing createdAt', () => {
      const existingTimestamp = Timestamp.now();
      const userData = {
        email: 'test@example.com',
        displayName: 'Test User',
        createdAt: existingTimestamp
      };

      const prepared = prepareUserData(userData);
      
      expect(prepared.createdAt).toBe(existingTimestamp);
    });

    test('prepareProductData should add createdAt if missing', () => {
      const productData = {
        title: 'Test Product',
        sku: 'TEST-123'
      };

      const prepared = prepareProductData(productData);
      
      expect(prepared.createdAt).toBeInstanceOf(Timestamp);
      expect(prepared.title).toBe(productData.title);
    });
  });

  describe('Batch operations', () => {
    test('createBatches should split array into correct batch sizes', () => {
      const items = Array.from({ length: 1250 }, (_, i) => i);
      const batches = createBatches(items, 500);
      
      expect(batches).toHaveLength(3);
      expect(batches[0]).toHaveLength(500);
      expect(batches[1]).toHaveLength(500);
      expect(batches[2]).toHaveLength(250);
    });

    test('createBatches should handle empty array', () => {
      const batches = createBatches([]);
      expect(batches).toHaveLength(0);
    });

    test('createBatches should handle array smaller than batch size', () => {
      const items = [1, 2, 3];
      const batches = createBatches(items, 10);
      
      expect(batches).toHaveLength(1);
      expect(batches[0]).toEqual([1, 2, 3]);
    });

    test('BATCH_SIZE should be 500', () => {
      expect(BATCH_SIZE).toBe(500);
    });
  });

  describe('Error handling', () => {
    test('isFirestoreError should identify Firestore errors correctly', () => {
      const firestoreError = { code: 'permission-denied', message: 'Access denied' };
      const regularError = new Error('Regular error');
      const notAnError = { message: 'Not an error' };

      expect(isFirestoreError(firestoreError)).toBe(true);
      expect(isFirestoreError(regularError)).toBe(false);
      expect(isFirestoreError(notAnError)).toBe(false);
    });

    test('getErrorMessage should return appropriate messages for Firestore errors', () => {
      const permissionError = { code: 'permission-denied', message: 'Access denied' };
      const notFoundError = { code: 'not-found', message: 'Document not found' };
      const unknownError = { code: 'unknown-code', message: 'Unknown error' };

      expect(getErrorMessage(permissionError)).toBe('Access denied. Please check your permissions.');
      expect(getErrorMessage(notFoundError)).toBe('The requested document was not found.');
      expect(getErrorMessage(unknownError)).toBe('Unknown error');
    });

    test('getErrorMessage should handle regular errors', () => {
      const regularError = new Error('Regular error message');
      const unknownError = 'String error';

      expect(getErrorMessage(regularError)).toBe('Regular error message');
      expect(getErrorMessage(unknownError)).toBe('An unknown error occurred.');
    });
  });

  describe('ID generation', () => {
    test('generateId should create 20-character string', () => {
      const id = generateId();
      expect(typeof id).toBe('string');
      expect(id).toHaveLength(20);
    });

    test('generateId should create unique IDs', () => {
      const id1 = generateId();
      const id2 = generateId();
      expect(id1).not.toBe(id2);
    });

    test('generateId should only contain valid characters', () => {
      const id = generateId();
      const validChars = /^[A-Za-z0-9]+$/;
      expect(validChars.test(id)).toBe(true);
    });
  });

  describe('Timestamp conversion', () => {
    test('convertTimestampToISO should convert Timestamp to ISO string', () => {
      const timestamp = Timestamp.fromDate(new Date('2023-01-01T12:00:00Z'));
      const isoString = convertTimestampToISO(timestamp);
      
      expect(isoString).toBe('2023-01-01T12:00:00.000Z');
    });

    test('convertISOToTimestamp should convert ISO string to Timestamp', () => {
      const isoString = '2023-01-01T12:00:00.000Z';
      const timestamp = convertISOToTimestamp(isoString);
      
      expect(timestamp).toBeInstanceOf(Timestamp);
      expect(timestamp.toDate().toISOString()).toBe(isoString);
    });

    test('timestamp conversion should be reversible', () => {
      const originalTimestamp = Timestamp.now();
      const isoString = convertTimestampToISO(originalTimestamp);
      const convertedBack = convertISOToTimestamp(isoString);
      
      // Allow for small differences due to precision
      const diff = Math.abs(originalTimestamp.toMillis() - convertedBack.toMillis());
      expect(diff).toBeLessThan(1000); // Less than 1 second difference
    });
  });

  describe('Document snapshot utilities', () => {
    test('extractDocumentData should extract data from existing document', () => {
      const mockSnapshot = {
        exists: true,
        id: 'doc123',
        data: () => ({
          name: 'Test Document',
          value: 42
        })
      } as any;

      const result = extractDocumentData(mockSnapshot);
      
      expect(result).toEqual({
        id: 'doc123',
        name: 'Test Document',
        value: 42
      });
    });

    test('extractDocumentData should return null for non-existing document', () => {
      const mockSnapshot = {
        exists: false,
        id: 'doc123',
        data: () => null
      } as any;

      const result = extractDocumentData(mockSnapshot);
      expect(result).toBeNull();
    });

    test('extractCollectionData should extract data from query snapshot', () => {
      const mockQuerySnapshot = {
        docs: [
          {
            exists: true,
            id: 'doc1',
            data: () => ({ name: 'Document 1' })
          },
          {
            exists: true,
            id: 'doc2',
            data: () => ({ name: 'Document 2' })
          },
          {
            exists: false,
            id: 'doc3',
            data: () => null
          }
        ]
      } as any;

      const result = extractCollectionData(mockQuerySnapshot);
      
      expect(result).toHaveLength(2);
      expect(result[0]).toEqual({ id: 'doc1', name: 'Document 1' });
      expect(result[1]).toEqual({ id: 'doc2', name: 'Document 2' });
    });

    test('extractCollectionData should handle empty query snapshot', () => {
      const mockQuerySnapshot = {
        docs: []
      } as any;

      const result = extractCollectionData(mockQuerySnapshot);
      expect(result).toEqual([]);
    });
  });
});