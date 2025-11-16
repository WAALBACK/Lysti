import { test, expect } from '@playwright/test';

test.describe('Dashboard Workflow Integration', () => {
  test('complete user workflow: extension to dashboard analysis', async ({ page, context }) => {
    // Start at dashboard
    await page.goto('/');

    // Verify dashboard loads
    await expect(page).toHaveTitle(/Jumia Seller Optimizer/);

    // Navigate to upload page
    await page.click('text=Upload Screenshot');

    // Verify upload page
    await expect(page.locator('h1')).toContainText('Upload Product Screenshot');

    // Mock file upload (would need actual file in test environment)
    const fileInput = page.locator('input[type="file"]');
    // This would upload a test image
    // await fileInput.setInputFiles('path/to/test/screenshot.png');

    // For now, just verify the upload interface exists
    await expect(fileInput).toBeVisible();

    // Test navigation back to dashboard
    await page.click('text=Dashboard');
    await expect(page.locator('h1')).toContainText('Dashboard');
  });

  test('competitor analysis workflow', async ({ page }) => {
    await page.goto('/');

    // Navigate to analysis section
    await page.click('text=Analysis');

    // Verify analysis page loads
    await expect(page).toHaveURL(/.*analysis/);

    // Test competitor comparison table
    const comparisonTable = page.locator('.competitor-comparison-table');
    // Verify table structure exists
    await expect(comparisonTable).toBeVisible();
  });

  test('AI recommendations integration', async ({ page }) => {
    await page.goto('/analysis');

    // Test AI recommendations panel
    const recommendationsPanel = page.locator('.ai-recommendations');
    await expect(recommendationsPanel).toBeVisible();

    // Verify recommendation categories
    await expect(page.locator('text=Title Optimization')).toBeVisible();
    await expect(page.locator('text=Price Adjustment')).toBeVisible();
    await expect(page.locator('text=Description Improvement')).toBeVisible();
  });

  test('export functionality', async ({ page }) => {
    await page.goto('/');

    // Navigate to export section
    await page.click('text=Export');

    // Verify export options
    await expect(page.locator('text=Export to PDF')).toBeVisible();
    await expect(page.locator('text=Export to Excel')).toBeVisible();

    // Test PDF export (would trigger download)
    // await page.click('text=Export to PDF');
    // This would need download handling
  });
});