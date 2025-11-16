import { BaseFirestoreService, QueryFilter, OrderByClause } from './base-firestore-service';
import { User, UserRole, SubscriptionTier, COLLECTIONS } from '@/types/firebase-schema';
import { validateUserData, validateAndThrow, validateWithErrors } from '@/utils/firebase-validation';
import { Timestamp } from 'firebase-admin/firestore';

/**
 * User Collection Service
 * 
 * Provides CRUD operations and business logic for User documents in Firestore.
 * Handles user profile management, subscription tier validation, and role-based access.
 */
export class UserService extends BaseFirestoreService {
  private readonly collectionPath = COLLECTIONS.USERS;

  /**
   * Create a new user
   */
  async createUser(userData: Omit<User, 'createdAt'>, userId?: string): Promise<string> {
    const userWithTimestamp: Omit<User, 'id'> = {
      ...userData,
      createdAt: this.createTimestamp()
    };

    // Validate user data
    validateAndThrow(userWithTimestamp, validateUserData, validateWithErrors.user);

    // Check if user with email already exists
    const existingUser = await this.getUserByEmail(userData.email);
    if (existingUser) {
      throw new Error(`User with email ${userData.email} already exists`);
    }

    return await this.createDocument<User>(this.collectionPath, userWithTimestamp, userId);
  }

  /**
   * Get user by ID
   */
  async getUserById(userId: string): Promise<User | null> {
    return await this.getDocument<User>(this.collectionPath, userId);
  }

  /**
   * Get user by email
   */
  async getUserByEmail(email: string): Promise<User | null> {
    const filters: QueryFilter[] = [
      { field: 'email', operator: '==', value: email }
    ];

    const users = await this.queryDocuments<User>(this.collectionPath, filters, undefined, 1);
    return users.length > 0 ? users[0] : null;
  }

  /**
   * Update user profile
   */
  async updateUserProfile(
    userId: string, 
    updates: Partial<Omit<User, 'id' | 'email' | 'createdAt'>>
  ): Promise<void> {
    // Validate that user exists
    const existingUser = await this.getUserById(userId);
    if (!existingUser) {
      throw new Error(`User with ID ${userId} not found`);
    }

    // Validate updates
    const updatedUser = { ...existingUser, ...updates };
    validateAndThrow(updatedUser, validateUserData, validateWithErrors.user);

    await this.updateDocument<User>(this.collectionPath, userId, updates);
  }

  /**
   * Update user subscription tier
   */
  async updateSubscriptionTier(userId: string, subscriptionTier: SubscriptionTier): Promise<void> {
    // Validate subscription tier
    if (!Object.values(SubscriptionTier).includes(subscriptionTier)) {
      throw new Error(`Invalid subscription tier: ${subscriptionTier}`);
    }

    await this.updateDocument<User>(this.collectionPath, userId, { subscriptionTier });
  }

  /**
   * Update user role
   */
  async updateUserRole(userId: string, role: UserRole): Promise<void> {
    // Validate role
    if (!Object.values(UserRole).includes(role)) {
      throw new Error(`Invalid user role: ${role}`);
    }

    await this.updateDocument<User>(this.collectionPath, userId, { role });
  }

  /**
   * Get users by country
   */
  async getUsersByCountry(
    country: string, 
    limit?: number, 
    orderBy?: OrderByClause[]
  ): Promise<User[]> {
    const filters: QueryFilter[] = [
      { field: 'country', operator: '==', value: country }
    ];

    return await this.queryDocuments<User>(
      this.collectionPath, 
      filters, 
      orderBy || [{ field: 'createdAt', direction: 'desc' }], 
      limit
    );
  }

  /**
   * Get users by role
   */
  async getUsersByRole(
    role: UserRole, 
    limit?: number, 
    orderBy?: OrderByClause[]
  ): Promise<User[]> {
    const filters: QueryFilter[] = [
      { field: 'role', operator: '==', value: role }
    ];

    return await this.queryDocuments<User>(
      this.collectionPath, 
      filters, 
      orderBy || [{ field: 'createdAt', direction: 'desc' }], 
      limit
    );
  }

  /**
   * Get users by subscription tier
   */
  async getUsersBySubscriptionTier(
    subscriptionTier: SubscriptionTier, 
    limit?: number, 
    orderBy?: OrderByClause[]
  ): Promise<User[]> {
    const filters: QueryFilter[] = [
      { field: 'subscriptionTier', operator: '==', value: subscriptionTier }
    ];

    return await this.queryDocuments<User>(
      this.collectionPath, 
      filters, 
      orderBy || [{ field: 'createdAt', direction: 'desc' }], 
      limit
    );
  }

  /**
   * Get users by country and role
   */
  async getUsersByCountryAndRole(
    country: string, 
    role: UserRole, 
    limit?: number, 
    orderBy?: OrderByClause[]
  ): Promise<User[]> {
    const filters: QueryFilter[] = [
      { field: 'country', operator: '==', value: country },
      { field: 'role', operator: '==', value: role }
    ];

    return await this.queryDocuments<User>(
      this.collectionPath, 
      filters, 
      orderBy || [{ field: 'createdAt', direction: 'desc' }], 
      limit
    );
  }

