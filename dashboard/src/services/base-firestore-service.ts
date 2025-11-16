import { adminDb } from '@/lib/firebase-admin';
import {
  DocumentReference,
  DocumentSnapshot,
  QuerySnapshot,
  WriteBatch,
  Transaction,
  Timestamp,
  FieldValue,
  CollectionReference,
  Query
} from 'firebase-admin/firestore';

/**
 * Base Firestore Service Class
 * 
 * Provides common CRUD operations, connection management, error handling,
 * and batch operation support for all Firebase collections.
 */
export class BaseFirestoreService {
  protected db = adminDb;

  constructor() {
    if (!this.db) {
      throw new Error('Firebase Admin not initialized. Ensure server-side environment.');
    }
  }

  /**
   * Get a document by ID
   */
  protected async getDocument<T>(
    collectionPath: string,
    documentId: string
  ): Promise<T | null> {
    try {
      const docRef = this.db!.collection(collectionPath).doc(documentId);
      const docSnap = await docRef.get();
      
      if (!docSnap.exists) {
        return null;
      }

      return {
        id: docSnap.id,
        ...docSnap.data()
      } as T;
    } catch (error) {
      throw this.handleError(error, 'getDocument');
    }
  }

  /**
   * Create a new document
   */
  protected async createDocument<T>(
    collectionPath: string,
    data: Omit<T, 'id'>,
    documentId?: string
  ): Promise<string> {
    try {
      const collectionRef = this.db!.collection(collectionPath);
      
      if (documentId) {
        await collectionRef.doc(documentId).set(data);
        return documentId;
      } else {
        const docRef = await collectionRef.add(data);
        return docRef.id;
      }
    } catch (error) {
      throw this.handleError(error, 'createDocument');
    }
  }

  /**
   * Update a document
   */
  protected async updateDocument<T>(
    collectionPath: string,
    documentId: string,
    updates: Partial<T>
  ): Promise<void> {
    try {
      const docRef = this.db!.collection(collectionPath).doc(documentId);
      await docRef.update(updates);
    } catch (error) {
      throw this.handleError(error, 'updateDocument');
    }
  }

  /**
   * Delete a document
   */
  protected async deleteDocument(
    collectionPath: string,
    documentId: string
  ): Promise<void> {
    try {
      const docRef = this.db!.collection(collectionPath).doc(documentId);
      await docRef.delete();
    } catch (error) {
      throw this.handleError(error, 'deleteDocument');
    }
  }

  /**
   * Query documents with filters
   */
  protected async queryDocuments<T>(
    collectionPath: string,
    filters?: QueryFilter[],
    orderBy?: OrderByClause[],
    limitCount?: number
  ): Promise<T[]> {
    try {
      let query: Query = this.db!.collection(collectionPath);

      // Apply filters
      if (filters) {
        filters.forEach(filter => {
          query = query.where(filter.field, filter.operator, filter.value);
        });
      }

      // Apply ordering
      if (orderBy) {
        orderBy.forEach(order => {
          query = query.orderBy(order.field, order.direction);
        });
      }

      // Apply limit
      if (limitCount) {
        query = query.limit(limitCount);
      }

      const querySnapshot = await query.get();
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as T[];
    } catch (error) {
      throw this.handleError(error, 'queryDocuments');
    }
  }

  /**
   * Get documents by reference
   */
  protected async getDocumentsByReference<T>(
    references: DocumentReference[]
  ): Promise<T[]> {
    try {
      if (references.length === 0) return [];

      const promises = references.map(ref => ref.get());
      const snapshots = await Promise.all(promises);
      
      return snapshots
        .filter(snap => snap.exists)
        .map(snap => ({
          id: snap.id,
          ...snap.data()
        })) as T[];
    } catch (error) {
      throw this.handleError(error, 'getDocumentsByReference');
    }
  }

  /**
   * Create a batch for multiple operations
   */
  protected createBatch(): WriteBatch {
    return this.db!.batch();
  }

  /**
   * Execute batch operations
   */
  protected async executeBatch(batch: WriteBatch): Promise<void> {
    try {
      await batch.commit();
    } catch (error) {
      throw this.handleError(error, 'executeBatch');
    }
  }

  /**
   * Run a transaction
   */
  protected async runTransaction<T>(
    updateFunction: (transaction: Transaction) => Promise<T>
  ): Promise<T> {
    try {
      return await this.db!.runTransaction(updateFunction);
    } catch (error) {
      throw this.handleError(error, 'runTransaction');
    }
  }

  /**
   * Batch create multiple documents
   */
  protected async batchCreateDocuments<T>(
    collectionPath: string,
    documents: Omit<T, 'id'>[],
    batchSize: number = 500
  ): Promise<string[]> {
    try {
      const documentIds: string[] = [];
      const collectionRef = this.db!.collection(collectionPath);

      // Process in batches to avoid Firestore limits
      for (let i = 0; i < documents.length; i += batchSize) {
        const batch = this.createBatch();
        const batchDocuments = documents.slice(i, i + batchSize);

        batchDocuments.forEach(docData => {
          const docRef = collectionRef.doc();
          batch.set(docRef, docData);
          documentIds.push(docRef.id);
        });

        await this.executeBatch(batch);
      }

      return documentIds;
    } catch (error) {
      throw this.handleError(error, 'batchCreateDocuments');
    }
  }

