/**
 * Dynamic Content Handler
 * Handles JavaScript-rendered content detection and extraction
 * Implements MutationObserver, content waiting strategies, and robust element detection
 */

class DynamicContentHandler {
  constructor(options = {}) {
    this.options = {
      maxWaitTime: options.maxWaitTime || 30000, // 30 seconds max wait
      retryAttempts: options.retryAttempts || 3,
      retryDelay: options.retryDelay || 1000, // 1 second base delay
      observerTimeout: options.observerTimeout || 10000, // 10 seconds observer timeout
      ...options
    };
    
    this.observers = new Map();
    this.waitingPromises = new Map();
    this.retryCounters = new Map();
  }

  /**
   * Wait for element to appear using MutationObserver
   * @param {string|Array} selectors - CSS selector(s) to wait for
   * @param {Object} options - Configuration options
   * @returns {Promise<Element>} - Promise that resolves with the found element
   */
  async waitForElement(selectors, options = {}) {
    const selectorArray = Array.isArray(selectors) ? selectors : [selectors];
    const config = { ...this.options, ...options };
    
    // Check if element already exists
    for (const selector of selectorArray) {
      const element = document.querySelector(selector);
      if (element) {
        return element;
      }
    }

    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.cleanup(observerId);
        reject(new Error(`Timeout waiting for element: ${selectorArray.join(', ')}`));
      }, config.maxWaitTime);

      const observerId = `observer_${Date.now()}_${Math.random()}`;
      
      const observer = new MutationObserver((mutations) => {
        for (const selector of selectorArray) {
          const element = document.querySelector(selector);
          if (element) {
            clearTimeout(timeoutId);
            this.cleanup(observerId);
            resolve(element);
            return;
          }
        }
      });

      // Start observing
      observer.observe(document.body, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeOldValue: true
      });

      this.observers.set(observerId, { observer, timeoutId });
    });
  }

  /**
   * Wait for multiple elements with fallback selectors
   * @param {Array} selectorGroups - Array of selector arrays for fallback
   * @param {Object} options - Configuration options
   * @returns {Promise<Array>} - Promise that resolves with found elements
   */
  async waitForElements(selectorGroups, options = {}) {
    const promises = selectorGroups.map(selectors => 
      this.waitForElement(selectors, options).catch(() => null)
    );
    
    const results = await Promise.all(promises);
    return results.filter(element => element !== null);
  }

  /**
   * Wait for content to load with retry mechanism
   * @param {Function} contentChecker - Function that returns true when content is ready
   * @param {Object} options - Configuration options
   * @returns {Promise<boolean>} - Promise that resolves when content is ready
   */
  async waitForContent(contentChecker, options = {}) {
    const config = { ...this.options, ...options };
    const checkerId = `checker_${Date.now()}_${Math.random()}`;
    
    return new Promise((resolve, reject) => {
      let attempts = 0;
      
      const check = async () => {
        try {
          attempts++;
          
          if (await contentChecker()) {
            resolve(true);
            return;
          }
          
          if (attempts >= config.retryAttempts) {
            reject(new Error(`Content check failed after ${attempts} attempts`));
            return;
          }
          
          // Exponential backoff
          const delay = config.retryDelay * Math.pow(2, attempts - 1);
          setTimeout(check, delay);
          
        } catch (error) {
          reject(error);
        }
      };
      
      check();
    });
  }

  /**
   * Handle lazy-loaded content with scroll triggering
   * @param {Object} options - Configuration options
   * @returns {Promise<void>} - Promise that resolves when lazy loading is complete
   */
  async handleLazyLoading(options = {}) {
    const config = {
      scrollDelay: 500,
      maxScrolls: 10,
      scrollStep: window.innerHeight * 0.8,
      ...options
    };
    
    return new Promise((resolve) => {
      let scrollCount = 0;
      const initialHeight = document.body.scrollHeight;
      
      const scrollAndWait = () => {
        if (scrollCount >= config.maxScrolls) {
          resolve();
          return;
        }
        
        // Scroll down
        window.scrollBy(0, config.scrollStep);
        scrollCount++;
        
        setTimeout(() => {
          const newHeight = document.body.scrollHeight;
          
          // If page height increased, continue scrolling
          if (newHeight > initialHeight || scrollCount < 3) {
            scrollAndWait();
          } else {
            // Scroll back to top
            window.scrollTo(0, 0);
            resolve();
          }
        }, config.scrollDelay);
      };
      
      scrollAndWait();
    });
  }  /**

   * Extract data with multiple selector fallbacks
   * @param {Array} selectorConfigs - Array of selector configuration objects
   * @param {Object} options - Configuration options
   * @returns {Promise<Object>} - Promise that resolves with extracted data
   */
  async extractWithFallbacks(selectorConfigs, options = {}) {
    const results = {};
    
    for (const config of selectorConfigs) {
      const { key, selectors, extractor, required = false } = config;
      
      try {
        // Try each selector until one works
        let element = null;
        for (const selector of selectors) {
          element = document.querySelector(selector);
          if (element) break;
        }
        
        if (element) {
          results[key] = extractor ? extractor(element) : element.textContent.trim();
        } else if (required) {
          throw new Error(`Required element not found for key: ${key}`);
        }
        
      } catch (error) {
        console.warn(`Failed to extract ${key}:`, error);
        if (required) {
          throw error;
        }
      }
    }
    
    return results;
  }

  /**
   * Handle infinite scroll scenarios
   * @param {Function} itemSelector - Function that returns current items
   * @param {Object} options - Configuration options
   * @returns {Promise<Array>} - Promise that resolves with all loaded items
   */
  async handleInfiniteScroll(itemSelector, options = {}) {
    const config = {
      maxItems: 1000,
      scrollDelay: 1000,
      stableDelay: 2000,
      maxScrollAttempts: 50,
      ...options
    };
    
    let previousCount = 0;
    let stableCount = 0;
    let scrollAttempts = 0;
    
    while (scrollAttempts < config.maxScrollAttempts) {
      const currentItems = itemSelector();
      const currentCount = currentItems.length;
      
      // Check if we've reached the limit
      if (currentCount >= config.maxItems) {
        break;
      }
      
      // Check if count is stable (no new items loaded)
      if (currentCount === previousCount) {
        stableCount++;
        if (stableCount >= 3) {
          // No new items for 3 attempts, assume we've reached the end
          break;
        }
      } else {
        stableCount = 0;
      }
      
      previousCount = currentCount;
      
      // Scroll to bottom
      window.scrollTo(0, document.body.scrollHeight);
      scrollAttempts++;
      
      // Wait for new content to load
      await this.sleep(config.scrollDelay);
      
      // Additional wait if items are still loading
      if (this.isLoadingIndicatorVisible()) {
        await this.sleep(config.stableDelay);
      }
    }
    
    // Scroll back to top
    window.scrollTo(0, 0);
    return itemSelector();
  }

  /**
   * Check if loading indicator is visible
   * @returns {boolean} - True if loading indicator is visible
   */
  isLoadingIndicatorVisible() {
    const loadingSelectors = [
      '.loading',
      '.spinner',
      '.loader',
      '[data-loading="true"]',
      '.skeleton',
      '.shimmer'
    ];
    
    return loadingSelectors.some(selector => {
      const element = document.querySelector(selector);
      return element && this.isElementVisible(element);
    });
  }

  /**
   * Check if element is visible
   * @param {Element} element - Element to check
   * @returns {boolean} - True if element is visible
   */
  isElementVisible(element) {
    if (!element) return false;
    
    const style = window.getComputedStyle(element);
    return style.display !== 'none' && 
           style.visibility !== 'hidden' && 
           style.opacity !== '0' &&
           element.offsetWidth > 0 && 
           element.offsetHeight > 0;
  }

  /**
   * Wait for page to be fully loaded
   * @param {Object} options - Configuration options
   * @returns {Promise<void>} - Promise that resolves when page is ready
   */
  async waitForPageReady(options = {}) {
    const config = {
      checkInterval: 100,
      maxWaitTime: 30000,
      ...options
    };
    
    return new Promise((resolve, reject) => {
      const startTime = Date.now();
      
      const checkReady = () => {
        const elapsed = Date.now() - startTime;
        
        if (elapsed > config.maxWaitTime) {
          reject(new Error('Page ready timeout'));
          return;
        }
        
        // Check multiple readiness indicators
        const isDocumentReady = document.readyState === 'complete';
        const isJQueryReady = typeof jQuery === 'undefined' || jQuery.isReady;
        const noActiveRequests = !this.hasActiveNetworkRequests();
        const noLoadingIndicators = !this.isLoadingIndicatorVisible();
        
        if (isDocumentReady && isJQueryReady && noActiveRequests && noLoadingIndicators) {
          resolve();
        } else {
          setTimeout(checkReady, config.checkInterval);
        }
      };
      
      checkReady();
    });
  }

  /**
   * Check for active network requests
   * @returns {boolean} - True if there are active requests
   */
  hasActiveNetworkRequests() {
    // Check for common AJAX indicators
    if (typeof jQuery !== 'undefined' && jQuery.active > 0) {
      return true;
    }
    
    // Check for fetch requests (basic heuristic)
    return window.performance.getEntriesByType('navigation')[0]?.loadEventEnd === 0;
  }

  /**
   * Handle SPA navigation
   * @param {Function} navigationTrigger - Function that triggers navigation
   * @param {Object} options - Configuration options
   * @returns {Promise<void>} - Promise that resolves when navigation is complete
   */
  async handleSPANavigation(navigationTrigger, options = {}) {
    const config = {
      navigationTimeout: 10000,
      stabilityDelay: 1000,
      ...options
    };
    
    const initialUrl = window.location.href;
    
    // Trigger navigation
    await navigationTrigger();
    
    // Wait for URL change or content change
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        reject(new Error('SPA navigation timeout'));
      }, config.navigationTimeout);
      
      const checkNavigation = () => {
        const currentUrl = window.location.href;
        
        if (currentUrl !== initialUrl) {
          // URL changed, wait for stability
          setTimeout(() => {
            clearTimeout(timeoutId);
            resolve();
          }, config.stabilityDelay);
        } else {
          setTimeout(checkNavigation, 100);
        }
      };
      
      checkNavigation();
    });
  }

  /**
   * Capture screenshot for visual verification
   * @param {Object} options - Configuration options
   * @returns {Promise<string>} - Promise that resolves with base64 screenshot
   */
  async captureScreenshot(options = {}) {
    const config = {
      quality: 0.8,
      format: 'jpeg',
      ...options
    };
    
    try {
      // Use html2canvas if available
      if (typeof html2canvas !== 'undefined') {
        const canvas = await html2canvas(document.body, {
          quality: config.quality,
          useCORS: true,
          allowTaint: true
        });
        return canvas.toDataURL(`image/${config.format}`, config.quality);
      }
      
      // Fallback to Chrome extension API if available
      if (chrome && chrome.tabs && chrome.tabs.captureVisibleTab) {
        return new Promise((resolve, reject) => {
          chrome.tabs.captureVisibleTab(null, {
            format: config.format,
            quality: Math.round(config.quality * 100)
          }, (dataUrl) => {
            if (chrome.runtime.lastError) {
              reject(new Error(chrome.runtime.lastError.message));
            } else {
              resolve(dataUrl);
            }
          });
        });
      }
      
      throw new Error('No screenshot method available');
      
    } catch (error) {
      console.warn('Screenshot capture failed:', error);
      return null;
    }
  }

  /**
   * Sleep utility function
   * @param {number} ms - Milliseconds to sleep
   * @returns {Promise<void>} - Promise that resolves after delay
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Cleanup observers and timeouts
   * @param {string} observerId - ID of observer to cleanup
   */
  cleanup(observerId) {
    const observerData = this.observers.get(observerId);
    if (observerData) {
      observerData.observer.disconnect();
      if (observerData.timeoutId) {
        clearTimeout(observerData.timeoutId);
      }
      this.observers.delete(observerId);
    }
  }

  /**
   * Cleanup all observers
   */
  cleanupAll() {
    for (const [observerId] of this.observers) {
      this.cleanup(observerId);
    }
    this.observers.clear();
    this.waitingPromises.clear();
    this.retryCounters.clear();
  }

  /**
   * Get element with retry and exponential backoff
   * @param {string|Array} selectors - CSS selector(s) to find
   * @param {Object} options - Configuration options
   * @returns {Promise<Element>} - Promise that resolves with found element
   */
  async getElementWithRetry(selectors, options = {}) {
    const selectorArray = Array.isArray(selectors) ? selectors : [selectors];
    const config = { ...this.options, ...options };
    const retryKey = selectorArray.join(',');
    
    let attempts = this.retryCounters.get(retryKey) || 0;
    
    while (attempts < config.retryAttempts) {
      attempts++;
      this.retryCounters.set(retryKey, attempts);
      
      try {
        // Try to find element immediately
        for (const selector of selectorArray) {
          const element = document.querySelector(selector);
          if (element) {
            this.retryCounters.delete(retryKey);
            return element;
          }
        }
        
        // If not found, wait for it
        const element = await this.waitForElement(selectorArray, {
          maxWaitTime: config.retryDelay * Math.pow(2, attempts - 1)
        });
        
        this.retryCounters.delete(retryKey);
        return element;
        
      } catch (error) {
        if (attempts >= config.retryAttempts) {
          this.retryCounters.delete(retryKey);
          throw new Error(`Failed to find element after ${attempts} attempts: ${selectorArray.join(', ')}`);
        }
        
        // Wait before retry with exponential backoff
        await this.sleep(config.retryDelay * Math.pow(2, attempts - 1));
      }
    }
  }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = DynamicContentHandler;
} else if (typeof window !== 'undefined') {
  window.DynamicContentHandler = DynamicContentHandler;
}