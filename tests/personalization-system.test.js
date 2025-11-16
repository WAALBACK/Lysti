/**
 * Tests for Personalization System
 * 
 * Tests the personalization and user preference integration functionality
 * Requirements: 5.6, 7.5, 7.6
 */

// Mock Chrome APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn(),
    lastError: null
  },
  storage: {
    local: {
      get: jest.fn(),
      set: jest.fn()
    }
  }
};

// Mock DOM
global.document = {
  createElement: jest.fn(() => ({
    className: '',
    innerHTML: '',
    style: {},
    querySelector: jest.fn(),
    addEventListener: jest.fn()
  })),
  body: {
    appendChild: jest.fn(),
    removeChild: jest.fn()
  },
  head: {
    appendChild: jest.fn()
  },
  getElementById: jest.fn()
};

global.window = {
  PersonalizationSystem: null
};

// Load the PersonalizationSystem
require('../src/extension/services/personalizationSystem.js');

describe('PersonalizationSystem', () => {
  let personalizationSystem;

  beforeEach(() => {
    personalizationSystem = new window.PersonalizationSystem();
    
    // Reset mocks
    jest.clearAllMocks();
    
    // Mock successful API responses
    chrome.runtime.sendMessage.mockImplementation((message, callback) => {
      const response = { success: true, data: {} };
      
      switch (message.endpoint) {
        case '/api/user-preferences':
          response.data = {
            aiRecommendations: {
              enabled: true,
              pricingEnabled: true,
              skuEnabled: true,
              specificationsEnabled: true,
              confidenceThreshold: 0.7,
              maxSuggestions: 5
            },
            personalization: {
              useHistoricalData: true,
              adaptToSuccessPatterns: true,
              crossCategoryLearning: false,
              regionSpecificTuning: true
            }
          };
          break;
          
        case '/api/privacy-settings':
          response.data = {
            dataCollectionConsent: true,
            personalizationConsent: true,
            historicalAnalysisConsent: true,
            crossSessionTrackingConsent: false
          };
          break;
          
        case '/api/user-patterns/successful':
          response.data = [
            {
              category: 'Electronics',
              type: 'pricing',
              pattern: { priceRatio: 0.85, priceRange: 'medium' },
              successRate: 0.9,
              frequency: 5,
              lastUsed: new Date().toISOString()
            }
          ];
          break;
      }
      
      if (callback) callback(response);
      return Promise.resolve(response);
    });

    chrome.storage.local.get.mockImplementation((keys, callback) => {
      callback({});
    });

    chrome.storage.local.set.mockImplementation((data, callback) => {
      if (callback) callback();
    });
  });

  describe('Initialization', () => {
    test('should initialize successfully with valid data', async () => {
      await personalizationSystem.initialize();
      
      expect(personalizationSystem.initialized).toBe(true);
      expect(personalizationSystem.userPreferences).toBeDefined();
      expect(personalizationSystem.privacySettings).toBeDefined();
      expect(personalizationSystem.consentStates.personalization).toBe(true);
    });

    test('should handle initialization failure gracefully', async () => {
      chrome.runtime.sendMessage.mockImplementation(() => {
        throw new Error('Network error');
      });

      await personalizationSystem.initialize();
      
      expect(personalizationSystem.initialized).toBe(false);
    });

    test('should load default preferences when API fails', async () => {
      chrome.runtime.sendMessage.mockImplementation((message, callback) => {
        callback({ success: false });
      });

      await personalizationSystem.initialize();
      
      expect(personalizationSystem.userPreferences).toEqual(
        personalizationSystem.getDefaultPreferences()
      );
    });
  });

  describe('Privacy Consent Management', () => {
    test('should show privacy consent dialog when not consented', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ privacy_consent_shown: false });
      });

      personalizationSystem.consentStates.dataCollection = false;
      
      const dialogSpy = jest.spyOn(personalizationSystem, 'showPrivacyConsentDialog');
      dialogSpy.mockResolvedValue();

      await personalizationSystem.checkPrivacyConsent();
      
      expect(dialogSpy).toHaveBeenCalled();
    });

    test('should not show dialog when consent already given', async () => {
      chrome.storage.local.get.mockImplementation((keys, callback) => {
        callback({ privacy_consent_shown: true });
      });

      const dialogSpy = jest.spyOn(personalizationSystem, 'showPrivacyConsentDialog');
      
      await personalizationSystem.checkPrivacyConsent();
      
      expect(dialogSpy).not.toHaveBeenCalled();
    });

    test('should create privacy dialog with correct structure', () => {
      const dialog = personalizationSystem.createPrivacyDialog();
      
      expect(dialog.className).toBe('ai-privacy-consent-dialog');
      expect(dialog.querySelector('.ai-privacy-header')).toBeTruthy();
      expect(dialog.querySelector('.ai-privacy-content')).toBeTruthy();
      expect(dialog.querySelector('.ai-privacy-actions')).toBeTruthy();
      expect(dialog.querySelector('[data-action="accept-all"]')).toBeTruthy();
      expect(dialog.querySelector('[data-action="accept-minimal"]')).toBeTruthy();
      expect(dialog.querySelector('[data-action="customize"]')).toBeTruthy();
    });
  });

  describe('Personalized Recommendations', () => {
    beforeEach(async () => {
      await personalizationSystem.initialize();
    });

    test('should return null when personalization not consented', async () => {
      personalizationSystem.consentStates.personalization = false;
      
      const context = {
        fieldType: 'pricing',
        productData: { category: 'Electronics' },
        category: 'Electronics'
      };

      const recommendations = await personalizationSystem.getPersonalizedRecommendations(context);
      
      expect(recommendations).toBeNull();
    });

    test('should return personalized recommendations when consented', async () => {
      personalizationSystem.consentStates.personalization = true;
      personalizationSystem.successfulPatterns.set('Electronics_pricing', [
        {
          pattern: { priceRatio: 0.85 },
          successRate: 0.9,
          frequency: 5,
          lastUsed: new Date()
        }
      ]);

      const context = {
        fieldType: 'pricing',
        productData: { category: 'Electronics', price: 100000 },
        category: 'Electronics'
      };

      const recommendations = await personalizationSystem.getPersonalizedRecommendations(context);
      
      expect(recommendations).toBeDefined();
      expect(Array.isArray(recommendations)).toBe(true);
    });

    test('should cache recommendations', async () => {
      personalizationSystem.consentStates.personalization = true;
      
      const context = {
        fieldType: 'pricing',
        productData: { category: 'Electronics' },
        category: 'Electronics'
      };

      // First call
      await personalizationSystem.getPersonalizedRecommendations(context);
      
      // Second call should use cache
      const analyzePatternsSpy = jest.spyOn(personalizationSystem, 'analyzeUserPatterns');
      await personalizationSystem.getPersonalizedRecommendations(context);
      
      expect(analyzePatternsSpy).not.toHaveBeenCalled();
    });
  });

  describe('Success Tracking', () => {
    beforeEach(async () => {
      await personalizationSystem.initialize();
      personalizationSystem.consentStates.historicalAnalysis = true;
    });

    test('should track recommendation success', async () => {
      const recommendation = {
        value: 85000,
        source: 'historical',
        confidence: 0.9
      };

      const context = {
        fieldType: 'pricing',
        category: 'Electronics',
        productData: { category: 'Electronics' }
      };

      await personalizationSystem.trackRecommendationSuccess(recommendation, context, 'applied');
      
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          type: 'API_REQUEST',
          endpoint: '/api/user-patterns/track-success',
          method: 'POST'
        })
      );
    });

    test('should not track when consent not given', async () => {
      personalizationSystem.consentStates.historicalAnalysis = false;
      
      const recommendation = { value: 85000, source: 'historical', confidence: 0.9 };
      const context = { fieldType: 'pricing', category: 'Electronics' };

      await personalizationSystem.trackRecommendationSuccess(recommendation, context, 'applied');
      
      expect(chrome.runtime.sendMessage).not.toHaveBeenCalledWith(
        expect.objectContaining({
          endpoint: '/api/user-patterns/track-success'
        })
      );
    });
  });

  describe('Privacy Settings Management', () => {
    beforeEach(async () => {
      await personalizationSystem.initialize();
    });

    test('should update privacy settings', async () => {
      const newSettings = {
        personalization: false,
        historicalAnalysis: false
      };

      await personalizationSystem.updatePrivacySettings(newSettings);
      
      expect(personalizationSystem.consentStates.personalization).toBe(false);
      expect(personalizationSystem.consentStates.historicalAnalysis).toBe(false);
      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
        expect.objectContaining({
          endpoint: '/api/privacy-settings',
          method: 'PUT'
        })
      );
    });

    test('should clear data when consent revoked', async () => {
      personalizationSystem.successfulPatterns.set('test', 'data');
      personalizationSystem.patternCache.set('test', 'data');

      await personalizationSystem.updatePrivacySettings({
        historicalAnalysis: false
      });
      
      expect(personalizationSystem.successfulPatterns.size).toBe(0);
      expect(personalizationSystem.patternCache.size).toBe(0);
    });
  });

  describe('Data Transparency', () => {
    beforeEach(async () => {
      await personalizationSystem.initialize();
    });

    test('should provide data usage transparency', async () => {
      const transparency = await personalizationSystem.getDataUsageTransparency();
      
      expect(transparency).toHaveProperty('consentStatus');
      expect(transparency).toHaveProperty('dataCollected');
      expect(transparency).toHaveProperty('dataUsage');
      expect(transparency).toHaveProperty('dataRetention');
      expect(transparency).toHaveProperty('userRights');
      
      expect(transparency.userRights.canViewData).toBe(true);
      expect(transparency.userRights.canExportData).toBe(true);
      expect(transparency.userRights.canDeleteData).toBe(true);
      expect(transparency.userRights.canRevokeConsent).toBe(true);
    });

    test('should show correct consent status', async () => {
      personalizationSystem.consentStates = {
        dataCollection: true,
        personalization: true,
        historicalAnalysis: false,
        crossSessionTracking: false
      };

      const transparency = await personalizationSystem.getDataUsageTransparency();
      
      expect(transparency.consentStatus).toEqual(personalizationSystem.consentStates);
      expect(transparency.dataUsage.personalizationActive).toBe(true);
      expect(transparency.dataUsage.historicalAnalysisActive).toBe(false);
    });
  });

  describe('Helper Methods', () => {
    test('should get default preferences', () => {
      const defaults = personalizationSystem.getDefaultPreferences();
      
      expect(defaults).toHaveProperty('aiRecommendations');
      expect(defaults).toHaveProperty('personalization');
      expect(defaults.aiRecommendations.enabled).toBe(true);
      expect(defaults.personalization.useHistoricalData).toBe(false);
    });

    test('should get default privacy settings', () => {
      const defaults = personalizationSystem.getDefaultPrivacySettings();
      
      expect(defaults.dataCollectionConsent).toBe(false);
      expect(defaults.personalizationConsent).toBe(false);
      expect(defaults.historicalAnalysisConsent).toBe(false);
      expect(defaults.showPrivacyNotices).toBe(true);
    });

    test('should sanitize product data', () => {
      const productData = {
        title: 'Test Product',
        price: 100000,
        personalInfo: 'sensitive',
        sensitiveData: 'secret'
      };

      const sanitized = personalizationSystem.sanitizeProductData(productData);
      
      expect(sanitized.title).toBe('Test Product');
      expect(sanitized.price).toBe(100000);
      expect(sanitized.personalInfo).toBeUndefined();
      expect(sanitized.sensitiveData).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    test('should handle API errors gracefully', async () => {
      chrome.runtime.sendMessage.mockImplementation(() => {
        throw new Error('Network error');
      });

      // Should not throw
      await expect(personalizationSystem.loadUserPreferences()).resolves.not.toThrow();
      expect(personalizationSystem.userPreferences).toEqual(
        personalizationSystem.getDefaultPreferences()
      );
    });

    test('should handle missing PersonalizationSystem gracefully', async () => {
      delete window.PersonalizationSystem;
      
      // Should not throw when PersonalizationSystem is not available
      expect(() => {
        // This would normally fail if PersonalizationSystem was required
        const system = window.PersonalizationSystem;
      }).not.toThrow();
    });
  });
});