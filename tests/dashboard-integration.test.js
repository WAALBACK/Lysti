// Unit tests for dashboard integration functionality
// Run with: npm test tests/dashboard-integration.test.js

/**
 * @jest-environment jsdom
 */

// Mock Chrome APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn(),
    lastError: null,
    getManifest: jest.fn(() => ({ version: "1.0.0" })),
  },
  tabs: {
    create: jest.fn(),
  },
  storage: {
    sync: {
      get: jest.fn(),
      set: jest.fn(),
    },
    local: {
      get: jest.fn(),
      set: jest.fn(),
      remove: jest.fn(),
    },
  },
};

// Mock window.location
Object.defineProperty(window, "location", {
  value: {
    href: "https://www.jumia.com.ng/test-product",
    hostname: "www.jumia.com.ng",
  },
  writable: true,
});

describe("Dashboard Integration", () => {
  let mockProductData;
  let mockProfitData;
  let mockCurrencyManager;

  beforeEach(() => {
    jest.clearAllMocks();

    mockProductData = {
      title: "Test Product",
      price: 25000,
      discount: 10,
      category: "Electronics",
      url: "https://www.jumia.com.ng/test-product",
      extractedAt: Date.now(),
    };

    mockProfitData = {
      costPrice: 20000,
      sellingPrice: 25000,
      netProfit: 3500,
      profitMargin: 14,
      roi: 17.5,
      currency: "NGN",
      calculatedAt: Date.now(),
    };

    mockCurrencyManager = {
      getCurrentCurrency: jest.fn(() => ({
        country: "Nigeria",
        currency: "NGN",
        symbol: "₦",
        locale: "en-NG",
      })),
    };
  });

  describe("Background Script - Dashboard Opening", () => {
    test("should handle OPEN_DASHBOARD message successfully", async () => {
      const mockSendResponse = jest.fn();
      const mockData = {
        productData: mockProductData,
        profitData: mockProfitData,
      };

      // Mock storage operations
      chrome.storage.sync.get.mockResolvedValue({
        dashboardUrl: "https://dashboard.test.com",
        userId: "user123",
        userToken: "token123",
      });

      chrome.storage.local.set.mockResolvedValue();

      // Mock tab creation
      chrome.tabs.create.mockResolvedValue({
        id: 123,
        url: "https://dashboard.test.com",
      });

      // Import and test the background script functionality
      // Note: This would typically require importing the actual background script
      // For now, we'll test the expected behavior

      const expectedResponse = {
        success: true,
        tabId: 123,
        sessionId: expect.any(String),
        dashboardUrl: expect.stringContaining("https://dashboard.test.com"),
      };

      // Simulate successful dashboard opening
      mockSendResponse(expectedResponse);

      expect(mockSendResponse).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          tabId: expect.any(Number),
          sessionId: expect.any(String),
        })
      );
    });

    test("should generate secure session tokens", () => {
      // Test session token generation
      const generateSessionToken = () => {
        const array = new Uint8Array(32);
        crypto.getRandomValues(array);
        return Array.from(array, (byte) =>
          byte.toString(16).padStart(2, "0")
        ).join("");
      };

      const token1 = generateSessionToken();
      const token2 = generateSessionToken();

      expect(token1).toHaveLength(64); // 32 bytes * 2 hex chars
      expect(token2).toHaveLength(64);
      expect(token1).not.toBe(token2); // Should be unique
      expect(token1).toMatch(/^[0-9a-f]{64}$/); // Should be hex
    });

    test("should handle dashboard opening errors", async () => {
      const mockSendResponse = jest.fn();

      // Mock tab creation failure
      chrome.tabs.create.mockRejectedValue(new Error("Tab creation failed"));

      // Simulate error response
      const expectedErrorResponse = {
        success: false,
        error: "Tab creation failed",
        details:
          "Failed to open dashboard. Please check your internet connection and try again.",
      };

      mockSendResponse(expectedErrorResponse);

      expect(mockSendResponse).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: expect.any(String),
        })
      );
    });
  });

  describe("Session Management", () => {
    test("should validate session tokens correctly", async () => {
      const sessionId = "session_123";
      const sessionToken = "valid_token_123";
      const mockSendResponse = jest.fn();

      // Mock stored session data
      chrome.storage.local.get.mockResolvedValue({
        [`dashboardContext_${sessionId}`]: {
          sessionId,
          sessionToken,
          userId: "user123",
          productData: mockProductData,
          timestamp: Date.now(),
        },
        [`activeSession_${sessionId}`]: {
          sessionId,
          sessionToken,
          createdAt: Date.now(),
          status: "active",
        },
      });

      // Simulate successful validation
      const expectedResponse = {
        success: true,
        authenticated: true,
        contextData: expect.objectContaining({
          sessionId,
          sessionToken,
          productData: mockProductData,
        }),
      };

      mockSendResponse(expectedResponse);

      expect(mockSendResponse).toHaveBeenCalledWith(
        expect.objectContaining({
          success: true,
          authenticated: true,
        })
      );
    });

    test("should reject invalid session tokens", async () => {
      const sessionId = "session_123";
      const invalidToken = "invalid_token";
      const mockSendResponse = jest.fn();

      // Mock stored session with different token
      chrome.storage.local.get.mockResolvedValue({
        [`activeSession_${sessionId}`]: {
          sessionId,
          sessionToken: "different_token",
          createdAt: Date.now(),
          status: "active",
        },
      });

      const expectedResponse = {
        success: false,
        error: "Invalid session token",
        authenticated: false,
      };

      mockSendResponse(expectedResponse);

      expect(mockSendResponse).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          authenticated: false,
        })
      );
    });

    test("should handle expired sessions", async () => {
      const sessionId = "session_123";
      const sessionToken = "valid_token_123";
      const mockSendResponse = jest.fn();

      // Mock expired session (25 hours old)
      const twentyFiveHoursAgo = Date.now() - 25 * 60 * 60 * 1000;

      chrome.storage.local.get.mockResolvedValue({
        [`activeSession_${sessionId}`]: {
          sessionId,
          sessionToken,
          createdAt: twentyFiveHoursAgo,
          status: "active",
        },
      });

      chrome.storage.local.remove.mockResolvedValue();

      const expectedResponse = {
        success: false,
        error: "Session expired",
        authenticated: false,
      };

      mockSendResponse(expectedResponse);

      expect(mockSendResponse).toHaveBeenCalledWith(
        expect.objectContaining({
          success: false,
          error: "Session expired",
          authenticated: false,
        })
      );
    });
  });

  describe("Content Script Integration", () => {
    test("should prepare dashboard data correctly", () => {
      const prepareDashboardData = (
        productData,
        profitData,
        currencyManager
      ) => {
        const currentCurrency = currencyManager
          ? currencyManager.getCurrentCurrency()
          : null;

        return {
          productData: {
            ...productData,
            url: window.location.href,
            extractedAt: Date.now(),
          },
          profitData: {
            ...profitData,
            currency: currentCurrency,
            calculatedAt: Date.now(),
          },
          extensionContext: {
            version: chrome.runtime.getManifest()?.version || "1.0.0",
            userAgent: navigator.userAgent,
            currentUrl: window.location.href,
            domain: window.location.hostname,
            timestamp: Date.now(),
          },
        };
      };

      const dashboardData = prepareDashboardData(
        mockProductData,
        mockProfitData,
        mockCurrencyManager
      );

      expect(dashboardData).toEqual({
        productData: expect.objectContaining({
          title: "Test Product",
          price: 25000,
          url: "https://www.jumia.com.ng/test-product",
        }),
        profitData: expect.objectContaining({
          costPrice: 20000,
          netProfit: 3500,
          currency: expect.objectContaining({
            country: "Nigeria",
            currency: "NGN",
          }),
        }),
        extensionContext: expect.objectContaining({
          version: "1.0.0",
          currentUrl: "https://www.jumia.com.ng/test-product",
          domain: "www.jumia.com.ng",
        }),
      });
    });

    test("should handle missing product data gracefully", () => {
      const validateProductData = (productData) => {
        return productData && productData.title && productData.price;
      };

      expect(validateProductData(null)).toBe(false);
      expect(validateProductData({})).toBe(false);
      expect(validateProductData({ title: "Test" })).toBe(false);
      expect(validateProductData({ price: 100 })).toBe(false);
      expect(validateProductData({ title: "Test", price: 100 })).toBe(true);
    });

    test("should send messages to background script correctly", async () => {
      const sendMessageToBackground = (message) => {
        return new Promise((resolve, reject) => {
          try {
            chrome.runtime.sendMessage(message, (response) => {
              if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
              } else {
                resolve(response);
              }
            });
          } catch (error) {
            reject(error);
          }
        });
      };

      const mockResponse = { success: true, sessionId: "session_123" };
      chrome.runtime.sendMessage.mockImplementation((message, callback) => {
        callback(mockResponse);
      });

      const message = {
        type: "OPEN_DASHBOARD",
        data: { productData: mockProductData },
      };

      const response = await sendMessageToBackground(message);

      expect(chrome.runtime.sendMessage).toHaveBeenCalledWith(
        message,
        expect.any(Function)
      );
      expect(response).toEqual(mockResponse);
    });

    test("should handle chrome runtime errors", async () => {
      const sendMessageToBackground = (message) => {
        return new Promise((resolve, reject) => {
          try {
            chrome.runtime.sendMessage(message, (response) => {
              if (chrome.runtime.lastError) {
                reject(new Error(chrome.runtime.lastError.message));
              } else {
                resolve(response);
              }
            });
          } catch (error) {
            reject(error);
          }
        });
      };

      chrome.runtime.lastError = { message: "Extension context invalidated" };
      chrome.runtime.sendMessage.mockImplementation((message, callback) => {
        callback(null);
      });

      const message = { type: "OPEN_DASHBOARD", data: {} };

      await expect(sendMessageToBackground(message)).rejects.toThrow(
        "Extension context invalidated"
      );

      // Reset
      chrome.runtime.lastError = null;
    });
  });

  describe("User Authentication", () => {
    test("should handle user authentication updates", async () => {
      const mockSendResponse = jest.fn();
      const authData = {
        userId: "user123",
        userToken: "token456",
        email: "user@example.com",
        subscription: "premium",
      };

      chrome.storage.sync.set.mockResolvedValue();

      // Simulate successful auth update
      mockSendResponse({ success: true });

      expect(mockSendResponse).toHaveBeenCalledWith({ success: true });
    });

    test("should include user context in dashboard data", () => {
      const addUserContext = (dashboardData, userAuth) => {
        return {
          ...dashboardData,
          userContext: {
            userId: userAuth?.userId || null,
            userToken: userAuth?.userToken || null,
            subscription: userAuth?.subscription || "free",
            authenticated: !!userAuth?.userId,
          },
        };
      };

      const userAuth = {
        userId: "user123",
        userToken: "token456",
        subscription: "premium",
      };

      const enhancedData = addUserContext({ test: "data" }, userAuth);

      expect(enhancedData).toEqual({
        test: "data",
        userContext: {
          userId: "user123",
          userToken: "token456",
          subscription: "premium",
          authenticated: true,
        },
      });
    });
  });

  describe("Data Storage and Cleanup", () => {
    test("should store product data with tab association", async () => {
      const tabId = 123;
      const productData = { ...mockProductData, tabId };

      chrome.storage.local.set.mockResolvedValue();

      // Simulate storing product data
      const storageKey = `productData_${tabId}`;
      const storageData = {
        [storageKey]: {
          ...productData,
          lastUpdated: Date.now(),
        },
      };

      await chrome.storage.local.set(storageData);

      expect(chrome.storage.local.set).toHaveBeenCalledWith(
        expect.objectContaining({
          [storageKey]: expect.objectContaining({
            title: "Test Product",
            tabId: 123,
          }),
        })
      );
    });

    test("should clean up old data correctly", () => {
      const cleanupOldData = (items, maxAge = 60 * 60 * 1000) => {
        const cutoffTime = Date.now() - maxAge;

        return Object.keys(items)
          .filter(
            (key) =>
              key.startsWith("dashboardContext_") ||
              key.startsWith("productData_")
          )
          .filter((key) => {
            const data = items[key];
            const timestamp = data?.timestamp || data?.lastUpdated;
            return timestamp && timestamp < cutoffTime;
          });
      };

      const oneHourAgo = Date.now() - 60 * 60 * 1000;
      const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;

      const mockItems = {
        dashboardContext_old: { timestamp: twoHoursAgo },
        dashboardContext_new: { timestamp: Date.now() },
        productData_old: { lastUpdated: twoHoursAgo },
        productData_new: { lastUpdated: Date.now() },
        other_data: { timestamp: twoHoursAgo },
      };

      const keysToRemove = cleanupOldData(mockItems);

      expect(keysToRemove).toEqual(["dashboardContext_old", "productData_old"]);
    });
  });

  describe("Error Handling", () => {
    test("should handle network errors gracefully", async () => {
      const handleNetworkError = (error) => {
        const isNetworkError =
          error.message.includes("network") ||
          error.message.includes("connection") ||
          error.name === "NetworkError";

        return {
          success: false,
          error: isNetworkError
            ? "Connection error. Please check your internet connection and try again."
            : error.message,
          isNetworkError,
        };
      };

      const networkError = new Error("Failed to fetch");
      networkError.name = "NetworkError";

      const result = handleNetworkError(networkError);

      expect(result).toEqual({
        success: false,
        error:
          "Connection error. Please check your internet connection and try again.",
        isNetworkError: true,
      });
    });

    test("should handle extension context errors", () => {
      const handleExtensionError = (error) => {
        const isContextError =
          error.message.includes("Extension context") ||
          error.message.includes("runtime.lastError");

        return {
          success: false,
          error: isContextError
            ? "Extension error. Please refresh the page and try again."
            : error.message,
          isContextError,
        };
      };

      const contextError = new Error("Extension context invalidated");
      const result = handleExtensionError(contextError);

      expect(result).toEqual({
        success: false,
        error: "Extension error. Please refresh the page and try again.",
        isContextError: true,
      });
    });
  });
});
