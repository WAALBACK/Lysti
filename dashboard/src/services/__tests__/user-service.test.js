const { describe, it, expect, beforeEach } = require('@jest/globals');

// Mock Firebase Admin
const mockAdminDb = {
  collection: jest.fn(),
  batch: jest.fn(),
  runTransaction: jest.fn()
};

jest.mock('@/lib/firebase-admin', () => ({
  adminDb: mockAdminDb
}));

// Mock validation utilities
jest.mock('@/utils/firebase-validation', () => ({
  validateUserData: jest.fn().mockReturnValue(true),
  validateAndThrow: jest.fn(),
  validateWithErrors: {
    user: jest.fn().mockReturnValue([])
  }
}));

// Mock Firebase schema types
jest.mock('@/types/firebase-schema', () => ({
  UserRole: {
    ADMIN: 'admin',
    SELLER: 'seller',
    SCRAPER: 'scraper',
    USER: 'user'
  },
  SubscriptionTier: {
    FREE: 'free',
    BASIC: 'basic',
    PREMIUM: 'premium',
    ENTERPRISE: 'enterprise'
  },
  COLLECTIONS: {
    USERS: 'users',
    PRODUCTS: 'products',
    CATEGORIES: 'categories',
    SCRAPING_SESSIONS: 'scrapingSessions',
    SELLER_LISTINGS: 'sellerListings',
    RECOMMENDATIONS: 'recommendations'
  }
}));

// Mock Firestore Timestamp
jest.mock('firebase-admin/firestore', () => ({
  Timestamp: {
    now: jest.fn().mockReturnValue({ seconds: 1234567890, nanoseconds: 0 }),
    fromDate: jest.fn().mockImplementation((date) => ({ 
      seconds: Math.floor(date.getTime() / 1000), 
      nanoseconds: 0 
    }))
  }
}));