  /**
   * Check if user has required subscription tier
   */
  async hasSubscriptionTier(userId: string, requiredTier: SubscriptionTier): Promise<boolean> {
    const user = await this.getUserById(userId);
    if (!user) {
      return false;
    }

    // Define tier hierarchy
    const tierHierarchy = {
      [SubscriptionTier.FREE]: 0,
      [SubscriptionTier.BASIC]: 1,
      [SubscriptionTier.PREMIUM]: 2,
      [SubscriptionTier.ENTERPRISE]: 3
    };

    const userTierLevel = tierHierarchy[user.subscriptionTier as SubscriptionTier];
    const requiredTierLevel = tierHierarchy[requiredTier];

    return userTierLevel >= requiredTierLevel;
  }

  /**
   * Check if user has required role
   */
  async hasRole(userId: string, requiredRole: UserRole): Promise<boolean> {
    const user = await this.getUserById(userId);
    if (!user) {
      return false;
    }

    return user.role === requiredRole;
  }

  /**
   * Check if user has any of the required roles
   */
  async hasAnyRole(userId: string, requiredRoles: UserRole[]): Promise<boolean> {
    const user = await this.getUserById(userId);
    if (!user) {
      return false;
    }

    return requiredRoles.includes(user.role as UserRole);
  }

  /**
   * Delete user
   */
  async deleteUser(userId: string): Promise<void> {
    // Validate that user exists
    const existingUser = await this.getUserById(userId);
    if (!existingUser) {
      throw new Error(`User with ID ${userId} not found`);
    }

    await this.deleteDocument(this.collectionPath, userId);
  }

  /**
   * Get user count by filters
   */
  async getUserCount(filters?: QueryFilter[]): Promise<number> {
    return await this.countDocuments(this.collectionPath, filters);
  }

  /**
   * Get user count by country
   */
  async getUserCountByCountry(country: string): Promise<number> {
    const filters: QueryFilter[] = [
      { field: 'country', operator: '==', value: country }
    ];
    return await this.countDocuments(this.collectionPath, filters);
  }

  /**
   * Get user count by subscription tier
   */
  async getUserCountBySubscriptionTier(subscriptionTier: SubscriptionTier): Promise<number> {
    const filters: QueryFilter[] = [
      { field: 'subscriptionTier', operator: '==', value: subscriptionTier }
    ];
    return await this.countDocuments(this.collectionPath, filters);
  }

  /**
   * Batch create users
   */
  async batchCreateUsers(users: Omit<User, 'id' | 'createdAt'>[]): Promise<string[]> {
    const usersWithTimestamp = users.map(user => ({
      ...user,
      createdAt: this.createTimestamp()
    }));

    // Validate all users
    usersWithTimestamp.forEach(user => {
      validateAndThrow(user, validateUserData, validateWithErrors.user);
    });

    return await this.batchCreateDocuments<User>(this.collectionPath, usersWithTimestamp);
  }

  /**
   * Batch update users
   */
  async batchUpdateUsers(updates: Array<{ id: string; data: Partial<User> }>): Promise<void> {
    // Validate all updates
    for (const update of updates) {
      const existingUser = await this.getUserById(update.id);
      if (!existingUser) {
        throw new Error(`User with ID ${update.id} not found`);
      }

      const updatedUser = { ...existingUser, ...update.data };
      validateAndThrow(updatedUser, validateUserData, validateWithErrors.user);
    }

    await this.batchUpdateDocuments<User>(this.collectionPath, updates);
  }

  /**
   * Search users by display name
   */
  async searchUsersByDisplayName(
    searchTerm: string, 
    limit: number = 10
  ): Promise<User[]> {
    // Note: Firestore doesn't support full-text search natively
    // This is a simple prefix search implementation
    const filters: QueryFilter[] = [
      { field: 'displayName', operator: '>=', value: searchTerm },
      { field: 'displayName', operator: '<', value: searchTerm + '\uf8ff' }
    ];

    return await this.queryDocuments<User>(
      this.collectionPath, 
      filters, 
      [{ field: 'displayName', direction: 'asc' }], 
      limit
    );
  }

  /**
   * Get users created within date range
   */
  async getUsersCreatedBetween(
    startDate: Date, 
    endDate: Date, 
    limit?: number
  ): Promise<User[]> {
    const filters: QueryFilter[] = [
      { field: 'createdAt', operator: '>=', value: this.createTimestamp(startDate) },
      { field: 'createdAt', operator: '<=', value: this.createTimestamp(endDate) }
    ];

    return await this.queryDocuments<User>(
      this.collectionPath, 
      filters, 
      [{ field: 'createdAt', direction: 'desc' }], 
      limit
    );
  }

  /**
   * Update user's last activity timestamp
   */
  async updateLastActivity(userId: string): Promise<void> {
    await this.updateDocument<User>(this.collectionPath, userId, {
      lastActivityAt: this.serverTimestamp()
    } as any);
  }

  /**
   * Check if user exists
   */
  async userExists(userId: string): Promise<boolean> {
    return await this.documentExists(this.collectionPath, userId);
  }

  /**
   * Get user reference for use in other collections
   */
  getUserReference(userId: string) {
    return this.getDocumentRef(this.collectionPath, userId);
  }
}

// Export singleton instance
export const userService = new UserService();