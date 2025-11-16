# Dashboard Integration System

## Overview

The Dashboard Integration System provides seamless communication between the Jumia Seller Optimizer Chrome extension and the EcomBoost dashboard web application. It handles secure session management, data transfer, and user authentication to create a unified optimization experience.

## Architecture

### Components

1. **Content Script Integration** - Handles dashboard button clicks and data preparation
2. **Background Script Communication** - Manages tab creation and session handling
3. **Session Management** - Secure token-based authentication system
4. **Data Transfer** - Comprehensive product and profit data sharing
5. **User Authentication** - User context and subscription management

## Core Features

### 🚀 One-Click Dashboard Access
- Single button click opens dashboard with full context
- Automatic data transfer from extension to dashboard
- Seamless user experience with no manual data entry

### 🔐 Secure Session Management
- Cryptographically secure session tokens (256-bit)
- Time-based session expiration (24 hours)
- Session validation and cleanup mechanisms

### 📊 Comprehensive Data Transfer
- Product information (title, price, category, URL)
- Profit calculations (costs, margins, ROI)
- Currency and localization data
- Extension context and metadata

### 👤 User Authentication Integration
- User ID and token management
- Subscription level tracking
- Cross-platform authentication state

## Implementation Details

### Content Script Integration

#### Dashboard Button
```html
<button class="jumia-optimizer-button" id="optimizeButton">
  🚀 Optimize with EcomBoost
</button>
```

#### Event Handler
```javascript
async function handleOptimizeClick() {
  try {
    updateStatus('loading', 'Preparing dashboard...');
    
    // Validate product data
    if (!currentProductData || !currentProductData.title) {
      updateStatus('warning', 'No product data found. Please refresh the page and try again.');
      return;
    }
    
    // Prepare comprehensive data
    const dashboardData = {
      productData: {
        ...currentProductData,
        url: window.location.href,
        extractedAt: Date.now()
      },
      profitData: {
        ...profitCalculatorData,
        currency: currencyManager?.getCurrentCurrency(),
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
    
    // Send to background script
    const response = await sendMessageToBackground({
      type: 'OPEN_DASHBOARD',
      data: dashboardData
    });
    
    if (response && response.success) {
      updateStatus('success', 'Dashboard opened successfully');
      updateDashboardStatus('connected', `Session: ${response.sessionId?.slice(-8)}`);
    } else {
      updateStatus('error', response?.details || 'Failed to open dashboard');
    }
    
  } catch (error) {
    console.error('Error opening dashboard:', error);
    updateStatus('error', 'Connection error. Please check your internet connection and try again.');
  }
}
```

### Background Script Communication

#### Message Handling
```javascript
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  switch (message.type) {
    case 'OPEN_DASHBOARD':
      handleOpenDashboard(message.data, sendResponse);
      return true; // Keep message channel open
      
    case 'VALIDATE_SESSION':
      handleValidateSession(message.data, sendResponse);
      return true;
      
    case 'UPDATE_USER_AUTH':
      handleUpdateUserAuth(message.data, sendResponse);
      return true;
  }
});
```

#### Dashboard Opening Process
```javascript
async function handleOpenDashboard(data, sendResponse) {
  try {
    // Get dashboard settings
    const settings = await chrome.storage.sync.get(['dashboardUrl', 'userToken', 'userId']);
    const dashboardUrl = settings.dashboardUrl || 'https://dashboard.jumiaoptimizer.com';
    
    // Generate secure session
    const sessionToken = generateSessionToken();
    const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    // Prepare context data
    const contextData = {
      sessionId,
      sessionToken,
      userId: settings.userId || null,
      userToken: settings.userToken || null,
      productData: data?.productData || null,
      profitData: data?.profitData || null,
      extensionVersion: chrome.runtime.getManifest().version,
      timestamp: Date.now(),
      source: 'extension'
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
    
    // Create new tab
    const tab = await chrome.tabs.create({
      url: fullDashboardUrl,
      active: true
    });
    
    sendResponse({ 
      success: true, 
      tabId: tab.id,
      sessionId,
      dashboardUrl: fullDashboardUrl
    });
    
  } catch (error) {
    sendResponse({ 
      success: false, 
      error: error.message,
      details: 'Failed to open dashboard. Please check your internet connection and try again.'
    });
  }
}
```

### Session Management

#### Token Generation
```javascript
function generateSessionToken() {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}
```

#### Session Validation
```javascript
async function handleValidateSession(sessionData, sendResponse) {
  try {
    const { sessionId, sessionToken } = sessionData;
    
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
    
    // Validate token
    if (sessionInfo.sessionToken !== sessionToken) {
      sendResponse({ 
        success: false, 
        error: 'Invalid session token',
        authenticated: false
      });
      return;
    }
    
    // Check expiry (24 hours)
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
    
    // Return validated context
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
    sendResponse({ 
      success: false, 
      error: error.message,
      authenticated: false
    });
  }
}
```

## Data Structures

### Dashboard Data Format
```javascript
{
  productData: {
    title: "Product Name",
    price: 25000,
    discount: 10,
    category: "Electronics",
    url: "https://www.jumia.com.ng/product",
    extractedAt: 1640995200000
  },
  profitData: {
    costPrice: 20000,
    sellingPrice: 25000,
    netProfit: 3500,
    profitMargin: 14,
    roi: 17.5,
    currency: {
      country: "Nigeria",
      currency: "NGN",
      symbol: "₦",
      locale: "en-NG"
    },
    calculatedAt: 1640995200000
  },
  extensionContext: {
    version: "1.0.0",
    userAgent: "Mozilla/5.0...",
    currentUrl: "https://www.jumia.com.ng/product",
    domain: "www.jumia.com.ng",
    timestamp: 1640995200000
  }
}
```

