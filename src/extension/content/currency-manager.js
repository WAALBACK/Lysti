// Jumia Seller Optimizer - Currency Management System
// Handles multi-currency support for all Jumia operating countries

(function() {
  'use strict';

  // Jumia Operating Countries Currency Mapping (2025)
  const JUMIA_CURRENCIES = {
    "Nigeria": { "currency": "NGN", "symbol": "₦", "locale": "en-NG" },
    "Egypt": { "currency": "EGP", "symbol": "£", "locale": "ar-EG" },
    "Kenya": { "currency": "KES", "symbol": "KSh", "locale": "en-KE" },
    "Morocco": { "currency": "MAD", "symbol": "DH", "locale": "ar-MA" },
    "Côte d'Ivoire": { "currency": "XOF", "symbol": "CFA", "locale": "fr-CI" },
    "Ghana": { "currency": "GHS", "symbol": "₵", "locale": "en-GH" },
    "Uganda": { "currency": "UGX", "symbol": "USh", "locale": "en-UG" },
    "Algeria": { "currency": "DZD", "symbol": "DA", "locale": "ar-DZ" },
    "Senegal": { "currency": "XOF", "symbol": "CFA", "locale": "fr-SN" }
  };

  // Country code to country name mapping
  const COUNTRY_CODE_MAPPING = {
    "NG": "Nigeria",
    "EG": "Egypt", 
    "KE": "Kenya",
    "MA": "Morocco",
    "CI": "Côte d'Ivoire",
    "GH": "Ghana",
    "UG": "Uganda",
    "DZ": "Algeria",
    "SN": "Senegal"
  };

  // Domain to country mapping for Jumia sites
  const DOMAIN_COUNTRY_MAPPING = {
    "jumia.com.ng": "Nigeria",
    "jumia.com.eg": "Egypt",
    "jumia.co.ke": "Kenya",
    "jumia.ma": "Morocco",
    "jumia.ci": "Côte d'Ivoire",
    "jumia.com.gh": "Ghana",
    "jumia.ug": "Uganda",
    "jumia.dz": "Algeria",
    "jumia.sn": "Senegal"
  };

  // Default currency (Kenya)
  const DEFAULT_CURRENCY = JUMIA_CURRENCIES["Kenya"];

  /**
   * Currency Manager Class
   * Handles currency detection, formatting, and conversion
   */
  class CurrencyManager {
    constructor() {
      this.currentCurrency = null;
      this.detectedCountry = null;
      this.manualOverride = null;
      this.initialized = false;
    }

    /**
     * Initialize currency manager
     * @returns {Promise<Object>} Currency information
     */
    async initialize() {
      try {
        // Check for manual override first
        const savedSettings = await this.loadSavedSettings();
        if (savedSettings && savedSettings.manualCurrency) {
          this.manualOverride = savedSettings.manualCurrency;
          this.currentCurrency = JUMIA_CURRENCIES[savedSettings.manualCurrency];
        }

        // If no manual override, detect automatically
        if (!this.currentCurrency) {
          await this.detectCurrency();
        }

        // Fallback to default if detection failed
        if (!this.currentCurrency) {
          this.currentCurrency = DEFAULT_CURRENCY;
          this.detectedCountry = "Kenya";
        }

        this.initialized = true;
        console.log('Currency Manager initialized:', this.currentCurrency);
        
        return {
          country: this.detectedCountry,
          currency: this.currentCurrency,
          isManualOverride: !!this.manualOverride
        };
      } catch (error) {
        console.error('Error initializing currency manager:', error);
        this.currentCurrency = DEFAULT_CURRENCY;
        this.detectedCountry = "Kenya";
        this.initialized = true;
        return {
          country: this.detectedCountry,
          currency: this.currentCurrency,
          isManualOverride: false
        };
      }
    }

    /**
     * Detect user's currency using multiple methods with comprehensive error handling
     * @returns {Promise<Object>} Detected currency information
     */
    async detectCurrency() {
      const detectionMethods = [
        {
          name: 'user_settings',
          method: () => this.detectFromUserSettings(),
          priority: 1
        },
        {
          name: 'domain',
          method: () => this.detectFromDomain(),
          priority: 2
        },
        {
          name: 'locale',
          method: () => this.detectFromLocale(),
          priority: 3
        },
        {
          name: 'timezone',
          method: () => this.detectFromTimezone(),
          priority: 4
        },
        {
          name: 'geolocation',
          method: () => this.detectFromGeolocation(),
          priority: 5
        },
        {
          name: 'stored_preference',
          method: () => this.detectFromStoredPreference(),
          priority: 6
        }
      ];

      // Sort by priority
      detectionMethods.sort((a, b) => a.priority - b.priority);

      for (const { name, method } of detectionMethods) {
        try {
          const result = await method();
          if (result && result.country && JUMIA_CURRENCIES[result.country]) {
            console.log(`Currency detected via ${name}:`, result);
            return {
              country: result.country,
              ...JUMIA_CURRENCIES[result.country],
              source: result.source || name,
              detectionMethod: name,
              timestamp: Date.now()
            };
          }
        } catch (error) {
          console.warn(`Currency detection method '${name}' failed:`, error);
          // Continue to next method
        }
      }

      console.log('All currency detection methods failed, using default');
      return {
        country: 'Kenya',
        ...JUMIA_CURRENCIES['Kenya'],
        source: 'default',
        detectionMethod: 'fallback',
        timestamp: Date.now()
      };
    }

    /**
     * Detect currency from user settings (stored preference)
     * @returns {Promise<Object|null>} Currency information or null
     */
    async detectFromUserSettings() {
      try {
        const settings = await this.loadSavedSettings();
        if (settings && settings.manualCurrency) {
          const country = settings.manualCurrency;
          if (JUMIA_CURRENCIES[country]) {
            return {
              country,
              ...JUMIA_CURRENCIES[country],
              source: 'user_settings'
            };
          }
        }
      } catch (error) {
        console.warn('Failed to get user settings:', error);
      }
      return null;
    }

    /**
     * Detect currency from stored preference
     * @returns {Promise<Object|null>} Currency information or null
     */
    async detectFromStoredPreference() {
      try {
        const stored = localStorage.getItem('jumia_currency_settings');
        if (stored) {
          const preference = JSON.parse(stored);
          if (preference.manualCurrency && JUMIA_CURRENCIES[preference.manualCurrency]) {
            return {
              country: preference.manualCurrency,
              ...JUMIA_CURRENCIES[preference.manualCurrency],
              source: 'stored_preference'
            };
          }
        }
      } catch (error) {
        console.warn('Stored preference detection failed:', error);
      }
      return null;
    }

    /**
     * Detect country from current Jumia domain
     * @returns {Object|null} Currency information or null
     */
    detectFromDomain() {
      const hostname = window.location.hostname;
      
      for (const [domain, country] of Object.entries(DOMAIN_COUNTRY_MAPPING)) {
        if (hostname.includes(domain) || hostname.endsWith(domain)) {
          return country;
        }
      }
      
      return null;
    }

    /**
     * Detect country from browser locale
     * @returns {Object|null} Currency information or null
     */
    detectFromLocale() {
      try {
        const locale = navigator.language || navigator.languages[0];
        const countryCode = locale.split('-')[1];
        
        if (countryCode && COUNTRY_CODE_MAPPING[countryCode.toUpperCase()]) {
          const country = COUNTRY_CODE_MAPPING[countryCode.toUpperCase()];
          return {
            country,
            ...JUMIA_CURRENCIES[country],
            source: 'browser_locale'
          };
        }
        
        // Try to match by locale string
        for (const [country, info] of Object.entries(JUMIA_CURRENCIES)) {
          if (info.locale && locale.toLowerCase().includes(info.locale.toLowerCase())) {
            return {
              country,
              ...JUMIA_CURRENCIES[country],
              source: 'browser_locale'
            };
          }
        }
        
        return null;
      } catch (error) {
        console.warn('Locale detection failed:', error);
        return null;
      }
    }

    /**
     * Detect country from timezone
     * @returns {Object|null} Currency information or null
     */
    detectFromTimezone() {
      try {
        const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
        
        // Map common timezones to countries
        const timezoneMapping = {
          'Africa/Lagos': 'Nigeria',
          'Africa/Cairo': 'Egypt',
          'Africa/Nairobi': 'Kenya',
          'Africa/Casablanca': 'Morocco',
          'Africa/Abidjan': 'Côte d\'Ivoire',
          'Africa/Accra': 'Ghana',
          'Africa/Kampala': 'Uganda',
          'Africa/Algiers': 'Algeria',
          'Africa/Dakar': 'Senegal'
        };
        
        const country = timezoneMapping[timezone];
        if (country && JUMIA_CURRENCIES[country]) {
          return {
            country,
            ...JUMIA_CURRENCIES[country],
            source: 'timezone'
          };
        }
        
        return null;
      } catch (error) {
        console.warn('Timezone detection failed:', error);
        return null;
      }
    }

    /**
     * Detect country from geolocation (browser location + IP fallback)
     * @returns {Promise<Object|null>} Currency information or null
     */
    async detectFromGeolocation() {
      return new Promise((resolve) => {
        // First try browser geolocation
        if (!navigator.geolocation) {
          this.detectFromIPGeolocation().then(resolve).catch(() => resolve(null));
          return;
        }

        const timeout = setTimeout(() => {
          // Fallback to IP geolocation if browser geolocation times out
          this.detectFromIPGeolocation().then(resolve).catch(() => resolve(null));
        }, 5000);

        navigator.geolocation.getCurrentPosition(
          async (position) => {
            clearTimeout(timeout);
            try {
              const country = await this.getCountryFromCoordinates(
                position.coords.latitude,
                position.coords.longitude
              );
              
              if (country && JUMIA_CURRENCIES[country]) {
                resolve({
                  country,
                  ...JUMIA_CURRENCIES[country],
                  source: 'geolocation'
                });
              } else {
                // Fallback to IP geolocation
                const ipResult = await this.detectFromIPGeolocation();
                resolve(ipResult);
              }
            } catch (error) {
              console.warn('Coordinate lookup failed:', error);
              // Fallback to IP geolocation
              const ipResult = await this.detectFromIPGeolocation();
              resolve(ipResult);
            }
          },
          (error) => {
            clearTimeout(timeout);
            console.warn('Browser geolocation failed:', error);
            // Fallback to IP geolocation
            this.detectFromIPGeolocation().then(resolve).catch(() => resolve(null));
          },
          {
            timeout: 5000,
            enableHighAccuracy: false,
            maximumAge: 300000 // 5 minutes
          }
        );
      });
    }

    /**
     * Detect country from IP geolocation service
     * @returns {Promise<Object|null>} Currency information or null
     */
    async detectFromIPGeolocation() {
      try {
        // Try multiple IP geolocation services for reliability
        const services = [
          'https://ipapi.co/json/',
          'https://ip-api.com/json/',
          'https://ipinfo.io/json'
        ];

        for (const serviceUrl of services) {
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3000);

            const response = await fetch(serviceUrl, {
              method: 'GET',
              signal: controller.signal,
              headers: {
                'Accept': 'application/json'
              }
            });

            clearTimeout(timeoutId);

            if (response.ok) {
              const data = await response.json();
              let countryCode = data.country_code || data.countryCode || data.country;
              
              if (countryCode) {
                countryCode = countryCode.toUpperCase();
                const country = COUNTRY_CODE_MAPPING[countryCode];
                
                if (country && JUMIA_CURRENCIES[country]) {
                  return {
                    country,
                    ...JUMIA_CURRENCIES[country],
                    source: 'ip_geolocation'
                  };
                }
              }
            }
          } catch (serviceError) {
            console.warn(`IP service ${serviceUrl} failed:`, serviceError);
            continue; // Try next service
          }
        }
        
        return null;
      } catch (error) {
        console.warn('All IP geolocation services failed:', error);
        return null;
      }
    }

    /**
     * Get country from coordinates using bounding box detection
     * @param {number} lat - Latitude
     * @param {number} lng - Longitude
     * @returns {Promise<string|null>} Country name or null
     */
    async getCountryFromCoordinates(lat, lng) {
      // Accurate bounding boxes for Jumia operating countries
      const countryBounds = {
        'Nigeria': { 
          lat: [4.0690, 13.8659], 
          lng: [2.6917, 14.6771],
          priority: 1 // High priority for overlapping regions
        },
        'Egypt': { 
          lat: [21.9999, 31.6673], 
          lng: [24.6499, 36.8987],
          priority: 2
        },
        'Kenya': { 
          lat: [-4.6796, 5.5062], 
          lng: [33.9098, 41.8996],
          priority: 1
        },
        'Morocco': { 
          lat: [27.6624, 35.9225], 
          lng: [-17.0204, -0.9998],
          priority: 1
        },
        'Côte d\'Ivoire': { 
          lat: [4.3570, 10.7400], 
          lng: [-8.5998, -2.4942],
          priority: 1
        },
        'Ghana': { 
          lat: [4.7368, 11.1748], 
          lng: [-3.2509, 1.1913],
          priority: 1
        },
        'Uganda': { 
          lat: [-1.4823, 4.2144], 
          lng: [29.5732, 35.0008],
          priority: 1
        },
        'Algeria': { 
          lat: [18.9681, 37.0938], 
          lng: [-8.6676, 11.9995],
          priority: 3 // Lower priority due to large size
        },
        'Senegal': { 
          lat: [12.3072, 16.6919], 
          lng: [-17.5354, -11.3458],
          priority: 1
        }
      };

      const matches = [];

      // Find all countries that contain the coordinates
      for (const [country, bounds] of Object.entries(countryBounds)) {
        if (lat >= bounds.lat[0] && lat <= bounds.lat[1] &&
            lng >= bounds.lng[0] && lng <= bounds.lng[1]) {
          matches.push({ country, priority: bounds.priority });
        }
      }

      if (matches.length === 0) {
        return null;
      }

      // If multiple matches, return the one with highest priority (lowest number)
      matches.sort((a, b) => a.priority - b.priority);
      return matches[0].country;
    }

    /**
     * Format currency amount with proper symbol and locale
     * @param {number} amount - Amount to format
     * @param {Object} options - Formatting options
     * @returns {string} Formatted currency string
     */
    formatCurrency(amount, options = {}) {
      if (!this.initialized || !this.currentCurrency) {
        return this.formatFallback(amount);
      }

      if (amount == null || isNaN(amount)) {
        return '-';
      }

      const {
        showSymbol = true,
        minimumFractionDigits = 2,
        maximumFractionDigits = 2,
        useGrouping = true
      } = options;

      try {
        // Use Intl.NumberFormat for proper locale formatting
        const formatter = new Intl.NumberFormat(this.currentCurrency.locale, {
          style: 'decimal',
          minimumFractionDigits,
          maximumFractionDigits,
          useGrouping
        });

        const formattedNumber = formatter.format(Math.abs(amount));
        const symbol = showSymbol ? this.currentCurrency.symbol : '';
        const sign = amount < 0 ? '-' : '';

        return `${sign}${symbol}${formattedNumber}`;
      } catch (error) {
        console.warn('Currency formatting failed, using fallback:', error);
        return this.formatFallback(amount);
      }
    }

    /**
     * Fallback currency formatting
     * @param {number} amount - Amount to format
     * @returns {string} Formatted string
     */
    formatFallback(amount) {
      if (amount == null || isNaN(amount)) {
        return '-';
      }

      const symbol = this.currentCurrency?.symbol || '₦';
      const sign = amount < 0 ? '-' : '';
      const absAmount = Math.abs(amount);
      
      return `${sign}${symbol}${absAmount.toLocaleString('en-US', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}`;
    }

    /**
     * Parse currency string to number
     * @param {string} currencyString - Currency string to parse
     * @returns {number|null} Parsed number or null if invalid
     */
    parseCurrency(currencyString) {
      if (!currencyString || typeof currencyString !== 'string') {
        return null;
      }

      // Remove currency symbols and spaces
      const symbols = Object.values(JUMIA_CURRENCIES).map(c => c.symbol);
      let cleanString = currencyString.trim();
      
      symbols.forEach(symbol => {
        cleanString = cleanString.replace(new RegExp(symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g'), '');
      });

      // Remove common currency codes
      cleanString = cleanString.replace(/[A-Z]{3}/g, '').trim();
      
      // Parse the number
      const number = parseFloat(cleanString.replace(/,/g, ''));
      
      return isNaN(number) ? null : number;
    }

    /**
     * Get current currency information
     * @returns {Object} Current currency info
     */
    getCurrentCurrency() {
      return {
        country: this.detectedCountry,
        currency: this.currentCurrency?.currency,
        symbol: this.currentCurrency?.symbol,
        locale: this.currentCurrency?.locale,
        isManualOverride: !!this.manualOverride
      };
    }

    /**
     * Set manual currency override
     * @param {string} countryName - Country name to set
     * @returns {boolean} Success status
     */
    async setManualCurrency(countryName) {
      try {
        if (!JUMIA_CURRENCIES[countryName]) {
          console.error('Invalid country name:', countryName);
          return false;
        }

        this.manualOverride = countryName;
        this.currentCurrency = JUMIA_CURRENCIES[countryName];
        this.detectedCountry = countryName;

        // Save to storage
        await this.saveCurrencySettings({
          manualCurrency: countryName,
          timestamp: Date.now()
        });

        console.log('Manual currency set to:', countryName);
        return true;
      } catch (error) {
        console.error('Error setting manual currency:', error);
        return false;
      }
    }

    /**
     * Clear manual currency override
     * @returns {Promise<boolean>} Success status
     */
    async clearManualCurrency() {
      try {
        this.manualOverride = null;
        
        // Re-detect currency
        await this.detectCurrency();
        
        if (!this.currentCurrency) {
          this.currentCurrency = DEFAULT_CURRENCY;
          this.detectedCountry = "Nigeria";
        }

        // Clear from storage
        await this.saveCurrencySettings({
          manualCurrency: null,
          timestamp: Date.now()
        });

        console.log('Manual currency override cleared');
        return true;
      } catch (error) {
        console.error('Error clearing manual currency:', error);
        return false;
      }
    }

    /**
     * Get all available currencies
     * @returns {Array} Array of currency options
     */
    getAvailableCurrencies() {
      return Object.entries(JUMIA_CURRENCIES).map(([country, info]) => ({
        country,
        currency: info.currency,
        symbol: info.symbol,
        locale: info.locale
      }));
    }

    /**
     * Load saved currency settings
     * @returns {Promise<Object|null>} Saved settings or null
     */
    async loadSavedSettings() {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage) {
          return new Promise((resolve) => {
            chrome.storage.sync.get(['currencySettings'], (result) => {
              resolve(result.currencySettings || null);
            });
          });
        }
        
        // Fallback to localStorage
        const saved = localStorage.getItem('jumia_currency_settings');
        return saved ? JSON.parse(saved) : null;
      } catch (error) {
        console.warn('Error loading currency settings:', error);
        return null;
      }
    }

    /**
     * Save currency settings
     * @param {Object} settings - Settings to save
     * @returns {Promise<boolean>} Success status
     */
    async saveCurrencySettings(settings) {
      try {
        if (typeof chrome !== 'undefined' && chrome.storage) {
          return new Promise((resolve) => {
            chrome.storage.sync.set({ currencySettings: settings }, () => {
              resolve(!chrome.runtime.lastError);
            });
          });
        }
        
        // Fallback to localStorage
        localStorage.setItem('jumia_currency_settings', JSON.stringify(settings));
        return true;
      } catch (error) {
        console.error('Error saving currency settings:', error);
        return false;
      }
    }
  }

  // Export for use in content script
  if (typeof window !== 'undefined') {
    window.JumiaCurrencyManager = CurrencyManager;
  }

  // Export for Node.js (testing)
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CurrencyManager, JUMIA_CURRENCIES, COUNTRY_CODE_MAPPING };
  }

})();