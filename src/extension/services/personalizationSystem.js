/**
 * Personalization and User Preference Integration System
 * Requirements: 5.6, 7.5, 7.6
 */

class PersonalizationSystem {
  constructor() {
    this.userPreferences = null;
    this.historicalPatterns = new Map();
    this.privacySettings = null;
    this.successfulPatterns = new Map();
    this.initialized = false;

    this.consentStates = {
      dataCollection: false,
      personalization: false,
      historicalAnalysis: false,
      crossSessionTracking: false,
    };

    this.patternCache = new Map();
    this.cacheExpiry = 24 * 60 * 60 * 1000;
  }

  async initialize() {
    try {
      await this.loadUserPreferences();
      await this.loadPrivacySettings();
      await this.loadHistoricalPatterns();
      await this.checkPrivacyConsent();

      this.initialized = true;
      console.log("PersonalizationSystem initialized successfully");
    } catch (error) {
      console.error("Failed to initialize PersonalizationSystem:", error);
      this.initialized = false;
    }
  }

  async loadUserPreferences() {
    try {
      const response = await chrome.runtime.sendMessage({
        type: "API_REQUEST",
        endpoint: "/api/user-preferences",
        method: "GET",
      });

      if (response.success) {
        this.userPreferences = response.data;
      } else {
        this.userPreferences = this.getDefaultPreferences();
      }
    } catch (error) {
      console.error("Failed to load user preferences:", error);
      this.userPreferences = this.getDefaultPreferences();
    }
  }

  async loadPrivacySettings() {
    try {
      const response = await chrome.runtime.sendMessage({
        type: "API_REQUEST",
        endpoint: "/api/privacy-settings",
        method: "GET",
      });

      if (response.success) {
        this.privacySettings = response.data;
        this.consentStates = {
          dataCollection: response.data.dataCollectionConsent || false,
          personalization: response.data.personalizationConsent || false,
          historicalAnalysis: response.data.historicalAnalysisConsent || false,
          crossSessionTracking:
            response.data.crossSessionTrackingConsent || false,
        };
      } else {
        this.privacySettings = this.getDefaultPrivacySettings();
      }
    } catch (error) {
      console.error("Failed to load privacy settings:", error);
      this.privacySettings = this.getDefaultPrivacySettings();
    }
  }

  async loadHistoricalPatterns() {
    if (!this.consentStates.historicalAnalysis) {
      return;
    }

    try {
      const response = await chrome.runtime.sendMessage({
        type: "API_REQUEST",
        endpoint: "/api/user-patterns/successful",
        method: "GET",
      });

      if (response.success && response.data) {
        response.data.forEach((pattern) => {
          const key = `${pattern.category}_${pattern.type}`;
          if (!this.successfulPatterns.has(key)) {
            this.successfulPatterns.set(key, []);
          }
          this.successfulPatterns.get(key).push(pattern);
        });
      }
    } catch (error) {
      console.error("Failed to load historical patterns:", error);
    }
  }

  async checkPrivacyConsent() {
    const hasShownConsent = await this.getStoredValue("privacy_consent_shown");

    if (!hasShownConsent && !this.consentStates.dataCollection) {
      await this.showPrivacyConsentDialog();
    }
  }

  async showPrivacyConsentDialog() {
    return new Promise((resolve) => {
      const dialog = this.createPrivacyDialog();
      document.body.appendChild(dialog);
      resolve();
    });
  }

  createPrivacyDialog() {
    const dialog = document.createElement("div");
    dialog.className = "ai-privacy-consent-dialog";
    return dialog;
  }

  injectPrivacyDialogStyles() {
    if (document.getElementById("ai-privacy-styles")) return;
    const styles = document.createElement("style");
    styles.id = "ai-privacy-styles";
    document.head.appendChild(styles);
  }

  async getPersonalizedRecommendations(context) {
    if (!this.initialized || !this.consentStates.personalization) {
      return null;
    }

    const { fieldType, productData, category } = context;
    const cacheKey = `${fieldType}_${category}_${JSON.stringify(productData)}`;

    if (this.patternCache.has(cacheKey)) {
      const cached = this.patternCache.get(cacheKey);
      if (Date.now() - cached.timestamp < this.cacheExpiry) {
        return cached.data;
      }
    }

    try {
      const personalizedData = await this.analyzeUserPatterns(context);
      const recommendations = await this.generatePersonalizedSuggestions(
        personalizedData,
        context
      );

      this.patternCache.set(cacheKey, {
        data: recommendations,
        timestamp: Date.now(),
      });

      return recommendations;
    } catch (error) {
      console.error("Failed to get personalized recommendations:", error);
      return null;
    }
  }

  async analyzeUserPatterns(context) {
    const { fieldType, category, productData } = context;
    const patternKey = `${category}_${fieldType}`;

    return {
      historical: this.successfulPatterns.get(patternKey) || [],
      preferences: this.getUserFieldPreferences(fieldType),
      successMetrics: await this.getSuccessMetrics(category, fieldType),
      regionalTrends: null,
    };
  }