  /**
   * Batch update multiple documents
   */
  protected async batchUpdateDocuments<T>(
    collectionPath: string,
    updates: Array<{ id: string; data: Partial<T> }>,
    batchSize: number = 500
  ): Promise<void> {
    try {
      // Process in batches to avoid Firestore limits
      for (let i = 0; i < updates.length; i += batchSize) {
        const batch = this.createBatch();
        const batchUpdates = updates.slice(i, i + batchSize);

        batchUpdates.forEach(update => {
          const docRef = this.db!.collection(collectionPath).doc(update.id);
          batch.update(docRef, update.data as any);
        });

        await this.executeBatch(batch);
      }
    } catch (error) {
      throw this.handleError(error, 'batchUpdateDocuments');
    }
  }

  /**
   * Get collection reference
   */
  protected getCollectionRef(collectionPath: string): CollectionReference {
    return this.db!.collection(collectionPath);
  }

  /**
   * Get document reference
   */
  protected getDocumentRef(collectionPath: string, documentId: string): DocumentReference {
    return this.db!.collection(collectionPath).doc(documentId);
  }

  /**
   * Create server timestamp
   */
  protected serverTimestamp(): FieldValue {
    return FieldValue.serverTimestamp();
  }

  /**
   * Create Firestore timestamp from Date
   */
  protected createTimestamp(date?: Date): Timestamp {
    return Timestamp.fromDate(date || new Date());
  }

  /**
   * Check if document exists
   */
  protected async documentExists(
    collectionPath: string,
    documentId: string
  ): Promise<boolean> {
    try {
      const docRef = this.db!.collection(collectionPath).doc(documentId);
      const docSnap = await docRef.get();
      return docSnap.exists;
    } catch (error) {
      throw this.handleError(error, 'documentExists');
    }
  }

  /**
   * Count documents in collection
   */
  protected async countDocuments(
    collectionPath: string,
    filters?: QueryFilter[]
  ): Promise<number> {
    try {
      let query: Query = this.db!.collection(collectionPath);

      if (filters) {
        filters.forEach(filter => {
          query = query.where(filter.field, filter.operator, filter.value);
        });
      }

      const aggregateQuery = query.count();
      const snapshot = await aggregateQuery.get();
      return snapshot.data().count;
    } catch (error) {
      throw this.handleError(error, 'countDocuments');
    }
  }

  /**
   * Error handling with retry logic
   */
  private handleError(error: any, operation: string): FirestoreServiceError {
    console.error(`Firestore ${operation} error:`, error);

    // Map Firebase error codes to custom errors
    if (error.code) {
      switch (error.code) {
        case 'permission-denied':
          return new FirestoreServiceError(
            'Access denied',
            'PERMISSION_DENIED',
            403,
            operation
          );
        case 'not-found':
          return new FirestoreServiceError(
            'Document not found',
            'NOT_FOUND',
            404,
            operation
          );
        case 'already-exists':
          return new FirestoreServiceError(
            'Document already exists',
            'ALREADY_EXISTS',
            409,
            operation
          );
        case 'failed-precondition':
          return new FirestoreServiceError(
            'Operation failed precondition',
            'FAILED_PRECONDITION',
            400,
            operation
          );
        case 'resource-exhausted':
          return new FirestoreServiceError(
            'Resource exhausted',
            'RESOURCE_EXHAUSTED',
            429,
            operation
          );
        case 'unavailable':
          return new FirestoreServiceError(
            'Service unavailable',
            'UNAVAILABLE',
            503,
            operation
          );
        default:
          return new FirestoreServiceError(
            error.message || 'Unknown Firestore error',
            'UNKNOWN',
            500,
            operation
          );
      }
    }

    return new FirestoreServiceError(
      error.message || 'Unknown error',
      'UNKNOWN',
      500,
      operation
    );
  }

  /**
   * Retry operation with exponential backoff
   */
  protected async retryOperation<T>(
    operation: () => Promise<T>,
    maxRetries: number = 3,
    baseDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;

        // Don't retry on certain error types
        if (error instanceof FirestoreServiceError) {
          if (['PERMISSION_DENIED', 'NOT_FOUND', 'ALREADY_EXISTS'].includes(error.code)) {
            throw error;
          }
        }

        if (attempt === maxRetries) {
          break;
        }

        // Exponential backoff
        const delay = baseDelay * Math.pow(2, attempt);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    throw lastError!;
  }
}

/**
 * Custom Firestore Service Error
 */
export class FirestoreServiceError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number,
    public operation: string
  ) {
    super(message);
    this.name = 'FirestoreServiceError';
  }
}

/**
 * Query filter interface
 */
export interface QueryFilter {
  field: string;
  operator: FirebaseFirestore.WhereFilterOp;
  value: any;
}

/**
 * Order by clause interface
 */
export interface OrderByClause {
  field: string;
  direction?: 'asc' | 'desc';
}

/**
 * Pagination options
 */
export interface PaginationOptions {
  limit?: number;
  startAfter?: DocumentSnapshot;
  endBefore?: DocumentSnapshot;
}