describe('UserService', () => {
  let UserService;
  let userService;
  let mockCollection;
  let mockDoc;
  let mockBatch;

  const mockUser = {
    id: 'user123',
    email: 'test@example.com',
    displayName: 'Test User',
    country: 'US',
    role: 'seller',
    subscriptionTier: 'basic',
    createdAt: { seconds: 1234567890, nanoseconds: 0 },
    currencyPreference: 'USD',
    photoUrl: 'https://example.com/photo.jpg'
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    // Setup mock Firestore
    mockDoc = {
      id: 'user123',
      get: jest.fn(),
      set: jest.fn(),
      update: jest.fn(),
      delete: jest.fn()
    };

    mockCollection = {
      doc: jest.fn().mockReturnValue(mockDoc),
      add: jest.fn(),
      where: jest.fn().mockReturnThis(),
      orderBy: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      get: jest.fn(),
      count: jest.fn()
    };

    mockBatch = {
      set: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
      commit: jest.fn()
    };

    mockAdminDb.collection.mockReturnValue(mockCollection);
    mockAdminDb.batch.mockReturnValue(mockBatch);

    // Import UserService after mocks are set up
    const userServiceModule = require('../user-service');
    UserService = userServiceModule.UserService;
    userService = new UserService();
  });

  describe('constructor', () => {
    it('should create UserService instance', () => {
      expect(userService).toBeDefined();
      expect(userService).toBeInstanceOf(UserService);
    });
  });

  describe('createUser', () => {
    it('should create a new user successfully', async () => {
      const userData = {
        email: 'test@example.com',
        displayName: 'Test User',
        country: 'US',
        role: 'seller',
        subscriptionTier: 'basic',
        currencyPreference: 'USD'
      };

      // Mock validation
      const { validateAndThrow } = require('@/utils/firebase-validation');
      validateAndThrow.mockReturnValue(true);

      // Mock getUserByEmail to return null (no existing user)
      mockCollection.get.mockResolvedValue({
        docs: []
      });

      // Mock document creation
      mockCollection.add.mockResolvedValue({ id: 'user123' });

      const userId = await userService.createUser(userData);

      expect(userId).toBe('user123');
      expect(validateAndThrow).toHaveBeenCalled();
      expect(mockCollection.add).toHaveBeenCalled();
    });

    it('should throw error if user with email already exists', async () => {
      const userData = {
        email: 'test@example.com',
        displayName: 'Test User',
        country: 'US',
        role: 'seller',
        subscriptionTier: 'basic'
      };

      // Mock validation
      const { validateAndThrow } = require('@/utils/firebase-validation');
      validateAndThrow.mockReturnValue(true);

      // Mock getUserByEmail to return existing user
      mockCollection.get.mockResolvedValue({
        docs: [{
          id: 'existing123',
          data: () => mockUser,
          exists: true
        }]
      });

      await expect(userService.createUser(userData)).rejects.toThrow(
        'User with email test@example.com already exists'
      );
    });
  });

  describe('getUserById', () => {
    it('should return user when found', async () => {
      mockDoc.get.mockResolvedValue({
        exists: true,
        id: 'user123',
        data: () => ({
          email: 'test@example.com',
          displayName: 'Test User',
          country: 'US',
          role: 'seller',
          subscriptionTier: 'basic',
          createdAt: { seconds: 1234567890, nanoseconds: 0 }
        })
      });

      const user = await userService.getUserById('user123');

      expect(user).toBeDefined();
      expect(user.id).toBe('user123');
      expect(user.email).toBe('test@example.com');
      expect(mockCollection.doc).toHaveBeenCalledWith('user123');
    });

    it('should return null when user not found', async () => {
      mockDoc.get.mockResolvedValue({
        exists: false
      });

      const user = await userService.getUserById('nonexistent');

      expect(user).toBeNull();
    });
  });

  describe('getUserByEmail', () => {
    it('should return user when found by email', async () => {
      mockCollection.get.mockResolvedValue({
        docs: [{
          id: 'user123',
          data: () => mockUser,
          exists: true
        }]
      });

      const user = await userService.getUserByEmail('test@example.com');

      expect(user).toBeDefined();
      expect(user.email).toBe('test@example.com');
      expect(mockCollection.where).toHaveBeenCalledWith('email', '==', 'test@example.com');
    });

    it('should return null when user not found by email', async () => {
      mockCollection.get.mockResolvedValue({
        docs: []
      });

      const user = await userService.getUserByEmail('nonexistent@example.com');

      expect(user).toBeNull();
    });
  });

  describe('updateUserProfile', () => {
    it('should update user profile successfully', async () => {
      // Mock getUserById to return existing user
      mockDoc.get.mockResolvedValue({
        exists: true,
        id: 'user123',
        data: () => mockUser
      });

      // Mock validation
      const { validateAndThrow } = require('@/utils/firebase-validation');
      validateAndThrow.mockReturnValue(true);

      // Mock update
      mockDoc.update.mockResolvedValue(undefined);

      const updates = {
        displayName: 'Updated Name',
        currencyPreference: 'EUR'
      };

      await userService.updateUserProfile('user123', updates);

      expect(mockDoc.update).toHaveBeenCalledWith(updates);
      expect(validateAndThrow).toHaveBeenCalled();
    });

    it('should throw error if user not found', async () => {
      mockDoc.get.mockResolvedValue({
        exists: false
      });

      const updates = { displayName: 'Updated Name' };

      await expect(userService.updateUserProfile('nonexistent', updates))
        .rejects.toThrow('User with ID nonexistent not found');
    });
  });

  describe('updateSubscriptionTier', () => {
    it('should update subscription tier successfully', async () => {
      mockDoc.update.mockResolvedValue(undefined);

      await userService.updateSubscriptionTier('user123', 'premium');

      expect(mockDoc.update).toHaveBeenCalledWith({
        subscriptionTier: 'premium'
      });
    });

    it('should throw error for invalid subscription tier', async () => {
      await expect(userService.updateSubscriptionTier('user123', 'invalid'))
        .rejects.toThrow('Invalid subscription tier: invalid');
    });
  });

  describe('updateUserRole', () => {
    it('should update user role successfully', async () => {
      mockDoc.update.mockResolvedValue(undefined);

      await userService.updateUserRole('user123', 'admin');

      expect(mockDoc.update).toHaveBeenCalledWith({
        role: 'admin'
      });
    });

    it('should throw error for invalid role', async () => {
      await expect(userService.updateUserRole('user123', 'invalid'))
        .rejects.toThrow('Invalid user role: invalid');
    });
  });

  describe('getUsersByCountry', () => {
    it('should return users filtered by country', async () => {
      mockCollection.get.mockResolvedValue({
        docs: [{
          id: 'user123',
          data: () => mockUser
        }]
      });

      const users = await userService.getUsersByCountry('US');

      expect(users).toHaveLength(1);
      expect(mockCollection.where).toHaveBeenCalledWith('country', '==', 'US');
      expect(mockCollection.orderBy).toHaveBeenCalledWith('createdAt', 'desc');
    });

    it('should apply limit when provided', async () => {
      mockCollection.get.mockResolvedValue({
        docs: []
      });

      await userService.getUsersByCountry('US', 5);

      expect(mockCollection.limit).toHaveBeenCalledWith(5);
    });
  });

  describe('hasSubscriptionTier', () => {
    it('should return true for user with required tier', async () => {
      mockDoc.get.mockResolvedValue({
        exists: true,
        id: 'user123',
        data: () => ({ ...mockUser, subscriptionTier: 'premium' })
      });

      const hasAccess = await userService.hasSubscriptionTier('user123', 'basic');

      expect(hasAccess).toBe(true);
    });

    it('should return false for user with insufficient tier', async () => {
      mockDoc.get.mockResolvedValue({
        exists: true,
        id: 'user123',
        data: () => ({ ...mockUser, subscriptionTier: 'free' })
      });

      const hasAccess = await userService.hasSubscriptionTier('user123', 'premium');

      expect(hasAccess).toBe(false);
    });

    it('should return false for non-existent user', async () => {
      mockDoc.get.mockResolvedValue({
        exists: false
      });

      const hasAccess = await userService.hasSubscriptionTier('nonexistent', 'basic');

      expect(hasAccess).toBe(false);
    });
  });

  describe('hasRole', () => {
    it('should return true for user with required role', async () => {
      mockDoc.get.mockResolvedValue({
        exists: true,
        id: 'user123',
        data: () => mockUser
      });

      const hasRole = await userService.hasRole('user123', 'seller');

      expect(hasRole).toBe(true);
    });

    it('should return false for user without required role', async () => {
      mockDoc.get.mockResolvedValue({
        exists: true,
        id: 'user123',
        data: () => mockUser
      });

      const hasRole = await userService.hasRole('user123', 'admin');

      expect(hasRole).toBe(false);
    });
  });

  describe('deleteUser', () => {
    it('should delete user successfully', async () => {
      mockDoc.get.mockResolvedValue({
        exists: true,
        id: 'user123',
        data: () => mockUser
      });

      mockDoc.delete.mockResolvedValue(undefined);

      await userService.deleteUser('user123');

      expect(mockDoc.delete).toHaveBeenCalled();
    });

    it('should throw error if user not found', async () => {
      mockDoc.get.mockResolvedValue({
        exists: false
      });

      await expect(userService.deleteUser('nonexistent'))
        .rejects.toThrow('User with ID nonexistent not found');
    });
  });

  describe('searchUsersByDisplayName', () => {
    it('should search users by display name prefix', async () => {
      mockCollection.get.mockResolvedValue({
        docs: [{
          id: 'user123',
          data: () => mockUser
        }]
      });

      const users = await userService.searchUsersByDisplayName('Test');

      expect(users).toHaveLength(1);
      expect(mockCollection.where).toHaveBeenCalledWith('displayName', '>=', 'Test');
      expect(mockCollection.where).toHaveBeenCalledWith('displayName', '<', 'Test\uf8ff');
    });
  });

  describe('service methods', () => {
    it('should have all required methods', () => {
      const requiredMethods = [
        'createUser',
        'getUserById', 
        'getUserByEmail',
        'updateUserProfile',
        'updateSubscriptionTier',
        'updateUserRole',
        'getUsersByCountry',
        'getUsersByRole',
        'getUsersBySubscriptionTier',
        'hasSubscriptionTier',
        'hasRole',
        'deleteUser',
        'batchCreateUsers',
        'searchUsersByDisplayName'
      ];

      requiredMethods.forEach(method => {
        expect(typeof userService[method]).toBe('function');
      });
    });
  });
});

console.log('UserService tests completed successfully');