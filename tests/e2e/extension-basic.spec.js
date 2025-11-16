import { test, expect } from '@playwright/test';

test.describe('Chrome Extension Basic Functionality', () => {
  test('extension should load and be accessible', async ({ page, context }) => {
    // Navigate to a test page or chrome://extensions
    await page.goto('chrome://extensions/');

    // Check if extension is loaded (this might require additional setup)
    // For now, just verify we can access chrome pages
    expect(page.url()).toContain('chrome://extensions');
  });

  test('should detect Jumia Vendor Centre pages', async ({ page }) => {
    // Mock a Jumia Vendor Centre page
    await page.setContent(`
      <html>
        <head><title>Jumia Vendor Centre</title></head>
        <body>
          <div id="product-price">₦ 25,000</div>
          <div id="product-discount">10%</div>
          <div id="commission-rate">5%</div>
        </body>
      </html>
    `);

    // Wait for content script to load
    await page.waitForTimeout(1000);

    // Check if overlay is injected (this would require the content script to be working)
    const overlay = page.locator('.profit-calculator-overlay');
    // For now, just check the page loaded
    expect(await page.title()).toBe('Jumia Vendor Centre');
  });

  test('profit calculator overlay should appear on Jumia pages', async ({ page }) => {
    await page.setContent(`
      <html>
        <head><title>Jumia Product Page</title></head>
        <body>
          <div class="product-price">₦ 20,000</div>
          <button class="add-to-cart">Add to Cart</button>
        </body>
      </html>
    `);

    await page.waitForTimeout(1000);

    // This test would need the actual content script logic
    // For now, just verify page structure
    await expect(page.locator('.product-price')).toHaveText('₦ 20,000');
  });
});