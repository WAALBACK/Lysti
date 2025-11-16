import { adminDb } from './firebase-admin';
import { WriteBatch, DocumentReference, Transaction } from 'firebase-admin/firestore';
import { FirebaseErrorHandler, ErrorContext } from './firebase-error-handler-enhanced';

/**
 * Firebase Batch Operations Utility
 * 
 * Provides efficient batch operations for bulk data manipulation
 * with proper error handling and progress tracking.
 */
export class FirebaseBatchOperations {
  private static readonly MAX_BATCH_SIZE = 500; // Firestore limit
  private static readonly MAX_TRANSACTION_SIZE = 500; // Firestore limit

  /**
   * Batch create multiple documents
   */
  static async batchCreate<T>(
    collectionPath: string,
    documents: Omit<T, 'id'>[],
    options: BatchOptions = {}
  ): Promise<BatchResult> {
    const context: ErrorContext = {
      operation: 'batchCreate',
      collection: collectionPath,
      metadata: { documentCount: documents.length }
    };

    return FirebaseErrorHandler.executeWithRetry(async () => {
      const result: BatchResult = {
        success: true,
        processedCount: 0,
        totalCount: documents.length,
        errors: [],
        documentIds: []
      };

      if (!adminDb) {
        throw new Error('Firebase Admin not initialized');
      }

      const collectionRef = adminDb.collection(collectionPath);
      const batches = this.createBatches(documents, options.batchSize);

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = adminDb.batch();
        const batchDocuments = batches[batchIndex];
        const batchDocumentIds: string[] = [];

        try {
          batchDocuments.forEach(docData => {
            const docRef = collectionRef.doc();
            batch.set(docRef, docData);
            batchDocumentIds.push(docRef.id);
          });

          await batch.commit();
          
          result.processedCount += batchDocuments.length;
          result.documentIds.push(...batchDocumentIds);

          // Progress callback
          if (options.onProgress) {
            options.onProgress({
              processed: result.processedCount,
              total: result.totalCount,
              percentage: (result.processedCount / result.totalCount) * 100
            });
          }

        } catch (error) {
          const batchError = {
            batchIndex,
            error: error instanceof Error ? error.message : String(error),
            documentCount: batchDocuments.length
          };
          
          result.errors.push(batchError);
          
          if (!options.continueOnError) {
            result.success = false;
            throw error;
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    }, context, options.retryOptions);
  }

  /**
   * Batch update multiple documents
   */
  static async batchUpdate<T>(
    collectionPath: string,
    updates: Array<{ id: string; data: Partial<T> }>,
    options: BatchOptions = {}
  ): Promise<BatchResult> {
    const context: ErrorContext = {
      operation: 'batchUpdate',
      collection: collectionPath,
      metadata: { updateCount: updates.length }
    };

    return FirebaseErrorHandler.executeWithRetry(async () => {
      const result: BatchResult = {
        success: true,
        processedCount: 0,
        totalCount: updates.length,
        errors: [],
        documentIds: updates.map(u => u.id)
      };

      if (!adminDb) {
        throw new Error('Firebase Admin not initialized');
      }

      const batches = this.createBatches(updates, options.batchSize);

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = adminDb.batch();
        const batchUpdates = batches[batchIndex];

        try {
          batchUpdates.forEach(update => {
            const docRef = adminDb.collection(collectionPath).doc(update.id);
            batch.update(docRef, update.data as any);
          });

          await batch.commit();
          result.processedCount += batchUpdates.length;

          // Progress callback
          if (options.onProgress) {
            options.onProgress({
              processed: result.processedCount,
              total: result.totalCount,
              percentage: (result.processedCount / result.totalCount) * 100
            });
          }

        } catch (error) {
          const batchError = {
            batchIndex,
            error: error instanceof Error ? error.message : String(error),
            documentCount: batchUpdates.length
          };
          
          result.errors.push(batchError);
          
          if (!options.continueOnError) {
            result.success = false;
            throw error;
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    }, context, options.retryOptions);
  }

  /**
   * Batch delete multiple documents
   */
  static async batchDelete(
    collectionPath: string,
    documentIds: string[],
    options: BatchOptions = {}
  ): Promise<BatchResult> {
    const context: ErrorContext = {
      operation: 'batchDelete',
      collection: collectionPath,
      metadata: { deleteCount: documentIds.length }
    };

    return FirebaseErrorHandler.executeWithRetry(async () => {
      const result: BatchResult = {
        success: true,
        processedCount: 0,
        totalCount: documentIds.length,
        errors: [],
        documentIds: [...documentIds]
      };

      if (!adminDb) {
        throw new Error('Firebase Admin not initialized');
      }

      const batches = this.createBatches(documentIds, options.batchSize);

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = adminDb.batch();
        const batchIds = batches[batchIndex];

        try {
          batchIds.forEach(id => {
            const docRef = adminDb.collection(collectionPath).doc(id);
            batch.delete(docRef);
          });

          await batch.commit();
          result.processedCount += batchIds.length;

          // Progress callback
          if (options.onProgress) {
            options.onProgress({
              processed: result.processedCount,
              total: result.totalCount,
              percentage: (result.processedCount / result.totalCount) * 100
            });
          }

        } catch (error) {
          const batchError = {
            batchIndex,
            error: error instanceof Error ? error.message : String(error),
            documentCount: batchIds.length
          };
          
          result.errors.push(batchError);
          
          if (!options.continueOnError) {
            result.success = false;
            throw error;
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    }, context, options.retryOptions);
  }

  /**
   * Execute multiple operations in a transaction
   */
  static async executeTransaction<T>(
    operations: TransactionOperation[],
    options: TransactionOptions = {}
  ): Promise<T> {
    const context: ErrorContext = {
      operation: 'executeTransaction',
      metadata: { operationCount: operations.length }
    };

    if (operations.length > this.MAX_TRANSACTION_SIZE) {
      throw new Error(`Transaction size exceeds limit of ${this.MAX_TRANSACTION_SIZE} operations`);
    }

    return FirebaseErrorHandler.executeWithRetry(async () => {
      if (!adminDb) {
        throw new Error('Firebase Admin not initialized');
      }

      return adminDb.runTransaction(async (transaction) => {
        const results: any[] = [];

        for (const operation of operations) {
          try {
            let result: any;

            switch (operation.type) {
              case 'get':
                const docRef = adminDb.collection(operation.collectionPath).doc(operation.documentId!);
                const docSnap = await transaction.get(docRef);
                result = docSnap.exists ? { id: docSnap.id, ...docSnap.data() } : null;
                break;

              case 'set':
                const setRef = adminDb.collection(operation.collectionPath).doc(operation.documentId!);
                transaction.set(setRef, operation.data!);
                result = operation.documentId;
                break;

              case 'update':
                const updateRef = adminDb.collection(operation.collectionPath).doc(operation.documentId!);
                transaction.update(updateRef, operation.data!);
                result = operation.documentId;
                break;

              case 'delete':
                const deleteRef = adminDb.collection(operation.collectionPath).doc(operation.documentId!);
                transaction.delete(deleteRef);
                result = operation.documentId;
                break;

              default:
                throw new Error(`Unknown transaction operation type: ${operation.type}`);
            }

            results.push(result);
          } catch (error) {
            if (!options.continueOnError) {
              throw error;
            }
            results.push({ error: error instanceof Error ? error.message : String(error) });
          }
        }

        return results as T;
      });
    }, context, options.retryOptions);
  }

  /**
   * Bulk upsert operations (create or update)
   */
  static async bulkUpsert<T>(
    collectionPath: string,
    documents: Array<{ id?: string; data: T }>,
    options: BatchOptions = {}
  ): Promise<BatchResult> {
    const context: ErrorContext = {
      operation: 'bulkUpsert',
      collection: collectionPath,
      metadata: { documentCount: documents.length }
    };

    return FirebaseErrorHandler.executeWithRetry(async () => {
      const result: BatchResult = {
        success: true,
        processedCount: 0,
        totalCount: documents.length,
        errors: [],
        documentIds: []
      };

      if (!adminDb) {
        throw new Error('Firebase Admin not initialized');
      }

      const collectionRef = adminDb.collection(collectionPath);
      const batches = this.createBatches(documents, options.batchSize);

      for (let batchIndex = 0; batchIndex < batches.length; batchIndex++) {
        const batch = adminDb.batch();
        const batchDocuments = batches[batchIndex];
        const batchDocumentIds: string[] = [];

        try {
          batchDocuments.forEach(doc => {
            const docId = doc.id || collectionRef.doc().id;
            const docRef = collectionRef.doc(docId);
            batch.set(docRef, doc.data, { merge: true });
            batchDocumentIds.push(docId);
          });

          await batch.commit();
          
          result.processedCount += batchDocuments.length;
          result.documentIds.push(...batchDocumentIds);

          // Progress callback
          if (options.onProgress) {
            options.onProgress({
              processed: result.processedCount,
              total: result.totalCount,
              percentage: (result.processedCount / result.totalCount) * 100
            });
          }

        } catch (error) {
          const batchError = {
            batchIndex,
            error: error instanceof Error ? error.message : String(error),
            documentCount: batchDocuments.length
          };
          
          result.errors.push(batchError);
          
          if (!options.continueOnError) {
            result.success = false;
            throw error;
          }
        }
      }

      result.success = result.errors.length === 0;
      return result;
    }, context, options.retryOptions);
  }

  /**
   * Create batches from array of items
   */
  private static createBatches<T>(items: T[], batchSize?: number): T[][] {
    const size = batchSize || this.MAX_BATCH_SIZE;
    const batches: T[][] = [];
    
    for (let i = 0; i < items.length; i += size) {
      batches.push(items.slice(i, i + size));
    }
    
    return batches;
  }
}

/**
 * Batch operation options
 */
export interface BatchOptions {
  batchSize?: number;
  continueOnError?: boolean;
  onProgress?: (progress: BatchProgress) => void;
  retryOptions?: {
    maxRetries?: number;
    baseDelay?: number;
  };
}

/**
 * Transaction options
 */
export interface TransactionOptions {
  continueOnError?: boolean;
  retryOptions?: {
    maxRetries?: number;
    baseDelay?: number;
  };
}

/**
 * Batch operation result
 */
export interface BatchResult {
  success: boolean;
  processedCount: number;
  totalCount: number;
  errors: BatchError[];
  documentIds: string[];
}

/**
 * Batch error information
 */
export interface BatchError {
  batchIndex: number;
  error: string;
  documentCount: number;
}

/**
 * Batch progress information
 */
export interface BatchProgress {
  processed: number;
  total: number;
  percentage: number;
}

/**
 * Transaction operation
 */
export interface TransactionOperation {
  type: 'get' | 'set' | 'update' | 'delete';
  collectionPath: string;
  documentId?: string;
  data?: any;
}