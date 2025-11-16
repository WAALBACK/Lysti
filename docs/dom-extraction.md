# DOM Data Extraction

This document describes how the Jumia Seller Optimizer extension extracts product data from Jumia Vendor Centre pages.

## Overview

The content script automatically detects and extracts product information from the DOM using a robust selector-based approach that handles various page layouts and dynamic content.

## Extracted Data Fields

### Price Information
- **Current Price**: The selling price of the product
- **Original Price**: The original/crossed-out price (if on sale)
- **Discount Percentage**: The discount amount as a percentage

### Product Details
- **Product Name**: The title/name of the product
- **SKU**: Product identifier/model number
- **Availability**: Stock status (In Stock, Out of Stock, etc.)
- **Category**: Product category from breadcrumbs

### Business Data
- **Commission**: Platform commission percentage
- **URL**: Current page URL
- **Timestamp**: When the data was extracted

## Extraction Strategy

### Selector-Based Approach
The extension uses multiple CSS selectors for each data field to handle different page layouts:

```javascript
const priceSelectors = [
  '[data-testid*="price"]',    // Modern data attributes
  '[class*="price"]',          // Class-based selectors
  '[id*="price"]',             // ID-based selectors
  '.price-current',            // Specific class names
  '.current-price',
  '.selling-price'
];
```

### Fallback Mechanism
- Tries multiple selectors in order of reliability
- Handles missing elements gracefully
- Returns `null` for unavailable data rather than throwing errors

### Data Validation
- Numeric values are parsed and validated
- Text content is trimmed and cleaned
- Invalid or empty values are filtered out

## Error Handling

### DOM Query Errors
- Catches and logs selector errors
- Continues processing other fields if one fails
- Provides meaningful error messages for debugging

### Missing Elements
- Gracefully handles missing DOM elements
- Returns `null` for unavailable data
- Doesn't break the extraction process

### Dynamic Content
- Monitors for DOM changes
- Re-extracts data when page content updates
- Handles single-page application navigation

## Performance Considerations

### Efficient Querying
- Uses `querySelector` for single elements
- Uses `querySelectorAll` only when needed
- Caches results to avoid repeated queries

### Change Detection
- Only updates data when significant changes occur
- Ignores minor fluctuations (< 0.01 for prices)
- Compares key fields to determine if update is needed

### Memory Management
- Cleans up intervals on page unload
- Removes event listeners properly
- Avoids memory leaks in long-running pages

## Testing

### Unit Tests
- Tests each extraction function individually
- Mocks DOM elements for consistent testing
- Covers error scenarios and edge cases

### Integration Tests
- Tests complete extraction workflow
- Validates data format and structure
- Ensures proper error handling

### Browser Testing
- Tests on actual Jumia pages
- Validates across different browsers
- Checks for layout changes and updates

## Debugging

### Development Mode
When running on localhost, the extension exposes debug functions:

```javascript
// Access debug functions in browser console
window.jumiaOptimizerDebug.extractProductData();
window.jumiaOptimizerDebug.getCurrentProductData();
window.jumiaOptimizerDebug.extractPrice();
```

### Logging
- Comprehensive console logging for development
- Error tracking for production issues
- Performance metrics for optimization

## Maintenance

### Selector Updates
- Monitor Jumia page changes
- Update selectors when layouts change
- Add new selectors for better coverage

### Data Format Changes
- Handle new data fields as they appear
- Maintain backward compatibility
- Update validation rules as needed

### Performance Optimization
- Profile extraction performance
- Optimize selector efficiency
- Reduce DOM queries where possible