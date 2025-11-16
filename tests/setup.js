// Jest setup file for Chrome extension testing

// Mock Chrome Extension APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn((message, callback) => {
      // Mock successful response by default
      if (callback) {
        setTimeout(() => callback({ success: true }), 0);
      }
    }),
    onMessage: {
      addListener: jest.fn()
    },
    lastError: null,
    onInstalled: {
      addListener: jest.fn()
    }
  },
  storage: {
    sync: {
      get: jest.fn((keys, callback) => {
        const mockData = {
          extensionEnabled: true,
          dashboardUrl: 'https://dashboard.jumiaoptimizer.com',
          autoCalculate: true
        };
        if (callback) {
          setTimeout(() => callback(mockData), 0);
        }
      }),
      set: jest.fn((data, callback) => {
        if (callback) {
          setTimeout(() => callback(), 0);
        }
      })
    },
    local: {
      get: jest.fn(),
      set: jest.fn(),
      remove: jest.fn()
    }
  },
  tabs: {
    create: jest.fn((createProperties, callback) => {
      const mockTab = { id: 123, url: createProperties.url };
      if (callback) {
        setTimeout(() => callback(mockTab), 0);
      }
    }),
    query: jest.fn((queryInfo, callback) => {
      const mockTabs = [{ id: 1, url: 'https://www.jumia.com.ng/vendor/products' }];
      if (callback) {
        setTimeout(() => callback(mockTabs), 0);
      }
    }),
    onRemoved: {
      addListener: jest.fn()
    }
  }
};

// Mock console methods to reduce test noise
const originalConsole = global.console;
global.console = {
  ...originalConsole,
  log: jest.fn(),
  warn: jest.fn(),
  error: jest.fn()
};

// Mock window.location
delete window.location;
window.location = {
  href: 'https://www.jumia.com.ng/vendor/products',
  hostname: 'www.jumia.com.ng',
  pathname: '/vendor/products'
};

// Mock DOM methods that might not be available in jsdom
if (!window.getComputedStyle) {
  window.getComputedStyle = jest.fn(() => ({
    getPropertyValue: jest.fn(() => '')
  }));
}

// Clean up after each test
afterEach(() => {
  // Reset all mocks
  jest.clearAllMocks();
  
  // Reset DOM
  document.body.innerHTML = '';
  document.head.innerHTML = '';
  
  // Reset window properties
  delete window.jumiaOptimizerInjected;
  delete window.jumiaOptimizerDebug;
  
  // Reset location
  window.location.href = 'https://www.jumia.com.ng/vendor/products';
});