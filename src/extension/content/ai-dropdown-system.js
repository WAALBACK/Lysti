/**
 * AI Dropdown System Entry Point
 * Loads and initializes the complete AI dropdown system for VendorCentre
 * Ensures proper loading order and dependency management
 */

(function () {
  "use strict";

  // Prevent multiple initializations
  if (window.aiDropdownSystemInitialized) {
    return;
  }
  window.aiDropdownSystemInitialized = true;

  console.log("AI Dropdown System: Starting initialization...");

  /**
   * Dynamically loads a script and returns a promise
   */
  function loadScript(src) {
    return new Promise((resolve, reject) => {
      // Check if script is already loaded
      if (document.querySelector(`script[src*="${src}"]`)) {
        resolve();
        return;
      }

      const script = document.createElement("script");
      script.src = chrome.runtime.getURL(src);
      script.onload = resolve;
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  /**
   * Loads all required scripts in the correct order
   */
  async function loadDependencies() {
    try {
      console.log("Loading AI dropdown system dependencies...");

      // Load core services first
      await loadScript("src/extension/services/fieldTypes.js");
      await loadScript("src/extension/services/formFieldDetector.js");

      // Load positioning and compatibility services
      await loadScript("src/extension/services/browserCompatibility.js");
      await loadScript("src/extension/services/responsivePositioning.js");

      // Load dropdown components
      await loadScript("src/extension/services/aiRecommendationDropdown.js");
      await loadScript("src/extension/services/dropdownManager.js");

      // Load integration layer
      await loadScript("src/extension/services/aiDropdownIntegration.js");

      console.log("All AI dropdown system dependencies loaded successfully");
    } catch (error) {
      console.error("Failed to load AI dropdown system dependencies:", error);
      throw error;
    }
  }

  /**
   * Initializes the AI dropdown system
   */
  async function initializeSystem() {
    try {
      console.log("AI Dropdown System: Initializing...");

      // Wait for dependencies to load
      await loadDependencies();

      // Wait a bit for all scripts to be parsed
      await new Promise((resolve) => setTimeout(resolve, 100));

      // Check if we're on a VendorCentre page
      if (!isVendorCentrePage()) {
        console.log(
          "AI Dropdown System: Not on VendorCentre page, skipping initialization"
        );
        return;
      }

      // Wait for page to be ready
      await waitForPageReady();

      // Debug: Log available functions
      console.log("AI Dropdown System: Checking available functions...");
      console.log("- getAIDropdownIntegration:", typeof getAIDropdownIntegration);
      console.log("- getDropdownManager:", typeof getDropdownManager);
      console.log("- FormFieldDetector:", typeof FormFieldDetector);
      console.log("- SpecificationDropdown:", typeof SpecificationDropdown);
      console.log("- SKUSuggestionDropdown:", typeof SKUSuggestionDropdown);
      console.log("- PricingDropdown:", typeof PricingDropdown);

      // Initialize the integration layer (this will handle everything else)
      if (typeof getAIDropdownIntegration === "function") {
        const integration = getAIDropdownIntegration();
        await integration.initialize();

        console.log("AI Dropdown System: Initialized successfully");

        // Force field detection after initialization
        setTimeout(async () => {
          console.log("AI Dropdown System: Running delayed field detection...");
          try {
            if (integration.formFieldDetector) {
              const fields = await integration.formFieldDetector.detectFields();
              console.log(`AI Dropdown System: Detected ${fields.length} fields after delay`);
            }
          } catch (error) {
            console.error("AI Dropdown System: Delayed field detection failed:", error);
          }
        }, 2000);

        // Dispatch initialization complete event
        document.dispatchEvent(
          new CustomEvent("ai-dropdown-system-ready", {
            detail: { integration },
          })
        );
      } else {
        throw new Error("AIDropdownIntegration not available");
      }
    } catch (error) {
      console.error("AI Dropdown System: Initialization failed:", error);

      // Dispatch error event
      document.dispatchEvent(
        new CustomEvent("ai-dropdown-system-error", {
          detail: { error },
        })
      );
    }
  }

  /**
   * Checks if current page is a VendorCentre page
   */
  function isVendorCentrePage() {
    const url = window.location.href.toLowerCase();
    const vendorPatterns = [
      "vendor",
      "seller",
      "merchant",
      "hub",
      "centre",
      "center",
    ];

    return vendorPatterns.some((pattern) => url.includes(pattern));
  }

  /**
   * Waits for page to be ready
   */
  function waitForPageReady() {
    return new Promise((resolve) => {
      if (document.readyState === "complete") {
        setTimeout(resolve, 500); // Additional delay for dynamic content
      } else {
        window.addEventListener("load", () => {
          setTimeout(resolve, 500);
        });
      }
    });
  }

  /**
   * Sets up error handling and recovery
   */
  function setupErrorHandling() {
    window.addEventListener("error", (event) => {
      if (event.filename && event.filename.includes("ai-dropdown")) {
        console.error("AI Dropdown System Error:", event.error);

        // Attempt recovery after a delay
        setTimeout(() => {
          console.log("Attempting AI dropdown system recovery...");
          initializeSystem().catch(console.error);
        }, 5000);
      }
    });

    // Handle unhandled promise rejections
    window.addEventListener("unhandledrejection", (event) => {
      if (
        event.reason &&
        event.reason.message &&
        event.reason.message.includes("dropdown")
      ) {
        console.error("AI Dropdown System Promise Rejection:", event.reason);
      }
    });
  }

  /**
   * Sets up development helpers
   */
  function setupDevelopmentHelpers() {
    if (typeof chrome !== "undefined" && chrome.runtime && chrome.runtime.id) {
      // Add global access for debugging
      window.aiDropdownSystem = {
        getIntegration: () => {
          return typeof getAIDropdownIntegration === "function"
            ? getAIDropdownIntegration()
            : null;
        },
        getDropdownManager: () => {
          return typeof getDropdownManager === "function"
            ? getDropdownManager()
            : null;
        },
        getBrowserCompatibility: () => {
          return typeof getBrowserCompatibility === "function"
            ? getBrowserCompatibility()
            : null;
        },
        getResponsivePositioning: () => {
          return typeof getResponsivePositioning === "function"
            ? getResponsivePositioning()
            : null;
        },
        reinitialize: () => {
          console.log("Reinitializing AI dropdown system...");
          return initializeSystem();
        },
        getStats: () => {
          const integration = window.aiDropdownSystem.getIntegration();
          const manager = window.aiDropdownSystem.getDropdownManager();

          return {
            integration: integration
              ? {
                  isInitialized: integration.isInitialized,
                  activeDropdowns: integration.activeDropdowns.size,
                  fieldMappings: integration.fieldMappings.size,
                }
              : null,
            manager: manager ? manager.getStats() : null,
          };
        },
      };

      console.log(
        "AI Dropdown System: Development helpers available at window.aiDropdownSystem"
      );
    }
  }

  // Set up error handling
  setupErrorHandling();

  // Set up development helpers
  setupDevelopmentHelpers();

  // Start initialization
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initializeSystem);
  } else {
    // Page already loaded, initialize immediately
    initializeSystem();
  }

  // Also try initialization after a delay in case DOMContentLoaded was missed
  setTimeout(initializeSystem, 2000);
})();
