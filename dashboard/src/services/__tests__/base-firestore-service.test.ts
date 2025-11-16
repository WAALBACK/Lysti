import { BaseFirestoreService, FirestoreServiceError } from '../base-firestore-service';
import { adminDb } from '@/lib/firebase-admin';

// Mock Firebase Admin
jest.mock('@/lib/firebase-admin', () => ({
  adminDb: {
    collection: jest.fn(),
    batch: jest.fn(),
    runTransaction: jest.fn()
  }
}));

// Mock Firestore methods
const mockCollection = {
  doc: jest.fn(),
  add: jest.fn(),
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  get: jest.fn(),
  count: jest.fn()
};

const mockDoc = {
  get: jest.fn(),
  set: jest.fn(),
  update: jest.fn(),
  delete: jest.fn()
};

const mockBatch = {
  set: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
  commit: jest.fn()
};

const mockQuery = {
  where: jest.fn(),
  orderBy: jest.fn(),
  limit: jest.fn(),
  get: jest.fn(),
  count: jest.fn()
};

// Test implementation of BaseFirestoreService
class TestFirestoreService extends BaseFirestoreService {
  async testGetDocument<T>(collectionPath: string, documentId: string): Promise<T | null> {
    return this.getDocument<T>(collectionPath, documentId);
  }

  async testCreateDocument<T>(collectionPath: string, data: Omit<T, 'id'>, documentId?: string): Promise<string> {
    return this.createDocument<T>(collectionPath, data, documentId);
  }

  async testUpdateDocument<T>(collectionPath: string, documentId: string, updates: Partial<T>): Promise<void> {
    return this.updateDocument<T>(collectionPath, documentId, updates);
  }

  async testDeleteDocument(collectionPath: string, documentId: string): Promise<void> {
    return this.deleteDocument(collectionPath, documentId);
  }

  async testQueryDocuments<T>(collectionPath: string, filters?: any[], orderBy?: any[], limitCount?: number): Promise<T[]> {
    return this.queryDocuments<T>(collectionPath, filters, orderBy, limitCount);
  }

  async testBatchCreateDocuments<T>(collectionPath: string, documents: Omit<T, 'id'>[]): Promise<string[]> {
    return this.batchCreateDocuments<T>(collectionPath, documents);
  }

  async testDocumentExists(collectionPath: string, documentId: string): Promise<boolean> {
    return this.documentExists(collectionPath, documentId);
  }

  async testCountDocuments(collectionPath: string): Promise<number> {
    return this.countDocuments(collectionPath);
  }

  testCreateBatch() {
    return this.createBatch();
  }

  async testExecuteBatch(batch: any): Promise<void> {
    return this.executeBatch(batch);
  }

  async testRunTransaction<T>(updateFunction: (transaction: any) => Promise<T>): Promise<T> {
    return this.runTransaction(updateFunction);
  }

  async testRetryOperation<T>(operation: () => Promise<T>, maxRetries?: number): Promise<T> {
    return this.retryOperation(operation, maxRetries);
  }
}

