/**
 * Dynamic Content Monitoring System
 * Monitors DOM changes and detects dynamically loaded form fields
 * with debouncing and cleanup mechanisms
 */

/**
 * DynamicContentMonitor class for monitoring DOM changes
 */
class DynamicContentMonitor {
  constructor(options = {}) {
    this.options = {
      debounceDelay: options.debounceDelay || 300,
      maxRetries: options.maxRetries || 3,
      retryDelay: options.retryDelay || 1000,
      ...options
    };
    
    this.observers = [];
    this.isMonitoring = false;
    this.debounceTimeout = null;
    this.callbacks = new Set();
    this.monitoredElements = new WeakSet();
    this.retryCount = 0;
    
    // Bind methods to maintain context
    this.handleMutation = this.handleMutation.bind(this);
    this.debouncedCallback = this.debouncedCallback.bind(this);
    this.handleIntersection = this.handleIntersection.bind(this);
  }

  /**
   * Starts monitoring dynamic content changes
   * @param {Function} callback - Callback function to execute when changes are detected
   * @param {Object} options - Monitoring options
   */
  startMonitoring(callback, options = {}) {
    if (typeof callback !== 'function') {
      console.error('[DynamicContentMonitor] Callback must be a function');
      return false;
    }
    
    this.callbacks.add(callback);
    
    if (this.isMonitoring) {
      console.log('[DynamicContentMonitor] Already monitoring, added new callback');
      return true;
    }
    
    try {
      console.log('[DynamicContentMonitor] Starting dynamic content monitoring...');
      
      // Set up MutationObserver
      this.setupMutationObserver(options);
      
      // Set up IntersectionObserver for lazy-loaded content
      this.setupIntersectionObserver(options);
      
      // Set up resize observer for responsive changes
      this.setupResizeObserver(options);
      
      this.isMonitoring = true;
      console.log('[DynamicContentMonitor] Dynamic content monitoring started');
      
      return true;
      
    } catch (error) {
      console.error('[DynamicContentMonitor] Error starting monitoring:', error);
      return false;
    }
  }

  /**
   * Sets up MutationObserver for DOM changes
   * @param {Object} options - Observer options
   */
  setupMutationObserver(options = {}) {
    if (typeof MutationObserver === 'undefined') {
      console.warn('[DynamicContentMonitor] MutationObserver not available');
      return;
    }
    
    const config = {
      childList: true,
      subtree: true,
      attributes: true,
      attributeOldValue: true,
      characterData: false,
      characterDataOldValue: false,
      attributeFilter: [
        'id', 'name', 'class', 'placeholder', 'type', 'value',
        'required', 'disabled', 'readonly', 'style', 'hidden'
      ].concat(options.additionalAttributes || []),
      ...options.mutationConfig
    };
    
    const observer = new MutationObserver(this.handleMutation);
    observer.observe(document.body, config);
    
    this.observers.push({
      type: 'mutation',
      observer: observer,
      config: config
    });
    
    console.log('[DynamicContentMonitor] MutationObserver configured');
  }

  /**
   * Sets up IntersectionObserver for lazy-loaded content
   * @param {Object} options - Observer options
   */
  setupIntersectionObserver(options = {}) {
    if (typeof IntersectionObserver === 'undefined') {
      console.warn('[DynamicContentMonitor] IntersectionObserver not supported');
      return;
    }
    
    const config = {
      root: null,
      rootMargin: '50px',
      threshold: 0.1,
      ...options.intersectionConfig
    };
    
    const observer = new IntersectionObserver(this.handleIntersection, config);
    
    // Observe potential lazy-load containers
    const lazyContainers = document.querySelectorAll(
      '[data-lazy], [data-src], .lazy, .lazy-load, [loading="lazy"]'
    );
    
    lazyContainers.forEach(container => {
      observer.observe(container);
      this.monitoredElements.add(container);
    });
    
    this.observers.push({
      type: 'intersection',
      observer: observer,
      config: config
    });
    
    console.log(`[DynamicContentMonitor] IntersectionObserver monitoring ${lazyContainers.length} elements`);
  }

