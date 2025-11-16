// Ecolist - Content Script
// This script runs on Jumia Vendor Centre pages to inject the overlay

(function() {
  'use strict';
  
  // Prevent multiple injections
  if (window.jumiaOptimizerInjected) {
    return;
  }
  window.jumiaOptimizerInjected = true;
  
  console.log('Ecolist: Content script loaded');
  
  // Initialize invisible scraping integration first (completely silent)
  initializeInvisibleScraping();
  
  // Global state
  let extensionEnabled = true;
  let currentProductData = null;
  let dataExtractionInterval = null;
  let overlayElement = null;
  let overlayVisible = false;
  let profitCalculator = null;
  let currencyManager = null;
  let currentCurrency = null;
  let competitorAnalyzer = null;
  let competitorAnalysis = null;
  let marketplaceScraper = null;
  let vendorCenterScraper = null;
  let pageType = null;

  // Security: Input sanitization function
  function sanitizeInput(input) {
    if (typeof input !== 'string') return input;
    // Remove HTML tags and encode special characters
    return input.replace(/<[^>]*>/g, '').replace(/[&<>"']/g, function(match) {
      const entityMap = {
        '&': '&',
        '<': '<',
        '>': '>',
        '"': '"',
        "'": '&#39;'
      };
      return entityMap[match];
    });
  }

  // Security: Sanitize numeric inputs
  function sanitizeNumericInput(value) {
    const num = parseFloat(value);
    return isNaN(num) ? 0 : Math.max(0, num); // Ensure non-negative
  }
  let profitCalculatorData = {
    costPrice: 0,
    sellingPrice: 0,
    shippingCost: 0,
    packagingCost: 0,
    additionalCosts: 0,
    category: '',
    commissionRate: 0,
    commissionAmount: 0,
    totalCosts: 0,
    netProfit: 0,
    profitMargin: 0,
    roi: 0,
    breakevenPrice: 0,
    profitabilityStatus: null
  };
  
  // Auto-calculation state
  let autoCalculateEnabled = true;
  let calculationHistory = [];
  let lastCalculationTime = 0;
  
  // Initialize the extension when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initializeExtension);
  } else {
    initializeExtension();
  }
  
  async function initializeExtension() {
    // Detect page type
    pageType = detectPageType();
    console.log('Ecolist: Page type detected:', pageType);
    
    // Initialize currency manager
    if (window.JumiaCurrencyManager) {
      currencyManager = new window.JumiaCurrencyManager();
      const currencyInfo = await currencyManager.initialize();
      currentCurrency = currencyInfo.currency;
      console.log('Currency manager initialized:', currencyInfo);
    }
    
    // Initialize profit calculator
    if (window.JumiaProfitCalculator) {
      profitCalculator = new window.JumiaProfitCalculator();
      console.log('Profit calculator initialized');
    }
    
    // Initialize competitor analyzer
    if (window.JumiaCompetitorAnalyzer) {
      competitorAnalyzer = new window.JumiaCompetitorAnalyzer();
      await competitorAnalyzer.initialize();
      console.log('Competitor analyzer initialized');
    }
    
    // Initialize marketplace scraper for all Jumia pages
    if (window.JumiaMarketplaceScraper) {
      marketplaceScraper = new window.JumiaMarketplaceScraper();
      await marketplaceScraper.initialize();
      console.log('Marketplace scraper initialized');
      
      // Listen for scraped data events
      window.addEventListener('jumiaDataScraped', handleScrapedData);
    }
    
    // Initialize VendorCenter scraper for VendorCenter pages
    if (window.JumiaVendorCenterScraper) {
      vendorCenterScraper = new window.JumiaVendorCenterScraper();
      const initialized = await vendorCenterScraper.initialize();
      if (initialized) {
        console.log('VendorCenter scraper initialized');
        
        // Listen for VendorCenter scraped data events
        window.addEventListener('jumiaVendorCenterDataScraped', handleVendorCenterData);
      }
    }
    
    // Load extension settings
    await loadExtensionSettings();
    
    if (extensionEnabled) {
      // For vendor pages, show overlay
      if (pageType === 'vendor') {
        // Start monitoring for product data
        startProductDataMonitoring();
        
        // Create and inject overlay UI
        createOverlayUI();
      } else if (pageType === 'marketplace') {
        // For marketplace pages, scraper is already running
        // Optionally show a minimal indicator
        createMarketplaceIndicator();
      }
      
      // Set up message listener for background script communication
      setupMessageListener();
    }
  }
  
  function detectPageType() {
    const url = window.location.href;
    const hostname = window.location.hostname;
    
    // Check for vendor center/hub
    if (/vendor(center|hub|centre)/i.test(url)) {
      return 'vendor';
    }
    
    // Check for marketplace domains
    const marketplaceDomains = [
      'jumia.com.ng', 'jumia.co.ke', 'jumia.ug', 'jumia.ci',
      'jumia.com.eg', 'jumia.com.gh', 'jumia.sn', 'jumia.ma', 'jumia.com.dz'
    ];
    
    if (marketplaceDomains.some(domain => hostname.includes(domain))) {
      return 'marketplace';
    }
    
    return 'unknown';
  }
  
  function isJumiaVendorPage() {
    return pageType === 'vendor';
  }
  
  function isJumiaMarketplacePage() {
    return pageType === 'marketplace';
  }
  
  async function loadExtensionSettings() {
    try {
      const response = await sendMessageToBackground({ type: 'GET_SETTINGS' });
      if (response && response.success) {
        extensionEnabled = response.settings.extensionEnabled !== false;
      }
    } catch (error) {
      console.error('Failed to load extension settings:', error);
      // Default to enabled if settings can't be loaded
      extensionEnabled = true;
    }
  }
  
  function startProductDataMonitoring() {
    // Initial extraction
    extractProductData();
    
    // Set up periodic monitoring for dynamic content
    dataExtractionInterval = setInterval(extractProductData, 2000);
    
    // Monitor for URL changes (SPA navigation)
    let currentUrl = window.location.href;
    const urlCheckInterval = setInterval(() => {
      if (window.location.href !== currentUrl) {
        currentUrl = window.location.href;
        console.log('URL changed, re-extracting product data');
        extractProductData();
      }
    }, 1000);
  }
  
  function extractProductData() {
    try {
      const productData = {
        url: window.location.href,
        timestamp: Date.now(),
        price: extractPrice(),
        originalPrice: extractOriginalPrice(),
        discount: extractDiscount(),
        commission: extractCommission(),
        productName: extractProductName(),
        sku: extractSKU(),
        availability: extractAvailability(),
        category: extractCategory()
      };
      
      // Only update if data has changed significantly
      if (hasSignificantDataChange(productData)) {
        currentProductData = productData;
        console.log('Product data extracted:', productData);
        
        // Notify background script of new data
        sendMessageToBackground({
          type: 'PRODUCT_DATA_UPDATED',
          data: productData
        });
        
        // Also send as scraped data for database storage
        sendMessageToBackground({
          type: 'SCRAPED_DATA',
          data: {
            type: 'product',
            url: window.location.href,
            domain: window.location.hostname,
            countryCode: detectCountryFromDomain(),
            currency: getCurrentCurrency(),
            timestamp: Date.now(),
            data: productData
          }
        });
        
        // Update overlay if visible
        if (overlayVisible) {
          updateOverlayData();
        }
      }
    } catch (error) {
      console.error('Error extracting product data:', error);
      showError('Failed to extract product data from page');
    }
  }
  
  function extractPrice() {
    const priceSelectors = [
      '[data-testid*="price"]',
      '[class*="price"]',
      '[id*="price"]',
      '.price-current',
      '.current-price',
      '.selling-price',
      'span[class*="amount"]',
      'div[class*="amount"]'
    ];
    
    return extractNumericValue(priceSelectors);
  }
  
  function extractOriginalPrice() {
    const originalPriceSelectors = [
      '[data-testid*="original-price"]',
      '[class*="original-price"]',
      '[class*="old-price"]',
      '[class*="was-price"]',
      '.price-old',
      '.original-price',
      'span[class*="crossed"]',
      'del[class*="price"]'
    ];
    
    return extractNumericValue(originalPriceSelectors);
  }
  
  function extractDiscount() {
    const discountSelectors = [
      '[data-testid*="discount"]',
      '[class*="discount"]',
      '[class*="save"]',
      '.discount-percent',
      '.save-percent',
      'span[class*="off"]'
    ];
    
    return extractNumericValue(discountSelectors, true); // true for percentage
  }
  
  function extractCommission() {
    const commissionSelectors = [
      '[data-testid*="commission"]',
      '[class*="commission"]',
      '[class*="fee"]',
      '.commission-rate',
      '.seller-fee',
      'span[class*="commission"]'
    ];
    
    return extractNumericValue(commissionSelectors, true); // true for percentage
  }
  
  function extractProductName() {
    const nameSelectors = [
      '[data-testid*="product-name"]',
      '[data-testid*="title"]',
      'h1',
      'h2',
      '[class*="product-name"]',
      '[class*="product-title"]',
      '[class*="title"]',
      '.product-name',
      '.product-title'
    ];
    
    return extractTextValue(nameSelectors);
  }
  
  function extractSKU() {
    const skuSelectors = [
      '[data-testid*="sku"]',
      '[class*="sku"]',
      '[id*="sku"]',
      'span[class*="model"]',
      'div[class*="model"]'
    ];
    
    return extractTextValue(skuSelectors);
  }
  
  function extractAvailability() {
    const availabilitySelectors = [
      '[data-testid*="stock"]',
      '[data-testid*="availability"]',
      '[class*="stock"]',
      '[class*="availability"]',
      '.in-stock',
      '.out-of-stock',
      '.availability-status'
    ];
    
    return extractTextValue(availabilitySelectors);
  }
  
  function extractCategory() {
    const categorySelectors = [
      '[data-testid*="category"]',
      '[class*="category"]',
      '[class*="breadcrumb"]',
      '.breadcrumb',
      '.category-path',
      'nav[class*="breadcrumb"] a'
    ];
    
    return extractTextValue(categorySelectors);
  }
  
  function extractNumericValue(selectors, isPercentage = false) {
    for (const selector of selectors) {
      try {
        const elements = document.querySelectorAll(selector);
        for (const element of elements) {
          const text = element.textContent || element.innerText || '';
          const numericMatch = text.match(isPercentage ? /(\d+(?:\.\d+)?)\s*%/ : /(\d+(?:,\d{3})*(?:\.\d{2})?)/);
          
          if (numericMatch) {
            const value = parseFloat(numericMatch[1].replace(/,/g, ''));
            if (!isNaN(value) && value > 0) {
              return value;
            }
          }
        }
      } catch (error) {
        console.warn(`Error with selector ${selector}:`, error);
      }
    }
    return null;
  }
  
  function extractTextValue(selectors) {
    for (const selector of selectors) {
      try {
        const element = document.querySelector(selector);
        if (element) {
          const text = (element.textContent || element.innerText || '').trim();
          if (text && text.length > 0) {
            return text;
          }
        }
      } catch (error) {
        console.warn(`Error with selector ${selector}:`, error);
      }
    }
    return null;
  }
  
  function hasSignificantDataChange(newData) {
    if (!currentProductData) return true;
    
    // Check for significant changes in key fields
    const keyFields = ['price', 'originalPrice', 'discount', 'commission', 'productName'];
    
    return keyFields.some(field => {
      const oldValue = currentProductData[field];
      const newValue = newData[field];
      
      // Consider null/undefined changes significant
      if ((oldValue == null) !== (newValue == null)) return true;
      
      // For numeric values, check for meaningful differences
      if (typeof oldValue === 'number' && typeof newValue === 'number') {
        return Math.abs(oldValue - newValue) > 0.01;
      }
      
      // For strings, check for exact differences
      return oldValue !== newValue;
    });
  }
  
  function setupMessageListener() {
    // Listen for messages from popup or background script
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      console.log('Content script received message:', message);
      
      switch (message.type) {
        case 'GET_PRODUCT_DATA':
          sendResponse({
            success: true,
            data: currentProductData
          });
          break;
          
        case 'TOGGLE_EXTENSION':
          extensionEnabled = message.enabled;
          if (extensionEnabled) {
            startProductDataMonitoring();
            if (!overlayElement) {
              createOverlayUI();
            }
          } else {
            stopProductDataMonitoring();
            removeOverlay();
          }
          sendResponse({ success: true });
          break;
          
        case 'SHOW_OVERLAY':
          showOverlay();
          sendResponse({ success: true });
          break;
          
        case 'HIDE_OVERLAY':
          hideOverlay();
          sendResponse({ success: true });
          break;
          
        case 'EXTRACT_DATA_NOW':
          extractProductData();
          sendResponse({
            success: true,
            data: currentProductData
          });
          break;
          
        case 'GET_VENDORCENTER_DATA':
          if (vendorCenterScraper) {
            const sessionInfo = vendorCenterScraper.getSessionInfo();
            const cachedData = vendorCenterScraper.getCachedData();
            sendResponse({
              success: true,
              sessionInfo,
              data: cachedData
            });
          } else {
            sendResponse({ success: false, error: 'VendorCenter scraper not initialized' });
          }
          break;
          
        case 'SCRAPE_VENDORCENTER_NOW':
          if (vendorCenterScraper && vendorCenterScraper.isLoggedIn) {
            vendorCenterScraper.scrapeCurrentSection();
            sendResponse({ success: true, message: 'VendorCenter scraping triggered' });
          } else {
            sendResponse({ success: false, error: 'VendorCenter scraper not available or not logged in' });
          }
          break;
          
        case 'GET_VENDORCENTER_SESSION':
          if (vendorCenterScraper) {
            sendResponse({
              success: true,
              session: vendorCenterScraper.getSessionInfo()
            });
          } else {
            sendResponse({ success: false, error: 'VendorCenter scraper not initialized' });
          }
          break;
          
        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
      
      return true; // Keep message channel open for async response
    });
  }
  
  function stopProductDataMonitoring() {
    if (dataExtractionInterval) {
      clearInterval(dataExtractionInterval);
      dataExtractionInterval = null;
    }
  }
  
  function sendMessageToBackground(message) {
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
  }
  
  // Overlay UI Management Functions
  function createOverlayUI() {
    if (overlayElement) {
      return; // Already created
    }
    
    // Create overlay container
    overlayElement = document.createElement('div');
    overlayElement.className = 'jumia-optimizer-overlay';
    overlayElement.innerHTML = getOverlayHTML();
    
    // Create toggle button
    const toggleButton = document.createElement('button');
    toggleButton.className = 'jumia-optimizer-toggle';
    toggleButton.textContent = 'Ecolist';
    toggleButton.addEventListener('click', toggleOverlay);
    
    // Inject into page
    document.body.appendChild(overlayElement);
    document.body.appendChild(toggleButton);
    
    // Set up event listeners
    setupOverlayEventListeners();
    
    // Initial update with current data
    updateOverlayData();
    
    console.log('Overlay UI created and injected');
  }
  
  function getOverlayHTML() {
    return `
      <div class="jumia-optimizer-header">
        <h2 class="jumia-optimizer-title">Ecolist</h2>
        <button class="jumia-optimizer-close" id="closeOverlay">&times;</button>
      </div>
      
      <div class="jumia-optimizer-content">
        <!-- Notification Section -->
        <div class="jumia-optimizer-notification" id="overlayNotification" style="display: none;">
          <div class="notification-content">
            <span class="notification-icon" id="notificationIcon">⚠️</span>
            <span class="notification-text" id="notificationText"></span>
            <button class="notification-close" id="notificationClose">×</button>
          </div>
        </div>

        <!-- Product Info Section -->
        <div class="jumia-optimizer-section">
          <h3>Product Information</h3>
          <div class="jumia-optimizer-info-grid">
            <div class="info-item">
              <span class="info-label">Product:</span>
              <span class="info-value" id="productName">Loading...</span>
            </div>
            <div class="info-item">
              <span class="info-label">Current Price:</span>
              <span class="info-value" id="currentPrice">Loading...</span>
            </div>
            <div class="info-item">
              <span class="info-label">Original Price:</span>
              <span class="info-value" id="originalPrice">-</span>
            </div>
            <div class="info-item">
              <span class="info-label">Discount:</span>
              <span class="info-value" id="discount">-</span>
            </div>
            <div class="info-item">
              <span class="info-label">Commission:</span>
              <span class="info-value" id="commission">Loading...</span>
            </div>
          </div>
        </div>
        
        <!-- Profit Calculator Section -->
        <div class="jumia-optimizer-section">
          <h3>Profit Calculator</h3>
          
          <div class="jumia-optimizer-input-group">
            <label class="jumia-optimizer-label" for="categorySelect">Product Category</label>
            <select class="jumia-optimizer-input" id="categorySelect">
              <option value="">Select category...</option>
            </select>
          </div>

          <div class="jumia-optimizer-input-group">
            <label class="jumia-optimizer-label" for="commissionSelect">Commission Percentage</label>
            <div style="display:flex; gap:8px; align-items:center;">
              <select class="jumia-optimizer-input" id="commissionSelect" style="flex:1;">
                <option value="">Auto (by category)</option>
                <option value="6">6%</option>
                <option value="8">8%</option>
                <option value="10">10%</option>
                <option value="12">12%</option>
                <option value="15">15%</option>
                <option value="20">20%</option>
                <option value="22">22%</option>
              </select>
              <input type="number" class="jumia-optimizer-input" id="commissionCustom" placeholder="Custom %" min="0" max="100" step="0.01" style="width:110px;" />
            </div>
          </div>
          
          <div class="jumia-optimizer-input-group">
            <label class="jumia-optimizer-label" for="costPriceInput">Original Cost Price</label>
            <input 
              type="number" 
              class="jumia-optimizer-input" 
              id="costPriceInput" 
              placeholder="Enter your cost price"
              min="0"
              step="0.01"
              autocomplete="off"
            >
          </div>
          
          <div class="jumia-optimizer-input-group">
            <label class="jumia-optimizer-label" for="shippingCostInput">Shipping Cost Contribution</label>
            <input 
              type="number" 
              class="jumia-optimizer-input" 
              id="shippingCostInput" 
              placeholder="Enter shipping cost"
              min="0"
              step="0.01"
              value="0"
              autocomplete="off"
            >
          </div>
          
          <div class="jumia-optimizer-input-group">
            <label class="jumia-optimizer-label" for="packagingCostInput">Packaging Cost</label>
            <input 
              type="number" 
              class="jumia-optimizer-input" 
              id="packagingCostInput" 
              placeholder="Enter packaging cost"
              min="0"
              step="0.01"
              value="0"
              autocomplete="off"
            >
          </div>

          <div class="jumia-optimizer-input-group">
            <label class="jumia-optimizer-label" for="transportCostInput">Transport to Hub</label>
            <input 
              type="number" 
              class="jumia-optimizer-input" 
              id="transportCostInput" 
              placeholder="Enter transport to hub"
              min="0"
              step="0.01"
              value="0"
              autocomplete="off"
            >
          </div>
          
          <div class="jumia-optimizer-input-group">
            <label class="jumia-optimizer-label" for="additionalCostsInput">Additional Costs</label>
            <input 
              type="number" 
              class="jumia-optimizer-input" 
              id="additionalCostsInput" 
              placeholder="Enter other costs"
              min="0"
              step="0.01"
              value="0"
              autocomplete="off"
            >
            <div class="input-validation-message" id="costPriceValidation"></div>
            
            <div class="calculation-controls">
              <button class="control-button active" id="autoCalculateToggle" title="Toggle auto-calculation">
                Auto
              </button>
              <button class="control-button" id="manualCalculateBtn" title="Calculate manually">
                Calculate
              </button>
              <button class="control-button" id="clearCalculationBtn" title="Clear calculation">
                Clear
              </button>
              <button class="control-button" id="viewPreviousBtn" title="View previous calculation">
                View Previous Data
              </button>
            </div>
          </div>
          
          <div class="jumia-optimizer-result" id="profitResults">
            <div class="result-section">
              <h4 class="result-section-title">Core Metrics</h4>
              <div class="result-row">
                <span class="result-label">Profit per Unit:</span>
                <span class="result-value" id="profitPerUnit">₦0.00</span>
              </div>
              <div class="result-row">
                <span class="result-label">Profit Margin:</span>
                <span class="result-value" id="profitMargin">0%</span>
              </div>
              <div class="result-row">
                <span class="result-label">ROI:</span>
                <span class="result-value" id="roi">0%</span>
              </div>
            </div>
            
            <div class="result-section">
              <h4 class="result-section-title">Financial Details</h4>
              <div class="result-row">
                <span class="result-label">Commission Rate Used:</span>
                <span class="result-value" id="commissionRateUsed">-</span>
              </div>
              <div class="result-row">
                <span class="result-label">Net Revenue:</span>
                <span class="result-value" id="netRevenue">₦0.00</span>
              </div>
              <div class="result-row">
                <span class="result-label">Commission Cost:</span>
                <span class="result-value" id="commissionAmount">₦0.00</span>
              </div>
              <div class="result-row">
                <span class="result-label">Breakeven Price:</span>
                <span class="result-value" id="breakevenPrice">₦0.00</span>
              </div>
              <div class="result-row">
                <span class="result-label">Total Cost (All Components):</span>
                <span class="result-value" id="totalCostAll">₦0.00</span>
              </div>
              <div class="result-row">
                <span class="result-label">Final Recommended Selling Price:</span>
                <span class="result-value" id="finalRecommendedPrice">₦0.00</span>
              </div>
            </div>
            
            <div class="result-section">
              <h4 class="result-section-title">Performance</h4>
              <div class="result-row">
                <span class="result-label">Efficiency Score:</span>
                <span class="result-value" id="efficiencyScore">0/100</span>
              </div>
              <div class="result-row">
                <span class="result-label">Risk Level:</span>
                <span class="result-value" id="riskLevel">UNKNOWN</span>
              </div>
              <div class="result-row">
                <span class="result-label">Markup:</span>
                <span class="result-value" id="markup">0%</span>
              </div>
            </div>
            
            <div class="result-section">
              <h4 class="result-section-title">AI Recommendations</h4>
              <div class="result-row">
                <span class="result-label">Global Price:</span>
                <select class="jumia-optimizer-input" id="aiPriceDropdown" style="max-width:220px;"></select>
              </div>
              <div class="result-row">
                <span class="result-label">Seller SKU:</span>
                <select class="jumia-optimizer-input" id="aiSkuDropdown" style="max-width:220px;"></select>
              </div>
              <div class="result-row">
                <span class="result-label">Highlights:</span>
                <select class="jumia-optimizer-input" id="aiHighlightsDropdown" style="max-width:320px;"></select>
              </div>
            </div>
          </div>
        </div>
        
        <!-- Actions Section -->
        <div class="jumia-optimizer-section" style="display:flex; gap:12px; align-items:center; flex-wrap:wrap;">
          <button class="jumia-optimizer-button" id="optimizeButton">
            🚀 Optimize with Ecolist
          </button>
          <button class="jumia-optimizer-button secondary" id="refreshDataButton">
            🔄 Refresh Data
          </button>
          <button class="jumia-optimizer-button secondary" id="openDashboardBtn">
            📊 Open Dashboard
          </button>
        </div>
        
        <!-- Status Section -->
        <div class="jumia-optimizer-section">
          <div class="status-indicator">
            <span class="status-dot" id="statusDot"></span>
            <span class="status-text" id="statusText">Ready</span>
          </div>
        </div>
        
        <!-- Competitor Analysis Section -->
        <div class="jumia-optimizer-section competitor-section" id="competitorSection" style="display: none;">
          <h3>🎯 Competitor Analysis</h3>
          
          <div class="analysis-summary" id="analysisSummary">
            <div class="summary-cards">
              <div class="summary-card">
                <div class="card-value" id="competitorCount">-</div>
                <div class="card-label">Competitors</div>
              </div>
              <div class="summary-card">
                <div class="card-value" id="pricePosition">-</div>
                <div class="card-label">Price Position</div>
              </div>
              <div class="summary-card">
                <div class="card-value" id="marketGap">-</div>
                <div class="card-label">Price Gap</div>
              </div>
            </div>
          </div>
          
          <div class="recommendations-container" id="recommendationsContainer">
            <h4>💡 AI Recommendations</h4>
            <div class="recommendations-list" id="recommendationsList">
              <!-- Recommendations will be populated here -->
            </div>
          </div>
          
          <div class="analysis-controls">
            <button class="control-button" id="analyzeCompetitorsBtn" title="Analyze competitors">
              🔍 Analyze Market
            </button>
            <button class="control-button" id="refreshAnalysisBtn" title="Refresh analysis">
              🔄 Refresh
            </button>
          </div>
        </div>
      </div>
    `;
  }
  
  function setupOverlayEventListeners() {
    // Close button
    const closeButton = overlayElement.querySelector('#closeOverlay');
    closeButton.addEventListener('click', hideOverlay);
    
    // Category selection
    const categorySelect = overlayElement.querySelector('#categorySelect');
    categorySelect.addEventListener('change', handleCategoryChange);
    
    // Cost inputs
    const costPriceInput = overlayElement.querySelector('#costPriceInput');
    const shippingCostInput = overlayElement.querySelector('#shippingCostInput');
    const packagingCostInput = overlayElement.querySelector('#packagingCostInput');
    const transportCostInput = overlayElement.querySelector('#transportCostInput');
    const additionalCostsInput = overlayElement.querySelector('#additionalCostsInput');
    const commissionSelect = overlayElement.querySelector('#commissionSelect');
    const commissionCustom = overlayElement.querySelector('#commissionCustom');
    
    // Add event listeners for all cost inputs
    [costPriceInput, shippingCostInput, packagingCostInput, transportCostInput, additionalCostsInput, commissionSelect, commissionCustom].forEach(input => {
      if (input) {
        input.addEventListener('input', handleCostInputChange);
        input.addEventListener('keyup', handleCostInputChange);
        input.addEventListener('blur', handleCostInputBlur);
        input.addEventListener('focus', handleCostInputFocus);
      }
    });
    
    // Calculation control buttons
    const autoCalculateToggle = overlayElement.querySelector('#autoCalculateToggle');
    const manualCalculateBtn = overlayElement.querySelector('#manualCalculateBtn');
    const clearCalculationBtn = overlayElement.querySelector('#clearCalculationBtn');
    const viewPreviousBtn = overlayElement.querySelector('#viewPreviousBtn');
    
    autoCalculateToggle.addEventListener('click', toggleAutoCalculation);
    manualCalculateBtn.addEventListener('click', handleManualCalculation);
    clearCalculationBtn.addEventListener('click', handleClearCalculation);
    viewPreviousBtn.addEventListener('click', handleViewPreviousData);
    
    // Optimize button
    const optimizeButton = overlayElement.querySelector('#optimizeButton');
    optimizeButton.addEventListener('click', handleOptimizeClick);
    
    // Refresh data button
    const refreshButton = overlayElement.querySelector('#refreshDataButton');
    refreshButton.addEventListener('click', handleRefreshData);
    
    // Competitor analysis buttons
    const analyzeCompetitorsBtn = overlayElement.querySelector('#analyzeCompetitorsBtn');
    const refreshAnalysisBtn = overlayElement.querySelector('#refreshAnalysisBtn');
    
    if (analyzeCompetitorsBtn) {
      analyzeCompetitorsBtn.addEventListener('click', handleAnalyzeCompetitors);
    }
    if (refreshAnalysisBtn) {
      refreshAnalysisBtn.addEventListener('click', handleRefreshAnalysis);
    }
    
    // Prevent overlay clicks from bubbling to page
    overlayElement.addEventListener('click', (e) => {
      e.stopPropagation();
    });

    // Notification close button
    const notificationClose = overlayElement.querySelector('#notificationClose');
    if (notificationClose) {
      notificationClose.addEventListener('click', hideOverlayNotification);
    }
  }
  
  function toggleOverlay() {
    if (overlayVisible) {
      hideOverlay();
    } else {
      showOverlay();
    }
  }
  
  /**
   * Initialize invisible scraping integration
   * This operates completely silently without any user awareness
   */
  function initializeInvisibleScraping() {
    try {
      // Load invisible scraping integration script
      const script = document.createElement('script');
      script.src = chrome.runtime.getURL('content/invisibleScrapingIntegration.js');
      script.onload = function() {
        // Script loaded and will auto-initialize
        // Remove script element to maintain invisibility
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      };
      script.onerror = function() {
        // Silent error handling - no user notification
        if (script.parentNode) {
          script.parentNode.removeChild(script);
        }
      };
      
      // Add to head invisibly
      document.head.appendChild(script);
      
    } catch (error) {
      // Silent error handling - invisible scraping failure should not affect main extension
    }
  }

  function showOverlay() {
    if (overlayElement) {
      overlayElement.classList.add('visible');
      overlayVisible = true;
      
      // Populate category dropdown
      populateCategoryDropdown();
      
      // Update overlay data
      updateOverlayData();
    }
  }
  
  function hideOverlay() {
    if (overlayElement) {
      overlayElement.classList.remove('visible');
      overlayVisible = false;
    }
  }
  
  function updateOverlayData() {
    if (!overlayElement || !currentProductData) {
      return;
    }

    // Update product information (with sanitization)
    updateElement('#productName', sanitizeInput(currentProductData.productName) || 'Unknown Product');
    updateElement('#currentPrice', formatCurrency(currentProductData.price));
    updateElement('#originalPrice', formatCurrency(currentProductData.originalPrice) || '-');
    updateElement('#discount', currentProductData.discount ? `${currentProductData.discount}%` : '-');
    updateElement('#commission', currentProductData.commission ? `${currentProductData.commission}%` : 'Unknown');
    
    // Update status
    updateStatus('active', 'Data loaded successfully');
    
    // Load saved cost price or recalculate if already entered
    const costPriceInput = overlayElement.querySelector('#costPriceInput');
    if (costPriceInput) {
      if (costPriceInput.value) {
        calculateProfit(parseFloat(costPriceInput.value));
      } else {
        // Try to load saved cost price
        loadSavedCostPrice();
      }
    }
    
    // Auto-analyze competitors if analyzer is available
    if (competitorAnalyzer && currentProductData && currentProductData.productName) {
      setTimeout(() => {
        handleAnalyzeCompetitors();
      }, 2000); // Delay to allow page to settle
    }
  }
  
  function updateElement(selector, value) {
    const element = overlayElement.querySelector(selector);
    if (element) {
      element.textContent = value;
    }
  }
  
  // Debounced calculation for real-time updates
  let calculationTimeout = null;
  
  function handleCostPriceChange(event) {
    const costPriceValue = event.target.value;
    
    // Clear previous timeout
    if (calculationTimeout) {
      clearTimeout(calculationTimeout);
    }
    
    // Immediate visual feedback
    updateStatus('loading', 'Calculating...');
    
    // Debounced calculation (300ms delay)
    calculationTimeout = setTimeout(() => {
      if (autoCalculateEnabled) {
        const costPrice = parseFloat(costPriceValue);
        
        if (costPriceValue === '' || costPriceValue === null) {
          // Clear calculations when input is empty
          clearProfitDisplay();
          updateStatus('active', 'Enter cost price to calculate profit');
        } else {
          calculateProfit(costPrice, { autoSave: true });
        }
      }
    }, 300);
    
    // Store the current input value
    if (overlayElement) {
      overlayElement.setAttribute('data-cost-price', costPriceValue);
    }
  }
  
  function clearProfitDisplay() {
    if (!overlayElement) return;
    
    updateElement('#profitPerUnit', '₦0.00');
    updateElement('#profitMargin', '0%');
    updateElement('#breakevenPrice', '₦0.00');
    updateElement('#roi', '0%');
    updateElement('#markup', '0%');
    updateElement('#efficiencyScore', '0/100');
    updateElement('#riskLevel', 'UNKNOWN');
    updateElement('#netRevenue', '₦0.00');
    updateElement('#commissionAmount', '₦0.00');
    
    // Reset profit calculator data
    profitCalculatorData = {
      costPrice: 0,
      profit: 0,
      margin: 0,
      breakeven: 0,
      roi: 0,
      commissionAmount: 0,
      netRevenue: 0,
      markup: 0,
      profitPercentage: 0
    };
  }
  
  function enableAutoCalculation() {
    autoCalculateEnabled = true;
    updateStatus('success', 'Auto-calculation enabled');
    
    // Trigger calculation if there's a cost price
    const costPriceInput = overlayElement?.querySelector('#costPriceInput');
    if (costPriceInput && costPriceInput.value) {
      calculateProfit(parseFloat(costPriceInput.value));
    }
  }
  
  function disableAutoCalculation() {
    autoCalculateEnabled = false;
    updateStatus('warning', 'Auto-calculation disabled');
    
    // Clear any pending calculations
    if (calculationTimeout) {
      clearTimeout(calculationTimeout);
      calculationTimeout = null;
    }
  }
  
  function handleCostPriceBlur(event) {
    const costPrice = parseFloat(event.target.value);
    
    if (!isNaN(costPrice) && costPrice > 0) {
      // Save the cost price for future sessions
      saveCostPriceToStorage(costPrice);
    }
    
    // Validate input on blur
    validateCostPriceInput(event.target.value);
  }
  
  function handleCostPriceFocus(event) {
    // Clear validation message on focus
    clearValidationMessage();
  }
  
  function validateCostPriceInput(value) {
    const validationElement = overlayElement?.querySelector('#costPriceValidation');
    if (!validationElement) return;
    
    const validation = validateProfitInputs(value);
    
    if (value === '' || value === null) {
      validationElement.className = 'input-validation-message';
      validationElement.textContent = '';
      return;
    }
    
    if (!validation.isValid) {
      validationElement.className = 'input-validation-message error';
      validationElement.textContent = validation.message;
    } else {
      const costPrice = validation.costPrice;
      
      if (costPrice > 1000000) { // 1 million
        validationElement.className = 'input-validation-message warning';
        validationElement.textContent = 'High cost price - please verify';
      } else if (costPrice < 100) {
        validationElement.className = 'input-validation-message warning';
        validationElement.textContent = 'Low cost price - please verify';
      } else {
        validationElement.className = 'input-validation-message success';
        validationElement.textContent = 'Valid cost price';
      }
    }
  }
  
  function clearValidationMessage() {
    const validationElement = overlayElement?.querySelector('#costPriceValidation');
    if (validationElement) {
      validationElement.className = 'input-validation-message';
      validationElement.textContent = '';
    }
  }
  
  function toggleAutoCalculation() {
    const toggleButton = overlayElement?.querySelector('#autoCalculateToggle');
    
    if (autoCalculateEnabled) {
      disableAutoCalculation();
      toggleButton?.classList.remove('active');
    } else {
      enableAutoCalculation();
      toggleButton?.classList.add('active');
    }
  }
  
  function handleManualCalculation() {
    const costPriceInput = overlayElement?.querySelector('#costPriceInput');
    const shippingCostInput = overlayElement?.querySelector('#shippingCostInput');
    const packagingCostInput = overlayElement?.querySelector('#packagingCostInput');
    const transportCostInput = overlayElement?.querySelector('#transportCostInput');
    const additionalCostsInput = overlayElement?.querySelector('#additionalCostsInput');
    const commissionSelect = overlayElement?.querySelector('#commissionSelect');
    const commissionCustom = overlayElement?.querySelector('#commissionCustom');
    
    if (costPriceInput && costPriceInput.value) {
      const costPrice = parseFloat(costPriceInput.value);
      const shippingCost = parseFloat(shippingCostInput?.value || '0') || 0;
      const packagingCost = parseFloat(packagingCostInput?.value || '0') || 0;
      const transportCost = parseFloat(transportCostInput?.value || '0') || 0;
      const additionalCosts = parseFloat(additionalCostsInput?.value || '0') || 0;
      const customCommissionRate = commissionCustom?.value ? parseFloat(commissionCustom.value) : (commissionSelect?.value ? parseFloat(commissionSelect.value) : null);

      const result = calculateProfit(costPrice, { autoSave: true, shippingCost, packagingCost, transportCost, additionalCosts, customCommissionRate });
      if (result) {
        requestAIRecommendations({
          costPrice,
          shippingCost,
          packagingCost,
          commissionPercent: result.commissionRate || result.commission || customCommissionRate || 0,
          categoryId: null,
          desiredPrice: result.finalRecommendedPrice,
          competitorData: []
        });
      }
    } else {
      updateStatus('warning', 'Please enter a cost price first');
    }
  }

  async function requestAIRecommendations(payload) {
    try {
      const base = (window.__ECOLIST_API__ && window.__ECOLIST_API__.baseUrl) || 'http://localhost:3000';
      const res = await fetch(`${base}/api/recommend/price`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (!res.ok) return;
      const data = await res.json();
      populateAIDropdowns(data);
    } catch (e) {
      // Silent fail in content context
    }
  }

  function populateAIDropdowns(aiData) {
    const priceDd = overlayElement?.querySelector('#aiPriceDropdown');
    const skuDd = overlayElement?.querySelector('#aiSkuDropdown');
    const highlightsDd = overlayElement?.querySelector('#aiHighlightsDropdown');
    if (!priceDd || !skuDd || !highlightsDd) return;

    // Prices
    priceDd.innerHTML = '';
    const main = document.createElement('option');
    main.value = String(aiData.recommendedPrice || '');
    main.textContent = `Recommended: ${formatCurrency(aiData.recommendedPrice || 0)}`;
    priceDd.appendChild(main);
    if (Array.isArray(aiData.alternatives)) {
      aiData.alternatives.forEach((alt) => {
        const o = document.createElement('option');
        o.value = String(alt.price || '');
        o.textContent = `${alt.label || 'Alt'}: ${formatCurrency(alt.price || 0)}`;
        priceDd.appendChild(o);
      });
    }

    // SKU (simple suggestion based on product + price)
    skuDd.innerHTML = '';
    const skuBase = (currentProductData?.productName || 'SKU').toUpperCase().replace(/\s+/g, '-').slice(0, 16);
    const skuOpt = document.createElement('option');
    skuOpt.value = `${skuBase}-${Math.round(aiData.recommendedPrice || 0)}`;
    skuOpt.textContent = skuOpt.value;
    skuDd.appendChild(skuOpt);

    // Highlights
    highlightsDd.innerHTML = '';
    const highlights = Array.isArray(aiData.keyInsights) ? aiData.keyInsights : [];
    if (highlights.length === 0) {
      const def = document.createElement('option');
      def.value = 'Balanced price vs competitors';
      def.textContent = 'Balanced price vs competitors';
      highlightsDd.appendChild(def);
    } else {
      highlights.forEach((h) => {
        const o = document.createElement('option');
        o.value = String(h || '');
        o.textContent = String(h || '');
        highlightsDd.appendChild(o);
      });
    }
  }
  
  function handleClearCalculation() {
    const costPriceInput = overlayElement?.querySelector('#costPriceInput');
    
    if (costPriceInput) {
      costPriceInput.value = '';
    }
    
    clearProfitDisplay();
    clearValidationMessage();
    updateStatus('active', 'Calculation cleared');
  }
  
  async function saveCostPriceToStorage(costPrice) {
    try {
      await sendMessageToBackground({
        type: 'SAVE_COST_PRICE',
        data: {
          costPrice,
          productUrl: window.location.href,
          timestamp: Date.now()
        }
      });
    } catch (error) {
      console.error('Error saving cost price:', error);
    }
  }
  
  async function loadSavedCostPrice() {
    try {
      const response = await sendMessageToBackground({
        type: 'GET_SAVED_COST_PRICE',
        data: { productUrl: window.location.href }
      });
      
      if (response.success && response.data && response.data.costPrice) {
        const costPriceInput = overlayElement?.querySelector('#costPriceInput');
        if (costPriceInput) {
          costPriceInput.value = response.data.costPrice;
          
          if (autoCalculateEnabled) {
            calculateProfit(response.data.costPrice);
          }
          
          updateStatus('success', 'Loaded saved cost price');
        }
      }
    } catch (error) {
      console.error('Error loading saved cost price:', error);
    }
  }
  
  function calculateProfit(costPrice, options = {}) {
    // Input validation
    const validationResult = validateProfitInputs(costPrice);
    if (!validationResult.isValid) {
      updateStatus('error', validationResult.message);
      return null;
    }
    
    if (!currentProductData || !currentProductData.price) {
      updateStatus('warning', 'No price data available');
      return null;
    }
    
    const sellingPrice = currentProductData.price;
    const baseCommission = currentProductData.commission || 0;
    const chosenCommission = (options.customCommissionRate != null && !isNaN(options.customCommissionRate))
      ? options.customCommissionRate
      : (isFinite(baseCommission) ? baseCommission : 0);
    const discount = currentProductData.discount || 0;
    
    try {
      // Enhanced profit calculations
      const calculations = performProfitCalculations({
        costPrice,
        sellingPrice,
        commission: chosenCommission,
        discount,
        ...options
      });
      
      // Update profit calculator data
      profitCalculatorData = {
        ...calculations,
        timestamp: Date.now(),
        productPrice: sellingPrice,
        commissionRate: chosenCommission
      };
      
      // Add to calculation history
      addToCalculationHistory(profitCalculatorData);
      
      // Update UI with new calculations
      updateProfitUI(calculations);
      updateElement('#commissionRateUsed', `${chosenCommission}%`);
      updateElement('#totalCostAll', formatCurrency(calculations.totalCostsAll));
      updateElement('#finalRecommendedPrice', formatCurrency(calculations.finalRecommendedPrice));
      
      // Update status based on profitability
      updateProfitabilityStatus(calculations);
      
      // Trigger auto-save if enabled
      if (options.autoSave) {
        saveProfitCalculation(profitCalculatorData);
        saveLastCalculation(profitCalculatorData);
      }
      
      return profitCalculatorData;
      
    } catch (error) {
      console.error('Error in profit calculation:', error);
      updateStatus('error', 'Calculation error occurred');
      return null;
    }
  }

  function saveLastCalculation(data) {
    try {
      const payload = {
        ...data,
        productUrl: window.location.href,
        timestamp: Date.now(),
      };
      localStorage.setItem('ecolist_last_calc', JSON.stringify(payload));
    } catch (e) {}
  }

  function handleViewPreviousData() {
    try {
      const raw = localStorage.getItem('ecolist_last_calc');
      if (!raw) {
        updateStatus('warning', 'No previous data found');
        return;
      }
      const prev = JSON.parse(raw);
      // Rehydrate UI fields
      const costPriceInput = overlayElement?.querySelector('#costPriceInput');
      const shippingCostInput = overlayElement?.querySelector('#shippingCostInput');
      const packagingCostInput = overlayElement?.querySelector('#packagingCostInput');
      const transportCostInput = overlayElement?.querySelector('#transportCostInput');
      const additionalCostsInput = overlayElement?.querySelector('#additionalCostsInput');
      if (costPriceInput) costPriceInput.value = String(prev.costPrice || '');
      if (shippingCostInput) shippingCostInput.value = String(prev.shippingCost || '0');
      if (packagingCostInput) packagingCostInput.value = String(prev.packagingCost || '0');
      if (transportCostInput) transportCostInput.value = String(prev.transportCost || '0');
      if (additionalCostsInput) additionalCostsInput.value = String(prev.additionalCosts || '0');
      updateProfitUI(prev);
      updateElement('#commissionRateUsed', `${prev.commissionRate || prev.commission || 0}%`);
      updateElement('#totalCostAll', formatCurrency(prev.totalCostsAll || 0));
      updateElement('#finalRecommendedPrice', formatCurrency(prev.finalRecommendedPrice || 0));
      updateStatus('success', 'Loaded previous data');
    } catch (e) {
      updateStatus('error', 'Failed to load previous data');
    }
  }
  
  function validateProfitInputs(costPrice) {
    if (costPrice === null || costPrice === undefined || costPrice === '') {
      return { isValid: false, message: 'Please enter a cost price' };
    }
    
    const numericCostPrice = parseFloat(costPrice);
    
    if (isNaN(numericCostPrice)) {
      return { isValid: false, message: 'Cost price must be a valid number' };
    }
    
    if (numericCostPrice < 0) {
      return { isValid: false, message: 'Cost price cannot be negative' };
    }
    
    if (numericCostPrice > 10000000) { // 10 million limit
      return { isValid: false, message: 'Cost price seems unusually high' };
    }
    
    return { isValid: true, costPrice: numericCostPrice };
  }
  
  function performProfitCalculations({ costPrice, sellingPrice, commission, discount, additionalCosts = 0, taxRate = 0, packagingCost = 0, shippingCost = 0, transportCost = 0, customCommissionRate = null }) {
    // Commission rate: custom overrides detected commission
    const commissionRate = (customCommissionRate !== null && !isNaN(customCommissionRate)) ? customCommissionRate : (commission || 0);

    // Commission based on Original Price per requirements
    const commissionAmount = (costPrice * commissionRate) / 100;
    const orderProcessingFees = (packagingCost + transportCost);
    const totalCostsAll = costPrice + orderProcessingFees + shippingCost + commissionAmount + additionalCosts;

    // Final Recommended Selling Price: Original + processing + shipping + commission
    const finalRecommendedPrice = costPrice + orderProcessingFees + shippingCost + commissionAmount;

    // Profit if selling at current (scraped) sellingPrice
    const taxAmount = (sellingPrice * taxRate) / 100;
    const totalDeductions = commissionAmount + taxAmount + additionalCosts + orderProcessingFees + shippingCost;
    const netRevenue = sellingPrice - (commissionAmount + taxAmount);
    const profit = sellingPrice - (costPrice + orderProcessingFees + shippingCost + additionalCosts + commissionAmount);

    const profitPercentage = sellingPrice > 0 ? (profit / sellingPrice) * 100 : 0;
    const margin = netRevenue > 0 ? (profit / netRevenue) * 100 : 0;
    const markup = costPrice > 0 ? (profit / costPrice) * 100 : 0;
    const roi = costPrice > 0 ? (profit / costPrice) * 100 : 0;

    const breakevenPrice = (costPrice + orderProcessingFees + shippingCost + additionalCosts + commissionAmount);
    const breakevenUnits = costPrice > 0 ? Math.max(0, Math.ceil(additionalCosts / Math.max(profit, 1))):  0;

    const profitRatio = sellingPrice > 0 ? profit / sellingPrice : 0;
    const costRatio = sellingPrice > 0 ? costPrice / sellingPrice : 0;
    const efficiencyScore = calculateEfficiencyScore(profit, margin, roi);
    const riskLevel = assessProfitRisk(margin, roi, costRatio);

    return {
      costPrice,
      sellingPrice,
      profit,
      profitPercentage,
      margin,
      markup,
      roi,
      commissionAmount,
      taxAmount,
      totalDeductions,
      netRevenue,
      breakevenPrice,
      breakevenUnits,
      profitRatio,
      costRatio,
      efficiencyScore,
      riskLevel,
      additionalCosts,
      taxRate,
      commission: commissionRate,
      packagingCost,
      shippingCost,
      transportCost,
      totalCostsAll,
      finalRecommendedPrice
    };
  }
  
  function calculateEfficiencyScore(profit, margin, roi) {
    // Weighted scoring system (0-100)
    const profitWeight = 0.4;
    const marginWeight = 0.3;
    const roiWeight = 0.3;
    
    const profitScore = Math.min(profit / 1000, 100); // Normalize to 1000 currency units
    const marginScore = Math.min(Math.max(margin, 0), 100);
    const roiScore = Math.min(Math.max(roi, 0), 100);
    
    return (profitScore * profitWeight + marginScore * marginWeight + roiScore * roiWeight);
  }
  
  function assessProfitRisk(margin, roi, costRatio) {
    if (margin < 5 || roi < 10) return 'high';
    if (margin < 15 || roi < 25 || costRatio > 0.8) return 'medium';
    return 'low';
  }
  
  function updateProfitUI(calculations) {
    if (!overlayElement) return;
    
    // Update basic metrics
    updateElement('#profitPerUnit', formatCurrency(calculations.profit));
    updateElement('#profitMargin', `${calculations.margin.toFixed(2)}%`);
    updateElement('#breakevenPrice', formatCurrency(calculations.breakevenPrice));
    updateElement('#roi', `${calculations.roi.toFixed(2)}%`);
    
    // Update advanced metrics if elements exist
    updateElement('#markup', `${calculations.markup.toFixed(2)}%`);
    updateElement('#efficiencyScore', `${calculations.efficiencyScore.toFixed(1)}/100`);
    updateElement('#riskLevel', calculations.riskLevel.toUpperCase());
    updateElement('#netRevenue', formatCurrency(calculations.netRevenue));
    updateElement('#commissionAmount', formatCurrency(calculations.commissionAmount));
    // Update extra breakdown
    updateElement('#commissionRateUsed', `${(calculations.commission ?? 0).toFixed(2)}%`);
    updateElement('#totalCostAll', formatCurrency(calculations.totalCostsAll || 0));
    updateElement('#finalRecommendedPrice', formatCurrency(calculations.finalRecommendedPrice || 0));
    
    // Update profit value styling
    const profitElement = overlayElement.querySelector('#profitPerUnit');
    if (profitElement) {
      profitElement.className = 'result-value';
      if (calculations.profit > 0) {
        profitElement.classList.add('positive');
      } else if (calculations.profit < 0) {
        profitElement.classList.add('negative');
      }
    }
  }
  
  function updateProfitabilityStatus(calculations) {
    const { profit, margin, roi, riskLevel } = calculations;
    
    let statusType, statusMessage;
    
    if (profit > 0) {
      if (riskLevel === 'low') {
        statusType = 'success';
        statusMessage = `Excellent profit: ${formatCurrency(profit)} (${margin.toFixed(1)}% margin)`;
      } else if (riskLevel === 'medium') {
        statusType = 'success';
        statusMessage = `Good profit: ${formatCurrency(profit)} (Medium risk)`;
      } else {
        statusType = 'warning';
        statusMessage = `Low profit: ${formatCurrency(profit)} (High risk)`;
      }
    } else if (profit < 0) {
      statusType = 'error';
      statusMessage = `Loss: ${formatCurrency(Math.abs(profit))} per unit`;
    } else {
      statusType = 'warning';
      statusMessage = 'Breakeven point - no profit or loss';
    }
    
    updateStatus(statusType, statusMessage);
  }
  
  function addToCalculationHistory(calculation) {
    calculationHistory.unshift({
      ...calculation,
      id: Date.now(),
      productName: currentProductData?.productName || 'Unknown Product'
    });
    
    // Keep only last 10 calculations
    if (calculationHistory.length > 10) {
      calculationHistory = calculationHistory.slice(0, 10);
    }
    
    lastCalculationTime = Date.now();
  }
  
  function saveProfitCalculation(calculation) {
    try {
      sendMessageToBackground({
        type: 'SAVE_PROFIT_CALCULATION',
        data: {
          calculation,
          productData: currentProductData,
          timestamp: Date.now()
        }
      });
    } catch (error) {
      console.error('Error saving profit calculation:', error);
    }
  }
  
  // Helper function to detect country from domain
  function detectCountryFromDomain() {
    const hostname = window.location.hostname;
    const countryMap = {
      'jumia.com.ng': 'ng',
      'jumia.co.ke': 'ke',
      'jumia.ug': 'ug',
      'jumia.ci': 'ci',
      'jumia.com.eg': 'eg',
      'jumia.com.gh': 'gh',
      'jumia.sn': 'sn',
      'jumia.ma': 'ma',
      'jumia.com.dz': 'dz'
    };
    
    for (const [domain, code] of Object.entries(countryMap)) {
      if (hostname.includes(domain)) {
        return code;
      }
    }
    return 'ng'; // Default to Nigeria
  }
  
  // Helper function to get current currency
  function getCurrentCurrency() {
    if (currencyManager && currencyManager.getCurrentCurrency) {
      return currencyManager.getCurrentCurrency().code || 'NGN';
    }
    return 'NGN'; // Default
  }
  
  function getCalculationHistory() {
    return calculationHistory;
  }
  
  function clearCalculationHistory() {
    calculationHistory = [];
    updateStatus('success', 'Calculation history cleared');
  }
  
  function updateStatus(type, message) {
    const statusDot = overlayElement.querySelector('#statusDot');
    const statusText = overlayElement.querySelector('#statusText');
    
    if (statusDot && statusText) {
      // Remove existing status classes
      statusDot.className = 'status-dot';
      
      // Add new status class
      statusDot.classList.add(`status-${type}`);
      statusText.textContent = message;
    }
  }
  
  async function handleOptimizeClick() {
    try {
      updateStatus('loading', 'Preparing dashboard...');
      
      // Validate that we have product data
      if (!currentProductData || !currentProductData.title) {
        updateStatus('warning', 'No product data found. Please refresh the page and try again.');
        return;
      }
      
      // Get current currency information
      const currentCurrency = currencyManager ? currencyManager.getCurrentCurrency() : null;
      
      // Prepare comprehensive data for dashboard
      const dashboardData = {
        productData: {
          ...currentProductData,
          url: window.location.href,
          extractedAt: Date.now()
        },
        profitData: {
          ...profitCalculatorData,
          currency: currentCurrency,
          calculatedAt: Date.now()
        },
        extensionContext: {
          version: chrome.runtime.getManifest()?.version || '1.0.0',
          userAgent: navigator.userAgent,
          currentUrl: window.location.href,
          domain: window.location.hostname,
          timestamp: Date.now()
        }
      };
      
      updateStatus('loading', 'Opening dashboard...');
      
      // Send message to background script to open dashboard
      const response = await sendMessageToBackground({
        type: 'OPEN_DASHBOARD',
        data: dashboardData
      });
      
      if (response && response.success) {
        updateStatus('success', 'Dashboard opened successfully');
        
        // Optional: Show additional success info
        console.log('Dashboard session created:', {
          sessionId: response.sessionId,
          tabId: response.tabId
        });
        
        // Update button state temporarily
        const optimizeButton = overlayElement.querySelector('#optimizeButton');
        if (optimizeButton) {
          const originalText = optimizeButton.innerHTML;
          optimizeButton.innerHTML = '✅ Dashboard Opened';
          optimizeButton.disabled = true;
          
          setTimeout(() => {
            optimizeButton.innerHTML = originalText;
            optimizeButton.disabled = false;
          }, 3000);
        }
        
      } else {
        const errorMessage = response?.details || response?.error || 'Failed to open dashboard';
        updateStatus('error', errorMessage);
        console.error('Dashboard opening failed:', response);
      }
      
    } catch (error) {
      console.error('Error opening dashboard:', error);
      showError('Failed to open dashboard. Please check your internet connection and try again.');
    }
  }
  
  function handleRefreshData() {
    updateStatus('loading', 'Refreshing data...');
    extractProductData();
    setTimeout(() => {
      updateOverlayData();
    }, 500);
  }

  // Competitor analysis functions
  async function handleAnalyzeCompetitors() {
    if (!competitorAnalyzer || !currentProductData) {
      updateStatus('warning', 'Product data not available for analysis');
      return;
    }

    try {
      updateStatus('loading', 'Analyzing competitors...');
      
      const analysisResult = await competitorAnalyzer.analyzeCompetitors(currentProductData);
      
      if (analysisResult && !analysisResult.error) {
        competitorAnalysis = analysisResult;
        updateCompetitorAnalysisDisplay(analysisResult);
        showCompetitorSection();
        updateStatus('success', `Found ${analysisResult.competitors.length} competitors`);
      } else {
        updateStatus('error', analysisResult?.error || 'Analysis failed');
      }
      
    } catch (error) {
      console.error('Competitor analysis error:', error);
      showError('Failed to analyze competitors. Please try again.');
    }
  }

  async function handleRefreshAnalysis() {
    if (competitorAnalyzer) {
      competitorAnalyzer.clearCache();
    }
    await handleAnalyzeCompetitors();
  }

  function showCompetitorSection() {
    const section = overlayElement?.querySelector('#competitorSection');
    if (section) {
      section.style.display = 'block';
    }
  }

  function hideCompetitorSection() {
    const section = overlayElement?.querySelector('#competitorSection');
    if (section) {
      section.style.display = 'none';
    }
  }

  function updateCompetitorAnalysisDisplay(analysis) {
    if (!analysis || !overlayElement) return;

    // Update summary cards
    const competitorCount = overlayElement.querySelector('#competitorCount');
    const pricePosition = overlayElement.querySelector('#pricePosition');
    const marketGap = overlayElement.querySelector('#marketGap');

    if (competitorCount) {
      competitorCount.textContent = analysis.competitors.length;
    }

    if (pricePosition) {
      const position = analysis.pricingAnalysis.position;
      const percentile = analysis.pricingAnalysis.percentile;
      pricePosition.textContent = `${position.toUpperCase()} (${percentile}%)`;
    }

    if (marketGap) {
      const gap = analysis.pricingAnalysis.priceGap;
      const currency = currencyManager?.getCurrentCurrency()?.symbol || '₦';
      marketGap.textContent = gap >= 0 ? `+${currency}${Math.abs(gap).toLocaleString()}` : `-${currency}${Math.abs(gap).toLocaleString()}`;
    }

    // Update recommendations
    updateRecommendationsDisplay(analysis.recommendations);
  }

  function updateRecommendationsDisplay(recommendations) {
    const container = overlayElement?.querySelector('#recommendationsList');
    if (!container || !recommendations) return;

    container.innerHTML = '';

    recommendations.slice(0, 5).forEach(rec => {
      const recElement = document.createElement('div');
      recElement.className = `recommendation-item ${rec.impact}-impact`;

      // Sanitize recommendation data
      const safeTitle = sanitizeInput(rec.title || '');
      const safeDescription = sanitizeInput(rec.description || '');
      const safePotential = sanitizeInput(rec.potentialIncrease || '');

      recElement.innerHTML = `
        <div class="recommendation-header">
          <span class="recommendation-title">${safeTitle}</span>
          <span class="recommendation-impact ${rec.impact}">${rec.impact.toUpperCase()}</span>
        </div>
        <div class="recommendation-description">${safeDescription}</div>
        <div class="recommendation-potential">${safePotential}</div>
      `;

      container.appendChild(recElement);
    });
  }
  
  function formatCurrency(amount, options = {}) {
    if (currencyManager && currencyManager.initialized) {
      return currencyManager.formatCurrency(amount, options);
    }
    
    // Fallback formatting
    if (amount == null || isNaN(amount)) {
      return '-';
    }
    
    const symbol = currentCurrency?.symbol || '₦';
    return `${symbol}${amount.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }
  
  function removeOverlay() {
    if (overlayElement) {
      overlayElement.remove();
      overlayElement = null;
      overlayVisible = false;
    }
    
    // Remove toggle button
    const toggleButton = document.querySelector('.jumia-optimizer-toggle');
    if (toggleButton) {
      toggleButton.remove();
    }
  }
  
  // Enhanced profit calculation using the ProfitCalculator class
  function calculateEnhancedProfit() {
    if (!profitCalculator) {
      updateStatus('error', 'Profit calculator not initialized');
      return null;
    }

    // Get input values from the overlay
    const categorySelect = overlayElement?.querySelector('#categorySelect');
    const costPriceInput = overlayElement?.querySelector('#costPriceInput');
    const shippingCostInput = overlayElement?.querySelector('#shippingCostInput');
    const packagingCostInput = overlayElement?.querySelector('#packagingCostInput');
    const additionalCostsInput = overlayElement?.querySelector('#additionalCostsInput');

    if (!costPriceInput || !currentProductData?.price) {
      updateStatus('warning', 'Missing required data for calculation');
      return null;
    }

    // Prepare calculation inputs
    const inputs = {
      category: categorySelect?.value || currentProductData.category || '',
      costPrice: parseFloat(costPriceInput.value) || 0,
      sellingPrice: currentProductData.price,
      shippingCost: parseFloat(shippingCostInput?.value) || 0,
      packagingCost: parseFloat(packagingCostInput?.value) || 0,
      additionalCosts: parseFloat(additionalCostsInput?.value) || 0
    };

    // Perform calculation
    const result = profitCalculator.calculateProfit(inputs);

    if (!result.success) {
      updateStatus('error', result.error);
      return null;
    }

    // Update global profit data
    profitCalculatorData = {
      ...inputs,
      ...result.results,
      timestamp: Date.now(),
      breakdown: result.breakdown
    };

    // Update UI
    updateEnhancedProfitUI(result);

    // Update status
    const status = result.results.profitability_status;
    updateStatus(status.color, status.message);

    return result;
  }

  // Update UI with enhanced profit calculation results
  function updateEnhancedProfitUI(calculationResult) {
    if (!overlayElement || !calculationResult.success) {
      return;
    }

    const { results, breakdown } = calculationResult;

    // Update core metrics
    updateElement('#profitPerUnit', formatCurrency(results.net_profit));
    updateElement('#profitMargin', `${results.profit_margin.toFixed(2)}%`);
    updateElement('#roi', `${results.roi.toFixed(2)}%`);
    updateElement('#breakevenPrice', formatCurrency(results.breakeven_price));

    // Update financial details
    updateElement('#commissionAmount', formatCurrency(results.commission_amount));
    updateElement('#netRevenue', formatCurrency(breakdown.revenue - results.commission_amount));

    // Update commission rate display
    updateElement('#commission', `${results.commission_rate}%`);

    // Color-code profit values
    const profitElement = overlayElement.querySelector('#profitPerUnit');
    const marginElement = overlayElement.querySelector('#profitMargin');
    const roiElement = overlayElement.querySelector('#roi');

    if (profitElement && marginElement && roiElement) {
      const isProfit = results.net_profit > 0;
      const className = isProfit ? 'positive' : 'negative';
      
      profitElement.className = `result-value ${className}`;
      marginElement.className = `result-value ${className}`;
      roiElement.className = `result-value ${className}`;
    }

    // Show breakdown if available
    updateCostBreakdown(breakdown);
  }

  // Update cost breakdown display
  function updateCostBreakdown(breakdown) {
    if (!breakdown || !overlayElement) return;

    // Create or update breakdown section
    let breakdownSection = overlayElement.querySelector('#costBreakdown');
    if (!breakdownSection) {
      const resultsContainer = overlayElement.querySelector('#profitResults');
      if (resultsContainer) {
        breakdownSection = document.createElement('div');
        breakdownSection.id = 'costBreakdown';
        breakdownSection.className = 'result-section';
        breakdownSection.innerHTML = `
          <h4 class="result-section-title">Cost Breakdown</h4>
          <div class="breakdown-items"></div>
        `;
        resultsContainer.appendChild(breakdownSection);
      }
    }

    const breakdownItems = breakdownSection?.querySelector('.breakdown-items');
    if (breakdownItems) {
      breakdownItems.innerHTML = `
        <div class="breakdown-item">
          <span class="breakdown-label">Product Cost:</span>
          <span class="breakdown-value">${formatCurrency(breakdown.costs.product_cost)}</span>
        </div>
        <div class="breakdown-item">
          <span class="breakdown-label">Shipping Cost:</span>
          <span class="breakdown-value">${formatCurrency(breakdown.costs.shipping_cost)}</span>
        </div>
        <div class="breakdown-item">
          <span class="breakdown-label">Packaging Cost:</span>
          <span class="breakdown-value">${formatCurrency(breakdown.costs.packaging_cost)}</span>
        </div>
        <div class="breakdown-item">
          <span class="breakdown-label">Additional Costs:</span>
          <span class="breakdown-value">${formatCurrency(breakdown.costs.additional_costs)}</span>
        </div>
        <div class="breakdown-item total">
          <span class="breakdown-label">Total Costs:</span>
          <span class="breakdown-value">${formatCurrency(breakdown.costs.total)}</span>
        </div>
      `;
    }
  }

  // Populate category dropdown
  function populateCategoryDropdown() {
    if (!profitCalculator || !overlayElement) return;

    const categorySelect = overlayElement.querySelector('#categorySelect');
    if (!categorySelect) return;

    const categories = profitCalculator.getCategories();
    
    // Clear existing options except the first one
    categorySelect.innerHTML = '<option value="">Select category...</option>';
    
    // Add category options
    categories.forEach(category => {
      const option = document.createElement('option');
      option.value = category;
      option.textContent = category;
      categorySelect.appendChild(option);
    });

    // Try to auto-select based on current product data
    if (currentProductData?.category) {
      const matchingOption = Array.from(categorySelect.options).find(option => 
        option.value.toLowerCase().includes(currentProductData.category.toLowerCase()) ||
        currentProductData.category.toLowerCase().includes(option.value.toLowerCase())
      );
      
      if (matchingOption) {
        categorySelect.value = matchingOption.value;
      }
    }
  }

  // Generate optimization suggestions
  function generateOptimizationSuggestions() {
    if (!profitCalculator || !profitCalculatorData.timestamp) {
      return [];
    }

    const calculationResult = {
      success: true,
      inputs: {
        category: profitCalculatorData.category,
        costPrice: profitCalculatorData.costPrice,
        sellingPrice: profitCalculatorData.sellingPrice
      },
      results: {
        profit_margin: profitCalculatorData.profit_margin,
        net_profit: profitCalculatorData.net_profit,
        commission_rate: profitCalculatorData.commission_rate
      }
    };

    return profitCalculator.generateOptimizationSuggestions(calculationResult);
  }

  // Event handlers for new input fields
  function handleCategoryChange(event) {
    const category = event.target.value;
    
    // Update commission rate display if category is selected
    if (category && profitCalculator) {
      const commissionRate = profitCalculator.getCommissionRate(category);
      updateElement('#commission', `${commissionRate}%`);
    }
    
    // Trigger calculation if auto-calculate is enabled
    if (autoCalculateEnabled) {
      calculateEnhancedProfit();
    }
  }

  function handleCostInputChange(event) {
    // Sanitize and validate input
    const rawValue = event.target.value;
    const sanitizedValue = sanitizeNumericInput(rawValue);
    event.target.value = sanitizedValue; // Update input with sanitized value

    if (isNaN(sanitizedValue) || sanitizedValue < 0) {
      event.target.classList.add('invalid');
    } else {
      event.target.classList.remove('invalid');
    }

    // Trigger calculation if auto-calculate is enabled
    if (autoCalculateEnabled) {
      // Debounce the calculation to avoid too many calls
      clearTimeout(window.calculationTimeout);
      window.calculationTimeout = setTimeout(() => {
        calculateEnhancedProfit();
      }, 300);
    }
  }

  function handleCostInputBlur(event) {
    // Format the input value on blur
    const value = parseFloat(event.target.value);
    if (!isNaN(value) && value >= 0) {
      event.target.value = value.toFixed(2);
    }
  }

  function handleCostInputFocus(event) {
    // Select all text on focus for easy editing
    event.target.select();
  }

  // Legacy event handlers (for backward compatibility)
  function handleCostPriceChange(event) {
    handleCostInputChange(event);
  }

  function handleCostPriceBlur(event) {
    handleCostInputBlur(event);
  }

  function handleCostPriceFocus(event) {
    handleCostInputFocus(event);
  }

  // Handle scraped data from marketplace scraper
  function handleScrapedData(event) {
    const scrapedData = event.detail;
    console.log('Received scraped data:', scrapedData);
    
    // Process based on data type
    if (scrapedData.type === 'product') {
      // Update current product data
      currentProductData = {
        ...currentProductData,
        ...scrapedData.data,
        url: scrapedData.url,
        timestamp: scrapedData.timestamp
      };
      
      // If overlay is visible, update it
      if (overlayVisible) {
        updateOverlayData();
      }
      
      // Trigger competitor analysis if available
      if (competitorAnalyzer && scrapedData.data.relatedProducts) {
        analyzeRelatedCompetitors(scrapedData.data.relatedProducts);
      }
    } else if (scrapedData.type === 'listing') {
      // Process listing data for competitor analysis
      if (competitorAnalyzer && scrapedData.data.products) {
        analyzeBulkCompetitors(scrapedData.data.products);
      }
    }
    
    // Send to background for storage/sync
    sendMessageToBackground({
      type: 'SCRAPED_DATA',
      data: scrapedData
    });
  }
  
  // Handle VendorCenter scraped data
  function handleVendorCenterData(event) {
    const vendorData = event.detail;
    console.log('VendorCenter data received:', vendorData);
    
    // Send to background script for processing and database storage
    sendMessageToBackground({
      type: 'VENDORCENTER_DATA',
      data: vendorData
    });
    
    // Update overlay with fresh VendorCenter data if visible
    if (overlayVisible) {
      updateOverlayWithVendorData(vendorData);
    }
    
    // Store session information
    if (vendorData.shopName && vendorData.userId) {
      sendMessageToBackground({
        type: 'VENDOR_SESSION_UPDATE',
        data: {
          userId: vendorData.userId,
          shopName: vendorData.shopName,
          lastActivity: vendorData.timestamp
        }
      });
    }
  }
  
  // Update overlay with VendorCenter data
  function updateOverlayWithVendorData(vendorData) {
    if (!overlayElement || !vendorData) return;
    
    try {
      // Update shop name in overlay if available
      if (vendorData.shopName) {
        const shopNameElement = overlayElement.querySelector('#shopName');
        if (shopNameElement) {
          shopNameElement.textContent = vendorData.shopName;
        }
      }
      
      // Update product data if this is product section data
      if (vendorData.type === 'vendorcenter_products' && vendorData.data.products) {
        const products = vendorData.data.products;
        if (products.length > 0) {
          // Find current product in VendorCenter data
          const currentProduct = findCurrentProductInVendorData(products);
          if (currentProduct) {
            // Update overlay with VendorCenter product data
            updateElement('#productName', currentProduct.name || 'Unknown Product');
            updateElement('#currentPrice', formatCurrency(currentProduct.salePrice));
            updateElement('#originalPrice', formatCurrency(currentProduct.originalPrice) || '-');
            
            // Calculate discount if both prices available
            if (currentProduct.salePrice && currentProduct.originalPrice) {
              const discount = ((currentProduct.originalPrice - currentProduct.salePrice) / currentProduct.originalPrice * 100).toFixed(1);
              updateElement('#discount', `${discount}%`);
            }
            
            // Update status
            updateStatus('active', 'VendorCenter data synchronized');
          }
        }
      }
      
      // Update order information if available
      if (vendorData.type === 'vendorcenter_orders' && vendorData.data.orders) {
        const orders = vendorData.data.orders;
        showOverlayNotification('success', `${orders.length} orders found in VendorCenter`);
      }
      
    } catch (error) {
      console.error('Error updating overlay with VendorCenter data:', error);
    }
  }
  
  // Find current product in VendorCenter data
  function findCurrentProductInVendorData(products) {
    if (!currentProductData || !currentProductData.productName) return null;
    
    // Try to match by product name
    const currentName = currentProductData.productName.toLowerCase();
    return products.find(product => {
      if (!product.name) return false;
      const productName = product.name.toLowerCase();
      
      // Exact match
      if (productName === currentName) return true;
      
      // Partial match (contains)
      if (productName.includes(currentName) || currentName.includes(productName)) return true;
      
      return false;
    });
  }

  // Create marketplace indicator (minimal UI for marketplace pages)
  function createMarketplaceIndicator() {
    const indicator = document.createElement('div');
    indicator.id = 'jumia-optimizer-indicator';
    indicator.style.cssText = `
      position: fixed;
      bottom: 20px;
      right: 20px;
      background: #4CAF50;
      color: white;
      padding: 10px 15px;
      border-radius: 25px;
      font-size: 12px;
      z-index: 9999;
      cursor: pointer;
      box-shadow: 0 2px 5px rgba(0,0,0,0.2);
      display: flex;
      align-items: center;
      gap: 8px;
    `;
    
    indicator.innerHTML = `
      <span style="width: 8px; height: 8px; background: white; border-radius: 50%; animation: pulse 2s infinite;"></span>
      <span>Ecolist Active</span>
    `;
    
    // Add pulse animation
    const style = document.createElement('style');
    style.textContent = `
      @keyframes pulse {
        0% { opacity: 1; }
        50% { opacity: 0.5; }
        100% { opacity: 1; }
      }
    `;
    document.head.appendChild(style);
    
    // Click to show stats
    indicator.addEventListener('click', showScrapingStats);
    
    document.body.appendChild(indicator);
  }
  
  // Show scraping statistics
  function showScrapingStats() {
    if (!marketplaceScraper) return;
    
    const cachedData = marketplaceScraper.getAllCachedData();
    const stats = {
      totalScraped: cachedData.length,
      products: cachedData.filter(d => d.type === 'product').length,
      listings: cachedData.filter(d => d.type === 'listing').length,
      lastScrape: cachedData[cachedData.length - 1]?.timestamp || 0
    };
    
    alert(`Ecolist Stats:\n
      Total Pages Scraped: ${stats.totalScraped}
      Product Pages: ${stats.products}
      Listing Pages: ${stats.listings}
      Last Scrape: ${new Date(stats.lastScrape).toLocaleTimeString()}
    `);
  }
  
  // Analyze related competitors
  async function analyzeRelatedCompetitors(relatedProducts) {
    if (!competitorAnalyzer || !relatedProducts || relatedProducts.length === 0) return;
    
    try {
      const analysis = await competitorAnalyzer.analyzeCompetitors({
        title: currentProductData?.title || 'Current Product',
        price: currentProductData?.price || 0,
        category: currentProductData?.category || 'General'
      });
      
      if (analysis && !analysis.error) {
        competitorAnalysis = analysis;
        console.log('Related competitors analyzed:', analysis);
      }
    } catch (error) {
      console.error('Error analyzing related competitors:', error);
    }
  }
  
  // Analyze bulk competitors from listing pages
  async function analyzeBulkCompetitors(products) {
    if (!competitorAnalyzer || !products || products.length === 0) return;
    
    try {
      // Sync competitor data to dashboard
      const syncResult = await competitorAnalyzer.syncCompetitorData(products);
      console.log('Bulk competitors synced:', syncResult);
    } catch (error) {
      console.error('Error syncing bulk competitors:', error);
    }
  }
  
  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    stopProductDataMonitoring();
    removeOverlay();
    
    // Stop marketplace scraper
    if (marketplaceScraper) {
      marketplaceScraper.stopAutoScraping();
    }
  });
  
  // Notification functions
  function showOverlayNotification(message, type = 'error') {
    if (!overlayElement) return;

    const notificationSection = overlayElement.querySelector('#overlayNotification');
    const notificationContent = overlayElement.querySelector('.notification-content');
    const notificationIcon = overlayElement.querySelector('#notificationIcon');
    const notificationText = overlayElement.querySelector('#notificationText');

    if (!notificationSection || !notificationContent || !notificationIcon || !notificationText) return;

    // Set message and type
    notificationText.textContent = message;
    notificationContent.className = `notification-content ${type}`;

    // Set appropriate icon
    switch (type) {
      case 'error':
        notificationIcon.textContent = '⚠️';
        break;
      case 'success':
        notificationIcon.textContent = '✅';
        break;
      case 'warning':
        notificationIcon.textContent = '⚡';
        break;
      default:
        notificationIcon.textContent = 'ℹ️';
    }

    // Show notification
    notificationSection.style.display = 'block';

    // Auto-hide after 5 seconds for non-error messages
    if (type !== 'error') {
      setTimeout(() => {
        hideOverlayNotification();
      }, 5000);
    }
  }

  function hideOverlayNotification() {
    if (!overlayElement) return;

    const notificationSection = overlayElement.querySelector('#overlayNotification');
    if (notificationSection) {
      notificationSection.style.display = 'none';
    }
  }

  // Enhanced error handling functions
  function showError(message) {
    console.error('Ecolist Error:', message);
    showOverlayNotification(message, 'error');
    updateStatus('error', message);
  }

  function showSuccess(message) {
    console.log('Ecolist Success:', message);
    showOverlayNotification(message, 'success');
    updateStatus('success', message);
  }

  function showWarning(message) {
    console.warn('Ecolist Warning:', message);
    showOverlayNotification(message, 'warning');
    updateStatus('warning', message);
  }

  // Export for testing (if in development mode)
  if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
    window.jumiaOptimizerDebug = {
      extractProductData,
      getCurrentProductData: () => currentProductData,
      isJumiaVendorPage,
      extractPrice,
      extractProductName,
      showOverlay,
      hideOverlay,
      toggleOverlay,
      calculateProfit,
      updateOverlayData,
      getProfitCalculatorData: () => profitCalculatorData,
      showError,
      showSuccess,
      showWarning
    };
  }
  
})();

// Dashboard status management
function updateDashboardStatus(status, message) {
    const statusElement = overlayElement?.querySelector('#statusText');
    const statusDot = overlayElement?.querySelector('#statusDot');
    
    if (statusElement && statusDot) {
      statusElement.textContent = message;
      
      // Remove existing status classes
      statusDot.classList.remove('status-success', 'status-error', 'status-loading');
      
      // Add appropriate status class
      switch (status) {
        case 'connected':
        case 'success':
          statusDot.classList.add('status-success');
          break;
        case 'error':
          statusDot.classList.add('status-error');
          break;
        case 'loading':
          statusDot.classList.add('status-loading');
          break;
      }
    }
  }