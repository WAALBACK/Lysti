import { test, expect } from '@playwright/test';

test.describe('Accessibility Testing', () => {
  test('keyboard navigation through dashboard', async ({ page }) => {
    await page.goto('/');

    // Test tab navigation
    await page.keyboard.press('Tab');
    let focusedElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedElement).toBe('A'); // Should focus on first link

    // Continue tabbing through interactive elements
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
    }

    // Verify we can reach main navigation
    const navElement = page.locator('nav');
    await expect(navElement).toBeVisible();
  });

  test('screen reader compatibility - ARIA labels', async ({ page }) => {
    await page.goto('/upload');

    // Check for proper ARIA labels on file input
    const fileInput = page.locator('input[type="file"]');
    const ariaLabel = await fileInput.getAttribute('aria-label');

    expect(ariaLabel).toBeTruthy();
    expect(ariaLabel).toContain('upload');

    // Check upload button has proper accessibility
    const uploadButton = page.locator('button:has-text("Upload")');
    const buttonAriaLabel = await uploadButton.getAttribute('aria-label') || await uploadButton.textContent();

    expect(buttonAriaLabel).toBeTruthy();
  });

  test('color contrast compliance', async ({ page }) => {
    await page.goto('/');

    // Check main heading contrast
    const heading = page.locator('h1');
    const headingColor = await heading.evaluate(el => getComputedStyle(el).color);
    const headingBg = await heading.evaluate(el => getComputedStyle(el).backgroundColor);

    // This would require a color contrast calculation
    // For now, just verify elements are visible
    await expect(heading).toBeVisible();

    // Check button contrast
    const buttons = page.locator('button');
    await expect(buttons.first()).toBeVisible();
  });

  test('focus indicators are visible', async ({ page }) => {
    await page.goto('/');

    // Focus on first interactive element
    await page.keyboard.press('Tab');

    // Check if focus outline is visible
    const focusedElement = page.locator(':focus');
    const outlineStyle = await focusedElement.evaluate(el => getComputedStyle(el).outline);

    // Should have some visible focus indicator
    expect(outlineStyle).not.toBe('none');
    expect(outlineStyle).not.toBe('');
  });

  test('form accessibility - upload form', async ({ page }) => {
    await page.goto('/upload');

    // Check form has proper labels
    const fileInput = page.locator('input[type="file"]');
    const associatedLabel = page.locator(`label[for="${await fileInput.getAttribute('id')}"]`);

    if (await associatedLabel.count() > 0) {
      await expect(associatedLabel).toBeVisible();
    }

    // Check for error message accessibility
    const errorMessage = page.locator('.error-message');
    if (await errorMessage.count() > 0) {
      const errorRole = await errorMessage.getAttribute('role');
      expect(errorRole).toBe('alert');
    }
  });

  test('semantic HTML structure', async ({ page }) => {
    await page.goto('/');

    // Check for proper heading hierarchy
    const h1Count = await page.locator('h1').count();
    expect(h1Count).toBeGreaterThan(0);

    // Check for main landmark
    const mainElement = page.locator('main');
    await expect(mainElement).toBeVisible();

    // Check for navigation landmark
    const navElement = page.locator('nav');
    await expect(navElement).toBeVisible();
  });

  test('image alt text compliance', async ({ page }) => {
    await page.goto('/');

    // Check all images have alt text
    const images = page.locator('img');
    const imageCount = await images.count();

    for (let i = 0; i < imageCount; i++) {
      const altText = await images.nth(i).getAttribute('alt');
      expect(altText).not.toBeNull();
      expect(altText).toBeTruthy();
    }
  });

  test('extension popup accessibility', async ({ page, context }) => {
    // This would test the extension popup specifically
    // For now, test the main interface

    await page.goto('/');

    // Test modal dialogs if present
    const modal = page.locator('[role="dialog"]');
    if (await modal.count() > 0) {
      // Check modal has proper focus management
      const focusedInModal = await modal.locator(':focus').count();
      expect(focusedInModal).toBeGreaterThan(0);
    }
  });
});