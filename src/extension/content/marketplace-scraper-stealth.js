/**
 * Stealth Marketplace Scraper for Jumia
 * Enhanced version with advanced anti-detection capabilities
 * Automatically scrapes competitor product data with invisible stealth operations
 */

class StealthMarketplaceScraper {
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
    this.stealthCoordinator = null;
    this.scrapingSession = null;
    this.invisibleMode = true;
    this.lastScrapeTime = 0;
    
    // Stealth configuration
    this.stealthConfig = {
      enabled: true,
      invisibleMode: true,
      behaviorSimulation: true,
      sessionRotation: true,
      maxRetries: 3,
      cacheEnabled: true
    };
    
    this.initializeStealth();
  }

  /**
   * Initialize stealth anti-detection system
   */
  async initializeStealth() {
    try {
      // Load stealth coordinator
      if (typeof StealthCoordinator !== 'undefined') {
        this.stealthCoordinator = new StealthCoordinator();
        await this.stealthCoordinator.initialize();
        console.log('[StealthMarketplaceScraper] Stealth system initialized');
      } else {
        console.warn('[StealthMarketplaceScraper] Stealth system not available, using basic mode');
      }
    } catch (error) {
      console.error('[StealthMarketplaceScraper] Stealth initialization failed:', error);
    }
  }

  /**
   * Detect current Jumia region based on domain
   */
  detectRegion() {
    const hostname = window.location.hostname;
    const regionData = this.JUMIA_REGIONS[hostname];
    
    if (regionData) {
      console.log(`[StealthMarketplaceScraper] Detected region: ${regionData.region} (${hostname})`);
      return regionData;
    }
    
    // Fallback to Nigeria if domain not recognized
    console.warn(`[StealthMarketplaceScraper] Unknown domain: ${hostname}, defaulting to Nigeria`);
    return this.JUMIA_REGIONS['jumia.com.ng'];
  }

  /**
   * Initialize invisible marketplace scraping
   */
  async initialize() {
    if (this.isActive) return;
    
    this.isActive = true;
    
    // Start stealth operations
    if (this.stealthCoordinator) {
      await this.stealthCoordinator.startStealth({
        behaviorType: this.getCurrentBehaviorType(),
        invisibleMode: this.invisibleMode
      });
    }
    
    // Create scraping session
    this.scrapingSession = {
      id: this.generateSessionId(),
      startTime: new Date(),
      itemsScraped: 0,
      errors: [],
      stealthStatus: 'active'
    };

    console.log('[StealthMarketplaceScraper] Invisible scraping initialized');
    
    // Start completely invisible background scraping
    await this.startInvisibleScraping();
  }

  /**
   * Start completely invisible background scraping
   */
  async startInvisibleScraping() {
    try {
      // Wait for page to stabilize
      await this.waitForPageStabilization();
      
      // Simulate human reading behavior before scraping
      if (this.stealthCoordinator) {
        await this.stealthCoordinator.behaviorSimulator.simulateHumanBehavior('reading');
      }
      
      // Detect page type and scrape accordingly
      const pageType = this.detectPageType();
      
      switch (pageType) {
        case 'product-listing':
          await this.invisibleScrapeProductListing();
          break;
        case 'product-detail':
          await this.invisibleScrapeProductDetail();
          break;
        case 'search-results':
          await this.invisibleScrapeSearchResults();
          break;
        case 'category':
          await this.invisibleScrapeCategoryPage();
          break;
        default:
          // Even on unsupported pages, collect basic data
          await this.collectBasicPageData();
      }
      
    } catch (error) {
      await this.handleStealthError(error);
    }
  }

  /**
   * Get current behavior type based on page context
   */
  getCurrentBehaviorType() {
    const url = window.location.href.toLowerCase();
    
    if (url.includes('search') || url.includes('category')) {
      return 'browsing';
    } else if (url.includes('product') || url.includes('/p/')) {
      return 'reading';
    } else if (url.includes('compare')) {
      return 'comparing';
    } else {
      return 'browsing';
    }
  }

  /**
   * Wait for page stabilization with stealth timing
   */
  async waitForPageStabilization() {
    // Wait for DOM to be ready
    await this.waitForDOMReady();
    
    // Additional wait to simulate human page load time
    const humanDelay = 1500 + Math.random() * 2000; // 1.5-3.5 seconds
    await this.sleep(humanDelay);
    
    // Wait for any dynamic content to load
    await this.waitForDynamicContent();
  }

  /**
   * Wait for DOM to be ready
   */
  async waitForDOMReady() {
    return new Promise((resolve) => {
      if (document.readyState === 'complete') {
        resolve();
      } else {
        const handler = () => {
          if (document.readyState === 'complete') {
            document.removeEventListener('readystatechange', handler);
            resolve();
          }
        };
        document.addEventListener('readystatechange', handler);
      }
    });
  }

  /**
   * Wait for dynamic content to load
   */
  async waitForDynamicContent() {
    return new Promise((resolve) => {
      let attempts = 0;
      const maxAttempts = 10;
      
      const checkContent = () => {
        attempts++;
        
        // Look for common dynamic content indicators
        const hasProducts = document.querySelectorAll('[data-catalog-id], .prd, .product-item').length > 0;
        const hasLoadingIndicators = document.querySelectorAll('.loading, .spinner, .skeleton').length > 0;
        
        if (hasProducts && !hasLoadingIndicators) {
          resolve();
        } else if (attempts >= maxAttempts) {
          resolve(); // Give up after max attempts
        } else {
          setTimeout(checkContent, 500);
        }
      };
      
      checkContent();
    });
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
   * Invisible scrape product listing pages
   */
  async invisibleScrapeProductListing() {
    console.log('[StealthMarketplaceScraper] Invisibly scraping product listing...');
    
    const products = [];
    const productCards = await this.findProductCardsWithStealth();
    
    for (let i = 0; i < productCards.length; i++) {
      try {
        // Simulate human-like progression through products
        if (this.stealthCoordinator) {
          await this.stealthCoordinator.behaviorSimulator.simulateHumanBehavior('browsing');
        }
        
        const productData = await this.extractProductCardDataWithStealth(productCards[i]);
        if (productData) {
          products.push(productData);
          this.scrapingSession.itemsScraped++;
        }
        
        // Intelligent delay between products
        await this.calculateStealthDelay();
        
      } catch (error) {
        await this.handleStealthError(error, 'product_card_extraction');
      }
    }
    
    // Store scraped data invisibly
    await this.invisibleStoreData(products);
    
    console.log(`[StealthMarketplaceScraper] Invisibly scraped ${products.length} products`);
  }

  /**
   * Find product cards with stealth techniques
   */
  async findProductCardsWithStealth() {
    const selectors = [
      '[data-catalog-id]',
      '.prd',
      '.product-item',
      '.catalog-product',
      '[data-product-id]',
      '.item-product',
      '.product-card'
    ];
    
    // Try selectors with stealth delays
    for (const selector of selectors) {
      await this.sleep(100 + Math.random() * 200); // Small random delay
      
      const elements = document.querySelectorAll(selector);
      if (elements.length > 0) {
        console.log(`[StealthMarketplaceScraper] Found ${elements.length} products using selector: ${selector}`);
        return Array.from(elements);
      }
    }
    
    // Fallback: use MutationObserver to wait for dynamic content
    return await this.waitForProductCards();
  }

  /**
   * Wait for product cards to appear using MutationObserver
   */
  async waitForProductCards() {
    return new Promise((resolve) => {
      const observer = new MutationObserver((mutations) => {
        for (const mutation of mutations) {
          if (mutation.type === 'childList') {
            const products = document.querySelectorAll('[data-catalog-id], .prd, .product-item');
            if (products.length > 0) {
              observer.disconnect();
              resolve(Array.from(products));
              return;
            }
          }
        }
      });
      
      observer.observe(document.body, {
        childList: true,
        subtree: true
      });
      
      // Timeout after 10 seconds
      setTimeout(() => {
        observer.disconnect();
        resolve([]);
      }, 10000);
    });
  }

  /**
   * Extract product card data with stealth techniques
   */
  async extractProductCardDataWithStealth(card) {
    // Simulate human-like examination of the product
    if (this.stealthCoordinator) {
      // Simulate mouse hover over the card
      const rect = card.getBoundingClientRect();
      this.stealthCoordinator.behaviorSimulator.recordMousePosition(
        rect.left + rect.width / 2,
        rect.top + rect.height / 2
      );
    }
    
    const data = {
      id: await this.extractWithRetry(() => this.extractProductId(card)),
      title: await this.extractWithRetry(() => this.extractProductTitle(card)),
      originalPrice: await this.extractWithRetry(() => this.extractOriginalPrice(card)),
      discountedPrice: await this.extractWithRetry(() => this.extractDiscountedPrice(card)),
      discountPercentage: await this.extractWithRetry(() => this.extractDiscountPercentage(card)),
      currency: this.currentRegion.currency,
      verifiedRating: await this.extractWithRetry(() => this.extractRating(card)),
      reviewCount: await this.extractWithRetry(() => this.extractReviewCount(card)),
      flashSale: await this.extractWithRetry(() => this.detectFlashSale(card)),
      images: await this.extractWithRetry(() => this.extractProductImages(card)),
      productUrl: await this.extractWithRetry(() => this.extractProductUrl(card)),
      seller_info: {
        seller_name: await this.extractWithRetry(() => this.extractSeller(card)),
        seller_score: null,
        followers: null,
        shipping_speed: null,
        quality_score: null,
        customer_rating: null
      },
      availability: await this.extractWithRetry(() => this.extractAvailability(card)),
      scrapedAt: new Date(),
      sessionId: this.scrapingSession.id
    };
    
    // Only return if we have essential data
    if (data.title && (data.originalPrice || data.discountedPrice)) {
      return data;
    }
    
    return null;
  }

  /**
   * Extract data with retry mechanism for stealth
   */
  async extractWithRetry(extractFunction, maxRetries = 2) {
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const result = extractFunction();
        if (result !== null && result !== undefined) {
          return result;
        }
      } catch (error) {
        if (attempt === maxRetries) {
          console.warn('[StealthMarketplaceScraper] Extraction failed after retries:', error);
        }
      }
      
      // Small delay between retries
      if (attempt < maxRetries) {
        await this.sleep(100 + Math.random() * 200);
      }
    }
    
    return null;
  }

  /**
   * Calculate intelligent stealth delay
   */
  async calculateStealthDelay() {
    if (this.stealthCoordinator) {
      // Use anti-detection service for intelligent delays
      const delay = this.stealthCoordinator.antiDetectionService.calculateIntelligentDelay(
        window.location.hostname,
        'scraping'
      );
      await this.sleep(delay);
    } else {
      // Fallback to random delay
      const delay = 3000 + Math.random() * 9000; // 3-12 seconds
      await this.sleep(delay);
    }
  }

  /**
   * Invisible scrape product detail page
   */
  async invisibleScrapeProductDetail() {
    console.log('[StealthMarketplaceScraper] Invisibly scraping product detail...');
    
    try {
      // Simulate human reading behavior
      if (this.stealthCoordinator) {
        await this.stealthCoordinator.behaviorSimulator.simulateHumanBehavior('reading');
      }
      
      const productData = await this.extractDetailedProductDataWithStealth();
      if (productData) {
        await this.invisibleStoreData([productData]);
        this.scrapingSession.itemsScraped++;
        console.log('[StealthMarketplaceScraper] Invisibly scraped detailed product data');
      }
    } catch (error) {
      await this.handleStealthError(error, 'product_detail_extraction');
    }
  }

  /**
   * Extract detailed product data with stealth
   */
  async extractDetailedProductDataWithStealth() {
    // Simulate human scrolling through the page
    if (this.stealthCoordinator) {
      await this.stealthCoordinator.behaviorSimulator.simulateNaturalScrolling();
    }
    
    const data = {
      id: await this.extractWithRetry(() => this.extractDetailProductId()),
      title: await this.extractWithRetry(() => this.extractDetailTitle()),
      originalPrice: await this.extractWithRetry(() => this.extractDetailOriginalPrice()),
      discountedPrice: await this.extractWithRetry(() => this.extractDetailDiscountedPrice()),
      discountPercentage: await this.extractWithRetry(() => this.extractDetailDiscountPercentage()),
      currency: this.currentRegion.currency,
      verifiedRating: await this.extractWithRetry(() => this.extractDetailRating()),
      reviewCount: await this.extractWithRetry(() => this.extractDetailReviewCount()),
      flashSale: await this.extractWithRetry(() => this.detectDetailFlashSale()),
      description: await this.extractWithRetry(() => this.extractDescription()),
      specifications: await this.extractWithRetry(() => this.extractSpecifications()),
      technicalSheet: await this.extractWithRetry(() => this.extractTechnicalSheet()),
      mainFeatures: await this.extractWithRetry(() => this.extractMainFeatures()),
      keyFeatures: await this.extractWithRetry(() => this.extractKeyFeatures()),
      whatsInTheBox: await this.extractWithRetry(() => this.extractWhatsInTheBox()),
      unitsRemaining: await this.extractWithRetry(() => this.extractUnitsRemaining()),
      specialOffers: await this.extractWithRetry(() => this.extractSpecialOffers()),
      reviews: await this.extractCustomerReviewsWithStealth(),
      images: await this.extractWithRetry(() => this.extractDetailImages()),
      category: await this.extractWithRetry(() => this.extractCategory()),
      seller_info: await this.extractWithRetry(() => this.extractSellerInfo()),
      availability: await this.extractWithRetry(() => this.extractDetailAvailability()),
      scrapedAt: new Date(),
      sessionId: this.scrapingSession.id
    };
    
    return data.title ? data : null;
  }

  /**
   * Extract customer reviews with stealth
   */
  async extractCustomerReviewsWithStealth() {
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
        // Simulate scrolling to reviews section
        reviewSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
        await this.sleep(1000 + Math.random() * 2000);
        
        const reviewItems = reviewSection.querySelectorAll('.review, .review-item, .customer-review');
        
        for (let i = 0; i < Math.min(reviewItems.length, 5); i++) { // Limit to 5 reviews
          const review = await this.extractSingleReviewWithStealth(reviewItems[i]);
          if (review) {
            reviews.push(review);
          }
          
          // Small delay between review extractions
          await this.sleep(200 + Math.random() * 300);
        }
        
        if (reviews.length > 0) {
          break;
        }
      }
    }
    
    return reviews;
  }

  /**
   * Extract single review with stealth
   */
  async extractSingleReviewWithStealth(reviewElement) {
    const rating = await this.extractWithRetry(() => this.extractReviewRating(reviewElement));
    const comment = await this.extractWithRetry(() => this.extractReviewComment(reviewElement));
    const verified = await this.extractWithRetry(() => this.isVerifiedReview(reviewElement));
    const date = await this.extractWithRetry(() => this.extractReviewDate(reviewElement));
    
    if (rating || comment) {
      return {
        rating: rating || 0,
        comment: comment || '',
        verified: verified || false,
        date: date || new Date()
      };
    }
    
    return null;
  }

  /**
   * Collect basic page data even on unsupported pages
   */
  async collectBasicPageData() {
    const basicData = {
      url: window.location.href,
      title: document.title,
      pageType: 'unknown',
      region: this.currentRegion.region,
      scrapedAt: new Date(),
      sessionId: this.scrapingSession.id
    };
    
    await this.invisibleStoreData([basicData]);
  }

  /**
   * Handle stealth errors with graceful degradation
   */
  async handleStealthError(error, context = 'general') {
    console.error(`[StealthMarketplaceScraper] Stealth error in ${context}:`, error);
    
    this.scrapingSession.errors.push({
      type: 'stealth_error',
      context: context,
      message: error.message,
      timestamp: new Date()
    });
    
    // Check if this is a detection-related error
    if (error.message.includes('rate limit') || 
        error.message.includes('blocked') || 
        error.message.includes('captcha')) {
      
      if (this.stealthCoordinator) {
        await this.stealthCoordinator.handleDetection(error, window.location.href);
      }
      
      // Switch to more cautious behavior
      this.scrapingSession.stealthStatus = 'detected';
      
      // Longer delay before continuing
      await this.sleep(30000 + Math.random() * 30000); // 30-60 seconds
    }
  }

  /**
   * Invisibly store scraped data
   */
  async invisibleStoreData(data) {
    if (!data || data.length === 0) return;
    
    const marketplaceData = {
      region: this.currentRegion.region,
      domain: window.location.hostname,
      products: data,
      scrapedAt: new Date(),
      sessionId: this.scrapingSession.id,
      stealthMode: true
    };
    
    try {
      // Send to background script for invisible storage
      if (typeof chrome !== 'undefined' && chrome.runtime) {
        chrome.runtime.sendMessage({
          type: 'STORE_MARKETPLACE_DATA_STEALTH',
          data: marketplaceData,
          invisible: true
        });
      }
      
      // Also cache locally for stealth coordinator
      if (this.stealthCoordinator) {
        await this.stealthCoordinator.antiDetectionService.setCachedData(
          `marketplace_${window.location.hostname}_${Date.now()}`,
          JSON.stringify(marketplaceData)
        );
      }
      
    } catch (error) {
      console.error('[StealthMarketplaceScraper] Failed to store data invisibly:', error);
    }
  }

  /**
   * Get stealth scraping status
   */
  getStealthStatus() {
    return {
      isActive: this.isActive,
      invisibleMode: this.invisibleMode,
      session: this.scrapingSession,
      stealthCoordinator: this.stealthCoordinator ? this.stealthCoordinator.getStealthStatus() : null,
      region: this.currentRegion,
      lastScrapeTime: this.lastScrapeTime
    };
  }

  /**
   * Update stealth configuration
   */
  updateStealthConfig(newConfig) {
    this.stealthConfig = { ...this.stealthConfig, ...newConfig };
    
    if (this.stealthCoordinator) {
      this.stealthCoordinator.updateConfig(newConfig);
    }
    
    console.log('[StealthMarketplaceScraper] Stealth configuration updated');
  }

  /**
   * Sleep utility function
   */
  sleep(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Generate unique session ID
   */
  generateSessionId() {
    return 'sms_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }

  /**
   * Stop stealth scraping
   */
  stop() {
    this.isActive = false;
    
    if (this.stealthCoordinator) {
      this.stealthCoordinator.stopStealth();
    }
    
    if (this.scrapingSession) {
      this.scrapingSession.endTime = new Date();
      this.scrapingSession.stealthStatus = 'stopped';
    }
    
    console.log('[StealthMarketplaceScraper] Stealth scraping stopped');
  }

  /**
   * Destroy stealth scraper
   */
  destroy() {
    this.stop();
    
    if (this.stealthCoordinator) {
      this.stealthCoordinator.destroy();
    }
    
    console.log('[StealthMarketplaceScraper] Stealth scraper destroyed');
  }

  // Include all the extraction methods from the original scraper
  // (These would be the same as in the original marketplace-scraper.js)
  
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
    
    const link = card.querySelector('a[href*="/p/"]');
    if (link) {
      const match = link.href.match(/\/p\/([^\/\?]+)/);
      return match ? match[1] : null;
    }
    
    return null;
  }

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

  parsePrice(priceText) {
    if (!priceText) return null;
    
    const cleanPrice = priceText.replace(/[^\d.,]/g, '');
    const normalizedPrice = cleanPrice.replace(/,/g, '.');
    const price = parseFloat(normalizedPrice);
    return isNaN(price) ? null : price;
  }

  // Additional extraction methods would continue here...
  // (Include all methods from the original scraper)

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
}

// Initialize stealth marketplace scraper when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeStealthMarketplaceScraper);
} else {
  initializeStealthMarketplaceScraper();
}

async function initializeStealthMarketplaceScraper() {
  // Only initialize on Jumia domains
  const hostname = window.location.hostname;
  const scraper = new StealthMarketplaceScraper();
  const isJumiaDomain = Object.keys(scraper.JUMIA_REGIONS).includes(hostname);
  
  if (isJumiaDomain) {
    await scraper.initialize();
    
    // Make scraper available globally for testing
    window.stealthMarketplaceScraper = scraper;
  }
}

// Export for testing
if (typeof module !== 'undefined' && module.exports) {
  module.exports = StealthMarketplaceScraper;
}