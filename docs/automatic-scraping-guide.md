# Automatic Scraping Guide - Jumia Seller Optimizer

## Overview

The Jumia Seller Optimizer Chrome extension now automatically scrapes data from both Jumia vendor center and marketplace pages across all 9 supported country domains. This document explains how the automatic scraping system works and how to use it effectively.

## Supported Domains

The extension automatically scrapes from the following domains:

### Vendor Center Domains
- **Main**: https://vendorcenter.jumia.com/
- **Country-specific vendor hubs**:
  - Nigeria: https://vendorhub.jumia.com.ng/
  - Kenya: https://vendorhub.jumia.co.ke/
  - Uganda: https://vendorhub.jumia.ug/
  - Ivory Coast: https://vendorhub.jumia.ci/
  - Egypt: https://vendorhub.jumia.com.eg/
  - Ghana: https://vendorhub.jumia.com.gh/
  - Senegal: https://vendorhub.jumia.sn/
  - Morocco: https://vendorhub.jumia.ma/
  - Algeria: https://vendorhub.jumia.com.dz/

### Marketplace Domains
- Nigeria: https://www.jumia.com.ng/
- Kenya: https://www.jumia.co.ke/
- Uganda: https://www.jumia.ug/
- Ivory Coast: https://www.jumia.ci/
- Egypt: https://www.jumia.com.eg/
- Ghana: https://www.jumia.com.gh/
- Senegal: https://www.jumia.sn/
- Morocco: https://www.jumia.ma/
- Algeria: https://www.jumia.com.dz/

## How Automatic Scraping Works

### 1. Page Detection
When you visit any Jumia page, the extension automatically:
- Detects the page type (vendor center vs marketplace)
- Identifies the country domain
- Determines the specific page context (product, search, category, etc.)

### 2. Data Extraction

#### On Vendor Center Pages:
- **Dashboard metrics**: Sales, orders, revenue
- **Product management**: Inventory levels, pricing
- **Commission rates**: Category-specific fees
- **Performance analytics**: Conversion rates, views

#### On Marketplace Pages:
- **Product pages**: 
  - Title, price, discount
  - Seller information
  - Ratings and reviews
  - Stock availability
  - Product specifications
  - Related products
  
- **Search/Category pages**:
  - Product listings
  - Competitor prices
  - Discount percentages
  - Seller names
  - Ratings

- **Seller pages**:
  - Seller profile
  - Product catalog
  - Ratings and reviews
  - Location information

### 3. Automatic Features

#### Real-time Monitoring
- The extension monitors pages every 10 seconds for new content
- Detects dynamic content loading (infinite scroll, AJAX updates)
- Tracks URL changes in single-page applications

#### Smart Caching
- Scraped data is cached for 30 minutes
- Reduces redundant scraping
- Improves performance

#### Background Sync
- Data automatically syncs to the dashboard
- Competitor data is sent for analysis
- Historical data is preserved for trends

## User Interface

### On Vendor Center Pages
- Full overlay panel appears (similar to vidIQ)
- Shows profit calculator
- Displays competitor analysis
- Provides optimization recommendations

### On Marketplace Pages
- Minimal indicator in bottom-right corner
- Shows "Jumia Optimizer Active" with pulse animation
- Click to view scraping statistics

## Data Flow

```mermaid
graph TD
    A[User visits Jumia page] --> B{Page Type?}
    B -->|Vendor Center| C[Show Full Overlay]
    B -->|Marketplace| D[Show Indicator]
    
    C --> E[Extract Vendor Data]
    D --> F[Extract Marketplace Data]
    
    E --> G[Background Script]
    F --> G
    
    G --> H[Local Storage]
    G --> I[Dashboard Sync]
    G --> J[Competitor Analysis]
    
    I --> K[AI Recommendations]
    J --> K
    K --> L[User Dashboard]
```

## Scraped Data Structure