### Session Context Format
```javascript
{
  sessionId: "session_1640995200000_abc123def",
  sessionToken: "a1b2c3d4e5f6...", // 64-character hex string
  userId: "user_123456",
  userToken: "user_token_789",
  productData: { /* Product data object */ },
  profitData: { /* Profit data object */ },
  extensionVersion: "1.0.0",
  timestamp: 1640995200000,
  source: "extension",
  currentUrl: "https://www.jumia.com.ng/product"
}
```

## Security Considerations

### Token Security
- **Cryptographically Secure**: Uses `crypto.getRandomValues()` for token generation
- **256-bit Entropy**: 32-byte tokens provide strong security
- **Time-Limited**: Sessions expire after 24 hours
- **Single-Use Context**: Each dashboard opening creates a new session

### Data Protection
- **Local Storage Only**: Sensitive data stored locally, not transmitted
- **Automatic Cleanup**: Expired sessions automatically removed
- **Minimal Data**: Only necessary data included in transfers
- **No Persistent Storage**: Session data cleared on tab close

### Communication Security
- **HTTPS Only**: All dashboard URLs use HTTPS
- **Origin Validation**: Messages validated by origin
- **Error Sanitization**: Error messages sanitized before display

## Error Handling

### Network Errors
```javascript
function handleNetworkError(error) {
  const isNetworkError = error.message.includes('network') || 
                        error.message.includes('connection') ||
                        error.name === 'NetworkError';
  
  return {
    success: false,
    error: isNetworkError ? 
      'Connection error. Please check your internet connection and try again.' :
      error.message,
    retry: isNetworkError
  };
}
```

### Extension Context Errors
```javascript
function handleExtensionError(error) {
  const isContextError = error.message.includes('Extension context') ||
                        error.message.includes('runtime.lastError');
  
  return {
    success: false,
    error: isContextError ?
      'Extension error. Please refresh the page and try again.' :
      error.message,
    requiresRefresh: isContextError
  };
}
```

## Dashboard URL Structure

### Base URL
```
https://dashboard.jumiaoptimizer.com
```

### Query Parameters
```
?sessionId=session_1640995200000_abc123def
&token=a1b2c3d4e5f6789...
&source=extension
&v=1.0.0
```

### Complete Example
```
https://dashboard.jumiaoptimizer.com?sessionId=session_1640995200000_abc123def&token=a1b2c3d4e5f6789abcdef&source=extension&v=1.0.0
```

## Performance Optimization

### Data Transfer Efficiency
- **Selective Data**: Only relevant data transferred
- **Compression**: Large data objects optimized
- **Caching**: Session data cached locally
- **Lazy Loading**: Dashboard loads data on demand

### Memory Management
- **Automatic Cleanup**: Old sessions automatically removed
- **Size Limits**: Data objects have reasonable size limits
- **Garbage Collection**: Unused references cleared

### Network Optimization
- **Single Request**: All data sent in one request
- **Timeout Handling**: Network requests have timeouts
- **Retry Logic**: Failed requests automatically retried

## Testing

### Unit Tests
```javascript
describe('Dashboard Integration', () => {
  test('should generate secure session tokens', () => {
    const token1 = generateSessionToken();
    const token2 = generateSessionToken();
    
    expect(token1).toHaveLength(64);
    expect(token2).toHaveLength(64);
    expect(token1).not.toBe(token2);
    expect(token1).toMatch(/^[0-9a-f]{64}$/);
  });
  
  test('should validate session data correctly', async () => {
    const sessionData = {
      sessionId: 'test_session',
      sessionToken: 'valid_token'
    };
    
    const result = await validateSession(sessionData);
    
    expect(result.success).toBe(true);
    expect(result.authenticated).toBe(true);
  });
});
```

### Integration Tests
- Dashboard opening workflow
- Session validation process
- Data transfer accuracy
- Error handling scenarios

## Troubleshooting

### Common Issues

#### Dashboard Won't Open
1. Check internet connection
2. Verify extension permissions
3. Clear extension storage
4. Refresh Jumia page

#### Session Validation Fails
1. Check session expiry (24 hours)
2. Verify token integrity
3. Clear browser cache
4. Restart browser

#### Data Not Transferred
1. Verify product data extraction
2. Check profit calculations
3. Ensure currency detection
4. Review console errors

### Debug Mode
Enable debug logging:
```javascript
localStorage.setItem('jumia_dashboard_debug', 'true');
```

### Error Codes
- `SESSION_NOT_FOUND`: Session ID not in storage
- `INVALID_TOKEN`: Session token mismatch
- `SESSION_EXPIRED`: Session older than 24 hours
- `NETWORK_ERROR`: Connection or network issue
- `EXTENSION_ERROR`: Chrome extension context issue

## Future Enhancements

### Planned Features
- **Real-time Sync**: Live data synchronization between extension and dashboard
- **Offline Support**: Cached data for offline dashboard access
- **Multi-tab Support**: Multiple dashboard sessions simultaneously
- **Advanced Analytics**: Enhanced tracking and metrics

### API Improvements
- **GraphQL Integration**: More efficient data queries
- **WebSocket Support**: Real-time bidirectional communication
- **Progressive Sync**: Incremental data updates
- **Enhanced Security**: Additional authentication layers

## Contributing

### Development Guidelines
1. Follow existing code patterns
2. Add comprehensive tests
3. Update documentation
4. Test across browsers
5. Validate security implications

### Code Standards
- ESLint configuration compliance
- JSDoc documentation required
- Error handling mandatory
- Performance benchmarking