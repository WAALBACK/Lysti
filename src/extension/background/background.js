// Jumia Seller Optimizer - Background Script
// Handles extension lifecycle, API communication, and cross-tab messaging

console.log('Jumia Seller Optimizer: Background script loaded');

// Initialize invisible background handler
let invisibleBackgroundHandler = null;
initializeInvisibleBackgroundHandler();

// Extension installation and update handling
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Jumia Seller Optimizer installed/updated:', details.reason);

  if (details.reason === 'install') {
    // Set default settings on first install
    chrome.storage.sync.set({
      extensionEnabled: true,
      dashboardUrl: 'https://dashboard.jumiaoptimizer.com', // Placeholder URL
      autoCalculate: true,
      minimumRatingThreshold: 0
    });
  }
});

// Message handling between content scripts and popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  console.log('Background received message:', message);
  
  switch (message.type) {
    case 'GET_SETTINGS':
      handleGetSettings(sendResponse);
      return true; // Keep message channel open for async response
      
    case 'UPDATE_SETTINGS':
      handleUpdateSettings(message.settings, sendResponse);
      return true;
      
    case 'OPEN_DASHBOARD':
      handleOpenDashboard(message.data, sendResponse);
      return true;
      
    case 'PRODUCT_DATA_UPDATED':
      handleProductDataUpdate(message.data, sender);
      sendResponse({ success: true });
      break;
      
    case 'MARKETPLACE_DATA':
      handleMarketplaceData(message.data, sender);
      sendResponse({ success: true });
      break;
      
    case 'SCRAPED_DATA':
      handleScrapedData(message.data, sender);
      sendResponse({ success: true });
      break;
      
    case 'VENDORCENTER_DATA':
      handleVendorCenterData(message.data, sender);
      sendResponse({ success: true });
      break;
      
    case 'VENDOR_SESSION_UPDATE':
      handleVendorSessionUpdate(message.data, sender);
      sendResponse({ success: true });
      break;
      
    case 'STORE_MARKETPLACE_DATA':
      handleStoreMarketplaceData(message.data, sender);
      sendResponse({ success: true });
      break;
      
    case 'GET_PRODUCT_DATA':
      handleGetProductData(sender, sendResponse);
      return true;
      
    case 'SAVE_COST_PRICE':
      handleSaveCostPrice(message.data, sendResponse);
      return true;
      
    case 'GET_SAVED_COST_PRICE':
      handleGetSavedCostPrice(message.data, sendResponse);
      return true;
      
    case 'SAVE_PROFIT_CALCULATION':
      handleSaveProfitCalculation(message.data, sendResponse);
      return true;
      
    case 'VALIDATE_SESSION':
      handleValidateSession(message.data, sendResponse);
      return true;
      
    case 'UPDATE_USER_AUTH':
      handleUpdateUserAuth(message.data, sendResponse);
      return true;

    case 'CHECK_AUTH':
      handleCheckAuth(sendResponse);
      return true;

    case 'AI_CONTENT_GENERATION':
      handleAIContentGeneration(message.action, message.data, sendResponse);
      return true;

    case 'AI_CONTENT_FALLBACK':
      handleAIContentFallback(message.contentType, message.data, sendResponse);
      return true;

    case 'SPECIFICATION_RECOMMENDATIONS':
      handleSpecificationRecommendations(message.data, sendResponse);
      return true;

    case 'CATEGORY_SUGGESTIONS':
      handleCategorySuggestions(message.data, sendResponse);
      return true;

    case 'AI_CONTENT_STORAGE':
      handleAIContentStorage(message.data, sendResponse);
      return true;

    case 'API_REQUEST':
      handleAPIRequest(message.endpoint, message.data, sendResponse);
      return true;

    case 'TRACK_EVENT':
      handleTrackEvent(message.event, sendResponse);
      return true;

    case 'QUERY_SCRAPED_DATA':
      handleQueryScrapedData(message.data, sendResponse);
      return true;

    case 'STORE_AI_CONTENT':
      handleStoreAIContent(message.data, sendResponse);
      return true;

    case 'RECORD_CONTENT_FEEDBACK':
      handleRecordContentFeedback(message.data, sendResponse);
      return true;

    case 'STORE_SUCCESSFUL_PATTERN':
      handleStoreSuccessfulPattern(message.data, sendResponse);
      return true;

    case 'IMPLEMENT_FEEDBACK_LOOP':
      handleImplementFeedbackLoop(sendResponse);
      return true;

    case 'PING':
      sendResponse({ status: 'pong' });
      break;
      
    // Invisible scraping messages
    case 'INVISIBLE_DATA_SYNC':
    case 'INVISIBLE_SESSION_CREATE':
    case 'INVISIBLE_SESSION_UPDATE':
    case 'INVISIBLE_ERROR_REPORT':
    case 'INVISIBLE_STATUS_REQUEST':
    case 'INVISIBLE_PREFERENCES_UPDATE':
      if (invisibleBackgroundHandler) {
        invisibleBackgroundHandler.handleInvisibleMessage(message, sender, sendResponse);
        return true;
      }
      sendResponse({ success: false, error: 'Invisible handler not initialized' });
      break;
      
    default:
      console.warn('Unknown message type:', message.type);
  }
});

/**
 * Initialize invisible background handler
 * This operates completely silently without any user awareness
 */
async function initializeInvisibleBackgroundHandler() {
  try {
    // Import invisible background handler
    const { InvisibleBackgroundHandler } = await import('./invisibleBackgroundHandler.js');
    invisibleBackgroundHandler = new InvisibleBackgroundHandler();
    
    // Handler will initialize itself silently
    
  } catch (error) {
    // Silent error handling - invisible functionality failure should not affect main extension
    console.error('Failed to initialize invisible background handler:', error);
  }
}