  async generatePersonalizedSuggestions(patterns, context) {
    const suggestions = [];
    const { fieldType, productData } = context;

    if (patterns.historical.length > 0) {
      const topPatterns = patterns.historical.slice(0, 3);
      for (const pattern of topPatterns) {
        suggestions.push({
          value: this.adaptPatternToContext(pattern.pattern, productData),
          confidence: pattern.successRate,
          reasoning: `Based on your successful ${fieldType} pattern`,
          source: "historical",
          metadata: pattern.metadata,
        });
      }
    }

    return suggestions.sort((a, b) => {
      const scoreA = a.confidence * 0.6 + this.getPersonalizationScore(a) * 0.4;
      const scoreB = b.confidence * 0.6 + this.getPersonalizationScore(b) * 0.4;
      return scoreB - scoreA;
    });
  }

  async trackRecommendationSuccess(recommendation, context, outcome) {
    if (!this.consentStates.historicalAnalysis) {
      return;
    }

    try {
      await chrome.runtime.sendMessage({
        type: "API_REQUEST",
        endpoint: "/api/user-patterns/track-success",
        method: "POST",
        data: {
          fieldType: context.fieldType,
          category: context.category,
          recommendation: {
            value: recommendation.value,
            source: recommendation.source,
            confidence: recommendation.confidence,
          },
          outcome: outcome,
          productData: this.sanitizeProductData(context.productData),
          timestamp: new Date().toISOString(),
        },
      });

      await this.updateLocalPatterns(recommendation, context, outcome);
    } catch (error) {
      console.error("Failed to track recommendation success:", error);
    }
  }

  async updatePrivacySettings(newSettings) {
    try {
      this.consentStates = { ...this.consentStates, ...newSettings };

      await chrome.runtime.sendMessage({
        type: "API_REQUEST",
        endpoint: "/api/privacy-settings",
        method: "PUT",
        data: this.consentStates,
      });

      if (!newSettings.historicalAnalysis) {
        this.successfulPatterns.clear();
        this.patternCache.clear();
      }

      if (!newSettings.personalization) {
        this.patternCache.clear();
      }
    } catch (error) {
      console.error("Failed to update privacy settings:", error);
    }
  }

  async getDataUsageTransparency() {
    return {
      consentStatus: this.consentStates,
      dataCollected: {
        historicalPatterns: this.successfulPatterns.size,
        cachedRecommendations: this.patternCache.size,
        lastUpdated: new Date().toISOString(),
      },
      dataUsage: {
        personalizationActive: this.consentStates.personalization,
        historicalAnalysisActive: this.consentStates.historicalAnalysis,
        crossSessionTrackingActive: this.consentStates.crossSessionTracking,
      },
      dataRetention: {
        patternCacheExpiry: "24 hours",
        historicalPatternsRetention: "Until consent revoked",
        sessionDataRetention: "Current session only",
      },
      userRights: {
        canViewData: true,
        canExportData: true,
        canDeleteData: true,
        canRevokeConsent: true,
      },
    };
  }

  // Helper methods
  getDefaultPreferences() {
    return {
      aiRecommendations: {
        enabled: true,
        pricingEnabled: true,
        skuEnabled: true,
        specificationsEnabled: true,
        confidenceThreshold: 0.7,
        maxSuggestions: 5,
      },
      personalization: {
        useHistoricalData: false,
        adaptToSuccessPatterns: false,
        crossCategoryLearning: false,
        regionSpecificTuning: true,
      },
    };
  }

  getDefaultPrivacySettings() {
    return {
      dataCollectionConsent: false,
      personalizationConsent: false,
      historicalAnalysisConsent: false,
      crossSessionTrackingConsent: false,
      showPrivacyNotices: true,
      dataRetentionPeriod: 30,
    };
  }

  async savePrivacyConsent() {
    try {
      await chrome.runtime.sendMessage({
        type: "API_REQUEST",
        endpoint: "/api/privacy-settings",
        method: "POST",
        data: this.consentStates,
      });
    } catch (error) {
      console.error("Failed to save privacy consent:", error);
    }
  }

  async getStoredValue(key) {
    return new Promise((resolve) => {
      chrome.storage.local.get([key], (result) => {
        resolve(result[key]);
      });
    });
  }

  async setStoredValue(key, value) {
    return new Promise((resolve) => {
      chrome.storage.local.set({ [key]: value }, resolve);
    });
  }

  getUserFieldPreferences(fieldType) {
    return this.userPreferences?.fieldPreferences?.[fieldType] || null;
  }

  async getSuccessMetrics(category, fieldType) {
    return null;
  }

  async getRegionalPatterns(category, fieldType) {
    return null;
  }

  adaptPatternToContext(pattern, productData) {
    return pattern;
  }

  generatePreferenceBasedSuggestion(preferences, productData, fieldType) {
    return null;
  }

  generateRegionalSuggestion(regionalTrends, productData, fieldType) {
    return null;
  }

  getPersonalizationScore(suggestion) {
    let score = 0;
    if (suggestion.source === "historical") score += 0.8;
    if (suggestion.source === "preference") score += 0.6;
    if (suggestion.source === "regional") score += 0.4;
    return score;
  }

  async updateLocalPatterns(recommendation, context, outcome) {
    const patternKey = `${context.category}_${context.fieldType}`;
    // Implementation would update local patterns
  }

  sanitizeProductData(productData) {
    const sanitized = { ...productData };
    delete sanitized.personalInfo;
    delete sanitized.sensitiveData;
    return sanitized;
  }
}

// Export for use in other modules
window.PersonalizationSystem = PersonalizationSystem;
