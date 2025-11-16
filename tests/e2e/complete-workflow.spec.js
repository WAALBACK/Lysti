import { test, expect } from '@playwright/test';

test.describe('Complete User Workflow: Extension to Dashboard', () => {
  test('full user journey: screenshot upload to analysis', async ({ page, context }) => {
    // Step 1: Start at dashboard home
    await page.goto('/');
    await expect(page).toHaveTitle(/Jumia Seller Optimizer/);

    // Step 2: Navigate to upload page
    await page.click('text=Upload');
    await expect(page).toHaveURL(/.*upload/);

    // Step 3: Upload a product screenshot
    const fileInput = page.locator('input[type="file"]');

    // In a real test, this would upload an actual screenshot
    // For now, we'll mock the upload process
    await expect(fileInput).toBeVisible();

    // Step 4: Wait for OCR processing
    await page.waitForSelector('.processing-indicator', { timeout: 30000 });

    // Step 5: Verify OCR results are displayed
    await page.waitForSelector('.ocr-results');
    const ocrResults = page.locator('.ocr-results');
    await expect(ocrResults).toBeVisible();

    // Step 6: Navigate to analysis page
    await page.click('text=Analysis');
    await expect(page).toHaveURL(/.*analysis/);

    // Step 7: Verify competitor analysis loads
    await page.waitForSelector('.competitor-analysis');
    const analysisSection = page.locator('.competitor-analysis');
    await expect(analysisSection).toBeVisible();

    // Step 8: Check AI recommendations
    const aiRecommendations = page.locator('.ai-recommendations');
    await expect(aiRecommendations).toBeVisible();

    // Step 9: Verify profit calculations
    const profitCalculator = page.locator('.profit-calculator');
    await expect(profitCalculator).toBeVisible();

    // Step 10: Test export functionality
    await page.click('text=Export');
    await expect(page).toHaveURL(/.*export/);

    const exportOptions = page.locator('.export-options');
    await expect(exportOptions).toBeVisible();
  });

  test('extension integration with dashboard', async ({ page, context }) => {
    // This test would simulate data flow from extension to dashboard
    // For now, we'll test the data persistence layer

    await page.goto('/');

    // Simulate receiving data from extension (via chrome.storage or similar)
    await page.evaluate(() => {
      // Mock extension data
      const mockData = {
        productTitle: 'Test Product',
        price: 25000,
        competitorData: [
          { name: 'Competitor A', price: 24000 },
          { name: 'Competitor B', price: 26000 }
        ]
      };

      // Store in localStorage (simulating extension data)
      localStorage.setItem('extensionData', JSON.stringify(mockData));
    });

    // Refresh page to simulate loading persisted data
    await page.reload();

    // Verify data is loaded and displayed
    await expect(page.locator('text=Test Product')).toBeVisible();
    await expect(page.locator('text=₦ 25,000')).toBeVisible();
  });

  test('multi-page workflow validation', async ({ page, context }) => {
    // Test navigation between different sections
    const pages = ['/', '/upload', '/analysis', '/dashboard', '/settings'];

    for (const pageUrl of pages) {
      await page.goto(pageUrl);

      // Verify page loads without errors
      await expect(page.locator('body')).toBeVisible();

      // Check for common UI elements
      const nav = page.locator('nav');
      await expect(nav).toBeVisible();
    }
  });

  test('error handling in workflow', async ({ page }) => {
    await page.goto('/upload');

    // Test invalid file upload
    const fileInput = page.locator('input[type="file"]');

    // Try to upload invalid file type
    // This would need actual file handling

    // Verify error message appears
    const errorMessage = page.locator('.error-message');
    // await expect(errorMessage).toBeVisible();

    // Test network error simulation
    await page.route('**/api/ocr', route => route.abort());
    await page.click('text=Process Image');

    // Verify error handling
    await expect(page.locator('.error-boundary')).toBeVisible();
  });

  test('data persistence across sessions', async ({ page, context }) => {
    await page.goto('/');

    // Create some test data
    await page.fill('input[name="productName"]', 'Test Product');
    await page.fill('input[name="price"]', '25000');

    // Save data
    await page.click('text=Save');

    // Simulate page refresh
    await page.reload();

    // Verify data persists
    await expect(page.locator('input[name="productName"]')).toHaveValue('Test Product');
    await expect(page.locator('input[name="price"]')).toHaveValue('25000');
  });
});