  /**
   * Sets up ResizeObserver for responsive changes
   * @param {Object} options - Observer options
   */
  setupResizeObserver(options = {}) {
    if (typeof ResizeObserver === 'undefined') {
      console.warn('[DynamicContentMonitor] ResizeObserver not supported');
      return;
    }
    
    const observer = new ResizeObserver((entries) => {
      // Check if resize might have triggered layout changes that reveal new fields
      let shouldTrigger = false;
      
      for (const entry of entries) {
        const { target } = entry;
        if (target.querySelector('input, textarea, select')) {
          shouldTrigger = true;
          break;
        }
      }
      
      if (shouldTrigger) {
        this.debouncedCallback('resize');
      }
    });
    
    // Observe main content containers
    const containers = document.querySelectorAll(
      'main, .main, .content, .container, form, .form'
    );
    
    containers.forEach(container => {
      observer.observe(container);
    });
    
    this.observers.push({
      type: 'resize',
      observer: observer,
      config: {}
    });
    
    console.log(`[DynamicContentMonitor] ResizeObserver monitoring ${containers.length} containers`);
  }

  /**
   * Handles MutationObserver events
   * @param {Array} mutations - Array of MutationRecord objects
   */
  handleMutation(mutations) {
    let shouldTrigger = false;
    const changeDetails = {
      addedNodes: [],
      removedNodes: [],
      attributeChanges: [],
      formElementChanges: []
    };
    
    for (const mutation of mutations) {
      if (mutation.type === 'childList') {
        // Check added nodes
        for (const node of mutation.addedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            changeDetails.addedNodes.push(node);
            
            // Check if it's a form element or contains form elements
            if (this.isFormElement(node) || node.querySelector('input, textarea, select')) {
              shouldTrigger = true;
              changeDetails.formElementChanges.push({
                type: 'added',
                element: node,
                mutation: mutation
              });
            }
          }
        }
        
        // Check removed nodes
        for (const node of mutation.removedNodes) {
          if (node.nodeType === Node.ELEMENT_NODE) {
            changeDetails.removedNodes.push(node);
            
            if (this.isFormElement(node) || node.querySelector('input, textarea, select')) {
              shouldTrigger = true;
              changeDetails.formElementChanges.push({
                type: 'removed',
                element: node,
                mutation: mutation
              });
            }
          }
        }
      } else if (mutation.type === 'attributes') {
        const { target, attributeName, oldValue } = mutation;
        
        changeDetails.attributeChanges.push({
          element: target,
          attribute: attributeName,
          oldValue: oldValue,
          newValue: target.getAttribute(attributeName)
        });
        
        // Check if it's a form element with relevant attribute changes
        if (this.isFormElement(target)) {
          shouldTrigger = true;
          changeDetails.formElementChanges.push({
            type: 'attribute',
            element: target,
            attribute: attributeName,
            mutation: mutation
          });
        }
      }
    }
    
