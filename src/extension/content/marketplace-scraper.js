/**
 * Marketplace Auto-Scraping Engine
 * Automatically scrapes competitor product data from Jumia marketplaces across all regions
 */

class MarketplaceScraper {
  constructor() {
    this.JUMIA_REGIONS = {
      'jumia.com.ng': { region: 'nigeria', currency: 'NGN', commission: 0.15, symbol: '₦' },
      'jumia.co.ke': { region: 'kenya', currency: 'KES', commission: 0.12, symbol: 'KSh' },
      'jumia.ug': { region: 'uganda', currency: 'UGX', commission: 0.12, symbol: 'USh' },
      'jumia.ci': { region: 'ivory-coast', currency: 'XOF', commission: 0.14, symbol: 'CFA' },
      'jumia.com.eg': { region: 'egypt', currency: 'EGP', commission: 0.13, symbol: 'E£' },
      'jumia.com.gh': { region: 'ghana', currency: 'GHS', commission: 0.13, symbol: 'GH₵' },
      'jumia.sn': { region: 'senegal', currency: 'XOF', commission: 0.14, symbol: 'CFA' },
      'jumia.ma': { region: 'morocco', currency: 'MAD', commission: 0.12, symbol: 'DH' },
      'jumia.com.dz': { region: 'algeria', currency: 'DZD', commission: 0.15, symbol: 'DA' }
    };

    this.currentRegion = this.detectRegion();
    this.isActive = false;
    this.scrapingSession = null;
    this.lastScrapeTime = 0;
    this.minDelay = 3000; // 3 seconds minimum delay
    this.maxDelay = 12000; // 12 seconds maximum delay
    this.settings = null;
  }

  /**
   * Detect current Jumia region based on domain
   */
  detectRegion() {
    const hostname = window.location.hostname;
    const regionData = this.JUMIA_REGIONS[hostname];
    
    if (regionData) {
      console.log(`[MarketplaceScraper] Detected region: ${regionData.region} (${hostname})`);
      return regionData;
    }
    
    // Fallback to Nigeria if domain not recognized
    console.warn(`[MarketplaceScraper] Unknown domain: ${hostname}, defaulting to Nigeria`);
    return this.JUMIA_REGIONS['jumia.com.ng'];
  }

  /**
   * Initialize marketplace scraping
   */
  async initialize() {
    if (this.isActive) return;

    this.isActive = true;
    console.log('[MarketplaceScraper] Initializing marketplace scraper...');

    // Load settings
    await this.loadSettings();

    // Start scraping session
    this.scrapingSession = {
      id: this.generateSessionId(),
      startTime: new Date(),
      itemsScraped: 0,
      errors: []
    };

    // Start invisible background scraping
    await this.startBackgroundScraping();
  }

  /**
   * Load extension settings
   */
  async loadSettings() {
    try {
      if (typeof chrome !== 'undefined' && chrome.storage) {
        const result = await chrome.storage.sync.get(['minimumRatingThreshold']);
        this.settings = {
          minimumRatingThreshold: result.minimumRatingThreshold || 0
        };
        console.log('[MarketplaceScraper] Settings loaded:', this.settings);
      } else {
        // Fallback for testing
        this.settings = { minimumRatingThreshold: 0 };
      }
    } catch (error) {
      console.error('[MarketplaceScraper] Error loading settings:', error);
      this.settings = { minimumRatingThreshold: 0 };
    }
  }

  /**
   * Start invisible background scraping
   */
  async startBackgroundScraping() {
    // Wait for page to fully load
    await this.waitForPageLoad();
    
    // Detect page type and scrape accordingly
    const pageType = this.detectPageType();
    
    switch (pageType) {
      case 'product-listing':
        await this.scrapeProductListing();
        break;
      case 'product-detail':
        await this.scrapeProductDetail();
        break;
      case 'search-results':
        await this.scrapeSearchResults();
        break;
      case 'category':
        await this.scrapeCategoryPage();
        break;
      default:
        console.log('[MarketplaceScraper] Page type not supported for scraping');
    }
  }

  /**
   * Detect the type of page we're on
   */
  detectPageType() {
    const url = window.location.href;
    const pathname = window.location.pathname;
    
    if (pathname.includes('/products/') || url.includes('/p/')) {
      return 'product-detail';
    } else if (url.includes('/catalog/') || pathname.includes('/catalog/')) {
      return 'product-listing';
    } else if (url.includes('?q=') || url.includes('/search')) {
      return 'search-results';
    } else if (pathname.includes('/category/') || pathname.includes('/c/')) {
      return 'category';
    }
    
    return 'unknown';
  }