describe('BaseFirestoreService', () => {
  let service: TestFirestoreService;

  beforeEach(() => {
    jest.clearAllMocks();
    
    // Setup mock implementations
    (adminDb as any).collection.mockReturnValue(mockCollection);
    mockCollection.doc.mockReturnValue(mockDoc);
    mockCollection.add.mockReturnValue({ id: 'test-doc-id' });
    mockCollection.where.mockReturnValue(mockQuery);
    mockCollection.orderBy.mockReturnValue(mockQuery);
    mockCollection.limit.mockReturnValue(mockQuery);
    mockCollection.get.mockReturnValue({ docs: [] });
    
    mockQuery.where.mockReturnValue(mockQuery);
    mockQuery.orderBy.mockReturnValue(mockQuery);
    mockQuery.limit.mockReturnValue(mockQuery);
    mockQuery.get.mockReturnValue({ docs: [] });
    mockQuery.count.mockReturnValue({ get: jest.fn().mockResolvedValue({ data: () => ({ count: 0 }) }) });
    
    (adminDb as any).batch.mockReturnValue(mockBatch);
    
    service = new TestFirestoreService();
  });

  describe('constructor', () => {
    it('should initialize successfully when adminDb is available', () => {
      expect(service).toBeInstanceOf(TestFirestoreService);
    });

    it('should throw error when adminDb is not available', () => {
      (adminDb as any) = null;
      expect(() => new TestFirestoreService()).toThrow('Firebase Admin not initialized');
    });
  });

  describe('getDocument', () => {
    it('should return document data when document exists', async () => {
      const mockData = { name: 'Test Document', value: 123 };
      mockDoc.get.mockResolvedValue({
        exists: true,
        id: 'test-id',
        data: () => mockData
      });

      const result = await service.testGetDocument('test-collection', 'test-id');

      expect(result).toEqual({ id: 'test-id', ...mockData });
      expect(mockCollection.doc).toHaveBeenCalledWith('test-id');
      expect(mockDoc.get).toHaveBeenCalled();
    });

    it('should return null when document does not exist', async () => {
      mockDoc.get.mockResolvedValue({ exists: false });

      const result = await service.testGetDocument('test-collection', 'test-id');

      expect(result).toBeNull();
    });

    it('should handle errors and throw FirestoreServiceError', async () => {
      const error = new Error('Firestore error');
      (error as any).code = 'permission-denied';
      mockDoc.get.mockRejectedValue(error);

      await expect(service.testGetDocument('test-collection', 'test-id'))
        .rejects.toThrow(FirestoreServiceError);
    });
  });

  describe('createDocument', () => {
    it('should create document with auto-generated ID', async () => {
      const testData = { name: 'Test', value: 123 };
      mockCollection.add.mockResolvedValue({ id: 'auto-generated-id' });

      const result = await service.testCreateDocument('test-collection', testData);

      expect(result).toBe('auto-generated-id');
      expect(mockCollection.add).toHaveBeenCalledWith(testData);
    });

    it('should create document with specified ID', async () => {
      const testData = { name: 'Test', value: 123 };
      mockDoc.set.mockResolvedValue(undefined);

      const result = await service.testCreateDocument('test-collection', testData, 'custom-id');

      expect(result).toBe('custom-id');
      expect(mockCollection.doc).toHaveBeenCalledWith('custom-id');
      expect(mockDoc.set).toHaveBeenCalledWith(testData);
    });
  });

  describe('updateDocument', () => {
    it('should update document successfully', async () => {
      const updates = { name: 'Updated Name' };
      mockDoc.update.mockResolvedValue(undefined);

      await service.testUpdateDocument('test-collection', 'test-id', updates);

      expect(mockCollection.doc).toHaveBeenCalledWith('test-id');
      expect(mockDoc.update).toHaveBeenCalledWith(updates);
    });
  });

  describe('deleteDocument', () => {
    it('should delete document successfully', async () => {
      mockDoc.delete.mockResolvedValue(undefined);

      await service.testDeleteDocument('test-collection', 'test-id');

      expect(mockCollection.doc).toHaveBeenCalledWith('test-id');
      expect(mockDoc.delete).toHaveBeenCalled();
    });
  });

  describe('queryDocuments', () => {
    it('should query documents with filters and ordering', async () => {
      const mockDocs = [
        { id: 'doc1', data: () => ({ name: 'Doc 1' }) },
        { id: 'doc2', data: () => ({ name: 'Doc 2' }) }
      ];
      mockQuery.get.mockResolvedValue({ docs: mockDocs });

      const filters = [{ field: 'status', operator: '==', value: 'active' }];
      const orderBy = [{ field: 'createdAt', direction: 'desc' }];

      const result = await service.testQueryDocuments('test-collection', filters, orderBy, 10);

      expect(result).toEqual([
        { id: 'doc1', name: 'Doc 1' },
        { id: 'doc2', name: 'Doc 2' }
      ]);
      expect(mockCollection.where).toHaveBeenCalledWith('status', '==', 'active');
      expect(mockQuery.orderBy).toHaveBeenCalledWith('createdAt', 'desc');
      expect(mockQuery.limit).toHaveBeenCalledWith(10);
    });

    it('should query documents without filters', async () => {
      mockCollection.get.mockResolvedValue({ docs: [] });

      const result = await service.testQueryDocuments('test-collection');

      expect(result).toEqual([]);
      expect(mockCollection.get).toHaveBeenCalled();
    });
  });

  describe('batchCreateDocuments', () => {
    it('should create multiple documents in batches', async () => {
      const documents = [
        { name: 'Doc 1' },
        { name: 'Doc 2' },
        { name: 'Doc 3' }
      ];
      
      mockBatch.commit.mockResolvedValue(undefined);
      mockCollection.doc.mockReturnValue({ id: 'generated-id' });

      const result = await service.testBatchCreateDocuments('test-collection', documents);

      expect(result).toHaveLength(3);
      expect(mockBatch.set).toHaveBeenCalledTimes(3);
      expect(mockBatch.commit).toHaveBeenCalled();
    });
  });

  describe('documentExists', () => {
    it('should return true when document exists', async () => {
      mockDoc.get.mockResolvedValue({ exists: true });

      const result = await service.testDocumentExists('test-collection', 'test-id');

      expect(result).toBe(true);
    });

    it('should return false when document does not exist', async () => {
      mockDoc.get.mockResolvedValue({ exists: false });

      const result = await service.testDocumentExists('test-collection', 'test-id');

      expect(result).toBe(false);
    });
  });

  describe('countDocuments', () => {
    it('should return document count', async () => {
      const mockAggregateQuery = {
        get: jest.fn().mockResolvedValue({
          data: () => ({ count: 42 })
        })
      };
      mockCollection.count.mockReturnValue(mockAggregateQuery);

      const result = await service.testCountDocuments('test-collection');

      expect(result).toBe(42);
      expect(mockCollection.count).toHaveBeenCalled();
    });
  });

  describe('batch operations', () => {
    it('should create and execute batch', async () => {
      mockBatch.commit.mockResolvedValue(undefined);

      const batch = service.testCreateBatch();
      await service.testExecuteBatch(batch);

      expect(adminDb.batch).toHaveBeenCalled();
      expect(mockBatch.commit).toHaveBeenCalled();
    });
  });

  describe('transactions', () => {
    it('should run transaction successfully', async () => {
      const mockTransaction = { get: jest.fn(), set: jest.fn() };
      (adminDb as any).runTransaction.mockImplementation((fn) => fn(mockTransaction));

      const updateFunction = jest.fn().mockResolvedValue('transaction-result');

      const result = await service.testRunTransaction(updateFunction);

      expect(result).toBe('transaction-result');
      expect(updateFunction).toHaveBeenCalledWith(mockTransaction);
    });
  });

  describe('retryOperation', () => {
    it('should succeed on first attempt', async () => {
      const operation = jest.fn().mockResolvedValue('success');

      const result = await service.testRetryOperation(operation);

      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(1);
    });

    it('should retry on recoverable errors', async () => {
      const operation = jest.fn()
        .mockRejectedValueOnce(new Error('Temporary error'))
        .mockResolvedValue('success');

      const result = await service.testRetryOperation(operation, 2);

      expect(result).toBe('success');
      expect(operation).toHaveBeenCalledTimes(2);
    });

    it('should not retry on non-recoverable errors', async () => {
      const error = new FirestoreServiceError('Permission denied', 'PERMISSION_DENIED', 403, 'test');
      const operation = jest.fn().mockRejectedValue(error);

      await expect(service.testRetryOperation(operation, 2)).rejects.toThrow(error);
      expect(operation).toHaveBeenCalledTimes(1);
    });
  });

  describe('error handling', () => {
    it('should map Firebase errors correctly', async () => {
      const firebaseError = new Error('Permission denied');
      (firebaseError as any).code = 'permission-denied';
      mockDoc.get.mockRejectedValue(firebaseError);

      await expect(service.testGetDocument('test-collection', 'test-id'))
        .rejects.toThrow(FirestoreServiceError);
    });
  });
});

describe('FirestoreServiceError', () => {
  it('should create error with correct properties', () => {
    const error = new FirestoreServiceError('Test message', 'TEST_CODE', 400, 'testOperation');

    expect(error.message).toBe('Test message');
    expect(error.code).toBe('TEST_CODE');
    expect(error.statusCode).toBe(400);
    expect(error.operation).toBe('testOperation');
    expect(error.name).toBe('FirestoreServiceError');
  });
});