// Unit tests for currency management system
// Run with: npm test tests/currency-manager.test.js

/**
 * @jest-environment jsdom
 */

// Import the CurrencyManager class
const { CurrencyManager, JUMIA_CURRENCIES, COUNTRY_CODE_MAPPING } = require('../content/currency-manager.js');

// Mock Chrome APIs
global.chrome = {
  storage: {
    sync: {
      get: jest.fn(),
      set: jest.fn()
    }
  },
  runtime: {
    lastError: null
  }
};

// Mock localStorage
const localStorageMock = {
  getItem: jest.fn(),
  setItem: jest.fn(),
  removeItem: jest.fn(),
  clear: jest.fn()
};
Object.defineProperty(window, 'localStorage', {
  value: localStorageMock
});

// Mock navigator
Object.defineProperty(navigator, 'language', {
  writable: true,
  value: 'en-NG'
});

Object.defineProperty(navigator, 'languages', {
  writable: true,
  value: ['en-NG', 'en']
});

// Mock geolocation
const mockGeolocation = {
  getCurrentPosition: jest.fn(),
  watchPosition: jest.fn(),
  clearWatch: jest.fn()
};

Object.defineProperty(navigator, 'geolocation', {
  value: mockGeolocation,
  writable: true
});

describe('Currency Manager', () => {
  let currencyManager;
  
  beforeEach(() => {
    currencyManager = new CurrencyManager();
    jest.clearAllMocks();
    localStorageMock.getItem.mockReturnValue(null);
    chrome.runtime.lastError = null;
  });

  describe('Initialization', () => {
    test('should initialize with default currency when no detection methods work', async () => {
      // Mock all detection methods to fail
      window.location = { hostname: 'example.com' };
      navigator.language = 'en-US';
      
      const currency = await currencyManager.initialize();
      
      expect(currency.country).toBe('Nigeria');
      expect(currency.currency).toBe('NGN');
      expect(currency.symbol).toBe('₦');
    });

    test('should detect currency from domain', async () => {
      window.location = { hostname: 'www.jumia.com.ng' };
      
      const currency = await currencyManager.initialize();
      
      expect(currency.country).toBe('Nigeria');
      expect(currency.currency).toBe('NGN');
    });

    test('should detect currency from browser locale', async () => {
      window.location = { hostname: 'example.com' };
      navigator.language = 'ar-EG';
      
      const currency = await currencyManager.initialize();
      
      expect(currency.country).toBe('Egypt');
      expect(currency.currency).toBe('EGP');
    });

    test('should not initialize twice', async () => {
      await currencyManager.initialize();
      const firstResult = currencyManager.getCurrentCurrency();
      
      await currencyManager.initialize();
      const secondResult = currencyManager.getCurrentCurrency();
      
      expect(firstResult).toEqual(secondResult);
    });
  });

  describe('Domain Detection', () => {
    test('should detect Nigeria from jumia.com.ng', () => {
      window.location = { hostname: 'www.jumia.com.ng' };
      
      const result = currencyManager.detectFromDomain();
      
      expect(result.country).toBe('Nigeria');
      expect(result.currency).toBe('NGN');
      expect(result.source).toBe('domain');
    });

    test('should detect Egypt from jumia.com.eg', () => {
      window.location = { hostname: 'jumia.com.eg' };
      
      const result = currencyManager.detectFromDomain();
      
      expect(result.country).toBe('Egypt');
      expect(result.currency).toBe('EGP');
    });

    test('should detect Kenya from jumia.co.ke', () => {
      window.location = { hostname: 'jumia.co.ke' };
      
      const result = currencyManager.detectFromDomain();
      
      expect(result.country).toBe('Kenya');
      expect(result.currency).toBe('KES');
    });

    test('should detect from TLD when full domain not matched', () => {
      window.location = { hostname: 'seller.jumia.ma' };
      
      const result = currencyManager.detectFromDomain();
      
      expect(result.country).toBe('Morocco');
      expect(result.currency).toBe('MAD');
    });

    test('should return null for non-Jumia domains', () => {
      window.location = { hostname: 'www.google.com' };
      
      const result = currencyManager.detectFromDomain();
      
      expect(result).toBeNull();
    });
  });

  describe('Locale Detection', () => {
    test('should detect from exact locale match', () => {
      navigator.language = 'fr-CI';
      
      const result = currencyManager.detectFromLocale();
      
      expect(result.country).toBe('Côte d\'Ivoire');
      expect(result.currency).toBe('XOF');
    });

    test('should detect from case-insensitive locale', () => {
      navigator.language = 'EN-GH';
      
      const result = currencyManager.detectFromLocale();
      
      expect(result.country).toBe('Ghana');
      expect(result.currency).toBe('GHS');
    });

    test('should return null for unsupported locales', () => {
      navigator.language = 'zh-CN';
      navigator.languages = ['zh-CN'];
      
      const result = currencyManager.detectFromLocale();
      
      expect(result).toBeNull();
    });

    test('should handle missing navigator properties', () => {
      const originalLanguage = navigator.language;
      const originalLanguages = navigator.languages;
      
      delete navigator.language;
      delete navigator.languages;
      
      const result = currencyManager.detectFromLocale();
      
      expect(result).toBeNull();
      
      // Restore
      navigator.language = originalLanguage;
      navigator.languages = originalLanguages;
    });
  });

  describe('Timezone Detection', () => {
    test('should detect Nigeria from Africa/Lagos timezone', () => {
      // Mock Intl.DateTimeFormat
      const originalIntl = global.Intl;
      global.Intl = {
        DateTimeFormat: jest.fn(() => ({
          resolvedOptions: () => ({ timeZone: 'Africa/Lagos' })
        }))
      };
      
      const result = currencyManager.detectFromTimezone();
      
      expect(result.country).toBe('Nigeria');
      expect(result.source).toBe('timezone');
      
      // Restore
      global.Intl = originalIntl;
    });

    test('should detect Egypt from Africa/Cairo timezone', () => {
      const originalIntl = global.Intl;
      global.Intl = {
        DateTimeFormat: jest.fn(() => ({
          resolvedOptions: () => ({ timeZone: 'Africa/Cairo' })
        }))
      };
      
      const result = currencyManager.detectFromTimezone();
      
      expect(result.country).toBe('Egypt');
      
      global.Intl = originalIntl;
    });

    test('should return null for unsupported timezone', () => {
      const originalIntl = global.Intl;
      global.Intl = {
        DateTimeFormat: jest.fn(() => ({
          resolvedOptions: () => ({ timeZone: 'America/New_York' })
        }))
      };
      
      const result = currencyManager.detectFromTimezone();
      
      expect(result).toBeNull();
      
      global.Intl = originalIntl;
    });

    test('should handle Intl errors gracefully', () => {
      const originalIntl = global.Intl;
      global.Intl = {
        DateTimeFormat: jest.fn(() => {
          throw new Error('Intl error');
        })
      };
      
      const result = currencyManager.detectFromTimezone();
      
      expect(result).toBeNull();
      
      global.Intl = originalIntl;
    });
  });

  describe('Currency Formatting', () => {
    beforeEach(async () => {
      await currencyManager.initialize();
    });

    test('should format Nigerian currency correctly', () => {
      currencyManager.setManualCurrency('Nigeria');
      
      const formatted = currencyManager.formatCurrency(1234567.89);
      
      expect(formatted).toContain('₦');
      expect(formatted).toContain('1,234,567.89');
    });

    test('should format Egyptian currency correctly', () => {
      currencyManager.setManualCurrency('Egypt');
      
      const formatted = currencyManager.formatCurrency(1000);
      
      expect(formatted).toContain('£');
    });

    test('should handle null and invalid amounts', () => {
      const formatted1 = currencyManager.formatCurrency(null);
      const formatted2 = currencyManager.formatCurrency(undefined);
      const formatted3 = currencyManager.formatCurrency(NaN);
      
      expect(formatted1).toBe('-');
      expect(formatted2).toBe('-');
      expect(formatted3).toBe('-');
    });

    test('should respect formatting options', () => {
      const formatted = currencyManager.formatCurrency(1234.567, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 1
      });
      
      expect(formatted).toContain('1,234.6');
    });

    test('should fallback to manual formatting when Intl fails', () => {
      const originalIntl = global.Intl;
      global.Intl = {
        NumberFormat: jest.fn(() => {
          throw new Error('Intl error');
        })
      };
      
      const formatted = currencyManager.formatCurrency(1234.56);
      
      expect(formatted).toContain('₦');
      expect(formatted).toContain('1,234.56');
      
      global.Intl = originalIntl;
    });
  });

  describe('Manual Currency Setting', () => {
    test('should set currency manually', async () => {
      const success = await currencyManager.setManualCurrency('Kenya');
      
      expect(success).toBe(true);
      expect(currencyManager.getCurrentCurrency().country).toBe('Kenya');
      expect(currencyManager.getCurrentCurrency().currency).toBe('KES');
    });

    test('should reject invalid country', async () => {
      const success = await currencyManager.setManualCurrency('Invalid Country');
      
      expect(success).toBe(false);
    });

    test('should store preference when setting currency', async () => {
      await currencyManager.setManualCurrency('Morocco');
      
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'jumia_currency_settings',
        expect.stringContaining('Morocco')
      );
    });

    test('should clear manual currency override', async () => {
      await currencyManager.setManualCurrency('Ghana');
      const success = await currencyManager.clearManualCurrency();
      
      expect(success).toBe(true);
      expect(localStorageMock.setItem).toHaveBeenCalledWith(
        'jumia_currency_settings',
        expect.stringContaining('"manualCurrency":null')
      );
    });
  });

  describe('Available Currencies', () => {
    test('should return all available currencies', () => {
      const currencies = currencyManager.getAvailableCurrencies();
      
      expect(currencies).toHaveLength(9);
      expect(currencies.map(c => c.country)).toContain('Nigeria');
      expect(currencies.map(c => c.country)).toContain('Egypt');
      expect(currencies.map(c => c.country)).toContain('Kenya');
    });

    test('should have correct currency information', () => {
      const currencies = currencyManager.getAvailableCurrencies();
      const nigeria = currencies.find(c => c.country === 'Nigeria');
      
      expect(nigeria).toEqual({
        country: 'Nigeria',
        currency: 'NGN',
        symbol: '₦',
        locale: 'en-NG'
      });
    });
  });

  describe('Currency Parsing', () => {
    test('should parse currency strings correctly', () => {
      expect(currencyManager.parseCurrency('₦1,234.56')).toBe(1234.56);
      expect(currencyManager.parseCurrency('£500.00')).toBe(500);
      expect(currencyManager.parseCurrency('KSh 2,500')).toBe(2500);
      expect(currencyManager.parseCurrency('1000')).toBe(1000);
    });

    test('should handle invalid currency strings', () => {
      expect(currencyManager.parseCurrency('')).toBeNull();
      expect(currencyManager.parseCurrency('invalid')).toBeNull();
      expect(currencyManager.parseCurrency(null)).toBeNull();
      expect(currencyManager.parseCurrency(undefined)).toBeNull();
    });

    test('should remove currency codes', () => {
      expect(currencyManager.parseCurrency('NGN 1,000.00')).toBe(1000);
      expect(currencyManager.parseCurrency('EGP 500')).toBe(500);
    });
  });

  describe('Geolocation Detection', () => {
    test('should detect currency from coordinates', async () => {
      mockGeolocation.getCurrentPosition.mockImplementation((success) => {
        success({
          coords: {
            latitude: 9.0820, // Lagos, Nigeria coordinates
            longitude: 8.6753
          }
        });
      });
      
      const result = await currencyManager.detectFromGeolocation();
      
      expect(result.country).toBe('Nigeria');
      expect(result.source).toBe('geolocation');
    });

    test('should handle geolocation errors', async () => {
      mockGeolocation.getCurrentPosition.mockImplementation((success, error) => {
        error({ code: 1, message: 'Permission denied' });
      });
      
      const result = await currencyManager.detectFromGeolocation();
      
      expect(result).toBeNull();
    });

    test('should timeout geolocation requests', async () => {
      mockGeolocation.getCurrentPosition.mockImplementation(() => {
        // Don't call success or error - simulate timeout
      });
      
      const result = await currencyManager.detectFromGeolocation();
      
      expect(result).toBeNull();
    });

    test('should handle missing geolocation API', async () => {
      const originalGeolocation = navigator.geolocation;
      delete navigator.geolocation;
      
      const result = await currencyManager.detectFromGeolocation();
      
      expect(result).toBeNull();
      
      navigator.geolocation = originalGeolocation;
    });
  });

  describe('Chrome Storage Integration', () => {
    test('should load settings from Chrome storage', async () => {
      const mockSettings = { manualCurrency: 'Kenya', timestamp: Date.now() };
      chrome.storage.sync.get.mockImplementation((keys, callback) => {
        callback({ currencySettings: mockSettings });
      });
      
      const settings = await currencyManager.loadSavedSettings();
      
      expect(settings).toEqual(mockSettings);
    });

    test('should save settings to Chrome storage', async () => {
      chrome.storage.sync.set.mockImplementation((data, callback) => {
        callback();
      });
      
      const success = await currencyManager.saveCurrencySettings({ 
        manualCurrency: 'Egypt',
        timestamp: Date.now()
      });
      
      expect(success).toBe(true);
      expect(chrome.storage.sync.set).toHaveBeenCalled();
    });

    test('should handle Chrome storage errors', async () => {
      chrome.runtime.lastError = { message: 'Storage error' };
      chrome.storage.sync.set.mockImplementation((data, callback) => {
        callback();
      });
      
      const success = await currencyManager.saveCurrencySettings({ 
        manualCurrency: 'Ghana'
      });
      
      expect(success).toBe(false);
    });

    test('should fallback to localStorage when Chrome storage unavailable', async () => {
      const originalChrome = global.chrome;
      delete global.chrome;
      
      localStorageMock.getItem.mockReturnValue(JSON.stringify({
        manualCurrency: 'Morocco'
      }));
      
      const settings = await currencyManager.loadSavedSettings();
      
      expect(settings.manualCurrency).toBe('Morocco');
      
      global.chrome = originalChrome;
    });
  });

  describe('Error Handling', () => {
    test('should handle initialization errors gracefully', async () => {
      // Mock all methods to throw errors
      currencyManager.detectFromDomain = jest.fn(() => { throw new Error('Domain error'); });
      currencyManager.detectFromLocale = jest.fn(() => { throw new Error('Locale error'); });
      currencyManager.detectFromTimezone = jest.fn(() => { throw new Error('Timezone error'); });
      
      const currency = await currencyManager.initialize();
      
      expect(currency.country).toBe('Nigeria'); // Should fallback to default
    });

    test('should handle localStorage errors', async () => {
      localStorageMock.setItem.mockImplementation(() => {
        throw new Error('Storage quota exceeded');
      });
      
      const success = await currencyManager.setManualCurrency('Uganda');
      
      expect(success).toBe(true); // Should still succeed even if storage fails
    });
  });

  describe('Constants and Mappings', () => {
    test('should have correct currency mappings', () => {
      expect(JUMIA_CURRENCIES).toHaveProperty('Nigeria');
      expect(JUMIA_CURRENCIES).toHaveProperty('Egypt');
      expect(JUMIA_CURRENCIES).toHaveProperty('Kenya');
      expect(JUMIA_CURRENCIES).toHaveProperty('Morocco');
      expect(JUMIA_CURRENCIES).toHaveProperty('Côte d\'Ivoire');
      expect(JUMIA_CURRENCIES).toHaveProperty('Ghana');
      expect(JUMIA_CURRENCIES).toHaveProperty('Uganda');
      expect(JUMIA_CURRENCIES).toHaveProperty('Algeria');
      expect(JUMIA_CURRENCIES).toHaveProperty('Senegal');
    });

    test('should have correct country code mappings', () => {
      expect(COUNTRY_CODE_MAPPING.NG).toBe('Nigeria');
      expect(COUNTRY_CODE_MAPPING.EG).toBe('Egypt');
      expect(COUNTRY_CODE_MAPPING.KE).toBe('Kenya');
    });

    test('should have unique currency symbols where possible', () => {
      const symbols = Object.values(JUMIA_CURRENCIES).map(c => c.symbol);
      const uniqueSymbols = [...new Set(symbols)];
      
      // Some currencies share symbols (like CFA), so unique count will be less
      expect(uniqueSymbols.length).toBeGreaterThan(5);
    });
  });
});