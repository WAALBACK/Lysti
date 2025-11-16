// Unit tests for overlay UI functionality
// Run with: npm test tests/overlay.test.js

/**
 * @jest-environment jsdom
 */

// Mock Chrome APIs
global.chrome = {
  runtime: {
    sendMessage: jest.fn(),
    onMessage: {
      addListener: jest.fn()
    },
    lastError: null
  }
};

describe('Overlay UI Functionality', () => {
  let contentScript;
  
  beforeEach(() => {
    // Reset DOM
    document.body.innerHTML = '';
    
    // Reset window location
    delete window.location;
    window.location = { href: 'https://localhost/test', hostname: 'localhost' };
    
    // Reset global state
    window.jumiaOptimizerInjected = false;
    
    // Load content script
    const fs = require('fs');
    const path = require('path');
    const contentScriptPath = path.join(__dirname, '../content/content.js');
    const contentScriptCode = fs.readFileSync(contentScriptPath, 'utf8');
    
    // Execute content script in test environment
    eval(contentScriptCode);
    
    // Access debug functions
    contentScript = window.jumiaOptimizerDebug;
    
    // Set up test product data
    contentScript.extractProductData();
  });
  
  afterEach(() => {
    jest.clearAllMocks();
    // Clean up any created overlays
    const overlay = document.querySelector('.jumia-optimizer-overlay');
    if (overlay) overlay.remove();
    const toggle = document.querySelector('.jumia-optimizer-toggle');
    if (toggle) toggle.remove();
  });
  
  describe('Overlay Creation', () => {
    test('should create overlay elements when showOverlay is called', () => {
      // Initially no overlay should exist
      expect(document.querySelector('.jumia-optimizer-overlay')).toBeNull();
      
      // Show overlay
      contentScript.showOverlay();
      
      // Check if overlay elements are created
      const overlay = document.querySelector('.jumia-optimizer-overlay');
      const toggleButton = document.querySelector('.jumia-optimizer-toggle');
      
      expect(overlay).toBeTruthy();
      expect(toggleButton).toBeTruthy();
      expect(overlay.classList.contains('visible')).toBe(true);
    });
    
    test('should create overlay with correct structure', () => {
      contentScript.showOverlay();
      
      const overlay = document.querySelector('.jumia-optimizer-overlay');
      
      // Check for main sections
      expect(overlay.querySelector('.jumia-optimizer-header')).toBeTruthy();
      expect(overlay.querySelector('.jumia-optimizer-content')).toBeTruthy();
      expect(overlay.querySelector('#productName')).toBeTruthy();
      expect(overlay.querySelector('#costPriceInput')).toBeTruthy();
      expect(overlay.querySelector('#optimizeButton')).toBeTruthy();
      expect(overlay.querySelector('#profitResults')).toBeTruthy();
    });
  });
  
  describe('Overlay Visibility', () => {
    test('should toggle overlay visibility', () => {
      const overlay = document.querySelector('.jumia-optimizer-overlay');
      
      // Initially hidden
      expect(overlay?.classList.contains('visible')).toBeFalsy();
      
      // Show overlay
      contentScript.showOverlay();
      expect(document.querySelector('.jumia-optimizer-overlay').classList.contains('visible')).toBe(true);
      
      // Hide overlay
      contentScript.hideOverlay();
      expect(document.querySelector('.jumia-optimizer-overlay').classList.contains('visible')).toBe(false);
    });
    
    test('should toggle overlay with toggleOverlay function', () => {
      // First toggle should show
      contentScript.toggleOverlay();
      expect(document.querySelector('.jumia-optimizer-overlay').classList.contains('visible')).toBe(true);
      
      // Second toggle should hide
      contentScript.toggleOverlay();
      expect(document.querySelector('.jumia-optimizer-overlay').classList.contains('visible')).toBe(false);
    });
  });
  
  describe('Profit Calculation', () => {
    beforeEach(() => {
      // Set up mock product data
      document.body.innerHTML = `
        <h1>Test Product</h1>
        <div class="price-current">₦10,000.00</div>
        <div class="commission-rate">5%</div>
      `;
      
      contentScript.extractProductData();
      contentScript.showOverlay();
    });
    
    test('should calculate profit correctly', () => {
      const costPrice = 7000;
      
      contentScript.calculateProfit(costPrice);
      
      const profitData = contentScript.getProfitCalculatorData();
      
      // Expected calculations:
      // Selling price: 10,000
      // Commission (5%): 500
      // Net revenue: 9,500
      // Profit: 9,500 - 7,000 = 2,500
      // Margin: (2,500 / 9,500) * 100 = 26.32%
      // ROI: (2,500 / 7,000) * 100 = 35.71%
      
      expect(profitData.costPrice).toBe(7000);
      expect(profitData.profit).toBeCloseTo(2500, 0);
      expect(profitData.margin).toBeCloseTo(26.32, 1);
      expect(profitData.roi).toBeCloseTo(35.71, 1);
      expect(profitData.commissionAmount).toBe(500);
      expect(profitData.netRevenue).toBe(9500);
    });
    
    test('should handle zero cost price', () => {
      contentScript.calculateProfit(0);
      
      const profitData = contentScript.getProfitCalculatorData();
      
      expect(profitData.costPrice).toBe(0);
      expect(profitData.profit).toBe(9500); // Net revenue when cost is 0
      expect(profitData.margin).toBe(100); // 100% margin when cost is 0
      expect(profitData.roi).toBe(0); // ROI is 0 when cost is 0
    });
    
    test('should calculate breakeven price correctly', () => {
      const costPrice = 8000;
      
      contentScript.calculateProfit(costPrice);
      
      const profitData = contentScript.getProfitCalculatorData();
      
      // Breakeven = cost / (1 - commission%)
      // Breakeven = 8000 / (1 - 0.05) = 8000 / 0.95 = 8421.05
      expect(profitData.breakeven).toBeCloseTo(8421.05, 1);
    });
    
    test('should handle negative profit (loss)', () => {
      const costPrice = 12000; // Higher than net revenue
      
      contentScript.calculateProfit(costPrice);
      
      const profitData = contentScript.getProfitCalculatorData();
      
      expect(profitData.profit).toBe(-2500); // 9500 - 12000
      expect(profitData.margin).toBeCloseTo(-26.32, 1);
      expect(profitData.roi).toBeCloseTo(-20.83, 1);
    });
  });
  
  describe('Data Updates', () => {
    test('should update overlay when product data changes', () => {
      contentScript.showOverlay();
      
      // Set initial product data
      document.body.innerHTML = `
        <h1>Initial Product</h1>
        <div class="price-current">₦5,000.00</div>
      `;
      
      contentScript.extractProductData();
      contentScript.updateOverlayData();
      
      const productNameElement = document.querySelector('#productName');
      const priceElement = document.querySelector('#currentPrice');
      
      expect(productNameElement.textContent).toBe('Initial Product');
      expect(priceElement.textContent).toBe('₦5,000.00');
      
      // Change product data
      document.body.innerHTML = `
        <h1>Updated Product</h1>
        <div class="price-current">₦8,000.00</div>
      `;
      
      contentScript.extractProductData();
      contentScript.updateOverlayData();
      
      expect(productNameElement.textContent).toBe('Updated Product');
      expect(priceElement.textContent).toBe('₦8,000.00');
    });
  });
  
  describe('Event Handling', () => {
    test('should handle cost price input changes', () => {
      // Set up product data
      document.body.innerHTML = `
        <div class="price-current">₦10,000.00</div>
        <div class="commission-rate">5%</div>
      `;
      
      contentScript.extractProductData();
      contentScript.showOverlay();
      
      const costPriceInput = document.querySelector('#costPriceInput');
      
      // Simulate user input
      costPriceInput.value = '6000';
      costPriceInput.dispatchEvent(new Event('input'));
      
      // Check if profit was calculated
      const profitElement = document.querySelector('#profitPerUnit');
      expect(profitElement.textContent).not.toBe('₦0.00');
      
      const profitData = contentScript.getProfitCalculatorData();
      expect(profitData.costPrice).toBe(6000);
    });
    
    test('should handle refresh button click', () => {
      contentScript.showOverlay();
      
      const refreshButton = document.querySelector('#refreshDataButton');
      const extractDataSpy = jest.spyOn(contentScript, 'extractProductData');
      
      refreshButton.click();
      
      expect(extractDataSpy).toHaveBeenCalled();
    });
  });
  
  describe('Currency Formatting', () => {
    test('should format currency correctly', () => {
      contentScript.showOverlay();
      
      // Test various amounts
      document.body.innerHTML = `
        <div class="price-current">₦1234567.89</div>
      `;
      
      contentScript.extractProductData();
      contentScript.updateOverlayData();
      
      const priceElement = document.querySelector('#currentPrice');
      expect(priceElement.textContent).toBe('₦1,234,567.89');
    });
    
    test('should handle null and invalid amounts', () => {
      contentScript.showOverlay();
      
      document.body.innerHTML = '<div>No price data</div>';
      
      contentScript.extractProductData();
      contentScript.updateOverlayData();
      
      const priceElement = document.querySelector('#currentPrice');
      expect(priceElement.textContent).toBe('-');
    });
  });
  
  describe('Status Updates', () => {
    test('should update status based on profitability', () => {
      document.body.innerHTML = `
        <div class="price-current">₦10,000.00</div>
        <div class="commission-rate">5%</div>
      `;
      
      contentScript.extractProductData();
      contentScript.showOverlay();
      
      // Profitable scenario
      contentScript.calculateProfit(6000);
      
      const statusDot = document.querySelector('#statusDot');
      const statusText = document.querySelector('#statusText');
      
      expect(statusDot.classList.contains('status-success')).toBe(true);
      expect(statusText.textContent).toContain('Profitable');
      
      // Loss scenario
      contentScript.calculateProfit(12000);
      
      expect(statusDot.classList.contains('status-error')).toBe(true);
      expect(statusText.textContent).toContain('Loss');
    });
  });
});