// Get extension settings
async function handleGetSettings(sendResponse) {
  try {
    const settings = await chrome.storage.sync.get([
      'extensionEnabled',
      'dashboardUrl',
      'autoCalculate',
      'minimumRatingThreshold'
    ]);
    sendResponse({ success: true, settings });
  } catch (error) {
    console.error('Error getting settings:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Update extension settings
async function handleUpdateSettings(newSettings, sendResponse) {
  try {
    await chrome.storage.sync.set(newSettings);
    sendResponse({ success: true });
  } catch (error) {
    console.error('Error updating settings:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Open dashboard with context data and session management
async function handleOpenDashboard(data, sendResponse) {
  try {
    console.log('Opening dashboard with data:', data);
    
    // Get dashboard settings
    const settings = await chrome.storage.sync.get(['dashboardUrl', 'userToken', 'userId']);
    const dashboardUrl = settings.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    
    // Generate session token for this dashboard session
    const sessionToken = generateSessionToken();
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Prepare enhanced context data with session info
    const contextData = {
      sessionId,
      sessionToken,
      userId: settings.userId || null,
      userToken: settings.userToken || null,
      productData: data?.productData || null,
      profitData: data?.profitData || null,
      extensionVersion: chrome.runtime.getManifest().version,
      timestamp: Date.now(),
      source: 'extension',
      currentUrl: data?.productData?.url || null
    };
    
    // Store session data
    await chrome.storage.local.set({
      [`dashboardContext_${sessionId}`]: contextData,
      [`activeSession_${sessionId}`]: {
        sessionId,
        sessionToken,
        createdAt: Date.now(),
        status: 'active'
      }
    });
    
    // Build dashboard URL with session parameters
    const urlParams = new URLSearchParams({
      sessionId,
      token: sessionToken,
      source: 'extension',
      v: chrome.runtime.getManifest().version
    });
    
    const fullDashboardUrl = `${dashboardUrl}?${urlParams.toString()}`;
    
    // Create new tab with dashboard
    const tab = await chrome.tabs.create({
      url: fullDashboardUrl,
      active: true
    });
    
    // Store tab association with session
    await chrome.storage.local.set({
      [`tabSession_${tab.id}`]: {
        sessionId,
        tabId: tab.id,
        createdAt: Date.now()
      }
    });
    
    console.log('Dashboard opened successfully:', {
      tabId: tab.id,
      sessionId,
      url: fullDashboardUrl
    });
    
    sendResponse({ 
      success: true, 
      tabId: tab.id,
      sessionId,
      dashboardUrl: fullDashboardUrl
    });
    
  } catch (error) {
    console.error('Error opening dashboard:', error);
    sendResponse({ 
      success: false, 
      error: error.message,
      details: 'Failed to open dashboard. Please check your internet connection and try again.'
    });
  }
}

// Generate secure session token
function generateSessionToken() {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

// Secure API communication utilities
const API_CONFIG = {
  baseUrl: 'https://api.jumiaoptimizer.com', // Placeholder - should be configurable
  timeout: 30000, // 30 seconds
  maxRetries: 3,
  rateLimit: {
    maxRequests: 100,
    windowMs: 60000 // 1 minute
  }
};

// Rate limiting storage
let requestCount = 0;
let rateLimitReset = Date.now() + API_CONFIG.rateLimit.windowMs;

// Reset rate limit counter periodically
setInterval(() => {
  if (Date.now() >= rateLimitReset) {
    requestCount = 0;
    rateLimitReset = Date.now() + API_CONFIG.rateLimit.windowMs;
  }
}, 10000); // Check every 10 seconds

// Make secure API request with authentication
async function makeSecureAPIRequest(endpoint, options = {}) {
  // Check rate limit
  if (requestCount >= API_CONFIG.rateLimit.maxRequests) {
    throw new Error('Rate limit exceeded. Please try again later.');
  }

  const url = `${API_CONFIG.baseUrl}${endpoint}`;

  // Ensure HTTPS
  if (!url.startsWith('https://')) {
    throw new Error('API requests must use HTTPS');
  }

  // Get authentication data
  const authData = await chrome.storage.sync.get(['userToken', 'userId']);
  const sessionToken = generateSessionToken();

  // Prepare headers with authentication
  const headers = {
    'Content-Type': 'application/json',
    'Authorization': authData.userToken ? `Bearer ${authData.userToken}` : '',
    'X-Session-Token': sessionToken,
    'X-User-Id': authData.userId || '',
    'X-Extension-Version': chrome.runtime.getManifest().version,
    'X-Request-ID': generateRequestId(),
    ...options.headers
  };

  // Prepare request options
  const requestOptions = {
    method: options.method || 'GET',
    headers,
    timeout: API_CONFIG.timeout,
    ...options
  };

  // Add request body if provided
  if (options.body) {
    if (typeof options.body === 'object') {
      requestOptions.body = JSON.stringify(options.body);
    } else {
      requestOptions.body = options.body;
    }
  }

  // Increment rate limit counter
  requestCount++;

  let lastError;
  for (let attempt = 1; attempt <= API_CONFIG.maxRetries; attempt++) {
    try {
      const response = await fetch(url, requestOptions);

      // Check response status
      if (!response.ok) {
        if (response.status === 401) {
          // Token expired, clear auth data
          await chrome.storage.sync.remove(['userToken', 'userId']);
          throw new Error('Authentication expired. Please log in again.');
        }
        throw new Error(`API request failed: ${response.status} ${response.statusText}`);
      }

      // Parse response
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return await response.json();
      } else {
        return await response.text();
      }

    } catch (error) {
      lastError = error;
      console.warn(`API request attempt ${attempt} failed:`, error);

      // Don't retry on authentication errors
      if (error.message.includes('Authentication expired')) {
        break;
      }

      // Wait before retry (exponential backoff)
      if (attempt < API_CONFIG.maxRetries) {
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
      }
    }
  }

  throw lastError || new Error('API request failed after all retries');
}

// Generate unique request ID
function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Validate API response data
function validateAPIResponse(data, expectedSchema) {
  if (!data || typeof data !== 'object') {
    throw new Error('Invalid API response format');
  }

  // Basic validation - can be enhanced with more specific schema validation
  if (expectedSchema) {
    for (const key of expectedSchema.required || []) {
      if (!(key in data)) {
        throw new Error(`Missing required field: ${key}`);
      }
    }
  }

  return data;
}

// Handle session validation requests from dashboard
async function handleValidateSession(sessionData, sendResponse) {
  try {
    const { sessionId, sessionToken } = sessionData;
    
    if (!sessionId || !sessionToken) {
      sendResponse({ 
        success: false, 
        error: 'Missing session credentials',
        authenticated: false
      });
      return;
    }
    
    // Get stored session data
    const result = await chrome.storage.local.get([
      `dashboardContext_${sessionId}`,
      `activeSession_${sessionId}`
    ]);
    
    const contextData = result[`dashboardContext_${sessionId}`];
    const sessionInfo = result[`activeSession_${sessionId}`];
    
    if (!contextData || !sessionInfo) {
      sendResponse({ 
        success: false, 
        error: 'Session not found',
        authenticated: false
      });
      return;
    }
    
    // Validate session token
    if (sessionInfo.sessionToken !== sessionToken) {
      sendResponse({ 
        success: false, 
        error: 'Invalid session token',
        authenticated: false
      });
      return;
    }
    
    // Check session expiry (24 hours)
    const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
    if (sessionInfo.createdAt < twentyFourHoursAgo) {
      // Clean up expired session
      await chrome.storage.local.remove([
        `dashboardContext_${sessionId}`,
        `activeSession_${sessionId}`
      ]);
      
      sendResponse({ 
        success: false, 
        error: 'Session expired',
        authenticated: false
      });
      return;
    }
    
    // Session is valid, return context data
    sendResponse({
      success: true,
      authenticated: true,
      contextData: {
        ...contextData,
        sessionValidated: true,
        validatedAt: Date.now()
      }
    });
    
  } catch (error) {
    console.error('Error validating session:', error);
    sendResponse({ 
      success: false, 
      error: error.message,
      authenticated: false
    });
  }
}



// Handle product data updates from content scripts
async function handleProductDataUpdate(productData, sender) {
  try {
    if (sender.tab && sender.tab.id) {
      // Store product data for this tab
      await chrome.storage.local.set({
        [`productData_${sender.tab.id}`]: {
          ...productData,
          tabId: sender.tab.id,
          lastUpdated: Date.now()
        }
      });
      
      console.log('Product data stored for tab:', sender.tab.id);
    }
  } catch (error) {
    console.error('Error storing product data:', error);
  }
}

// Get product data for a specific tab
async function handleGetProductData(sender, sendResponse) {
  try {
    if (sender.tab && sender.tab.id) {
      const result = await chrome.storage.local.get(`productData_${sender.tab.id}`);
      const productData = result[`productData_${sender.tab.id}`];
      
      sendResponse({
        success: true,
        data: productData || null
      });
    } else {
      sendResponse({
        success: false,
        error: 'No tab information available'
      });
    }
  } catch (error) {
    console.error('Error getting product data:', error);
    sendResponse({
      success: false,
      error: error.message
    });
  }
}

// Periodic cleanup of old context and product data (older than 1 hour)
setInterval(async () => {
  try {
    const items = await chrome.storage.local.get();
    const oneHourAgo = Date.now() - (60 * 60 * 1000);
    
    const keysToRemove = Object.keys(items)
      .filter(key => key.startsWith('dashboardContext_') || key.startsWith('productData_'))
      .filter(key => {
        const data = items[key];
        const timestamp = data?.timestamp || data?.lastUpdated;
        return timestamp && timestamp < oneHourAgo;
      });
    
    if (keysToRemove.length > 0) {
      await chrome.storage.local.remove(keysToRemove);
      console.log('Cleaned up old data:', keysToRemove.length);
    }
  } catch (error) {
    console.error('Error during cleanup:', error);
  }
}, 30 * 60 * 1000); // Run every 30 minutes

// Handle cost price saving
async function handleSaveCostPrice(data, sendResponse) {
  try {
    const { costPrice, productUrl, timestamp } = data;
    const storageKey = `costPrice_${btoa(productUrl).slice(0, 20)}`;
    
    await chrome.storage.local.set({
      [storageKey]: {
        costPrice,
        productUrl,
        timestamp,
        lastUpdated: Date.now()
      }
    });
    
    sendResponse({ success: true });
  } catch (error) {
    console.error('Error saving cost price:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Handle cost price retrieval
async function handleGetSavedCostPrice(data, sendResponse) {
  try {
    const { productUrl } = data;
    const storageKey = `costPrice_${btoa(productUrl).slice(0, 20)}`;
    
    const result = await chrome.storage.local.get(storageKey);
    const savedData = result[storageKey];
    
    if (savedData) {
      // Check if data is not too old (7 days)
      const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
      
      if (savedData.lastUpdated > sevenDaysAgo) {
        sendResponse({ success: true, data: savedData });
      } else {
        // Remove old data
        await chrome.storage.local.remove(storageKey);
        sendResponse({ success: true, data: null });
      }
    } else {
      sendResponse({ success: true, data: null });
    }
  } catch (error) {
    console.error('Error getting saved cost price:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Handle user authentication updates
async function handleUpdateUserAuth(authData, sendResponse) {
  try {
    const { userId, userToken, email, subscription } = authData;

    // Validate input data
    if (!userId || !userToken) {
      sendResponse({ success: false, error: 'Missing required authentication data' });
      return;
    }

    // Store user authentication data
    await chrome.storage.sync.set({
      userId,
      userToken,
      userEmail: email,
      userSubscription: subscription,
      lastAuthUpdate: Date.now()
    });

    console.log('User authentication updated:', { userId, email, subscription });

    sendResponse({ success: true });
  } catch (error) {
    console.error('Error updating user auth:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Check authentication status
async function handleCheckAuth(sendResponse) {
  try {
    const authData = await chrome.storage.sync.get(['userId', 'userToken', 'lastAuthUpdate']);

    if (!authData.userId || !authData.userToken) {
      sendResponse({
        isAuthenticated: false,
        user: null
      });
      return;
    }

    // Check if auth data is not too old (7 days)
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    if (authData.lastAuthUpdate && authData.lastAuthUpdate < sevenDaysAgo) {
      // Clear expired auth data
      await chrome.storage.sync.remove(['userId', 'userToken', 'userEmail', 'userSubscription']);
      sendResponse({
        isAuthenticated: false,
        user: null,
        expired: true
      });
      return;
    }

    sendResponse({
      isAuthenticated: true,
      user: {
        id: authData.userId,
        email: authData.userEmail,
        subscription: authData.userSubscription
      }
    });
  } catch (error) {
    console.error('Error checking auth:', error);
    sendResponse({
      isAuthenticated: false,
      user: null,
      error: error.message
    });
  }
}

// Handle AI content generation requests
async function handleAIContentGeneration(action, data, sendResponse) {
  try {
    console.log('Handling AI content generation request:', action, data);
    
    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);
    
    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to use AI features.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/ai-content-generation`;

    // Prepare request payload
    const requestPayload = {
      action,
      ...data
    };

    console.log('Making AI content generation API request to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    console.log('AI content generation response:', result);

    sendResponse({
      success: true,
      data: result.data,
      action: result.action,
      timestamp: result.timestamp
    });

  } catch (error) {
    console.error('AI content generation error:', error);
    
    // Handle specific error types
    let errorMessage = error.message;
    let errorCode = 'GENERATION_FAILED';

    if (error.message.includes('fetch')) {
      errorMessage = 'Network error. Please check your internet connection.';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication expired. Please sign in again.';
      errorCode = 'AUTH_EXPIRED';
    } else if (error.message.includes('429')) {
      errorMessage = 'Rate limit exceeded. Please try again later.';
      errorCode = 'RATE_LIMIT';
    } else if (error.message.includes('No competitor data')) {
      errorMessage = 'No competitor data available. Please ensure products have been scraped for your category.';
      errorCode = 'NO_COMPETITOR_DATA';
    }

    sendResponse({
      success: false,
      error: errorMessage,
      code: errorCode
    });
  }
}

// Handle generic API requests from content scripts
async function handleAPIRequest(endpoint, data, sendResponse) {
  try {
    console.log('Handling API request:', endpoint, data);
    
    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);
    
    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to use this feature.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'http://localhost:3000';
    const apiUrl = `${dashboardUrl}/api${endpoint}`;

    console.log('Making API request to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      },
      body: JSON.stringify(data)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    console.log('API response:', result);

    sendResponse({
      success: true,
      data: result.data,
      timestamp: Date.now()
    });

  } catch (error) {
    console.error('API request error:', error);
    
    // Handle specific error types
    let errorMessage = error.message;
    let errorCode = 'API_REQUEST_FAILED';

    if (error.message.includes('fetch')) {
      errorMessage = 'Network error. Please check your internet connection.';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication expired. Please sign in again.';
      errorCode = 'AUTH_EXPIRED';
      // Clear expired auth data
      await chrome.storage.sync.remove(['userToken', 'userId']);
    } else if (error.message.includes('429')) {
      errorMessage = 'Rate limit exceeded. Please try again later.';
      errorCode = 'RATE_LIMIT';
    } else if (error.message.includes('422')) {
      errorMessage = 'Insufficient data for analysis. Please add more product details.';
      errorCode = 'INSUFFICIENT_DATA';
    } else if (error.message.includes('503')) {
      errorMessage = 'Service temporarily unavailable. Please try again later.';
      errorCode = 'SERVICE_UNAVAILABLE';
    }

    sendResponse({
      success: false,
      error: errorMessage,
      code: errorCode
    });
  }
}

// Handle event tracking for analytics
async function handleTrackEvent(event, sendResponse) {
  try {
    console.log('Tracking event:', event);

    // Store event locally for now
    const eventsKey = 'analyticsEvents';
    const result = await chrome.storage.local.get(eventsKey);
    const events = result[eventsKey] || [];

    // Add new event
    const eventEntry = {
      ...event,
      id: `event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: Date.now(),
      extensionVersion: chrome.runtime.getManifest().version
    };

    events.unshift(eventEntry);

    // Keep only last 100 events
    const trimmedEvents = events.slice(0, 100);

    await chrome.storage.local.set({
      [eventsKey]: trimmedEvents
    });

    // TODO: Send to analytics service when available

    if (sendResponse) {
      sendResponse({ success: true });
    }
  } catch (error) {
    console.error('Error tracking event:', error);
    if (sendResponse) {
      sendResponse({ success: false, error: error.message });
    }
  }
}

// Handle scraped data queries for content generation
async function handleQueryScrapedData(data, sendResponse) {
  try {
    console.log('Handling scraped data query:', data);

    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);

    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to use AI features.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/scraped-data`;

    // Prepare query parameters
    const queryParams = new URLSearchParams({
      type: data.type || 'marketplace',
      region: data.region,
      limit: data.limit || '20'
    });

    if (data.category) {
      queryParams.set('category', data.category);
    }

    const fullApiUrl = `${apiUrl}?${queryParams.toString()}`;

    console.log('Making scraped data query to:', fullApiUrl);

    // Make API request to dashboard
    const response = await fetch(fullApiUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      }
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();

    console.log('Scraped data query response:', result);

    sendResponse({
      success: true,
      data: result.data,
      type: result.type,
      timestamp: result.timestamp
    });

  } catch (error) {
    console.error('Scraped data query error:', error);

    // Handle specific error types
    let errorMessage = error.message;
    let errorCode = 'QUERY_FAILED';

    if (error.message.includes('fetch')) {
      errorMessage = 'Network error. Please check your internet connection.';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication expired. Please sign in again.';
      errorCode = 'AUTH_EXPIRED';
    } else if (error.message.includes('No competitor data')) {
      errorMessage = 'No competitor data available for the specified criteria.';
      errorCode = 'NO_DATA';
    }

    sendResponse({
      success: false,
      error: errorMessage,
      code: errorCode
    });
  }
}

// Handle AI content fallback requests
async function handleAIContentFallback(contentType, data, sendResponse) {
  try {
    console.log('Handling AI content fallback request:', contentType, data);

    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);

    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to use AI features.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/ai-content-fallback`;

    // Prepare request payload
    const requestPayload = {
      contentType,
      userProduct: data.userProduct,
      category: data.category,
      region: data.region,
      minCompetitorData: data.minCompetitorData
    };

    console.log('Making AI content fallback API request to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();

    console.log('AI content fallback response:', result);

    sendResponse({
      success: true,
      data: result.data,
      contentType: result.contentType,
      timestamp: result.timestamp,
      metadata: result.metadata
    });

  } catch (error) {
    console.error('AI content fallback error:', error);

    // Handle specific error types
    let errorMessage = error.message;
    let errorCode = 'FALLBACK_FAILED';

    if (error.message.includes('fetch')) {
      errorMessage = 'Network error. Please check your internet connection.';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication expired. Please sign in again.';
      errorCode = 'AUTH_EXPIRED';
    } else if (error.message.includes('429')) {
      errorMessage = 'Rate limit exceeded. Please try again later.';
      errorCode = 'RATE_LIMIT';
    } else if (error.message.includes('No competitor data')) {
      errorMessage = 'Using AI generation as fallback due to insufficient competitor data.';
      errorCode = 'NO_COMPETITOR_DATA';
    }

    sendResponse({
      success: false,
      error: errorMessage,
      code: errorCode
    });
  }
}

// Handle specification recommendations requests
async function handleSpecificationRecommendations(data, sendResponse) {
  try {
    console.log('Handling specification recommendations request:', data);

    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);

    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to use AI features.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/specification-recommendations`;

    // Prepare request payload
    const requestPayload = {
      userProduct: data.userProduct,
      region: data.region,
      competitorLimit: data.competitorLimit || 20
    };

    console.log('Making specification recommendations API request to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();

    console.log('Specification recommendations response:', result);

    sendResponse({
      success: true,
      data: result.data,
      timestamp: result.timestamp,
      metadata: result.metadata
    });

  } catch (error) {
    console.error('Specification recommendations error:', error);

    // Handle specific error types
    let errorMessage = error.message;
    let errorCode = 'SPECIFICATION_FAILED';

    if (error.message.includes('fetch')) {
      errorMessage = 'Network error. Please check your internet connection.';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication expired. Please sign in again.';
      errorCode = 'AUTH_EXPIRED';
    } else if (error.message.includes('429')) {
      errorMessage = 'Rate limit exceeded. Please try again later.';
      errorCode = 'RATE_LIMIT';
    } else if (error.message.includes('No competitor data')) {
      errorMessage = 'No competitor data available for specification analysis.';
      errorCode = 'NO_COMPETITOR_DATA';
    }

    sendResponse({
      success: false,
      error: errorMessage,
      code: errorCode
    });
  }
}

// Handle category suggestions requests
async function handleCategorySuggestions(data, sendResponse) {
  try {
    console.log('Handling category suggestions request:', data);

    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);

    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to use AI features.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/category-suggestions`;

    // Prepare request payload
    const requestPayload = {
      userProduct: data.userProduct,
      currentCategory: data.currentCategory,
      region: data.region
    };

    console.log('Making category suggestions API request to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();

    console.log('Category suggestions response:', result);

    sendResponse({
      success: true,
      data: result.data,
      timestamp: result.timestamp
    });

  } catch (error) {
    console.error('Category suggestions error:', error);

    // Handle specific error types
    let errorMessage = error.message;
    let errorCode = 'CATEGORY_FAILED';

    if (error.message.includes('fetch')) {
      errorMessage = 'Network error. Please check your internet connection.';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication expired. Please sign in again.';
      errorCode = 'AUTH_EXPIRED';
    } else if (error.message.includes('429')) {
      errorMessage = 'Rate limit exceeded. Please try again later.';
      errorCode = 'RATE_LIMIT';
    } else if (error.message.includes('No category data')) {
      errorMessage = 'No category data available for analysis.';
      errorCode = 'NO_CATEGORY_DATA';
    }

    sendResponse({
      success: false,
      error: errorMessage,
      code: errorCode
    });
  }
}

// Handle AI content storage requests
async function handleAIContentStorage(data, sendResponse) {
  try {
    console.log('Handling AI content storage request:', data);

    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);

    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to use AI features.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/ai-content-storage`;

    // Prepare request payload
    const requestPayload = {
      contentType: data.contentType,
      content: data.content,
      productData: data.productData,
      region: data.region,
      source: data.source
    };

    console.log('Making AI content storage API request to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();

    console.log('AI content storage response:', result);

    sendResponse({
      success: true,
      data: result.data,
      timestamp: result.timestamp
    });

  } catch (error) {
    console.error('AI content storage error:', error);

    // Handle specific error types
    let errorMessage = error.message;
    let errorCode = 'STORAGE_FAILED';

    if (error.message.includes('fetch')) {
      errorMessage = 'Network error. Please check your internet connection.';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication expired. Please sign in again.';
      errorCode = 'AUTH_EXPIRED';
    } else if (error.message.includes('429')) {
      errorMessage = 'Rate limit exceeded. Please try again later.';
      errorCode = 'RATE_LIMIT';
    }

    sendResponse({
      success: false,
      error: errorMessage,
      code: errorCode
    });
  }
}

// API communication functions
async function syncUserData() {
  try {
    const authData = await chrome.storage.sync.get(['userToken', 'userId']);
    if (!authData.userToken || !authData.userId) {
      console.log('No authentication data available for sync');
      return null;
    }

    const response = await makeSecureAPIRequest('/api/user/sync', {
      method: 'POST',
      body: {
        lastSync: Date.now(),
        extensionVersion: chrome.runtime.getManifest().version
      }
    });

    return validateAPIResponse(response, { required: ['user', 'preferences'] });
  } catch (error) {
    console.error('Error syncing user data:', error);
    return null;
  }
}

async function uploadAnalysisData(analysisData) {
  try {
    const response = await makeSecureAPIRequest('/api/analysis/upload', {
      method: 'POST',
      body: {
        ...analysisData,
        uploadedAt: Date.now(),
        source: 'extension'
      }
    });

    return validateAPIResponse(response, { required: ['analysisId', 'status'] });
  } catch (error) {
    console.error('Error uploading analysis data:', error);
    throw error;
  }
}

async function getUserSubscription() {
  try {
    const response = await makeSecureAPIRequest('/api/user/subscription', {
      method: 'GET'
    });

    return validateAPIResponse(response, { required: ['subscription', 'features'] });
  } catch (error) {
    console.error('Error getting user subscription:', error);
    return null;
  }
}

// Enhanced session validation with API check
async function validateSessionWithAPI(sessionData) {
  try {
    const response = await makeSecureAPIRequest('/api/session/validate', {
      method: 'POST',
      body: sessionData
    });

    return validateAPIResponse(response, { required: ['valid', 'user'] });
  } catch (error) {
    console.error('Error validating session with API:', error);
    return { valid: false, error: error.message };
  }
}

// Handle profit calculation saving
async function handleSaveProfitCalculation(data, sendResponse) {
  try {
    const { calculation, productData, timestamp } = data;
    
    // Store in local calculation history
    const historyKey = 'profitCalculationHistory';
    const result = await chrome.storage.local.get(historyKey);
    const history = result[historyKey] || [];
    
    // Add new calculation to history
    const calculationEntry = {
      id: `calc_${timestamp}`,
      calculation,
      productData,
      timestamp,
      productUrl: productData?.url || 'unknown'
    };
    
    history.unshift(calculationEntry);
    
    // Keep only last 50 calculations
    const trimmedHistory = history.slice(0, 50);
    
    await chrome.storage.local.set({
      [historyKey]: trimmedHistory
    });
    
    // Sync to dashboard
    await syncProfitCalculationToDashboard(calculationEntry);
    
    sendResponse({ success: true });
  } catch (error) {
    console.error('Error saving profit calculation:', error);
    sendResponse({ success: false, error: error.message });
  }
}

// Sync profit calculation to dashboard
async function syncProfitCalculationToDashboard(calculationData) {
  try {
    const settings = await chrome.storage.sync.get(['dashboardUrl', 'userToken']);
    if (!settings.dashboardUrl || !settings.userToken) {
      console.log('Dashboard not configured for profit calculation sync');
      return;
    }
    
    // Prepare data for profit-calculations endpoint
    const profitPayload = {
      productData: {
        url: calculationData.productUrl,
        productName: calculationData.productData?.productName || calculationData.productData?.title,
        price: calculationData.productData?.price || calculationData.calculation?.sellingPrice,
        originalPrice: calculationData.productData?.originalPrice,
        discount: calculationData.productData?.discount,
        commission: calculationData.productData?.commission || calculationData.calculation?.commissionRate,
        category: calculationData.productData?.category,
        sku: calculationData.productData?.sku
      },
      calculation: calculationData.calculation,
      timestamp: calculationData.timestamp,
      syncId: calculationData.id
    };
    
    // Send to profit-calculations endpoint
    const response = await fetch(`${settings.dashboardUrl}/api/profit-calculations`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.userToken}`
      },
      body: JSON.stringify(profitPayload)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('Profit calculation synced to dashboard:', result);
    } else {
      console.error('Failed to sync profit calculation:', await response.text());
    }
    
  } catch (error) {
    console.error('Error syncing profit calculation to dashboard:', error);
  }
}

// Handle marketplace data from scraper
async function handleMarketplaceData(data, sender) {
  try {
    console.log('Received marketplace data:', data);
    
    // Store marketplace data locally
    const storageKey = `marketplaceData_${data.countryCode}_${data.type}_${Date.now()}`;
    await chrome.storage.local.set({
      [storageKey]: {
        ...data,
        tabId: sender.tab?.id,
        receivedAt: Date.now()
      }
    });
    
    // If it's product data, also update current product data
    if (data.type === 'product' && sender.tab?.id) {
      await chrome.storage.local.set({
        [`currentProduct_${sender.tab.id}`]: data.data
      });
    }
    
    // Sync ALL types of marketplace data to dashboard
    await syncMarketplaceDataToDashboard(data);
    
  } catch (error) {
    console.error('Error handling marketplace data:', error);
  }
}

// Handle general scraped data
async function handleScrapedData(data, sender) {
  try {
    console.log('Received scraped data:', data);
    
    // Store scraped data locally with timestamp
    const storageKey = `scrapedData_${Date.now()}`;
    await chrome.storage.local.set({
      [storageKey]: {
        ...data,
        tabId: sender.tab?.id,
        receivedAt: Date.now()
      }
    });
    
    // Sync to dashboard
    await syncScrapedDataToDashboard(data);
    
    // Clean up old scraped data (older than 24 hours)
    await cleanupOldScrapedData();
    
  } catch (error) {
    console.error('Error handling scraped data:', error);
  }
}

// Handle VendorCenter scraped data
async function handleVendorCenterData(data, sender) {
  try {
    console.log('Received VendorCenter data:', data);
    
    // Store VendorCenter data with specific key structure
    const storageKey = `vendorData_${data.section}_${Date.now()}`;
    await chrome.storage.local.set({
      [storageKey]: {
        ...data,
        tabId: sender.tab?.id,
        receivedAt: Date.now()
      }
    });
    
    // Store latest session info separately for quick access
    if (data.userId && data.shopName) {
      await chrome.storage.local.set({
        vendorSession: {
          userId: data.userId,
          shopName: data.shopName,
          lastActivity: data.timestamp,
          lastSection: data.section
        }
      });
    }
    
    // Sync to dashboard
    await syncVendorCenterDataToDashboard(data);
    
    // Clean up old VendorCenter data (older than 7 days)
    await cleanupOldVendorCenterData();
    
    // Trigger analysis if we have product data
    if (data.type === 'vendorcenter_products' && data.data.products?.length > 0) {
      await triggerProductAnalysis(data.data.products);
    }
    
  } catch (error) {
    console.error('Error handling VendorCenter data:', error);
  }
}

// Handle VendorCenter session updates
async function handleVendorSessionUpdate(sessionData, sender) {
  try {
    console.log('Updating VendorCenter session:', sessionData);
    
    // Update session information
    await chrome.storage.local.set({
      vendorSession: {
        ...sessionData,
        tabId: sender.tab?.id,
        updatedAt: Date.now()
      }
    });
    
    // Sync session to dashboard for user tracking
    await syncVendorSessionToDashboard(sessionData);
    
  } catch (error) {
    console.error('Error handling vendor session update:', error);
  }
}

// Handle marketplace scraper data storage
async function handleStoreMarketplaceData(marketplaceData, sender) {
  try {
    console.log('Storing marketplace scraper data:', {
      region: marketplaceData.region,
      domain: marketplaceData.domain,
      productCount: marketplaceData.products?.length || 0,
      sessionId: marketplaceData.sessionId
    });
    
    // Store marketplace data with structured key
    const storageKey = `marketplace_${marketplaceData.region}_${marketplaceData.sessionId}`;
    await chrome.storage.local.set({
      [storageKey]: {
        ...marketplaceData,
        tabId: sender.tab?.id,
        receivedAt: Date.now(),
        url: sender.tab?.url || sender.url
      }
    });
    
    // Update latest marketplace data for quick access
    await chrome.storage.local.set({
      latestMarketplaceData: {
        region: marketplaceData.region,
        domain: marketplaceData.domain,
        productCount: marketplaceData.products?.length || 0,
        scrapedAt: marketplaceData.scrapedAt,
        sessionId: marketplaceData.sessionId,
        storageKey: storageKey
      }
    });
    
    // Sync to dashboard using the existing scraped-data endpoint
    await syncMarketplaceScraperDataToDashboard(marketplaceData, sender);
    
    // Clean up old marketplace data (older than 24 hours)
    await cleanupOldMarketplaceData();
    
    console.log(`Successfully stored ${marketplaceData.products?.length || 0} products from ${marketplaceData.region}`);
    
  } catch (error) {
    console.error('Error storing marketplace scraper data:', error);
  }
}

// Sync marketplace scraper data to dashboard
async function syncMarketplaceScraperDataToDashboard(marketplaceData, sender) {
  try {
    const settings = await chrome.storage.sync.get(['dashboardUrl', 'userToken']);
    if (!settings.dashboardUrl || !settings.userToken) {
      console.log('Dashboard not configured for marketplace scraper sync');
      return;
    }
    
    // Prepare data for scraped-data endpoint
    const scrapedDataPayload = {
      type: 'marketplace_products',
      url: sender.tab?.url || sender.url || `https://${marketplaceData.domain}`,
      domain: marketplaceData.domain,
      countryCode: getCountryCodeFromRegion(marketplaceData.region),
      currency: getCurrencyFromDomain(marketplaceData.domain),
      timestamp: new Date(marketplaceData.scrapedAt).getTime(),
      data: {
        region: marketplaceData.region,
        products: marketplaceData.products,
        sessionId: marketplaceData.sessionId,
        scrapingStats: {
          totalProducts: marketplaceData.products?.length || 0,
          productsWithPrices: marketplaceData.products?.filter(p => p.originalPrice || p.discountedPrice).length || 0,
          productsWithRatings: marketplaceData.products?.filter(p => p.verifiedRating).length || 0,
          flashSaleProducts: marketplaceData.products?.filter(p => p.flashSale).length || 0
        }
      },
      syncId: `marketplace_${marketplaceData.sessionId}_${Date.now()}`
    };
    
    // Send to scraped-data endpoint
    const response = await fetch(`${settings.dashboardUrl}/api/scraped-data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.userToken}`,
        'X-Source': 'marketplace-scraper',
        'X-Session-ID': marketplaceData.sessionId
      },
      body: JSON.stringify(scrapedDataPayload)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('Marketplace scraper data synced to dashboard:', {
        syncId: scrapedDataPayload.syncId,
        productCount: marketplaceData.products?.length || 0,
        region: marketplaceData.region
      });
    } else {
      const errorText = await response.text();
      console.error('Failed to sync marketplace scraper data:', {
        status: response.status,
        error: errorText
      });
    }
    
  } catch (error) {
    console.error('Error syncing marketplace scraper data to dashboard:', error);
  }
}

// Helper function to get country code from region
function getCountryCodeFromRegion(region) {
  const regionToCountryCode = {
    'nigeria': 'ng',
    'kenya': 'ke',
    'uganda': 'ug',
    'ivory-coast': 'ci',
    'egypt': 'eg',
    'ghana': 'gh',
    'senegal': 'sn',
    'morocco': 'ma',
    'algeria': 'dz'
  };
  
  return regionToCountryCode[region] || 'ng';
}

// Helper function to get currency from domain
function getCurrencyFromDomain(domain) {
  const domainToCurrency = {
    'jumia.com.ng': 'NGN',
    'jumia.co.ke': 'KES',
    'jumia.ug': 'UGX',
    'jumia.ci': 'XOF',
    'jumia.com.eg': 'EGP',
    'jumia.com.gh': 'GHS',
    'jumia.sn': 'XOF',
    'jumia.ma': 'MAD',
    'jumia.com.dz': 'DZD'
  };
  
  return domainToCurrency[domain] || 'NGN';
}

// Clean up old marketplace data
async function cleanupOldMarketplaceData() {
  try {
    const items = await chrome.storage.local.get();
    const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
    
    const keysToRemove = Object.keys(items)
      .filter(key => key.startsWith('marketplace_'))
      .filter(key => {
        const data = items[key];
        const timestamp = data?.receivedAt || new Date(data?.scrapedAt).getTime();
        return timestamp && timestamp < twentyFourHoursAgo;
      });
    
    if (keysToRemove.length > 0) {
      await chrome.storage.local.remove(keysToRemove);
      console.log('Cleaned up old marketplace data:', keysToRemove.length);
    }
  } catch (error) {
    console.error('Error during marketplace data cleanup:', error);
  }
}

// Sync marketplace data to dashboard
async function syncMarketplaceDataToDashboard(marketplaceData) {
  try {
    const settings = await chrome.storage.sync.get(['dashboardUrl', 'userToken']);
    if (!settings.dashboardUrl || !settings.userToken) {
      console.log('Dashboard not configured for sync');
      return;
    }
    
    // Prepare data for new scraped-data endpoint
    const scrapedDataPayload = {
      type: marketplaceData.type,
      url: marketplaceData.url,
      domain: marketplaceData.domain,
      countryCode: marketplaceData.countryCode,
      currency: marketplaceData.currency || 'NGN',
      timestamp: marketplaceData.timestamp,
      data: marketplaceData.data,
      syncId: `sync_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
    // Send to new scraped-data endpoint
    const response = await fetch(`${settings.dashboardUrl}/api/scraped-data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.userToken}`
      },
      body: JSON.stringify(scrapedDataPayload)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('Scraped data synced to dashboard:', result);
    } else {
      console.error('Failed to sync scraped data:', await response.text());
    }
    
  } catch (error) {
    console.error('Error syncing scraped data to dashboard:', error);
  }
}

// Sync general scraped data to dashboard
async function syncScrapedDataToDashboard(scrapedData) {
  try {
    const settings = await chrome.storage.sync.get(['dashboardUrl', 'userToken']);
    if (!settings.dashboardUrl || !settings.userToken) {
      console.log('Dashboard not configured for scraped data sync');
      return;
    }
    
    // Prepare data for scraped-data endpoint
    const scrapedDataPayload = {
      type: scrapedData.type || 'general',
      url: scrapedData.url || window.location?.href || 'unknown',
      domain: scrapedData.domain || 'unknown',
      countryCode: scrapedData.countryCode || 'ng',
      currency: scrapedData.currency || 'NGN',
      timestamp: scrapedData.timestamp || Date.now(),
      data: scrapedData.data || scrapedData,
      syncId: `scraped_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
    // Send to scraped-data endpoint
    const response = await fetch(`${settings.dashboardUrl}/api/scraped-data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.userToken}`
      },
      body: JSON.stringify(scrapedDataPayload)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('General scraped data synced to dashboard:', result);
    } else {
      console.error('Failed to sync general scraped data:', await response.text());
    }
    
  } catch (error) {
    console.error('Error syncing general scraped data to dashboard:', error);
  }
}

// Sync VendorCenter data to dashboard
async function syncVendorCenterDataToDashboard(vendorData) {
  try {
    const settings = await chrome.storage.sync.get(['dashboardUrl', 'userToken']);
    if (!settings.dashboardUrl || !settings.userToken) {
      console.log('Dashboard not configured for VendorCenter data sync');
      return;
    }
    
    // Prepare data for vendorcenter-data endpoint
    const vendorDataPayload = {
      type: vendorData.type,
      section: vendorData.section,
      url: vendorData.url,
      userId: vendorData.userId,
      shopName: vendorData.shopName,
      timestamp: vendorData.timestamp,
      data: vendorData.data,
      syncId: `vendor_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
    // Send to vendorcenter-data endpoint
    const response = await fetch(`${settings.dashboardUrl}/api/vendorcenter-data`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.userToken}`
      },
      body: JSON.stringify(vendorDataPayload)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('VendorCenter data synced to dashboard:', result);
    } else {
      console.error('Failed to sync VendorCenter data:', await response.text());
    }
    
  } catch (error) {
    console.error('Error syncing VendorCenter data to dashboard:', error);
  }
}

// Sync VendorCenter session to dashboard
async function syncVendorSessionToDashboard(sessionData) {
  try {
    const settings = await chrome.storage.sync.get(['dashboardUrl', 'userToken']);
    if (!settings.dashboardUrl || !settings.userToken) {
      console.log('Dashboard not configured for session sync');
      return;
    }
    
    // Prepare session data
    const sessionPayload = {
      userId: sessionData.userId,
      shopName: sessionData.shopName,
      lastActivity: sessionData.lastActivity,
      timestamp: Date.now(),
      syncId: `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`
    };
    
    // Send to vendor-session endpoint
    const response = await fetch(`${settings.dashboardUrl}/api/vendor-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${settings.userToken}`
      },
      body: JSON.stringify(sessionPayload)
    });
    
    if (response.ok) {
      const result = await response.json();
      console.log('VendorCenter session synced to dashboard:', result);
    } else {
      console.error('Failed to sync VendorCenter session:', await response.text());
    }
    
  } catch (error) {
    console.error('Error syncing VendorCenter session to dashboard:', error);
  }
}

// Clean up old scraped data
async function cleanupOldScrapedData() {
  try {
    const items = await chrome.storage.local.get();
    const twentyFourHoursAgo = Date.now() - (24 * 60 * 60 * 1000);
    
    const keysToRemove = Object.keys(items)
      .filter(key => key.startsWith('scrapedData_') || key.startsWith('marketplaceData_'))
      .filter(key => {
        const data = items[key];
        const timestamp = data?.receivedAt || data?.timestamp;
        return timestamp && timestamp < twentyFourHoursAgo;
      });
    
    if (keysToRemove.length > 0) {
      await chrome.storage.local.remove(keysToRemove);
      console.log('Cleaned up old scraped data:', keysToRemove.length);
    }
  } catch (error) {
    console.error('Error cleaning up scraped data:', error);
  }
}

// Clean up old VendorCenter data
async function cleanupOldVendorCenterData() {
  try {
    const items = await chrome.storage.local.get();
    const sevenDaysAgo = Date.now() - (7 * 24 * 60 * 60 * 1000);
    
    const keysToRemove = Object.keys(items)
      .filter(key => key.startsWith('vendorData_'))
      .filter(key => {
        const data = items[key];
        const timestamp = data?.receivedAt || data?.timestamp;
        return timestamp && timestamp < sevenDaysAgo;
      });
    
    if (keysToRemove.length > 0) {
      await chrome.storage.local.remove(keysToRemove);
      console.log('Cleaned up old VendorCenter data:', keysToRemove.length);
    }
  } catch (error) {
    console.error('Error cleaning up VendorCenter data:', error);
  }
}

// Trigger product analysis for VendorCenter products
async function triggerProductAnalysis(products) {
  try {
    console.log('Triggering analysis for VendorCenter products:', products.length);
    
    // Store products for analysis
    await chrome.storage.local.set({
      vendorProductsForAnalysis: {
        products,
        timestamp: Date.now()
      }
    });
    
    // Notify dashboard about new products for analysis
    const settings = await chrome.storage.sync.get(['dashboardUrl', 'userToken']);
    if (settings.dashboardUrl && settings.userToken) {
      const response = await fetch(`${settings.dashboardUrl}/api/analyze-products`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${settings.userToken}`
        },
        body: JSON.stringify({
          products,
          source: 'vendorcenter',
          timestamp: Date.now()
        })
      });
      
      if (response.ok) {
        console.log('Product analysis triggered successfully');
      }
    }
    
  } catch (error) {
    console.error('Error triggering product analysis:', error);
  }
}

// Get marketplace statistics
async function getMarketplaceStats() {
  try {
    const items = await chrome.storage.local.get();
    const stats = {
      totalScraped: 0,
      byCountry: {},
      byType: {},
      lastScrape: null
    };
    
    Object.keys(items).forEach(key => {
      if (key.startsWith('marketplaceData_')) {
        const data = items[key];
        stats.totalScraped++;
        
        // Count by country
        if (data.countryCode) {
          stats.byCountry[data.countryCode] = (stats.byCountry[data.countryCode] || 0) + 1;
        }
        
        // Count by type
        if (data.type) {
          stats.byType[data.type] = (stats.byType[data.type] || 0) + 1;
        }
        
        // Track last scrape
        if (!stats.lastScrape || data.timestamp > stats.lastScrape) {
          stats.lastScrape = data.timestamp;
        }
      }
    });
    
    return stats;
    
  } catch (error) {
    console.error('Error getting marketplace stats:', error);
    return null;
  }
}

// Clean up product data when tabs are closed
chrome.tabs.onRemoved.addListener(async (tabId) => {
  try {
    await chrome.storage.local.remove([
      `dashboardContext_${tabId}`,
      `productData_${tabId}`,
      `currentProduct_${tabId}`
    ]);
  } catch (error) {
    console.error('Error cleaning up tab data:', error);
  }
});

// Periodic cleanup of marketplace data (run every hour)
setInterval(async () => {
  await cleanupOldScrapedData();
}, 60 * 60 * 1000);

// Handle scraped data queries for intelligent content dropdowns
async function handleQueryScrapedData(data, sendResponse) {
  try {
    console.log('Handling scraped data query:', data);
    
    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);
    
    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to access scraped data.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    let apiUrl = `${dashboardUrl}/api/scraped-data`;

    // Build query parameters based on data type
    const queryParams = new URLSearchParams();
    
    if (data.type === 'competitor_titles') {
      queryParams.append('type', 'marketplace');
      queryParams.append('content', 'titles');
    } else if (data.type === 'competitor_descriptions') {
      queryParams.append('type', 'marketplace');
      queryParams.append('content', 'descriptions');
    } else {
      queryParams.append('type', data.type || 'marketplace');
    }
    
    if (data.category) queryParams.append('category', data.category);
    if (data.region) queryParams.append('region', data.region);
    if (data.limit) queryParams.append('limit', data.limit.toString());

    apiUrl += '?' + queryParams.toString();

    console.log('Making scraped data query to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      }
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    console.log('Scraped data query response:', result);

    sendResponse({
      success: true,
      data: result.data || result,
      timestamp: Date.now()
    });

  } catch (error) {
    console.error('Scraped data query error:', error);
    
    // Handle specific error types
    let errorMessage = error.message;
    let errorCode = 'QUERY_FAILED';

    if (error.message.includes('fetch')) {
      errorMessage = 'Network error. Please check your internet connection.';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication expired. Please sign in again.';
      errorCode = 'AUTH_EXPIRED';
    } else if (error.message.includes('404')) {
      errorMessage = 'No scraped data found for the specified criteria.';
      errorCode = 'NO_DATA_FOUND';
    }

    sendResponse({
      success: false,
      error: errorMessage,
      code: errorCode
    });
  }
}

// Handle AI-generated content storage
async function handleStoreAIContent(data, sendResponse) {
  try {
    console.log('Handling AI content storage:', data);
    
    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);
    
    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to store AI content.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/ai-content-storage`;

    // Prepare request payload
    const requestPayload = {
      contentType: data.contentType,
      suggestions: data.suggestions,
      productData: data.productData,
      timestamp: data.timestamp || Date.now(),
      source: 'extension_ai_generation'
    };

    console.log('Making AI content storage request to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `API request failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    console.log('AI content storage response:', result);

    sendResponse({
      success: true,
      data: result.data,
      timestamp: result.timestamp
    });

  } catch (error) {
    console.error('AI content storage error:', error);
    
    // Handle specific error types
    let errorMessage = error.message;
    let errorCode = 'STORAGE_FAILED';

    if (error.message.includes('fetch')) {
      errorMessage = 'Network error. Please check your internet connection.';
      errorCode = 'NETWORK_ERROR';
    } else if (error.message.includes('401')) {
      errorMessage = 'Authentication expired. Please sign in again.';
      errorCode = 'AUTH_EXPIRED';
    } else if (error.message.includes('413')) {
      errorMessage = 'Content too large to store.';
      errorCode = 'CONTENT_TOO_LARGE';
    }

    sendResponse({
      success: false,
      error: errorMessage,
      code: errorCode
    });
  }
}

// Handle content feedback recording for learning and improvement
async function handleRecordContentFeedback(data, sendResponse) {
  try {
    console.log('Recording content feedback:', data);
    
    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);
    
    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to record feedback.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/ai-content-feedback`;

    // Prepare request payload
    const requestPayload = {
      contentId: data.contentId,
      action: data.action,
      contextData: {
        ...data.contextData,
        userId: authData.userId,
        source: 'extension_feedback'
      }
    };

    console.log('Making content feedback request to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Feedback recording failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    console.log('Content feedback recorded successfully:', result);

    sendResponse({
      success: true,
      data: result.data,
      timestamp: result.timestamp
    });

  } catch (error) {
    console.error('Content feedback recording error:', error);
    
    sendResponse({
      success: false,
      error: error.message || 'Failed to record content feedback',
      code: 'FEEDBACK_RECORDING_FAILED'
    });
  }
}

// Handle successful pattern storage for learning
async function handleStoreSuccessfulPattern(data, sendResponse) {
  try {
    console.log('Storing successful pattern:', data);
    
    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);
    
    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to store patterns.'
      });
      return;
    }

    // Store pattern locally for immediate use
    const patternKey = `successful_pattern_${data.contentType}_${Date.now()}`;
    const patternData = {
      ...data.pattern,
      userId: authData.userId,
      storedAt: new Date().toISOString()
    };

    await chrome.storage.local.set({ [patternKey]: patternData });

    // Also send to dashboard for centralized learning
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/ai-content-storage`;

    const requestPayload = {
      action: 'store_pattern',
      contentType: data.contentType,
      pattern: patternData
    };

    try {
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authData.userToken}`,
          'X-Extension-Version': chrome.runtime.getManifest().version,
          'X-User-ID': authData.userId
        },
        body: JSON.stringify(requestPayload)
      });

      if (response.ok) {
        const result = await response.json();
        console.log('Pattern stored on dashboard:', result);
      } else {
        console.warn('Failed to store pattern on dashboard, kept locally');
      }
    } catch (networkError) {
      console.warn('Network error storing pattern on dashboard, kept locally:', networkError);
    }

    sendResponse({
      success: true,
      data: {
        patternId: patternKey,
        storedLocally: true,
        message: 'Successful pattern stored for future learning'
      }
    });

  } catch (error) {
    console.error('Pattern storage error:', error);
    
    sendResponse({
      success: false,
      error: error.message || 'Failed to store successful pattern',
      code: 'PATTERN_STORAGE_FAILED'
    });
  }
}

// Handle feedback loop implementation
async function handleImplementFeedbackLoop(sendResponse) {
  try {
    console.log('Implementing feedback loop for AI improvement');
    
    // Get authentication data
    const authData = await chrome.storage.sync.get(['userToken', 'userId', 'dashboardUrl']);
    
    if (!authData.userToken) {
      sendResponse({
        success: false,
        error: 'Authentication required. Please sign in to implement feedback loop.'
      });
      return;
    }

    // Get dashboard URL
    const dashboardUrl = authData.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    const apiUrl = `${dashboardUrl}/api/ai-content-storage`;

    // Prepare request payload
    const requestPayload = {
      action: 'feedback_loop'
    };

    console.log('Making feedback loop request to:', apiUrl);

    // Make API request to dashboard
    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.userToken}`,
        'X-Extension-Version': chrome.runtime.getManifest().version,
        'X-User-ID': authData.userId
      },
      body: JSON.stringify(requestPayload)
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      throw new Error(errorData.error || `Feedback loop implementation failed: ${response.status} ${response.statusText}`);
    }

    const result = await response.json();
    
    console.log('Feedback loop implemented successfully:', result);

    sendResponse({
      success: true,
      data: result.data,
      timestamp: result.timestamp
    });

  } catch (error) {
    console.error('Feedback loop implementation error:', error);
    
    sendResponse({
      success: false,
      error: error.message || 'Failed to implement feedback loop',
      code: 'FEEDBACK_LOOP_FAILED'
    });
  }
}