  /**
   * Scrape product listing pages
   */
  async scrapeProductListing() {
    console.log('[MarketplaceScraper] Scraping product listing page...');
    
    const products = [];
    const productCards = this.findProductCards();
    
    for (const card of productCards) {
      try {
        const productData = await this.extractProductCardData(card);
        if (productData) {
          products.push(productData);
          this.scrapingSession.itemsScraped++;
        }
        
        // Human-like delay between products
        await this.randomDelay();
      } catch (error) {
        this.logError('Product card extraction failed', error);
      }
    }
    
    // Store scraped data
    await this.storeMarketplaceData(products);
    
    console.log(`[MarketplaceScraper] Scraped ${products.length} products from listing`);
  }

  /**
   * Find product cards on the page using multiple selectors
   */
  findProductCards() {
    const selectors = [
      '[data-catalog-id]',
      '.prd',
      '.product-item',
      '.catalog-product',
      '[data-product-id]',
      '.item-product',
      '.product-card'
    ];
    
    for (const selector of selectors) {
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        console.log(`[MarketplaceScraper] Found ${elements.length} products using selector: ${selector}`);
        return Array.from(elements);
      }
    }
    
    console.warn('[MarketplaceScraper] No product cards found');
    return [];
  }

  /**
   * Extract data from a product card
   */
  async extractProductCardData(card) {
    const averageRating = this.extractRating(card);
    const totalRatings = this.extractReviewCount(card);

    // Skip products without ratings or with zero ratings
    if (!averageRating || averageRating === 0) {
      console.log('[MarketplaceScraper] Skipping product without rating:', this.extractProductTitle(card));
      return null;
    }

    // Apply minimum rating threshold filter
    if (this.settings && averageRating < this.settings.minimumRatingThreshold) {
      console.log(`[MarketplaceScraper] Skipping product with rating ${averageRating} below threshold ${this.settings.minimumRatingThreshold}:`, this.extractProductTitle(card));
      return null;
    }

    const data = {
      id: this.extractProductId(card),
      title: this.extractProductTitle(card),
      originalPrice: this.extractOriginalPrice(card),
      discountedPrice: this.extractDiscountedPrice(card),
      discountPercentage: this.extractDiscountPercentage(card),
      currency: this.currentRegion.currency,
      averageRating: averageRating,
      totalRatings: totalRatings || 0,
      verifiedRating: averageRating, // Keep for backward compatibility
      reviewCount: totalRatings || 0, // Keep for backward compatibility
      flashSale: this.detectFlashSale(card),
      images: this.extractProductImages(card),
      productUrl: this.extractProductUrl(card),
      seller_info: {
        seller_name: this.extractSeller(card),
        seller_score: null,
        followers: null,
        shipping_speed: null,
        quality_score: null,
        customer_rating: null
      },
      availability: this.extractAvailability(card)
    };

    // Only return if we have essential data
    if (data.title && (data.originalPrice || data.discountedPrice)) {
      return data;
    }

    return null;
  }

  /**
   * Extract product ID from card
   */
  extractProductId(card) {
    const idSelectors = [
      '[data-catalog-id]',
      '[data-product-id]',
      '[data-id]'
    ];
    
    for (const selector of idSelectors) {
      const element = card.querySelector(selector);
      if (element) {
        return element.getAttribute(selector.slice(1, -1));
      }
    }
    
    // Fallback: extract from URL
    const link = card.querySelector('a[href*="/p/"]');
    if (link) {
      const match = link.href.match(/\/p\/([^\/\?]+)/);
      return match ? match[1] : null;
    }
    
    return null;
  }

  /**
   * Extract product title
   */
  extractProductTitle(card) {
    const titleSelectors = [
      '.name',
      '.title',
      '.product-title',
      '.prd-name',
      'h3',
      'h2',
      '[data-name]'
    ];
    
    for (const selector of titleSelectors) {
      const element = card.querySelector(selector);
      if (element && element.textContent.trim()) {
        return element.textContent.trim();
      }
    }
    
    return null;
  }

  /**
   * Extract original price
   */
  extractOriginalPrice(card) {
    const priceSelectors = [
      '.old',
      '.old-price',
      '.original-price',
      '.crossed-price',
      '.strike'
    ];
    
    for (const selector of priceSelectors) {
      const element = card.querySelector(selector);
      if (element) {
        return this.parsePrice(element.textContent);
      }
    }
    
    return null;
  }

  /**
   * Extract discounted/current price
   */
  extractDiscountedPrice(card) {
    const priceSelectors = [
      '.prc',
      '.price',
      '.current-price',
      '.sale-price',
      '.new-price'
    ];
    
    for (const selector of priceSelectors) {
      const element = card.querySelector(selector);
      if (element) {
        return this.parsePrice(element.textContent);
      }
    }
    
    return null;
  }

  /**
   * Extract discount percentage
   */
  extractDiscountPercentage(card) {
    const discountSelectors = [
      '.bdg._dsct',
      '.discount',
      '.discount-percentage',
      '.sale-flag'
    ];
    
    for (const selector of discountSelectors) {
      const element = card.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        const match = text.match(/(\d+)%/);
        return match ? parseInt(match[1]) : null;
      }
    }
    
    return null;
  }

  /**
   * Parse price from text
   */
  parsePrice(priceText) {
    if (!priceText) return null;
    
    // Remove currency symbols and spaces, keep only numbers and decimal points
    const cleanPrice = priceText.replace(/[^\d.,]/g, '');
    
    // Handle different decimal separators
    const normalizedPrice = cleanPrice.replace(/,/g, '.');
    
    const price = parseFloat(normalizedPrice);
    return isNaN(price) ? null : price;
  }

  /**
   * Extract product rating
   */
  extractRating(card) {
    const ratingSelectors = [
      '.stars',
      '.rating',
      '.star-rating',
      '[data-rating]'
    ];
    
    for (const selector of ratingSelectors) {
      const element = card.querySelector(selector);
      if (element) {
        // Try to extract from data attribute
        const dataRating = element.getAttribute('data-rating');
        if (dataRating) {
          return parseFloat(dataRating);
        }
        
        // Try to count filled stars
        const filledStars = element.querySelectorAll('.star.filled, .fa-star:not(.fa-star-o)');
        if (filledStars.length > 0) {
          return filledStars.length;
        }
        
        // Try to extract from text
        const ratingMatch = element.textContent.match(/(\d+\.?\d*)/);
        if (ratingMatch) {
          return parseFloat(ratingMatch[1]);
        }
      }
    }
    
    return null;
  }

  /**
   * Extract review count
   */
  extractReviewCount(card) {
    const reviewSelectors = [
      '.rev',
      '.reviews',
      '.review-count',
      '.rating-count'
    ];
    
    for (const selector of reviewSelectors) {
      const element = card.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        const match = text.match(/(\d+)/);
        return match ? parseInt(match[1]) : null;
      }
    }
    
    return null;
  }

  /**
   * Detect if product is on flash sale
   */
  detectFlashSale(card) {
    const flashSaleIndicators = [
      '.flash-sale',
      '.limited-time',
      '.flash-deal',
      '.hot-deal',
      '.special-offer'
    ];
    
    for (const selector of flashSaleIndicators) {
      if (card.querySelector(selector)) {
        return true;
      }
    }
    
    // Check for flash sale text
    const text = card.textContent.toLowerCase();
    return text.includes('flash') || text.includes('limited time') || text.includes('hot deal');
  }

  /**
   * Extract product images
   */
  extractProductImages(card) {
    const images = [];
    const imgElements = card.querySelectorAll('img');
    
    imgElements.forEach(img => {
      if (img.src && !img.src.includes('data:image')) {
        images.push(img.src);
      }
    });
    
    return images;
  }

  /**
   * Extract product URL
   */
  extractProductUrl(card) {
    const link = card.querySelector('a[href*="/p/"], a[href*="/products/"]');
    if (link) {
      return link.href;
    }
    return null;
  }

  /**
   * Extract seller information
   */
  extractSeller(card) {
    const sellerSelectors = [
      '.seller',
      '.store',
      '.vendor',
      '[data-seller]'
    ];
    
    for (const selector of sellerSelectors) {
      const element = card.querySelector(selector);
      if (element && element.textContent.trim()) {
        return element.textContent.trim();
      }
    }
    
    return null;
  }

  /**
   * Extract availability status
   */
  extractAvailability(card) {
    const availabilitySelectors = [
      '.availability',
      '.stock',
      '.in-stock',
      '.out-of-stock'
    ];
    
    for (const selector of availabilitySelectors) {
      const element = card.querySelector(selector);
      if (element) {
        const text = element.textContent.toLowerCase();
        if (text.includes('out of stock') || text.includes('unavailable')) {
          return 'out-of-stock';
        } else if (text.includes('in stock') || text.includes('available')) {
          return 'in-stock';
        }
      }
    }
    
    // Default to available if no explicit indication
    return 'available';
  }

  /**
   * Scrape detailed product page
   */
  async scrapeProductDetail() {
    console.log('[MarketplaceScraper] Scraping product detail page...');
    
    try {
      const productData = await this.extractDetailedProductData();
      if (productData) {
        await this.storeMarketplaceData([productData]);
        this.scrapingSession.itemsScraped++;
        console.log('[MarketplaceScraper] Scraped detailed product data');
      }
    } catch (error) {
      this.logError('Product detail extraction failed', error);
    }
  }

  /**
   * Extract detailed product data from product page
   */
  async extractDetailedProductData() {
    const averageRating = this.extractDetailRating();
    const totalRatings = this.extractDetailReviewCount();

    // Skip products without ratings or with zero ratings
    if (!averageRating || averageRating === 0) {
      console.log('[MarketplaceScraper] Skipping detailed product without rating:', this.extractDetailTitle());
      return null;
    }

    // Apply minimum rating threshold filter
    if (this.settings && averageRating < this.settings.minimumRatingThreshold) {
      console.log(`[MarketplaceScraper] Skipping detailed product with rating ${averageRating} below threshold ${this.settings.minimumRatingThreshold}:`, this.extractDetailTitle());
      return null;
    }

    const data = {
      id: this.extractDetailProductId(),
      title: this.extractDetailTitle(),
      originalPrice: this.extractDetailOriginalPrice(),
      discountedPrice: this.extractDetailDiscountedPrice(),
      discountPercentage: this.extractDetailDiscountPercentage(),
      currency: this.currentRegion.currency,
      averageRating: averageRating,
      totalRatings: totalRatings || 0,
      verifiedRating: averageRating, // Keep for backward compatibility
      reviewCount: totalRatings || 0, // Keep for backward compatibility
      flashSale: this.detectDetailFlashSale(),
      description: this.extractDescription(),
      specifications: this.extractSpecifications(),
      technicalSheet: this.extractTechnicalSheet(),
      mainFeatures: this.extractMainFeatures(),
      keyFeatures: this.extractKeyFeatures(),
      whatsInTheBox: this.extractWhatsInTheBox(),
      unitsRemaining: this.extractUnitsRemaining(),
      specialOffers: this.extractSpecialOffers(),
      reviews: await this.extractCustomerReviews(),
      images: this.extractDetailImages(),
      category: this.extractCategory(),
      seller_info: this.extractSellerInfo(),
      availability: this.extractDetailAvailability()
    };

    return data.title ? data : null;
  }

  // Detailed extraction methods would continue here...
  // Due to length constraints, I'll continue with the core structure

  /**
   * Wait for page to fully load
   */
  async waitForPageLoad() {
    return new Promise((resolve) => {
      if (document.readyState === 'complete') {
        resolve();
      } else {
        window.addEventListener('load', resolve);
      }
    });
  }

  /**
   * Generate random delay between requests
   */
  async randomDelay() {
    const delay = Math.random() * (this.maxDelay - this.minDelay) + this.minDelay;
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  /**
   * Store scraped marketplace data
   */
  async storeMarketplaceData(products) {
    const marketplaceData = {
      region: this.currentRegion.region,
      domain: window.location.hostname,
      products: products,
      scrapedAt: new Date(),
      sessionId: this.scrapingSession.id
    };
    
    // Send to background script for storage
    if (typeof chrome !== 'undefined' && chrome.runtime) {
      chrome.runtime.sendMessage({
        type: 'STORE_MARKETPLACE_DATA',
        data: marketplaceData
      });
    }
  }

  /**
   * Log scraping errors
   */
  logError(message, error) {
    console.error(`[MarketplaceScraper] ${message}:`, error);
    this.scrapingSession.errors.push({
      type: 'extraction_error',
      message: message,
      error: error.message,
      timestamp: new Date()
    });
  }

  /**
   * Generate unique session ID
   */
  generateSessionId() {
    return 'ms_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Extract product ID from detail page
   */
  extractDetailProductId() {
    // Try URL first
    const urlMatch = window.location.href.match(/\/p\/([^\/\?]+)/);
    if (urlMatch) return urlMatch[1];
    
    // Try data attributes
    const idSelectors = [
      '[data-catalog-id]',
      '[data-product-id]',
      '[data-id]'
    ];
    
    for (const selector of idSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        return element.getAttribute(selector.slice(1, -1));
      }
    }
    
    return null;
  }

  /**
   * Extract detailed product title
   */
  extractDetailTitle() {
    const titleSelectors = [
      'h1',
      '.product-title',
      '.name',
      '[data-name]',
      '.title'
    ];
    
    for (const selector of titleSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        return element.textContent.trim();
      }
    }
    
    return null;
  }

  /**
   * Extract detailed original price
   */
  extractDetailOriginalPrice() {
    const priceSelectors = [
      '.old',
      '.old-price',
      '.original-price',
      '.crossed-price',
      '.strike',
      '.was-price'
    ];
    
    for (const selector of priceSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        return this.parsePrice(element.textContent);
      }
    }
    
    return null;
  }

  /**
   * Extract detailed discounted price
   */
  extractDetailDiscountedPrice() {
    const priceSelectors = [
      '.prc',
      '.price',
      '.current-price',
      '.sale-price',
      '.new-price',
      '.now-price'
    ];
    
    for (const selector of priceSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        return this.parsePrice(element.textContent);
      }
    }
    
    return null;
  }

  /**
   * Extract detailed discount percentage
   */
  extractDetailDiscountPercentage() {
    const discountSelectors = [
      '.bdg._dsct',
      '.discount',
      '.discount-percentage',
      '.sale-flag',
      '.save-percentage'
    ];
    
    for (const selector of discountSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        const match = text.match(/(\d+)%/);
        return match ? parseInt(match[1]) : null;
      }
    }
    
    return null;
  }

  /**
   * Extract detailed rating
   */
  extractDetailRating() {
    const ratingSelectors = [
      '.stars',
      '.rating',
      '.star-rating',
      '[data-rating]',
      '.average-rating'
    ];
    
    for (const selector of ratingSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        // Try data attribute first
        const dataRating = element.getAttribute('data-rating');
        if (dataRating) {
          return parseFloat(dataRating);
        }
        
        // Try text content
        const ratingMatch = element.textContent.match(/(\d+\.?\d*)/);
        if (ratingMatch) {
          return parseFloat(ratingMatch[1]);
        }
      }
    }
    
    return null;
  }

  /**
   * Extract detailed review count
   */
  extractDetailReviewCount() {
    const reviewSelectors = [
      '.rev',
      '.reviews',
      '.review-count',
      '.rating-count',
      '.total-reviews'
    ];
    
    for (const selector of reviewSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        const match = text.match(/(\d+)/);
        return match ? parseInt(match[1]) : null;
      }
    }
    
    return null;
  }

  /**
   * Detect flash sale on detail page
   */
  detectDetailFlashSale() {
    const flashSaleSelectors = [
      '.flash-sale',
      '.limited-time',
      '.flash-deal',
      '.hot-deal',
      '.special-offer',
      '.countdown'
    ];
    
    for (const selector of flashSaleSelectors) {
      if (document.querySelector(selector)) {
        return true;
      }
    }
    
    // Check page text
    const bodyText = document.body.textContent.toLowerCase();
    return bodyText.includes('flash sale') ||
           bodyText.includes('limited time') ||
           bodyText.includes('hot deal') ||
           bodyText.includes('special offer');
  }

  /**
   * Extract product description
   */
  extractDescription() {
    const descriptionSelectors = [
      '.description',
      '.product-description',
      '.details',
      '.about-product',
      '.product-details'
    ];
    
    for (const selector of descriptionSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        return element.textContent.trim();
      }
    }
    
    return null;
  }

  /**
   * Extract product specifications
   */
  extractSpecifications() {
    const specifications = {};
    const specSelectors = [
      '.specifications',
      '.specs',
      '.product-specs',
      '.technical-details'
    ];
    
    for (const selector of specSelectors) {
      const specSection = document.querySelector(selector);
      if (specSection) {
        // Try to find key-value pairs
        const rows = specSection.querySelectorAll('tr, .spec-row, .specification-item');
        
        rows.forEach(row => {
          const key = row.querySelector('td:first-child, .spec-key, .key');
          const value = row.querySelector('td:last-child, .spec-value, .value');
          
          if (key && value && key.textContent.trim() && value.textContent.trim()) {
            specifications[key.textContent.trim()] = value.textContent.trim();
          }
        });
        
        if (Object.keys(specifications).length > 0) {
          break;
        }
      }
    }
    
    return specifications;
  }

  /**
   * Extract technical sheet information
   */
  extractTechnicalSheet() {
    const technicalSheet = {};
    const techSelectors = [
      '.technical-sheet',
      '.tech-specs',
      '.technical-details',
      '.product-specifications'
    ];
    
    for (const selector of techSelectors) {
      const techSection = document.querySelector(selector);
      if (techSection) {
        const items = techSection.querySelectorAll('li, .tech-item, .spec-item');
        
        items.forEach(item => {
          const text = item.textContent.trim();
          if (text.includes(':')) {
            const [key, ...valueParts] = text.split(':');
            technicalSheet[key.trim()] = valueParts.join(':').trim();
          }
        });
        
        if (Object.keys(technicalSheet).length > 0) {
          break;
        }
      }
    }
    
    return technicalSheet;
  }

  /**
   * Extract main features
   */
  extractMainFeatures() {
    const features = [];
    const featureSelectors = [
      '.main-features',
      '.key-features',
      '.product-features',
      '.highlights'
    ];
    
    for (const selector of featureSelectors) {
      const featureSection = document.querySelector(selector);
      if (featureSection) {
        const items = featureSection.querySelectorAll('li, .feature-item, .highlight-item');
        
        items.forEach(item => {
          const text = item.textContent.trim();
          if (text && !features.includes(text)) {
            features.push(text);
          }
        });
        
        if (features.length > 0) {
          break;
        }
      }
    }
    
    return features;
  }

  /**
   * Extract key features
   */
  extractKeyFeatures() {
    const keyFeatures = [];
    const keyFeatureSelectors = [
      '.key-features',
      '.important-features',
      '.main-benefits',
      '.product-highlights'
    ];
    
    for (const selector of keyFeatureSelectors) {
      const section = document.querySelector(selector);
      if (section) {
        const items = section.querySelectorAll('li, .feature, .benefit');
        
        items.forEach(item => {
          const text = item.textContent.trim();
          if (text && !keyFeatures.includes(text)) {
            keyFeatures.push(text);
          }
        });
        
        if (keyFeatures.length > 0) {
          break;
        }
      }
    }
    
    return keyFeatures;
  }

  /**
   * Extract what's in the box information
   */
  extractWhatsInTheBox() {
    const boxContents = [];
    const boxSelectors = [
      '.whats-in-the-box',
      '.box-contents',
      '.package-contents',
      '.included-items'
    ];
    
    for (const selector of boxSelectors) {
      const boxSection = document.querySelector(selector);
      if (boxSection) {
        const items = boxSection.querySelectorAll('li, .item, .content-item');
        
        items.forEach(item => {
          const text = item.textContent.trim();
          if (text && !boxContents.includes(text)) {
            boxContents.push(text);
          }
        });
        
        if (boxContents.length > 0) {
          break;
        }
      }
    }
    
    return boxContents;
  }

  /**
   * Extract units remaining
   */
  extractUnitsRemaining() {
    const stockSelectors = [
      '.units-remaining',
      '.stock-count',
      '.inventory-count',
      '.items-left'
    ];
    
    for (const selector of stockSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        const match = text.match(/(\d+)/);
        return match ? parseInt(match[1]) : null;
      }
    }
    
    // Check for stock indicators in text
    const bodyText = document.body.textContent;
    const stockMatch = bodyText.match(/(\d+)\s*(?:units?|items?|pieces?)\s*(?:left|remaining|in stock)/i);
    return stockMatch ? parseInt(stockMatch[1]) : null;
  }

  /**
   * Extract special offers
   */
  extractSpecialOffers() {
    const offers = [];
    const offerSelectors = [
      '.special-offers',
      '.promotions',
      '.deals',
      '.offers',
      '.festival-offers'
    ];
    
    for (const selector of offerSelectors) {
      const offerSection = document.querySelector(selector);
      if (offerSection) {
        const items = offerSection.querySelectorAll('li, .offer, .deal, .promotion');
        
        items.forEach(item => {
          const text = item.textContent.trim();
          if (text && !offers.includes(text)) {
            offers.push(text);
          }
        });
      }
    }
    
    // Look for Jumia Festival or special offer text
    const bodyText = document.body.textContent;
    if (bodyText.includes('Jumia Festival')) {
      offers.push('Jumia Festival Offer');
    }
    if (bodyText.includes('Free Delivery')) {
      offers.push('Free Delivery');
    }
    if (bodyText.includes('Express Delivery')) {
      offers.push('Express Delivery');
    }
    
    return offers;
  }

  /**
   * Extract customer reviews
   */
  async extractCustomerReviews() {
    const reviews = [];
    const reviewSelectors = [
      '.reviews',
      '.customer-reviews',
      '.product-reviews',
      '.review-list'
    ];
    
    for (const selector of reviewSelectors) {
      const reviewSection = document.querySelector(selector);
      if (reviewSection) {
        const reviewItems = reviewSection.querySelectorAll('.review, .review-item, .customer-review');
        
        reviewItems.forEach(item => {
          const review = this.extractSingleReview(item);
          if (review) {
            reviews.push(review);
          }
        });
        
        if (reviews.length > 0) {
          break;
        }
      }
    }
    
    return reviews.slice(0, 10); // Limit to first 10 reviews
  }

  /**
   * Extract single review data
   */
  extractSingleReview(reviewElement) {
    const rating = this.extractReviewRating(reviewElement);
    const comment = this.extractReviewComment(reviewElement);
    const verified = this.isVerifiedReview(reviewElement);
    const date = this.extractReviewDate(reviewElement);
    
    if (rating || comment) {
      return {
        rating: rating,
        comment: comment,
        verified: verified,
        date: date
      };
    }
    
    return null;
  }

  /**
   * Extract review rating
   */
  extractReviewRating(reviewElement) {
    const ratingElement = reviewElement.querySelector('.stars, .rating, .star-rating');
    if (ratingElement) {
      const filledStars = ratingElement.querySelectorAll('.filled, .fa-star:not(.fa-star-o)');
      return filledStars.length || null;
    }
    return null;
  }

  /**
   * Extract review comment
   */
  extractReviewComment(reviewElement) {
    const commentSelectors = [
      '.comment',
      '.review-text',
      '.review-content',
      '.feedback'
    ];
    
    for (const selector of commentSelectors) {
      const element = reviewElement.querySelector(selector);
      if (element && element.textContent.trim()) {
        return element.textContent.trim();
      }
    }
    
    return null;
  }

  /**
   * Check if review is verified
   */
  isVerifiedReview(reviewElement) {
    const verifiedIndicators = [
      '.verified',
      '.verified-purchase',
      '.confirmed-purchase'
    ];
    
    for (const selector of verifiedIndicators) {
      if (reviewElement.querySelector(selector)) {
        return true;
      }
    }
    
    const text = reviewElement.textContent.toLowerCase();
    return text.includes('verified') || text.includes('confirmed purchase');
  }

  /**
   * Extract review date
   */
  extractReviewDate(reviewElement) {
    const dateSelectors = [
      '.date',
      '.review-date',
      '.posted-date',
      '.timestamp'
    ];
    
    for (const selector of dateSelectors) {
      const element = reviewElement.querySelector(selector);
      if (element && element.textContent.trim()) {
        const dateText = element.textContent.trim();
        const date = new Date(dateText);
        return isNaN(date.getTime()) ? null : date;
      }
    }
    
    return null;
  }

  /**
   * Extract detailed product images
   */
  extractDetailImages() {
    const images = [];
    const imageSelectors = [
      '.product-images img',
      '.gallery img',
      '.image-gallery img',
      '.product-gallery img'
    ];
    
    for (const selector of imageSelectors) {
      const imgElements = document.querySelectorAll(selector);
      imgElements.forEach(img => {
        if (img.src && !img.src.includes('data:image') && !images.includes(img.src)) {
          images.push(img.src);
        }
      });
      
      if (images.length > 0) {
        break;
      }
    }
    
    return images;
  }

  /**
   * Extract product category
   */
  extractCategory() {
    const categorySelectors = [
      '.breadcrumb',
      '.category',
      '.product-category',
      '.navigation'
    ];
    
    for (const selector of categorySelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const links = element.querySelectorAll('a');
        if (links.length > 1) {
          // Return the last category (most specific)
          return links[links.length - 1].textContent.trim();
        }
      }
    }
    
    return null;
  }

  /**
   * Extract detailed seller information
   */
  extractDetailSeller() {
    const sellerSelectors = [
      '.seller',
      '.store',
      '.vendor',
      '.sold-by',
      '[data-seller]'
    ];

    for (const selector of sellerSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        return element.textContent.trim();
      }
    }

    return null;
  }

  /**
   * Extract seller information object
   */
  extractSellerInfo() {
    const sellerInfo = {};

    // Extract seller name
    sellerInfo.seller_name = this.extractDetailSeller();

    // Extract seller score (performance percentage)
    const scoreSelectors = [
      '.seller-score',
      '.performance-score',
      '.seller-rating-score',
      '[data-seller-score]',
      '.seller-performance'
    ];

    for (const selector of scoreSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        const match = text.match(/(\d+(?:\.\d+)?)%/);
        if (match) {
          sellerInfo.seller_score = match[1] + '%';
          break;
        }
      }
    }

    // Extract followers count
    const followersSelectors = [
      '.followers',
      '.seller-followers',
      '.follower-count',
      '[data-followers]',
      '.followers-count'
    ];

    for (const selector of followersSelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.trim();
        const match = text.match(/(\d+(?:,\d{3})*)/);
        if (match) {
          sellerInfo.followers = parseInt(match[1].replace(/,/g, ''));
          break;
        }
      }
    }

    // Extract shipping speed rating
    const shippingSelectors = [
      '.shipping-speed',
      '.delivery-rating',
      '.shipping-rating',
      '.seller-shipping',
      '[data-shipping-speed]'
    ];

    for (const selector of shippingSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        sellerInfo.shipping_speed = element.textContent.trim();
        break;
      }
    }

    // Extract quality score
    const qualitySelectors = [
      '.quality-score',
      '.product-quality',
      '.seller-quality',
      '.quality-rating',
      '[data-quality-score]'
    ];

    for (const selector of qualitySelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        sellerInfo.quality_score = element.textContent.trim();
        break;
      }
    }

    // Extract customer rating
    const customerRatingSelectors = [
      '.customer-rating',
      '.seller-customer-rating',
      '.customer-satisfaction',
      '.seller-rating',
      '[data-customer-rating]'
    ];

    for (const selector of customerRatingSelectors) {
      const element = document.querySelector(selector);
      if (element && element.textContent.trim()) {
        sellerInfo.customer_rating = element.textContent.trim();
        break;
      }
    }

    // Set null for missing fields
    if (!sellerInfo.seller_score) sellerInfo.seller_score = null;
    if (!sellerInfo.followers) sellerInfo.followers = null;
    if (!sellerInfo.shipping_speed) sellerInfo.shipping_speed = null;
    if (!sellerInfo.quality_score) sellerInfo.quality_score = null;
    if (!sellerInfo.customer_rating) sellerInfo.customer_rating = null;

    return sellerInfo;
  }

  /**
   * Extract detailed availability
   */
  extractDetailAvailability() {
    const availabilitySelectors = [
      '.availability',
      '.stock-status',
      '.in-stock',
      '.out-of-stock'
    ];
    
    for (const selector of availabilitySelectors) {
      const element = document.querySelector(selector);
      if (element) {
        const text = element.textContent.toLowerCase();
        if (text.includes('out of stock') || text.includes('unavailable')) {
          return 'out-of-stock';
        } else if (text.includes('in stock') || text.includes('available')) {
          return 'in-stock';
        }
      }
    }
    
    return 'available';
  }

  /**
   * Scrape search results page
   */
  async scrapeSearchResults() {
    console.log('[MarketplaceScraper] Scraping search results page...');
    await this.scrapeProductListing(); // Same logic as product listing
  }

  /**
   * Scrape category page
   */
  async scrapeCategoryPage() {
    console.log('[MarketplaceScraper] Scraping category page...');
    await this.scrapeProductListing(); // Same logic as product listing
  }

  /**
   * Stop scraping session
   */
  stop() {
    this.isActive = false;
    if (this.scrapingSession) {
      this.scrapingSession.endTime = new Date();
      console.log(`[MarketplaceScraper] Session ended. Scraped ${this.scrapingSession.itemsScraped} items`);
    }
  }

  /**
   * Get scraping session status
   */
  getSessionStatus() {
    return {
      isActive: this.isActive,
      session: this.scrapingSession,
      region: this.currentRegion
    };
  }
}

// Initialize marketplace scraper when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeMarketplaceScraper);
} else {
  initializeMarketplaceScraper();
}

async function initializeMarketplaceScraper() {
  // Only initialize on Jumia domains
  const hostname = window.location.hostname;
  const isJumiaDomain = Object.keys(new MarketplaceScraper().JUMIA_REGIONS).includes(hostname);
  
  if (isJumiaDomain) {
    const scraper = new MarketplaceScraper();
    await scraper.initialize();
    
    // Make scraper available globally for testing
    window.marketplaceScraper = scraper;
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = MarketplaceScraper;
}