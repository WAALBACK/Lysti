/**
 * Integration Tests for User Management Features
 * Tests user creation, session management, data persistence, and storage operations
 */

const { userService } = require('../dashboard-vite/src/services/userService')
const { storage } = require('../dashboard-vite/src/services/storage')

describe('User Management Integration Tests', () => {
  beforeEach(async () => {
    // Clear all data before each test
    await storage.clearAllData()
  })

  describe('User Creation and Profile Management', () => {
    test('should create a new user with default profile', async () => {
      const userData = {
        displayName: 'Test User',
        defaultCountry: 'Nigeria'
      }

      const user = await userService.createUser(userData)

      expect(user).toBeDefined()
      expect(user.id).toBeDefined()
      expect(user.profile.displayName).toBe('Test User')
      expect(user.profile.defaultCountry).toBe('Nigeria')
      expect(user.preferences).toBeDefined()
      expect(user.createdAt).toBeDefined()
      expect(user.isActive).toBe(true)
    })

    test('should update user profile', async () => {
      const user = await userService.createUser({
        displayName: 'Original Name',
        defaultCountry: 'Nigeria'
      })

      await userService.updateUserProfile({
        displayName: 'Updated Name',
        email: 'test@example.com'
      })

      const updatedUser = userService.getCurrentUser()
      expect(updatedUser?.profile.displayName).toBe('Updated Name')
      expect(updatedUser?.profile.email).toBe('test@example.com')
    })

    test('should update user preferences', async () => {
      const user = await userService.createUser({
        displayName: 'Test User',
        defaultCountry: 'Nigeria'
      })

      await userService.updateUserPreferences({
        dashboard: {
          theme: 'dark',
          layout: 'compact',
          defaultView: 'analysis'
        }
      })

      const updatedUser = userService.getCurrentUser()
      expect(updatedUser?.preferences.dashboard.theme).toBe('dark')
      expect(updatedUser?.preferences.dashboard.layout).toBe('compact')
    })
  })

  describe('Session Management', () => {
    test('should create and validate user session', async () => {
      const user = await userService.createUser({
        displayName: 'Session Test User',
        defaultCountry: 'Nigeria'
      })

      const session = userService.getCurrentSession()
      expect(session).toBeDefined()
      expect(session?.userId).toBe(user.id)
      expect(session?.isActive).toBe(true)

      const isValid = await userService.validateSession()
      expect(isValid).toBe(true)
    })

    test('should persist session across service instances', async () => {
      const user = await userService.createUser({
        displayName: 'Persistence Test',
        defaultCountry: 'Nigeria'
      })

      // Simulate service restart by creating new instance
      const newUserService = require('../dashboard-vite/src/services/userService').userService
      await newUserService.initializeUserService()

      const currentUser = newUserService.getCurrentUser()
      expect(currentUser?.id).toBe(user.id)
    })

    test('should handle session expiration', async () => {
      const user = await userService.createUser({
        displayName: 'Expiration Test',
        defaultCountry: 'Nigeria'
      })

      // Manually expire the session
      const session = userService.getCurrentSession()
      if (session) {
        session.expiresAt = Date.now() - 1000 // Expired 1 second ago
        await storage.saveUserSession(session)
      }

      const isValid = await userService.validateSession()
      expect(isValid).toBe(false)
    })
  })

  describe('Data Persistence and Storage', () => {
    test('should persist user data across browser sessions', async () => {
      const user = await userService.createUser({
        displayName: 'Persistence Test',
        defaultCountry: 'Nigeria'
      })

      // Simulate browser refresh by clearing service state
      userService.logout()

      // Re-initialize service
      await userService.initializeUserService()

      // Should auto-login with existing session
      const currentUser = userService.getCurrentUser()
      expect(currentUser?.id).toBe(user.id)
    })

    test('should export and import user data', async () => {
      // Create user with data
      const user = await userService.createUser({
        displayName: 'Export Test',
        defaultCountry: 'Nigeria'
      })

      // Export data
      const exportData = await storage.exportData()
      expect(exportData.user).toBeDefined()
      expect(exportData.user?.id).toBe(user.id)

      // Clear all data
      await storage.clearAllData()

      // Import data
      await storage.importData(exportData)

      // Verify data was restored
      const restoredUser = await storage.loadCurrentUser()
      expect(restoredUser?.id).toBe(user.id)
      expect(restoredUser?.profile.displayName).toBe('Export Test')
    })

    test('should handle data cleanup based on retention policy', async () => {
      // Create user with short retention period
      const user = await userService.createUser({
        displayName: 'Cleanup Test',
        defaultCountry: 'Nigeria'
      })

      await userService.updateUserPreferences({
        dataRetention: 0 // Immediate cleanup
      })

      // Run maintenance
      await storage.performMaintenance()

      // User should still exist (retention 0 means never delete)
      const currentUser = userService.getCurrentUser()
      expect(currentUser?.id).toBe(user.id)
    })
  })

  describe('Authentication State', () => {
    test('should track authentication state correctly', async () => {
      expect(userService.isAuthenticated()).toBe(false)

      await userService.createUser({
        displayName: 'Auth Test',
        defaultCountry: 'Nigeria'
      })

      expect(userService.isAuthenticated()).toBe(true)

      await userService.logout()
      expect(userService.isAuthenticated()).toBe(false)
    })

    test('should handle multiple user scenarios', async () => {
      const user1 = await userService.createUser({
        displayName: 'User One',
        defaultCountry: 'Nigeria'
      })

      await userService.logout()

      const user2 = await userService.createUser({
        displayName: 'User Two',
        defaultCountry: 'Kenya'
      })

      expect(userService.getCurrentUser()?.id).toBe(user2.id)
      expect(userService.getCurrentUser()?.id).not.toBe(user1.id)
    })
  })

  describe('Error Handling', () => {
    test('should handle invalid user data gracefully', async () => {
      await expect(userService.createUser({
        displayName: '',
        defaultCountry: 'Nigeria'
      })).rejects.toThrow()
    })

    test('should handle storage failures gracefully', async () => {
      // Mock storage failure
      const originalSave = storage.saveUserProfile
      storage.saveUserProfile = jest.fn().mockRejectedValue(new Error('Storage failed'))

      await expect(userService.createUser({
        displayName: 'Error Test',
        defaultCountry: 'Nigeria'
      })).rejects.toThrow()

      // Restore original function
      storage.saveUserProfile = originalSave
    })

    test('should handle session validation failures', async () => {
      const user = await userService.createUser({
        displayName: 'Session Error Test',
        defaultCountry: 'Nigeria'
      })

      // Corrupt session data
      const session = userService.getCurrentSession()
      if (session) {
        session.token = ''
        await storage.saveUserSession(session)
      }

      const isValid = await userService.validateSession()
      expect(isValid).toBe(false)
    })
  })
})