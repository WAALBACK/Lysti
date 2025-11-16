/**
 * AI Dropdown System Tests
 * Tests the complete AI dropdown system functionality
 */

describe("AI Dropdown System", () => {
  let mockField, mockDropdown, mockManager, mockIntegration;

  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = "";

    // Mock field element
    mockField = {
      element: document.createElement("input"),
      type: "title",
      context: {
        section: "product-form",
        label: "Product Title",
        placeholder: "Enter product title",
        required: true,
        currentValue: "",
      },
      confidence: 90,
    };

    document.body.appendChild(mockField.element);

    // Mock Chrome runtime
    global.chrome = {
      runtime: {
        getURL: (path) => `chrome-extension://test/${path}`,
        sendMessage: jest.fn(),
        lastError: null,
      },
    };
  });

  afterEach(() => {
    // Clean up
    if (mockDropdown && typeof mockDropdown.destroy === "function") {
      mockDropdown.destroy();
    }
    if (mockManager && typeof mockManager.destroy === "function") {
      mockManager.destroy();
    }
    if (mockIntegration && typeof mockIntegration.destroy === "function") {
      mockIntegration.destroy();
    }
  });

  describe("AIRecommendationDropdown", () => {
    beforeEach(() => {
      // Load the AIRecommendationDropdown class
      require("../src/extension/services/aiRecommendationDropdown.js");
      mockDropdown = new AIRecommendationDropdown(mockField);
    });

    test("should create dropdown with correct structure", () => {
      expect(mockDropdown.id).toBeDefined();
      expect(mockDropdown.fieldType).toBe("title");
      expect(mockDropdown.element).toBeDefined();
      expect(
        mockDropdown.element.classList.contains("ai-recommendation-dropdown")
      ).toBe(true);
    });

    test("should show dropdown with suggestions", () => {
      const suggestions = [
        {
          id: "test-1",
          text: "Test Suggestion 1",
          confidence: 85,
          reasoning: "AI-generated suggestion",
        },
        {
          id: "test-2",
          text: "Test Suggestion 2",
          confidence: 90,
          reasoning: "High-confidence suggestion",
        },
      ];

      mockDropdown.show(suggestions);

      expect(mockDropdown.isVisible).toBe(true);
      expect(mockDropdown.suggestions).toHaveLength(2);
      expect(mockDropdown.element.classList.contains("visible")).toBe(true);
    });

    test("should hide dropdown", () => {
      mockDropdown.show([]);
      mockDropdown.hide();

      expect(mockDropdown.isVisible).toBe(false);
      expect(mockDropdown.element.classList.contains("visible")).toBe(false);
    });

    test("should handle keyboard navigation", () => {
      const suggestions = [
        {
          id: "test-1",
          text: "Suggestion 1",
          confidence: 85,
          reasoning: "Test",
        },
        {
          id: "test-2",
          text: "Suggestion 2",
          confidence: 90,
          reasoning: "Test",
        },
      ];

      mockDropdown.show(suggestions);

      // Simulate arrow down
      const downEvent = new KeyboardEvent("keydown", { key: "ArrowDown" });
      mockDropdown.handleKeydown(downEvent);

      expect(mockDropdown.selectedIndex).toBe(0);

      // Simulate arrow down again
      mockDropdown.handleKeydown(downEvent);

      expect(mockDropdown.selectedIndex).toBe(1);
    });

    test("should apply suggestion to field", () => {
      const suggestion = {
        id: "test-1",
        text: "Applied Suggestion",
        confidence: 85,
        reasoning: "Test suggestion",
      };

      mockDropdown.applySuggestionToField(suggestion);

      expect(mockField.element.value).toBe("Applied Suggestion");
    });
  });

  describe("DropdownManager", () => {
    beforeEach(() => {
      require("../src/extension/services/aiRecommendationDropdown.js");
      require("../src/extension/services/dropdownManager.js");
      mockManager = new DropdownManager();
    });

    test("should create dropdown for field", () => {
      const dropdown = mockManager.createDropdown(mockField);

      expect(dropdown).toBeDefined();
      expect(mockManager.dropdowns.has(dropdown.id)).toBe(true);
      expect(mockManager.fieldDropdownMap.has(mockField.element)).toBe(true);
    });

    test("should show dropdown with suggestions", () => {
      const dropdown = mockManager.createDropdown(mockField);
      const suggestions = [
        { id: "test-1", text: "Test", confidence: 85, reasoning: "Test" },
      ];

      mockManager.showDropdown(dropdown.id, suggestions);

      expect(dropdown.isVisible).toBe(true);
      expect(mockManager.activeDropdown).toBe(dropdown);
    });

    test("should hide dropdown", () => {
      const dropdown = mockManager.createDropdown(mockField);
      mockManager.showDropdown(dropdown.id, []);
      mockManager.hideDropdown(dropdown.id);

      expect(dropdown.isVisible).toBe(false);
      expect(mockManager.activeDropdown).toBeNull();
    });

    test("should destroy dropdown", () => {
      const dropdown = mockManager.createDropdown(mockField);
      const dropdownId = dropdown.id;

      mockManager.destroyDropdown(dropdownId);

      expect(mockManager.dropdowns.has(dropdownId)).toBe(false);
      expect(mockManager.fieldDropdownMap.has(mockField.element)).toBe(false);
    });

    test("should get manager statistics", () => {
      const dropdown1 = mockManager.createDropdown(mockField);
      const dropdown2 = mockManager.createDropdown({
        ...mockField,
        element: document.createElement("textarea"),
        type: "description",
      });

      const stats = mockManager.getStats();

      expect(stats.totalDropdowns).toBe(2);
      expect(stats.visibleDropdowns).toBe(0);
      expect(stats.fieldMappings).toBe(2);
    });
  });

  describe("BrowserCompatibility", () => {
    beforeEach(() => {
      require("../src/extension/services/browserCompatibility.js");
      global.BrowserCompatibility = BrowserCompatibility;
    });

    test("should detect browser", () => {
      const compat = new BrowserCompatibility();

      expect(compat.browser).toBeDefined();
      expect(["chrome", "firefox", "safari", "edge", "unknown"]).toContain(
        compat.browser
      );
    });

    test("should detect features", () => {
      const compat = new BrowserCompatibility();

      expect(compat.features).toBeDefined();
      expect(typeof compat.features.cssFlexbox).toBe("boolean");
      expect(typeof compat.features.mutationObserver).toBe("boolean");
    });

    test("should get responsive positioning strategy", () => {
      const compat = new BrowserCompatibility();
      const strategy = compat.getResponsivePositioningStrategy(1200, 800);

      expect(strategy).toBeDefined();
      expect(strategy.maxWidth).toBeDefined();
      expect(strategy.maxHeight).toBeDefined();
      expect(strategy.collisionDetection).toBe(true);
    });
  });

  describe("ResponsivePositioning", () => {
    beforeEach(() => {
      require("../src/extension/services/responsivePositioning.js");
      global.ResponsivePositioning = ResponsivePositioning;
    });

    test("should detect current breakpoint", () => {
      const responsive = new ResponsivePositioning();

      expect(responsive.currentBreakpoint).toBeDefined();
      expect(["mobile", "tablet", "desktop", "largeDesktop"]).toContain(
        responsive.currentBreakpoint
      );
    });

    test("should get positioning config", () => {
      const responsive = new ResponsivePositioning();
      const config = responsive.getPositioningConfig("title");

      expect(config).toBeDefined();
      expect(config.maxWidth).toBeDefined();
      expect(config.maxHeight).toBeDefined();
      expect(config.collisionDetection).toBe(true);
    });

    test("should calculate responsive position", () => {
      const responsive = new ResponsivePositioning();
      const dropdown = document.createElement("div");
      const field = document.createElement("input");

      document.body.appendChild(dropdown);
      document.body.appendChild(field);

      const position = responsive.calculateResponsivePosition(dropdown, field);

      expect(position).toBeDefined();
      expect(position.top).toBeDefined();
      expect(position.left).toBeDefined();
      expect(position.width).toBeDefined();
      expect(position.height).toBeDefined();
    });
  });

  describe("AIDropdownIntegration", () => {
    beforeEach(() => {
      // Mock required dependencies
      global.getDropdownManager = () =>
        mockManager || { createDropdown: jest.fn() };
      global.getBrowserCompatibility = () => ({
        browser: "chrome",
        features: {},
      });
      global.getResponsivePositioning = () => ({
        currentBreakpoint: "desktop",
      });
      global.FormFieldDetector = class {
        detectFields() {
          return Promise.resolve([mockField]);
        }
        monitorDynamicChanges() {}
      };

      require("../src/extension/services/aiDropdownIntegration.js");
      global.AIDropdownIntegration = AIDropdownIntegration;
    });

    test("should initialize integration", async () => {
      mockIntegration = new AIDropdownIntegration();

      await mockIntegration.initialize();

      expect(mockIntegration.isInitialized).toBe(true);
    });

    test("should create dropdown for field", () => {
      mockIntegration = new AIDropdownIntegration();
      mockIntegration.dropdownManager = {
        createDropdown: jest.fn().mockReturnValue({ id: "test" }),
      };

      mockIntegration.createDropdownForField(mockField);

      expect(
        mockIntegration.dropdownManager.createDropdown
      ).toHaveBeenCalledWith(
        mockField,
        expect.objectContaining({
          showConfidence: true,
          showReasoning: true,
          maxSuggestions: 5,
          fieldType: "title",
        })
      );
    });

    test("should handle suggestion requests", async () => {
      mockIntegration = new AIDropdownIntegration();
      mockIntegration.dropdownManager = {
        showDropdownLoading: jest.fn(),
        showDropdown: jest.fn(),
        hideDropdownLoading: jest.fn(),
      };

      // Mock AI service response
      global.chrome.runtime.sendMessage.mockImplementation(
        (message, callback) => {
          callback({
            success: true,
            data: { content: "Test suggestion", confidence: 85 },
          });
        }
      );

      const mockDropdown = { id: "test", fieldType: "title" };

      await mockIntegration.requestSuggestions(mockDropdown);

      expect(
        mockIntegration.dropdownManager.showDropdownLoading
      ).toHaveBeenCalledWith("test");
      expect(mockIntegration.dropdownManager.showDropdown).toHaveBeenCalled();
    });
  });

  describe("Integration Tests", () => {
    test("should work together as a complete system", async () => {
      // Mock all dependencies
      require("../src/extension/services/aiRecommendationDropdown.js");
      require("../src/extension/services/dropdownManager.js");
      require("../src/extension/services/browserCompatibility.js");
      require("../src/extension/services/responsivePositioning.js");
      require("../src/extension/services/aiDropdownIntegration.js");

      // Create integration instance
      const integration = new AIDropdownIntegration();
      integration.config.enableLegacySupport = false; // Disable for testing

      // Mock dependencies
      integration.dropdownManager = new DropdownManager();
      integration.browserCompatibility = new BrowserCompatibility();
      integration.responsivePositioning = new ResponsivePositioning();

      // Initialize
      await integration.initialize();

      // Create dropdown for field
      integration.createDropdownForField(mockField);

      // Verify dropdown was created
      expect(integration.activeDropdowns.size).toBe(1);
      expect(integration.fieldMappings.has(mockField.element)).toBe(true);

      // Get the created dropdown
      const dropdown = integration.fieldMappings.get(mockField.element);
      expect(dropdown).toBeDefined();
      expect(dropdown.fieldType).toBe("title");
    });
  });
});

// Mock CSS.supports for browser compatibility tests
global.CSS = {
  supports: jest.fn().mockReturnValue(true),
};

// Mock window.matchMedia
global.matchMedia = jest.fn().mockImplementation((query) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: jest.fn(),
  removeListener: jest.fn(),
  addEventListener: jest.fn(),
  removeEventListener: jest.fn(),
  dispatchEvent: jest.fn(),
}));
