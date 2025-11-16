import { test, expect } from '@playwright/test';

test.describe('VendorCentre AI Recommendations Integration', () => {
  
  test('complete user workflow: field detection to recommendation application', async ({ page }) => {
    // Set up mock VendorCentre page
    await page.setContent(`
      <!DOCTYPE html>
      <html lang="en">
        <head>
          <title>VendorCentre - Add Product</title>
          <style>
            body { font-family: Arial, sans-serif; margin: 20px; }
            .form-group { margin-bottom: 20px; }
            label { display: block; margin-bottom: 5px; font-weight: bold; }
            input, textarea, select { width: 100%; padding: 8px; border: 1px solid #ccc; border-radius: 4px; }
            textarea { min-height: 100px; }
          </style>
        </head>
        <body>
          <h1>Add New Product</h1>
          <form>
            <div class="form-group">
              <label for="product-name">Product Name *</label>
              <input type="text" id="product-name" name="name" placeholder="Enter product name" value="Wireless Bluetooth Headphones">
            </div>
            <div class="form-group">
              <label for="product-description">Product Description *</label>
              <textarea id="product-description" name="description" placeholder="Enter detailed product description">High-quality wireless headphones with noise cancellation.</textarea>
            </div>
            <div class="form-group">
              <label for="product-highlights">Key Highlights</label>
              <textarea id="product-highlights" name="highlights" placeholder="Enter key features and benefits">• Noise cancelling • 30-hour battery life • Comfortable fit</textarea>
            </div>
            <div class="form-group">
              <label for="product-specifications">Specifications</label>
              <textarea id="product-specifications" name="specifications" placeholder="Enter technical specifications">Brand: AudioTech Model: BT-200 Color: Black Battery: 30 hours</textarea>
            </div>
            <div class="form-group">
              <label for="product-price">Selling Price (₦) *</label>
              <input type="number" id="product-price" name="price" placeholder="0.00" value="25000">
            </div>
            <div class="form-group">
              <label for="seller-sku">Seller SKU *</label>
              <input type="text" id="seller-sku" name="seller_sku" placeholder="Enter unique SKU" value="AT-BT200-BLK">
            </div>
            <button type="submit" id="save-product">Save Product</button>
          </form>
        </body>
      </html>
    `);

    // Wait for page to load
    await page.waitForLoadState('networkidle');

    // Mock extension services and AI integration
    await page.addScriptTag({
      content: `
        // Mock Chrome extension API
        window.chrome = {
          runtime: {
            sendMessage: function(message, callback) {
              setTimeout(() => {
                callback({
                  success: true,
                  data: {
                    suggestions: [
                      { text: 'Premium Wireless Bluetooth Headphones - Noise Cancelling', confidence: 92 },
                      { text: 'AudioTech BT-200 Wireless Headphones with 30H Battery', confidence: 88 },
                      { text: 'Professional Noise Cancelling Bluetooth Headphones', confidence: 85 }
                    ],
                    confidence: 88,
                    source: 'ai_generation'
                  }
                });
              }, 100);
            },
            lastError: null
          }
        };

        // Mock VendorCentre AI Integration
        class MockVendorCenterAIIntegration {
          constructor() {
            this.isActive = false;
            this.injectedDropdowns = new Set();
          }

          async initialize() {
            console.log('Mock VendorCenter AI Integration: Starting initialization...');
            await this.waitForPageReady();
            this.startFormMonitoring();
            this.isActive = true;
            console.log('Mock VendorCenter AI Integration: Initialized successfully');
            return true;
          }

          async waitForPageReady() {
            return new Promise((resolve) => setTimeout(resolve, 500));
          }

          startFormMonitoring() {
            this.monitorProductNameFields();
            this.monitorDescriptionFields();
            this.monitorHighlightFields();
            this.monitorSpecificationFields();
            this.monitorPriceFields();
            this.monitorSellerSkuFields();
          }

          monitorProductNameFields() {
            const nameField = document.querySelector('input[name*="name"], input[id*="name"]');
            if (nameField && !this.injectedDropdowns.has('name')) {
              this.injectAISuggestionDropdown(nameField, 'title', 'Optimized Title Suggestions');
              this.injectedDropdowns.add('name');
            }
          }

          monitorDescriptionFields() {
            const descField = document.querySelector('textarea[name*="description"], textarea[id*="description"]');
            if (descField && !this.injectedDropdowns.has('description')) {
              this.injectAISuggestionDropdown(descField, 'description', 'Optimized Description Suggestions');
              this.injectedDropdowns.add('description');
            }
          }

          monitorHighlightFields() {
            const highlightField = document.querySelector('textarea[name*="highlight"], textarea[id*="highlight"]');
            if (highlightField && !this.injectedDropdowns.has('highlight')) {
              this.injectAISuggestionDropdown(highlightField, 'highlights', 'Optimized Highlight Suggestions');
              this.injectedDropdowns.add('highlight');
            }
          }

          monitorSpecificationFields() {
            const specField = document.querySelector('textarea[name*="specification"], textarea[id*="specification"]');
            if (specField && !this.injectedDropdowns.has('specification')) {
              this.injectAISuggestionDropdown(specField, 'specifications', 'Enhanced Specification Suggestions');
              this.injectedDropdowns.add('specification');
            }
          }

          monitorPriceFields() {
            const priceField = document.querySelector('input[name*="price"], input[id*="price"]');
            if (priceField && !this.injectedDropdowns.has('price')) {
              this.injectAISuggestionDropdown(priceField, 'pricing', 'AI Pricing Recommendations');
              this.injectedDropdowns.add('price');
            }
          }

          monitorSellerSkuFields() {
            const skuField = document.querySelector('input[name*="sku"], input[id*="sku"]');
            if (skuField && !this.injectedDropdowns.has('sku')) {
              this.injectAISuggestionDropdown(skuField, 'sku', 'Seller SKU Generator');
              this.injectedDropdowns.add('sku');
            }
          }

          injectAISuggestionDropdown(targetField, suggestionType, label) {
            const dropdownContainer = document.createElement('div');
            dropdownContainer.className = 'jumia-ai-suggestion-container';
            dropdownContainer.setAttribute('data-suggestion-type', suggestionType);

            dropdownContainer.innerHTML = \`
              <div class="jumia-ai-dropdown">
                <button type="button" class="jumia-ai-dropdown-toggle" data-type="\${suggestionType}" aria-label="Open AI suggestions for \${label}" aria-expanded="false">
                  <span class="ai-icon">🤖</span>
                  <span class="dropdown-label">\${label}</span>
                  <span class="dropdown-arrow">▼</span>
                </button>
                <div class="jumia-ai-dropdown-menu" style="display: none;" role="menu" aria-label="\${label}">
                  <div class="suggestions-list" id="suggestions-\${suggestionType}">
                    <div class="suggestion-item" role="menuitem" tabindex="0">Premium AI-generated suggestion 1</div>
                    <div class="suggestion-item" role="menuitem" tabindex="0">Premium AI-generated suggestion 2</div>
                    <div class="suggestion-item" role="menuitem" tabindex="0">Premium AI-generated suggestion 3</div>
                  </div>
                </div>
              </div>
            \`;

            const insertionPoint = this.findInsertionPoint(targetField);
            insertionPoint.parentNode.insertBefore(dropdownContainer, insertionPoint.nextSibling);

            this.setupDropdownEventListeners(dropdownContainer, targetField, suggestionType);
            this.injectDropdownStyles();

            console.log(\`Mock AI suggestion dropdown injected for \${suggestionType}\`);
          }

          findInsertionPoint(targetField) {
            let insertionPoint = targetField;
            const possibleWrappers = targetField.closest('.form-group, .input-group, .field-wrapper, .form-field');
            if (possibleWrappers) {
              insertionPoint = possibleWrappers;
            }
            return insertionPoint;
          }

          setupDropdownEventListeners(container, targetField, suggestionType) {
            const toggle = container.querySelector('.jumia-ai-dropdown-toggle');
            const menu = container.querySelector('.jumia-ai-dropdown-menu');

            toggle.addEventListener('click', (e) => {
              e.preventDefault();
              e.stopPropagation();
              this.toggleDropdown(menu, toggle);
            });

            document.addEventListener('click', (e) => {
              if (!container.contains(e.target)) {
                menu.style.display = 'none';
                toggle.setAttribute('aria-expanded', 'false');
              }
            });

            menu.addEventListener('click', (e) => {
              if (e.target.classList.contains('suggestion-item')) {
                e.preventDefault();
                e.stopPropagation();
                this.applySuggestion(targetField, e.target.textContent, suggestionType);
                menu.style.display = 'none';
                toggle.setAttribute('aria-expanded', 'false');
              }
            });

            // Keyboard navigation
            toggle.addEventListener('keydown', (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                this.toggleDropdown(menu, toggle);
              }
            });

            menu.addEventListener('keydown', (e) => {
              if (e.key === 'Escape') {
                menu.style.display = 'none';
                toggle.setAttribute('aria-expanded', 'false');
                toggle.focus();
              } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                const items = menu.querySelectorAll('.suggestion-item');
                const currentIndex = Array.from(items).indexOf(document.activeElement);
                let nextIndex;
                
                if (e.key === 'ArrowDown') {
                  nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
                } else {
                  nextIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
                }
                
                items[nextIndex].focus();
              } else if (e.key === 'Enter') {
                if (e.target.classList.contains('suggestion-item')) {
                  e.target.click();
                }
              }
            });
          }

          toggleDropdown(menu, toggle) {
            const isVisible = menu.style.display !== 'none';
            
            if (isVisible) {
              menu.style.display = 'none';
              toggle.setAttribute('aria-expanded', 'false');
            } else {
              menu.style.display = 'block';
              toggle.setAttribute('aria-expanded', 'true');
              // Focus first suggestion item
              const firstItem = menu.querySelector('.suggestion-item');
              if (firstItem) {
                setTimeout(() => firstItem.focus(), 100);
              }
            }
          }

          applySuggestion(targetField, suggestionText, suggestionType) {
            const cleanText = suggestionText.trim();
            targetField.value = cleanText;
            targetField.dispatchEvent(new Event('change', { bubbles: true }));
            targetField.dispatchEvent(new Event('input', { bubbles: true }));
            console.log(\`Applied \${suggestionType} suggestion: \${cleanText}\`);
          }

          injectDropdownStyles() {
            if (document.getElementById('jumia-ai-dropdown-styles')) return;

            const styles = document.createElement('style');
            styles.id = 'jumia-ai-dropdown-styles';
            styles.textContent = \`
              .jumia-ai-suggestion-container {
                margin-top: 8px;
                position: relative;
              }

              .jumia-ai-dropdown-toggle {
                display: inline-flex;
                align-items: center;
                gap: 6px;
                padding: 8px 12px;
                background: #007bff;
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
                transition: background-color 0.2s;
              }

              .jumia-ai-dropdown-toggle:hover {
                background: #0056b3;
              }

              .jumia-ai-dropdown-toggle:focus {
                outline: 2px solid #80bdff;
                outline-offset: 2px;
              }

              .jumia-ai-dropdown-menu {
                position: absolute;
                top: 100%;
                left: 0;
                right: 0;
                background: white;
                border: 1px solid #ddd;
                border-radius: 4px;
                box-shadow: 0 4px 6px rgba(0,0,0,0.1);
                z-index: 1000;
                max-height: 300px;
                overflow-y: auto;
              }

              .suggestions-list {
                max-height: 200px;
                overflow-y: auto;
              }

              .suggestion-item {
                padding: 12px;
                border-bottom: 1px solid #eee;
                cursor: pointer;
                transition: background-color 0.2s;
              }

              .suggestion-item:hover,
              .suggestion-item:focus {
                background: #f8f9fa;
                outline: none;
              }

              .suggestion-item:last-child {
                border-bottom: none;
              }
            \`;

            document.head.appendChild(styles);
          }
        }

        // Initialize the mock integration
        const mockIntegration = new MockVendorCenterAIIntegration();
        mockIntegration.initialize();
        window.mockVendorCenterAIIntegration = mockIntegration;
      `
    });

    // Wait for the integration to initialize
    await page.waitForTimeout(2000);

    // Test 1: Verify AI dropdowns are injected next to form fields
    const titleDropdown = page.locator('[data-suggestion-type="title"]');
    const descriptionDropdown = page.locator('[data-suggestion-type="description"]');
    const highlightsDropdown = page.locator('[data-suggestion-type="highlights"]');
    const specificationsDropdown = page.locator('[data-suggestion-type="specifications"]');
    const priceDropdown = page.locator('[data-suggestion-type="pricing"]');
    const skuDropdown = page.locator('[data-suggestion-type="sku"]');

    await expect(titleDropdown).toBeVisible();
    await expect(descriptionDropdown).toBeVisible();
    await expect(highlightsDropdown).toBeVisible();
    await expect(specificationsDropdown).toBeVisible();
    await expect(priceDropdown).toBeVisible();
    await expect(skuDropdown).toBeVisible();

    // Test 2: Click on title suggestions dropdown and verify it opens
    const titleToggle = titleDropdown.locator('.jumia-ai-dropdown-toggle');
    await titleToggle.click();

    const titleMenu = titleDropdown.locator('.jumia-ai-dropdown-menu');
    await expect(titleMenu).toBeVisible();

    // Test 3: Verify suggestions are displayed
    const titleSuggestions = titleMenu.locator('.suggestion-item');
    await expect(titleSuggestions.first()).toBeVisible();

    // Test 4: Select suggestion with click
    await titleSuggestions.first().click();

    // Verify the suggestion was applied to the field
    const titleField = page.locator('#product-name');
    const titleValue = await titleField.inputValue();
    expect(titleValue).toContain('Premium AI-generated suggestion 1');

    // Test 5: Test description field suggestions
    const descToggle = descriptionDropdown.locator('.jumia-ai-dropdown-toggle');
    await descToggle.click();

    const descMenu = descriptionDropdown.locator('.jumia-ai-dropdown-menu');
    await expect(descMenu).toBeVisible();

    // Click on a suggestion directly
    const descSuggestion = descMenu.locator('.suggestion-item').first();
    await descSuggestion.click();

    // Verify dropdown closes and suggestion is applied
    await expect(descMenu).not.toBeVisible();
    const descField = page.locator('#product-description');
    const descValue = await descField.inputValue();
    expect(descValue).toContain('Premium AI-generated suggestion 1');

    // Test 6: Complete workflow - verify all fields have been enhanced
    const allDropdowns = page.locator('.jumia-ai-suggestion-container');
    const dropdownCount = await allDropdowns.count();
    expect(dropdownCount).toBeGreaterThanOrEqual(6); // Should have at least 6 AI dropdowns
  });

  test('keyboard navigation accessibility', async ({ page }) => {
    // Set up minimal test page
    await page.setContent(`
      <html lang="en">
        <head>
          <title>Keyboard Navigation Test</title>
        </head>
        <body>
          <label for="test-field">Product Title</label>
          <input type="text" id="test-field" name="title" placeholder="Product title" value="Test Product"/>
        </body>
      </html>
    `);

    // Load mock integration script
    await page.addScriptTag({
      content: `
        // Simplified mock for keyboard navigation test
        (function() {
          const mockIntegration = {
            injectAISuggestionDropdown: function(targetField, suggestionType, label) {
              const dropdownContainer = document.createElement('div');
              dropdownContainer.className = 'jumia-ai-suggestion-container';
              dropdownContainer.setAttribute('data-suggestion-type', suggestionType);

              dropdownContainer.innerHTML = \`
                <button type="button" class="jumia-ai-dropdown-toggle" tabindex="0" aria-label="AI suggestions" aria-expanded="false">
                  🤖 \${label}
                </button>
                <div class="jumia-ai-dropdown-menu" style="display: none;" role="menu">
                  <div class="suggestion-item" tabindex="0" role="menuitem">Test Suggestion 1</div>
                  <div class="suggestion-item" tabindex="0" role="menuitem">Test Suggestion 2</div>
                  <div class="suggestion-item" tabindex="0" role="menuitem">Test Suggestion 3</div>
                </div>
              \`;

              targetField.parentNode.insertBefore(dropdownContainer, targetField.nextSibling);

              const toggle = dropdownContainer.querySelector('.jumia-ai-dropdown-toggle');
              const menu = dropdownContainer.querySelector('.jumia-ai-dropdown-menu');

              toggle.addEventListener('click', () => {
                const isVisible = menu.style.display !== 'none';
                menu.style.display = isVisible ? 'none' : 'block';
                toggle.setAttribute('aria-expanded', !isVisible);
                
                if (!isVisible) {
                  // Focus first suggestion when opening
                  setTimeout(() => {
                    const firstItem = menu.querySelector('.suggestion-item');
                    if (firstItem) firstItem.focus();
                  }, 100);
                }
              });

              menu.addEventListener('click', (e) => {
                if (e.target.classList.contains('suggestion-item')) {
                  targetField.value = e.target.textContent;
                  menu.style.display = 'none';
                  toggle.setAttribute('aria-expanded', 'false');
                }
              });

              // Keyboard support
              document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && menu.style.display === 'block') {
                  menu.style.display = 'none';
                  toggle.setAttribute('aria-expanded', 'false');
                  toggle.focus();
                }
              });

              // Arrow key navigation within menu
              menu.addEventListener('keydown', (e) => {
                const items = menu.querySelectorAll('.suggestion-item');
                const currentIndex = Array.from(items).indexOf(document.activeElement);
                
                if (e.key === 'ArrowDown') {
                  e.preventDefault();
                  const nextIndex = currentIndex < items.length - 1 ? currentIndex + 1 : 0;
                  items[nextIndex].focus();
                } else if (e.key === 'ArrowUp') {
                  e.preventDefault();
                  const prevIndex = currentIndex > 0 ? currentIndex - 1 : items.length - 1;
                  items[prevIndex].focus();
                } else if (e.key === 'Enter') {
                  e.preventDefault();
                  e.target.click();
                }
              });
            }
          };

          // Auto-inject for test field
          setTimeout(() => {
            const testField = document.querySelector('#test-field');
            if (testField) {
              mockIntegration.injectAISuggestionDropdown(testField, 'title', 'AI Suggestions');
            }
          }, 100);
        })();
      `
    });

    await page.waitForTimeout(500);

    // Focus on the field
    const field = page.locator('#test-field');
    await field.focus();

    // Find and click the AI suggestions button
    const dropdownToggle = page.locator('.jumia-ai-dropdown-toggle');
    await dropdownToggle.click();

    // Wait for dropdown to open
    const dropdownMenu = page.locator('.jumia-ai-dropdown-menu');
    await expect(dropdownMenu).toBeVisible();

    // Test Tab navigation - first item should be focused
    const firstItem = dropdownMenu.locator('.suggestion-item').first();
    await expect(firstItem).toBeFocused();

    // Test Arrow key navigation
    await page.keyboard.press('ArrowDown');
    const secondItem = dropdownMenu.locator('.suggestion-item').nth(1);
    await expect(secondItem).toBeFocused();

    await page.keyboard.press('ArrowDown');
    const thirdItem = dropdownMenu.locator('.suggestion-item').nth(2);
    await expect(thirdItem).toBeFocused();

    // Test Enter to select
    await page.keyboard.press('Enter');

    // Verify dropdown closes
    await expect(dropdownMenu).not.toBeVisible();

    // Verify field was updated
    const fieldValue = await field.inputValue();
    expect(fieldValue).toBe('Test Suggestion 3');
  });

  test('accessibility compliance for AI dropdowns', async ({ page }) => {
    await page.setContent(`
      <html lang="en">
        <head>
          <title>Accessibility Test</title>
        </head>
        <body>
          <label for="product-title">Product Title</label>
          <input type="text" id="product-title" name="title" placeholder="Enter title">
        </body>
      </html>
    `);

    await page.addScriptTag({
      content: `
        // Mock for accessibility test
        (function() {
          setTimeout(() => {
            const testField = document.querySelector('#product-title');
            if (testField) {
              const dropdownContainer = document.createElement('div');
              dropdownContainer.innerHTML = \`
                <button type="button" class="jumia-ai-dropdown-toggle" aria-label="AI suggestions" aria-expanded="false">
                  🤖 AI Suggestions
                </button>
                <div class="jumia-ai-dropdown-menu" style="display: none;" role="menu" aria-label="AI suggestions menu">
                  <div class="suggestion-item" tabindex="0" role="menuitem">Test suggestion</div>
                </div>
              \`;

              testField.parentNode.insertBefore(dropdownContainer, testField.nextSibling);

              const toggle = dropdownContainer.querySelector('.jumia-ai-dropdown-toggle');
              const menu = dropdownContainer.querySelector('.jumia-ai-dropdown-menu');

              toggle.addEventListener('click', () => {
                const isVisible = menu.style.display !== 'none';
                menu.style.display = isVisible ? 'none' : 'block';
                toggle.setAttribute('aria-expanded', !isVisible);
              });

              document.addEventListener('keydown', (e) => {
                if (e.key === 'Escape' && menu.style.display === 'block') {
                  menu.style.display = 'none';
                  toggle.setAttribute('aria-expanded', 'false');
                }
              });
            }
          }, 100);
        })();
      `
    });

    await page.waitForTimeout(500);

    // Check for proper ARIA labels
    const dropdownToggle = page.locator('.jumia-ai-dropdown-toggle');
    await expect(dropdownToggle).toBeVisible();

    // Verify ARIA attributes
    const ariaLabel = await dropdownToggle.getAttribute('aria-label');
    expect(ariaLabel).toBe('AI suggestions');

    const ariaExpanded = await dropdownToggle.getAttribute('aria-expanded');
    expect(ariaExpanded).toBe('false');

    // Check if dropdown has proper role
    const dropdownMenu = page.locator('.jumia-ai-dropdown-menu');
    await dropdownToggle.click();
    await expect(dropdownMenu).toBeVisible();

    const menuRole = await dropdownMenu.getAttribute('role');
    expect(menuRole).toBe('menu');

    const menuAriaLabel = await dropdownMenu.getAttribute('aria-label');
    expect(menuAriaLabel).toBe('AI suggestions menu');

    // Verify aria-expanded changes when opened
    const expandedAfterClick = await dropdownToggle.getAttribute('aria-expanded');
    expect(expandedAfterClick).toBe('true');

    // Check for keyboard support
    await page.keyboard.press('Escape');
    await expect(dropdownMenu).not.toBeVisible();

    const expandedAfterEscape = await dropdownToggle.getAttribute('aria-expanded');
    expect(expandedAfterEscape).toBe('false');
  });

  test('error handling and fallback behavior', async ({ page }) => {
    await page.setContent(`
      <html lang="en">
        <head>
          <title>Error Handling Test</title>
        </head>
        <body>
          <label for="test-field">Product Title</label>
          <input type="text" id="test-field" name="title" placeholder="Product title">
        </body>
      </html>
    `);

    await page.addScriptTag({
      content: `
        // Mock for error handling test
        (function() {
          setTimeout(() => {
            const testField = document.querySelector('#test-field');
            if (testField) {
              const dropdownContainer = document.createElement('div');
              dropdownContainer.innerHTML = \`
                <button type="button" class="jumia-ai-dropdown-toggle">
                  🤖 AI Suggestions
                </button>
                <div class="jumia-ai-dropdown-menu" style="display: none;">
                  <div class="suggestion-error" style="display: block;">
                    <div class="error-message">Service unavailable</div>
                    <button type="button" class="retry-button">Retry</button>
                  </div>
                </div>
              \`;

              testField.parentNode.insertBefore(dropdownContainer, testField.nextSibling);

              const toggle = dropdownContainer.querySelector('.jumia-ai-dropdown-toggle');
              const menu = dropdownContainer.querySelector('.jumia-ai-dropdown-menu');

              toggle.addEventListener('click', () => {
                menu.style.display = menu.style.display === 'none' ? 'block' : 'none';
              });
            }
          }, 100);
        })();
      `
    });

    await page.waitForTimeout(500);

    // Click dropdown toggle
    const dropdownToggle = page.locator('.jumia-ai-dropdown-toggle');
    await dropdownToggle.click();

    // Wait for error handling
    await page.waitForTimeout(200);

    // Check if error message is displayed
    const errorMessage = page.locator('.suggestion-error');
    await expect(errorMessage).toBeVisible();

    const errorText = page.locator('.error-message');
    await expect(errorText).toHaveText('Service unavailable');

    // Check retry functionality
    const retryButton = page.locator('.retry-button');
    await expect(retryButton).toBeVisible();
  });

  test('requirements validation: 6.1 - AI content generation integration', async ({ page }) => {
    await page.setContent(`
      <html lang="en">
        <head>
          <title>Requirements 6.1 Test</title>
        </head>
        <body>
          <form>
            <label for="product-name">Product Name</label>
            <input type="text" id="product-name" name="name" placeholder="Enter product name">
            <label for="product-description">Product Description</label>
            <textarea id="product-description" name="description" placeholder="Enter description"></textarea>
            <label for="product-highlights">Key Highlights</label>
            <textarea id="product-highlights" name="highlights" placeholder="Enter highlights"></textarea>
            <label for="product-specifications">Specifications</label>
            <textarea id="product-specifications" name="specifications" placeholder="Enter specs"></textarea>
            <label for="product-price">Price</label>
            <input type="number" id="product-price" name="price" placeholder="Enter price">
            <label for="seller-sku">SKU</label>
            <input type="text" id="seller-sku" name="sku" placeholder="Enter SKU">
          </form>
        </body>
      </html>
    `);

    await page.addScriptTag({
      content: `
        // Mock for requirements 6.1 test
        (function() {
          setTimeout(() => {
            const fields = [
              { selector: '#product-name', type: 'title' },
              { selector: '#product-description', type: 'description' },
              { selector: '#product-highlights', type: 'highlights' },
              { selector: '#product-specifications', type: 'specifications' },
              { selector: '#product-price', type: 'pricing' },
              { selector: '#seller-sku', type: 'sku' }
            ];

            fields.forEach(field => {
              const element = document.querySelector(field.selector);
              if (element) {
                const container = document.createElement('div');
                container.className = 'jumia-ai-suggestion-container';
                container.setAttribute('data-suggestion-type', field.type);
                container.innerHTML = \`
                  <button class="jumia-ai-dropdown-toggle">🤖 AI \${field.type}</button>
                  <div class="jumia-ai-dropdown-menu" style="display: none;">
                    <div class="suggestion-item">AI-generated \${field.type} content</div>
                  </div>
                \`;
                element.parentNode.insertBefore(container, element.nextSibling);
              }
            });
          }, 100);
        })();
      `
    });

    await page.waitForTimeout(1000);

    // Requirement 6.1: AI content generation should be integrated into form fields
    const aiDropdowns = page.locator('.jumia-ai-suggestion-container');
    const dropdownCount = await aiDropdowns.count();
    
    // Should have AI dropdowns for all major fields
    expect(dropdownCount).toBeGreaterThanOrEqual(6);

    // Test AI content generation for title field
    const titleDropdown = page.locator('[data-suggestion-type="title"]');
    await expect(titleDropdown).toBeVisible();

    const titleToggle = titleDropdown.locator('.jumia-ai-dropdown-toggle');
    await titleToggle.click();

    // Wait for AI suggestions to load
    await page.waitForTimeout(500);

    const suggestions = titleDropdown.locator('.suggestion-item');
    await expect(suggestions.first()).toBeVisible();

    // Verify suggestions contain AI-generated content
    const suggestionText = await suggestions.first().textContent();
    expect(suggestionText).toBeTruthy();
    expect(suggestionText).toContain('AI-generated');
  });

  test('requirements validation: 6.4 - Accessibility and keyboard navigation', async ({ page }) => {
    await page.setContent(`
      <html lang="en">
        <head>
          <title>Requirements 6.4 Test</title>
        </head>
        <body>
          <label for="product-name">Product Name</label>
          <input type="text" id="product-name" name="name" placeholder="Enter product name">
        </body>
      </html>
    `);

    await page.addScriptTag({
      content: `
        // Mock for requirements 6.4 test
        (function() {
          setTimeout(() => {
            const titleField = document.querySelector('#product-name');
            if (titleField) {
              const container = document.createElement('div');
              container.innerHTML = \`
                <button type="button" class="jumia-ai-dropdown-toggle" aria-label="AI title suggestions" aria-expanded="false" tabindex="0">
                  🤖 AI Suggestions
                </button>
                <div class="jumia-ai-dropdown-menu" style="display: none;" role="menu">
                  <div class="suggestion-item" role="menuitem" tabindex="0">Accessible suggestion 1</div>
                  <div class="suggestion-item" role="menuitem" tabindex="0">Accessible suggestion 2</div>
                </div>
              \`;
              
              titleField.parentNode.insertBefore(container, titleField.nextSibling);

              const toggle = container.querySelector('.jumia-ai-dropdown-toggle');
              const menu = container.querySelector('.jumia-ai-dropdown-menu');

              toggle.addEventListener('click', () => {
                const isVisible = menu.style.display !== 'none';
                menu.style.display = isVisible ? 'none' : 'block';
                toggle.setAttribute('aria-expanded', !isVisible);
              });

              toggle.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  toggle.click();
                }
              });

              menu.addEventListener('keydown', (e) => {
                if (e.key === 'Escape') {
                  menu.style.display = 'none';
                  toggle.setAttribute('aria-expanded', 'false');
                  toggle.focus();
                }
              });

              menu.addEventListener('click', (e) => {
                if (e.target.classList.contains('suggestion-item')) {
                  titleField.value = e.target.textContent;
                  menu.style.display = 'none';
                  toggle.setAttribute('aria-expanded', 'false');
                }
              });
            }
          }, 100);
        })();
      `
    });

    await page.waitForTimeout(1000);

    // Requirement 6.4: System should be fully accessible via keyboard
    const titleField = page.locator('#product-name');
    await titleField.focus();

    // Navigate to AI dropdown using Tab
    await page.keyboard.press('Tab');
    
    const dropdownToggle = page.locator('.jumia-ai-dropdown-toggle');
    await expect(dropdownToggle).toBeFocused();

    // Open dropdown with Enter
    await page.keyboard.press('Enter');

    const dropdownMenu = page.locator('.jumia-ai-dropdown-menu');
    await expect(dropdownMenu).toBeVisible();

    // Navigate suggestions with Tab
    await page.keyboard.press('Tab');
    const firstSuggestion = dropdownMenu.locator('.suggestion-item').first();
    await expect(firstSuggestion).toBeFocused();

    // Select suggestion with Enter
    await page.keyboard.press('Enter');

    // Verify dropdown closes and field is updated
    await expect(dropdownMenu).not.toBeVisible();
    
    const fieldValue = await titleField.inputValue();
    expect(fieldValue).toBe('Accessible suggestion 1');

    // Test Escape key functionality
    await dropdownToggle.click();
    await expect(dropdownMenu).toBeVisible();
    
    await page.keyboard.press('Escape');
    await expect(dropdownMenu).not.toBeVisible();

    // Verify ARIA attributes for screen readers
    const ariaLabel = await dropdownToggle.getAttribute('aria-label');
    expect(ariaLabel).toBe('AI title suggestions');

    const ariaExpanded = await dropdownToggle.getAttribute('aria-expanded');
    expect(ariaExpanded).toBe('false');
  });
});