    if (shouldTrigger) {
      this.debouncedCallback('mutation', changeDetails);
    }
  }

  /**
   * Handles IntersectionObserver events
   * @param {Array} entries - Array of IntersectionObserverEntry objects
   */
  handleIntersection(entries) {
    let shouldTrigger = false;
    
    for (const entry of entries) {
      if (entry.isIntersecting) {
        const { target } = entry;
        
        // Check if the intersecting element contains or is a form element
        if (this.isFormElement(target) || target.querySelector('input, textarea, select')) {
          shouldTrigger = true;
          console.log('[DynamicContentMonitor] Lazy-loaded content with form elements detected');
        }
      }
    }
    
    if (shouldTrigger) {
      this.debouncedCallback('intersection');
    }
  }

  /**
   * Debounced callback execution to avoid excessive processing
   * @param {string} triggerType - Type of trigger that caused the callback
   * @param {Object} details - Additional details about the change
   */
  debouncedCallback(triggerType, details = {}) {
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
    }
    
    this.debounceTimeout = setTimeout(() => {
      this.executeCallbacks(triggerType, details);
    }, this.options.debounceDelay);
  }

  /**
   * Executes all registered callbacks
   * @param {string} triggerType - Type of trigger
   * @param {Object} details - Change details
   */
  async executeCallbacks(triggerType, details) {
    console.log(`[DynamicContentMonitor] Executing callbacks for ${triggerType} trigger`);
    
    const callbackPromises = Array.from(this.callbacks).map(async (callback) => {
      try {
        await callback({
          triggerType,
          details,
          timestamp: Date.now()
        });
      } catch (error) {
        console.error('[DynamicContentMonitor] Error in callback execution:', error);
        
        // Implement retry logic for failed callbacks
        if (this.retryCount < this.options.maxRetries) {
          this.retryCount++;
          setTimeout(() => {
            this.executeCallbacks(triggerType, details);
          }, this.options.retryDelay);
        }
      }
    });
    
    await Promise.allSettled(callbackPromises);
    this.retryCount = 0; // Reset retry count on successful execution
  }

  /**
   * Checks if an element is a form element
   * @param {HTMLElement} element - Element to check
   * @returns {boolean} True if it's a form element
   */
  isFormElement(element) {
    if (!element || !element.tagName) return false;
    
    const formTags = ['INPUT', 'TEXTAREA', 'SELECT', 'BUTTON'];
    return formTags.includes(element.tagName);
  }

  /**
   * Adds a new callback to the monitoring system
   * @param {Function} callback - Callback function to add
   * @returns {boolean} True if added successfully
   */
  addCallback(callback) {
    if (typeof callback !== 'function') {
      console.error('[DynamicContentMonitor] Callback must be a function');
      return false;
    }
    
    this.callbacks.add(callback);
    console.log('[DynamicContentMonitor] Added new callback');
    return true;
  }

  /**
   * Removes a callback from the monitoring system
   * @param {Function} callback - Callback function to remove
   * @returns {boolean} True if removed successfully
   */
  removeCallback(callback) {
    const removed = this.callbacks.delete(callback);
    if (removed) {
      console.log('[DynamicContentMonitor] Removed callback');
    }
    return removed;
  }

  /**
   * Manually triggers all callbacks (useful for testing or forced updates)
   * @param {string} reason - Reason for manual trigger
   */
  triggerCallbacks(reason = 'manual') {
    console.log(`[DynamicContentMonitor] Manually triggering callbacks: ${reason}`);
    this.executeCallbacks('manual', { reason });
  }

  /**
   * Gets monitoring statistics
   * @returns {Object} Monitoring statistics
   */
  getStats() {
    return {
      isMonitoring: this.isMonitoring,
      observerCount: this.observers.length,
      callbackCount: this.callbacks.size,
      retryCount: this.retryCount,
      monitoredElementsCount: this.monitoredElements ? 'WeakSet (count not available)' : 0
    };
  }

  /**
   * Pauses monitoring temporarily
   */
  pauseMonitoring() {
    if (!this.isMonitoring) return;
    
    console.log('[DynamicContentMonitor] Pausing monitoring...');
    
    // Disconnect all observers temporarily
    this.observers.forEach(({ observer }) => {
      if (observer && typeof observer.disconnect === 'function') {
        observer.disconnect();
      }
    });
    
    // Clear debounce timeout
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
      this.debounceTimeout = null;
    }
    
    this.isMonitoring = false;
    console.log('[DynamicContentMonitor] Monitoring paused');
  }

  /**
   * Resumes monitoring after pause
   */
  resumeMonitoring() {
    if (this.isMonitoring) return;
    
    console.log('[DynamicContentMonitor] Resuming monitoring...');
    
    // Reconnect observers
    this.observers.forEach(({ type, observer, config }) => {
      try {
        if (type === 'mutation') {
          observer.observe(document.body, config);
        } else if (type === 'intersection') {
          // Re-observe intersection targets
          const lazyContainers = document.querySelectorAll(
            '[data-lazy], [data-src], .lazy, .lazy-load, [loading="lazy"]'
          );
          lazyContainers.forEach(container => observer.observe(container));
        } else if (type === 'resize') {
          // Re-observe resize targets
          const containers = document.querySelectorAll(
            'main, .main, .content, .container, form, .form'
          );
          containers.forEach(container => observer.observe(container));
        }
      } catch (error) {
        console.error(`[DynamicContentMonitor] Error resuming ${type} observer:`, error);
      }
    });
    
    this.isMonitoring = true;
    console.log('[DynamicContentMonitor] Monitoring resumed');
  }

  /**
   * Stops monitoring and cleans up all resources
   */
  stopMonitoring() {
    console.log('[DynamicContentMonitor] Stopping dynamic content monitoring...');
    
    // Disconnect all observers
    this.observers.forEach(({ observer }) => {
      if (observer && typeof observer.disconnect === 'function') {
        observer.disconnect();
      }
    });
    
    // Clear observers array
    this.observers = [];
    
    // Clear debounce timeout
    if (this.debounceTimeout) {
      clearTimeout(this.debounceTimeout);
      this.debounceTimeout = null;
    }
    
    // Clear callbacks
    this.callbacks.clear();
    
    // Reset state
    this.isMonitoring = false;
    this.retryCount = 0;
    
    console.log('[DynamicContentMonitor] Dynamic content monitoring stopped and cleaned up');
  }

  /**
   * Destroys the monitor and cleans up all resources
   */
  destroy() {
    console.log('[DynamicContentMonitor] Destroying monitor...');
    this.stopMonitoring();
  }
}

// Export the class
if (typeof module !== 'undefined' && module.exports) {
  // Node.js environment
  module.exports = DynamicContentMonitor;
} else {
  // Browser environment
  window.DynamicContentMonitor = DynamicContentMonitor;
}