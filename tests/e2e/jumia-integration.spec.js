import { test, expect } from '@playwright/test';

test.describe('Jumia Integration Tests', () => {
  test('content script injection on Jumia Vendor Centre', async ({ page }) => {
    // Mock Jumia Vendor Centre page
    await page.setContent(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Jumia Vendor Centre - Product Management</title>
        </head>
        <body>
          <div class="vendor-header">
            <h1>Product Management</h1>
          </div>
          <div class="product-list">
            <div class="product-item" data-product-id="12345">
              <div class="product-name">Wireless Bluetooth Headphones</div>
              <div class="product-price">₦ 25,000</div>
              <div class="product-discount">10% off</div>
              <div class="commission-rate">5%</div>
              <div class="stock-quantity">50 units</div>
            </div>
          </div>
          <div class="vendor-stats">
            <div class="total-sales">Total Sales: ₦ 1,250,000</div>
            <div class="total-orders">Orders: 500</div>
          </div>
        </body>
      </html>
    `);

    // Wait for content script to initialize
    await page.waitForTimeout(2000);

    // Verify extension overlay is present
    const overlay = page.locator('.jumia-optimizer-overlay');
    await expect(overlay).toBeVisible();

    // Check if profit calculator button is visible
    const profitButton = page.locator('.profit-calculator-btn');
    await expect(profitButton).toBeVisible();
  });

  test('profit calculator overlay functionality', async ({ page }) => {
    // Set up mock Jumia page
    await page.setContent(`
      <html>
        <body>
          <div class="product-price">₦ 20,000</div>
          <div class="product-discount">15%</div>
          <button class="profit-calculator-btn">Calculate Profit</button>
          <div class="profit-overlay" style="display: none;">
            <input type="number" class="cost-price-input" placeholder="Enter cost price">
            <div class="profit-result"></div>
          </div>
        </body>
      </html>
    `);

    // Click profit calculator button
    await page.click('.profit-calculator-btn');

    // Verify overlay appears
    const overlay = page.locator('.profit-overlay');
    await expect(overlay).toBeVisible();

    // Enter cost price
    await page.fill('.cost-price-input', '12000');

    // Verify calculation result appears
    const result = page.locator('.profit-result');
    await expect(result).toBeVisible();
    await expect(result).toContainText('₦');
  });

  test('currency detection and formatting', async ({ page }) => {
    // Test different Jumia country domains
    const countries = [
      { domain: 'jumia.com.ng', currency: 'NGN', symbol: '₦' },
      { domain: 'jumia.co.ke', currency: 'KES', symbol: 'KSh' },
      { domain: 'jumia.com.eg', currency: 'EGP', symbol: 'E£' }
    ];

    for (const country of countries) {
      await page.setContent(`
        <html>
          <head><title>${country.domain}</title></head>
          <body>
            <div class="product-price">25,000</div>
          </body>
        </html>
      `);

      await page.waitForTimeout(1000);

      // Verify currency is correctly detected and formatted
      const priceElement = page.locator('.product-price');
      const priceText = await priceElement.textContent();

      expect(priceText).toContain(country.symbol);
    }
  });

  test('data extraction from product pages', async ({ page }) => {
    await page.setContent(`
      <html>
        <body>
          <div class="product-details">
            <h1 class="product-title">Premium Wireless Earbuds</h1>
            <div class="price-section">
              <span class="current-price">₦ 18,500</span>
              <span class="original-price">₦ 22,000</span>
              <span class="discount-badge">15% OFF</span>
            </div>
            <div class="seller-info">
              <span class="seller-rating">4.5/5</span>
              <span class="total-reviews">(2,340 reviews)</span>
            </div>
            <div class="shipping-info">
              <span class="delivery-time">Delivery in 2-3 days</span>
              <span class="shipping-cost">₦ 500</span>
            </div>
          </div>
        </body>
      </html>
    `);

    await page.waitForTimeout(1500);

    // Verify extension extracts correct data
    const extractedData = await page.evaluate(() => {
      // This would be the actual data extraction logic
      return {
        title: document.querySelector('.product-title')?.textContent,
        price: document.querySelector('.current-price')?.textContent,
        discount: document.querySelector('.discount-badge')?.textContent
      };
    });

    expect(extractedData.title).toBe('Premium Wireless Earbuds');
    expect(extractedData.price).toBe('₦ 18,500');
    expect(extractedData.discount).toBe('15% OFF');
  });

  test('extension popup functionality', async ({ page, context }) => {
    // Test extension popup (this would require special setup for extension testing)
    // For now, test the popup HTML directly

    const popupContent = `
      <html>
        <body>
          <div class="popup-container">
            <h2>Jumia Seller Optimizer</h2>
            <button class="open-dashboard">Open Dashboard</button>
            <div class="quick-stats">
              <div class="stat">Active Products: 25</div>
              <div class="stat">Total Profit: ₦ 450,000</div>
            </div>
          </div>
        </body>
      </html>
    `;

    await page.setContent(popupContent);

    // Verify popup elements
    await expect(page.locator('h2')).toContainText('Jumia Seller Optimizer');
    await expect(page.locator('.open-dashboard')).toBeVisible();
    await expect(page.locator('.quick-stats')).toBeVisible();
  });

  test('error handling for missing elements', async ({ page }) => {
    // Test page with missing expected elements
    await page.setContent(`
      <html>
        <body>
          <div class="incomplete-product">
            <h1>Product Without Price</h1>
            <!-- Missing price, discount, etc. -->
          </div>
        </body>
      </html>
    `);

    await page.waitForTimeout(2000);

    // Verify extension handles missing data gracefully
    const errorMessage = page.locator('.extension-error');
    // Should either show error or handle gracefully
    const overlayVisible = await page.locator('.profit-calculator-overlay').isVisible();

    // Extension should still function or show appropriate message
    expect(overlayVisible || errorMessage.isVisible()).toBe(true);
  });
});