### Product Data
```javascript
{
  type: 'product',
  url: 'https://www.jumia.com.ng/product-url',
  domain: 'jumia.com.ng',
  countryCode: 'ng',
  currency: '₦',
  timestamp: 1234567890,
  data: {
    title: 'Product Name',
    price: 5000,
    originalPrice: 6000,
    discount: '17%',
    rating: 4.5,
    reviewCount: 234,
    seller: 'Seller Name',
    availability: 'In Stock',
    sku: 'SKU123',
    brand: 'Brand Name',
    category: 'Electronics > Phones',
    images: ['url1', 'url2'],
    description: 'Product description...',
    specifications: {
      'Color': 'Black',
      'Size': 'Large'
    },
    relatedProducts: [...]
  }
}
```

### Listing Data
```javascript
{
  type: 'listing',
  url: 'https://www.jumia.com.ng/catalog/...',
  domain: 'jumia.com.ng',
  countryCode: 'ng',
  currency: '₦',
  timestamp: 1234567890,
  data: {
    products: [
      {
        title: 'Product 1',
        price: 3000,
        image: 'image-url',
        url: 'product-url',
        rating: 4.2,
        discount: '10%'
      },
      // ... more products
    ],
    totalResults: 500,
    currentPage: 1,
    totalPages: 20
  }
}
```

## Privacy & Performance

### Data Privacy
- All scraping happens locally in your browser
- Data is only sent to your configured dashboard
- No third-party access to scraped data
- Secure HTTPS communication only

### Performance Optimization
- Efficient DOM queries
- Debounced scraping operations
- Memory-efficient caching
- Automatic cleanup of old data

## Configuration

### Enable/Disable Scraping
The extension can be toggled on/off through:
1. Extension popup menu
2. Keyboard shortcut (Ctrl+Shift+J)
3. Extension settings page

### Country-Specific Settings
Each country domain has optimized selectors for:
- Currency symbols
- Language variations (English, French, Arabic)
- Page structure differences

## Troubleshooting

### Extension Not Scraping
1. Check if extension is enabled
2. Verify you're on a supported domain
3. Check browser console for errors
4. Ensure page has fully loaded

### Missing Data
1. Some pages may have different structures
2. Dynamic content may load after initial scrape
3. Wait 10 seconds for automatic re-scrape

### Performance Issues
1. Clear extension cache (in settings)
2. Reduce scraping frequency
3. Disable on non-essential pages

## API Integration

The scraped data can be accessed programmatically:

### From Content Scripts
```javascript
// Listen for scraped data events
window.addEventListener('jumiaDataScraped', (event) => {
  const data = event.detail;
  console.log('Scraped data:', data);
});
```

### From Background Script
```javascript
// Get marketplace statistics
chrome.runtime.sendMessage({
  type: 'GET_MARKETPLACE_STATS'
}, (response) => {
  console.log('Stats:', response);
});
```

### Dashboard Integration
Scraped data automatically syncs to the dashboard API:
- Endpoint: `/api/sync/competitor`
- Method: POST
- Authentication: Bearer token
- Frequency: Real-time

## Best Practices

1. **Regular Monitoring**: Keep the extension active while browsing Jumia
2. **Competitor Analysis**: Visit competitor product pages for automatic analysis
3. **Bulk Scraping**: Browse category pages to collect multiple competitor data points
4. **Data Validation**: Verify scraped data accuracy periodically
5. **Performance**: Close unnecessary tabs to optimize scraping performance

## Updates & Maintenance

The extension automatically updates its scraping patterns to handle:
- Jumia website structure changes
- New page layouts
- Additional data fields
- Country-specific variations

## Support

For issues or questions about automatic scraping:
1. Check the browser console for error messages
2. Review this documentation
3. Contact support with specific domain and page URL
4. Include screenshots of any issues

## Changelog

### Version 1.0.0
- Initial release with automatic scraping
- Support for all 9 Jumia country domains
- Vendor center and marketplace scraping
- Real-time data synchronization
- Competitor analysis integration
- Smart caching system
- Background sync to dashboard