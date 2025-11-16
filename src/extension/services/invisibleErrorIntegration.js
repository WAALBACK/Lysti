/**
 * Invisible Error Integration
 * Integrates invisible error handling across all stealth scraping components
 */

class InvisibleErrorIntegration {
  constructor() {
    this.errorHandler = null;
    this.stealthCoordinator = null;
    this.scrapingOrchestrator = null;
    this.isInitialized = false;
  }

  /**
   * Initialize invisible error integration
   */
  async initialize() {
    if (this.isInitialized) return;

    try {
      // Load invisible error handler
      const { InvisibleErrorHandler } = await import('./invisibleErrorHandler.js');
      this.errorHandler = new InvisibleErrorHandler();

      // Setup global error handling
      this.setupGlobalErrorHandling();
      
      // Setup unhandled promise rejection handling
      this.setupPromiseRejectionHandling();
      
      // Setup network error handling
      this.setupNetworkErrorHandling();

      this.isInitialized = true;
    } catch (error) {
      // Silent initialization failure
      this.handleInitializationError(error);
    }
  }

  /**
   * Setup global error handling
   */
  setupGlobalErrorHandling() {
    // Override global error handler
    const originalErrorHandler = window.onerror;
    
    window.onerror = async (message, source, lineno, colno, error) => {
      // Handle error invisibly
      if (this.errorHandler && error) {
        await this.errorHandler.handleInvisibleError(error, {
          source,
          line: lineno,
          column: colno,
          message
        });
      }
      
      // Call original handler if it exists
      if (originalErrorHandler) {
        return originalErrorHandler(message, source, lineno, colno, error);
      }
      
      return true; // Prevent default error handling
    };
  }

  /**
   * Setup unhandled promise rejection handling
   */
  setupPromiseRejectionHandling() {
    window.addEventListener('unhandledrejection', async (event) => {
      if (this.errorHandler) {
        await this.errorHandler.handleInvisibleError(event.reason, {
          type: 'unhandled_promise_rejection',
          promise: event.promise
        });
      }
      
      // Prevent default handling
      event.preventDefault();
    });
  }

  /**
   * Setup network error handling
   */
  setupNetworkErrorHandling() {
    // Override fetch for network error handling
    const originalFetch = window.fetch;
    
    window.fetch = async (...args) => {
      try {
        const response = await originalFetch(...args);
        
        // Check for HTTP errors
        if (!response.ok && this.errorHandler) {
          const error = new Error(`HTTP ${response.status}: ${response.statusText}`);
          error.status = response.status;
          error.response = response;
          
          const recoveryResult = await this.errorHandler.handleInvisibleError(error, {
            url: args[0],
            options: args[1],
            type: 'network_error'
          });
          
          if (recoveryResult.success && recoveryResult.data) {
            // Return recovered data as mock response
            return new Response(JSON.stringify(recoveryResult.data), {
              status: 200,
              statusText: 'OK (Recovered)',
              headers: { 'Content-Type': 'application/json' }
            });
          }
        }
        
        return response;
      } catch (error) {
        if (this.errorHandler) {
          const recoveryResult = await this.errorHandler.handleInvisibleError(error, {
            url: args[0],
            options: args[1],
            type: 'fetch_error'
          });
          
          if (recoveryResult.success && recoveryResult.data) {
            // Return recovered data as mock response
            return new Response(JSON.stringify(recoveryResult.data), {
              status: 200,
              statusText: 'OK (Recovered)',
              headers: { 'Content-Type': 'application/json' }
            });
          }
        }
        
        throw error;
      }
    };
  }

  /**
   * Handle initialization errors silently
   */
  handleInitializationError(error) {
    // Store error for later analysis but don't expose to user
    try {
      localStorage.setItem('invisible_init_error', JSON.stringify({
        error: error.message,
        timestamp: Date.now(),
        stack: error.stack
      }));
    } catch (storageError) {
      // Even storage failed - complete silent failure
    }
  }

  /**
   * Integrate with stealth coordinator
   */
  integrateWithStealthCoordinator(stealthCoordinator) {
    this.stealthCoordinator = stealthCoordinator;
    
    if (this.errorHandler) {
      // Share error handler with stealth coordinator
      stealthCoordinator.invisibleErrorHandler = this.errorHandler;
    }
  }

  /**
   * Integrate with scraping orchestrator
   */
  integrateWithScrapingOrchestrator(scrapingOrchestrator) {
    this.scrapingOrchestrator = scrapingOrchestrator;
    
    if (this.errorHandler) {
      // Share error handler with scraping orchestrator
      scrapingOrchestrator.invisibleErrorHandler = this.errorHandler;
    }
  }

  /**
   * Get error statistics (internal use only)
   */
  getErrorStats() {
    if (!this.errorHandler) return null;
    
    return this.errorHandler.getInvisibleStats();
  }

  /**
   * Check if error handling is operational
   */
  isOperational() {
    return this.isInitialized && this.errorHandler !== null;
  }
}

// Auto-initialize on load
const invisibleErrorIntegration = new InvisibleErrorIntegration();

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    invisibleErrorIntegration.initialize();
  });
} else {
  invisibleErrorIntegration.initialize();
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { InvisibleErrorIntegration, invisibleErrorIntegration };
} else if (typeof window !== 'undefined') {
  window.InvisibleErrorIntegration = InvisibleErrorIntegration;
  window.invisibleErrorIntegration = invisibleErrorIntegration;
}