/**
 * UI Integration Tests
 * Tests complete user interaction workflows from field detection to suggestion application
 */

// Mock DOM environment
const { JSDOM } = require('jsdom');
const dom = new JSDOM(`
<!DOCTYPE html>
<html>
<head><title>Test</title></head>
<body>
    <form id="product-form">
        <div class="form-section">
            <label for="product-title">Product Title</label>
            <input type="text" id="product-title" name="title" placeholder="Enter product title" />
        </div>

        <div class="form-section">
            <label for="product-price">Price</label>
            <input type="number" id="product-price" name="price" placeholder="Enter price" />
        </div>

        <div class="form-section">
            <label for="product-description">Description</label>
            <textarea id="product-description" name="description" placeholder="Enter product description"></textarea>
        </div>

        <div class="form-section">
            <label for="seller-sku">SKU</label>
            <input type="text" id="seller-sku" name="sku" placeholder="Enter SKU" />
        </div>

        <div class="form-section">
            <label for="product-category">Category</label>
            <select id="product-category" name="category">
                <option value="">Select category</option>
                <option value="electronics">Electronics</option>
                <option value="fashion">Fashion</option>
            </select>
        </div>
    </form>
</body>
</html>
`);

global.window = dom.window;
global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement;
global.HTMLInputElement = dom.window.HTMLInputElement;
global.HTMLTextAreaElement = dom.window.HTMLTextAreaElement;
global.HTMLSelectElement = dom.window.HTMLSelectElement;
global.Event = dom.window.Event;
global.CustomEvent = dom.window.CustomEvent;
global.MutationObserver = dom.window.MutationObserver;

// Mock fetch for API calls
global.fetch = jest.fn();

// Mock localStorage
global.localStorage = {
    getItem: jest.fn(),
    setItem: jest.fn(),
    removeItem: jest.fn()
};

// Mock AIRecommendationDropdown
global.AIRecommendationDropdown = class MockAIRecommendationDropdown {
    constructor(field, options) {
        this.id = `dropdown_${Math.random().toString(36).substr(2, 9)}`;
        this.field = field;
        this.fieldType = field.type;
        this.options = options;
        this.isVisible = false;
        this.suggestions = [];
        this.createdAt = Date.now();

        // Create mock DOM element
        this.element = document.createElement('div');
        this.element.className = 'ai-dropdown';
        this.element.style.position = 'absolute';
        document.body.appendChild(this.element);
    }

    show(suggestions = []) {
        this.isVisible = true;
        this.suggestions = suggestions;
        this.element.style.display = 'block';

        // Dispatch show event
        document.dispatchEvent(new CustomEvent('ai-dropdown-shown', {
            detail: { dropdown: this }
        }));
    }

    hide() {
        this.isVisible = false;
        this.element.style.display = 'none';

        // Dispatch hide event
        document.dispatchEvent(new CustomEvent('ai-dropdown-hidden', {
            detail: { dropdown: this }
        }));
    }

    positionDropdown() {
        // Mock positioning
        this.element.style.top = '100px';
        this.element.style.left = '50px';
    }

    destroy() {
        if (this.element && this.element.parentNode) {
            this.element.parentNode.removeChild(this.element);
        }
    }
};

// Import the modules to test
const fieldTypesModule = require('../src/extension/services/fieldTypes.js');
const { FieldType } = fieldTypesModule;
const FormFieldDetector = require('../src/extension/services/formFieldDetector.js');
const { DropdownManager } = require('../src/extension/services/dropdownManager.js');
const IntelligentAPIClient = require('../src/extension/services/intelligentAPIClient.js').IntelligentAPIClient;

describe('UI Integration Tests', () => {
    let formFieldDetector;
    let dropdownManager;
    let apiClient;
    let mockForm;

    beforeEach(() => {
        // Clear all mocks
        jest.clearAllMocks();

        // Reset DOM
        document.body.innerHTML = dom.window.document.body.innerHTML;

        // Create instances
        formFieldDetector = new FormFieldDetector(fieldTypesModule);
        dropdownManager = new DropdownManager();
        apiClient = new IntelligentAPIClient();

        // Get form reference
        mockForm = document.getElementById('product-form');
    });

    afterEach(() => {
        // Clean up
        if (formFieldDetector) {
            formFieldDetector.destroy();
        }
        if (dropdownManager) {
            dropdownManager.destroy();
        }
        if (apiClient) {
            apiClient.clearCache();
        }
    });

    describe('Complete User Workflow - Title Field', () => {
        test('should handle complete title suggestion workflow', async () => {
            // 1. Detect form fields
            const detectedFields = await formFieldDetector.detectFields();
            expect(detectedFields.length).toBeGreaterThan(0);

            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);
            expect(titleField).toBeDefined();

            // 2. Create dropdown for title field
            const dropdown = dropdownManager.createDropdown(titleField);
            expect(dropdown).toBeDefined();
            expect(dropdown.fieldType).toBe('title');

            // 3. Simulate user focusing on title field
            const focusEvent = new Event('focus');
            titleField.element.dispatchEvent(focusEvent);

            // 4. Mock API response for title suggestions
            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve({
                    success: true,
                    data: {
                        optimizedTitle: 'Amazing Wireless Headphones with Noise Cancellation',
                        confidence: 85
                    }
                })
            });

            // 5. Get suggestions from API
            const suggestions = await apiClient.getContentRecommendations({
                name: 'Wireless Headphones',
                category: 'electronics',
                brand: 'Sony'
            }, 'title');

            expect(suggestions.success).toBe(true);
            expect(suggestions.contentType).toBe('title');

            // 6. Show suggestions in dropdown
            dropdownManager.showDropdown(dropdown.id, suggestions.suggestions);

            expect(dropdown.isVisible).toBe(true);
            expect(dropdown.suggestions).toEqual(suggestions.suggestions);

            // 7. Simulate user selecting a suggestion
            const selectedSuggestion = {
                id: 'title_1',
                text: 'Amazing Wireless Headphones with Noise Cancellation',
                confidence: 85
            };

            // Mock the suggestion selection
            dropdownManager.handleSuggestionSelected(dropdown, selectedSuggestion);

            // 8. Verify field value was updated
            expect(titleField.element.value).toBe(selectedSuggestion.text);
        });
    });

    describe('Complete User Workflow - Price Field', () => {
        test('should handle complete pricing workflow', async () => {
            // 1. Detect price field
            const detectedFields = await formFieldDetector.detectFields();
            const priceField = detectedFields.find(f => f.type === FieldType.PRICE);
            expect(priceField).toBeDefined();

            // 2. Create pricing dropdown
            const dropdown = dropdownManager.createDropdown(priceField);

            // 3. Mock competitor pricing data
            global.fetch.mockResolvedValue({
                ok: true,
                json: () => Promise.resolve({
                    data: [{
                        products: [
                            { title: 'Similar Product 1', discountedPrice: 250000 },
                            { title: 'Similar Product 2', discountedPrice: 260000 },
                            { title: 'Similar Product 3', discountedPrice: 240000 }
                        ]
                    }]
                })
            });

            // 4. Get pricing recommendations
            const recommendations = await apiClient.getContentRecommendations({
                name: 'Test Product',
                category: 'electronics',
                salePrice: 250000
            }, 'pricing');

            expect(recommendations.success).toBe(true);
            expect(recommendations.contentType).toBe('pricing');

            // 5. Show pricing suggestions
            dropdownManager.showDropdown(dropdown.id, recommendations.suggestions);

            // 6. Simulate price selection
            const selectedPrice = recommendations.suggestions[0];
            dropdownManager.handleSuggestionSelected(dropdown, selectedPrice);

            // Verify price was applied
            expect(priceField.element.value).toBe(selectedPrice.price.toString());
        });
    });

    describe('Dynamic Form Interaction', () => {
        test('should handle dynamically added form fields', async () => {
            // Start monitoring for dynamic changes
            formFieldDetector.monitorDynamicChanges();

            // Initially detect existing fields
            let detectedFields = await formFieldDetector.detectFields();
            const initialCount = detectedFields.length;

            // Dynamically add a new field
            const newField = document.createElement('input');
            newField.type = 'text';
            newField.name = 'highlights';
            newField.placeholder = 'Enter key highlights';
            mockForm.appendChild(newField);

            // Wait for mutation observer to trigger
            await new Promise(resolve => setTimeout(resolve, 100));

            // Re-detect fields
            detectedFields = await formFieldDetector.detectFields();
            expect(detectedFields.length).toBeGreaterThan(initialCount);

            const highlightsField = detectedFields.find(f => f.type === FieldType.HIGHLIGHTS);
            expect(highlightsField).toBeDefined();

            // Create dropdown for new field
            const dropdown = dropdownManager.createDropdown(highlightsField);
            expect(dropdown).toBeDefined();
        });
    });

    describe('Multiple Dropdown Management', () => {
        test('should manage multiple active dropdowns correctly', async () => {
            const detectedFields = await formFieldDetector.detectFields();

            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);
            const priceField = detectedFields.find(f => f.type === FieldType.PRICE);

            // Create multiple dropdowns
            const titleDropdown = dropdownManager.createDropdown(titleField);
            const priceDropdown = dropdownManager.createDropdown(priceField);

            // Show first dropdown
            dropdownManager.showDropdown(titleDropdown.id, ['Title 1', 'Title 2']);
            expect(titleDropdown.isVisible).toBe(true);
            expect(priceDropdown.isVisible).toBe(false);

            // Show second dropdown (should hide first due to default config)
            dropdownManager.showDropdown(priceDropdown.id, [{ price: 100000 }]);
            expect(titleDropdown.isVisible).toBe(false);
            expect(priceDropdown.isVisible).toBe(true);
            expect(dropdownManager.activeDropdown).toBe(priceDropdown);
        });

        test('should handle dropdown cleanup on field removal', async () => {
            const detectedFields = await formFieldDetector.detectFields();
            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);

            const dropdown = dropdownManager.createDropdown(titleField);
            dropdownManager.showDropdown(dropdown.id, ['Test suggestion']);

            expect(dropdownManager.dropdowns.size).toBe(1);
            expect(dropdown.isVisible).toBe(true);

            // Remove field from DOM
            titleField.element.parentNode.removeChild(titleField.element);

            // Trigger cleanup (normally done by mutation observer)
            dropdownManager.destroyDropdown(dropdown.id);

            expect(dropdownManager.dropdowns.size).toBe(0);
            expect(dropdownManager.activeDropdown).toBeNull();
        });
    });

    describe('Error Handling in UI Workflow', () => {
        test('should handle API failures gracefully in UI', async () => {
            const detectedFields = await formFieldDetector.detectFields();
            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);

            const dropdown = dropdownManager.createDropdown(titleField);

            // Mock API failure
            global.fetch.mockRejectedValue(new Error('Network error'));

            // Attempt to get suggestions
            const result = await apiClient.getContentRecommendations({
                name: 'Test Product',
                category: 'electronics'
            }, 'title');

            // Should return fallback response
            expect(result.success).toBe(false);
            expect(result.dataSource).toBe('fallback');

            // Show fallback suggestions
            dropdownManager.showDropdown(dropdown.id, result.suggestions);
            expect(dropdown.isVisible).toBe(true);
        });
    });

    describe('Keyboard Navigation', () => {
        test('should handle global keyboard shortcuts', async () => {
            const detectedFields = await formFieldDetector.detectFields();
            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);

            const dropdown = dropdownManager.createDropdown(titleField);
            dropdownManager.showDropdown(dropdown.id, ['Suggestion 1', 'Suggestion 2']);

            expect(dropdown.isVisible).toBe(true);

            // Simulate Escape key
            const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' });
            document.dispatchEvent(escapeEvent);

            expect(dropdown.isVisible).toBe(false);
        });

        test('should handle Tab navigation between fields', async () => {
            const detectedFields = await formFieldDetector.detectFields();
            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);
            const priceField = detectedFields.find(f => f.type === FieldType.PRICE);

            const titleDropdown = dropdownManager.createDropdown(titleField);
            const priceDropdown = dropdownManager.createDropdown(priceField);

            dropdownManager.showDropdown(titleDropdown.id, ['Title suggestion']);
            expect(dropdownManager.activeDropdown).toBe(titleDropdown);

            // Simulate Tab key
            const tabEvent = new KeyboardEvent('keydown', { key: 'Tab' });
            document.dispatchEvent(tabEvent);

            expect(titleDropdown.isVisible).toBe(false);
        });
    });

    describe('Responsive Behavior', () => {
        test('should reposition dropdowns on window resize', async () => {
            const detectedFields = await formFieldDetector.detectFields();
            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);

            const dropdown = dropdownManager.createDropdown(titleField);
            dropdownManager.showDropdown(dropdown.id, ['Test suggestion']);

            const repositionSpy = jest.spyOn(dropdown, 'positionDropdown');

            // Simulate window resize
            window.dispatchEvent(new Event('resize'));

            // Should trigger repositioning after debounce
            setTimeout(() => {
                expect(repositionSpy).toHaveBeenCalled();
            }, 150);
        });

        test('should handle scroll events', async () => {
            const detectedFields = await formFieldDetector.detectFields();
            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);

            const dropdown = dropdownManager.createDropdown(titleField);
            dropdownManager.showDropdown(dropdown.id, ['Test suggestion']);

            const repositionSpy = jest.spyOn(dropdown, 'positionDropdown');

            // Simulate scroll
            window.dispatchEvent(new Event('scroll'));

            // Should trigger repositioning via requestAnimationFrame
            expect(window.requestAnimationFrame).toHaveBeenCalled();
        });
    });

    describe('Form State Persistence', () => {
        test('should maintain form state during interactions', async () => {
            const detectedFields = await formFieldDetector.detectFields();
            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);
            const priceField = detectedFields.find(f => f.type === FieldType.PRICE);

            // Set initial values
            titleField.element.value = 'Initial Title';
            priceField.element.value = '100000';

            // Create dropdowns and interact
            const titleDropdown = dropdownManager.createDropdown(titleField);
            const priceDropdown = dropdownManager.createDropdown(priceField);

            // Show title suggestions
            dropdownManager.showDropdown(titleDropdown.id, ['New Title Suggestion']);

            // Select suggestion
            const suggestion = { id: 'sugg1', text: 'New Title Suggestion' };
            dropdownManager.handleSuggestionSelected(titleDropdown, suggestion);

            // Verify title was updated but price remains unchanged
            expect(titleField.element.value).toBe('New Title Suggestion');
            expect(priceField.element.value).toBe('100000');
        });
    });

    describe('Performance and Cleanup', () => {
        test('should clean up resources properly', async () => {
            const detectedFields = await formFieldDetector.detectFields();
            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);

            const dropdown = dropdownManager.createDropdown(titleField);
            dropdownManager.showDropdown(dropdown.id, ['Test']);

            const initialDropdownCount = dropdownManager.dropdowns.size;

            // Destroy manager
            dropdownManager.destroy();

            expect(dropdownManager.dropdowns.size).toBe(0);
            expect(dropdownManager.activeDropdown).toBeNull();
            expect(dropdown.destroyed).toBe(true);
        });

        test('should provide performance statistics', async () => {
            const detectedFields = await formFieldDetector.detectFields();
            const titleField = detectedFields.find(f => f.type === FieldType.TITLE);

            dropdownManager.createDropdown(titleField);

            const stats = dropdownManager.getStats();

            expect(stats).toHaveProperty('totalDropdowns');
            expect(stats).toHaveProperty('visibleDropdowns');
            expect(stats).toHaveProperty('activeDropdown');
            expect(stats).toHaveProperty('fieldMappings');
            expect(stats.totalDropdowns).toBe(1);
        });
    });

    describe('Cross-Component Integration', () => {
        test('should integrate form detection with dropdown management', async () => {
            // Detect all fields
            const detectedFields = await formFieldDetector.detectFields();

            // Create dropdowns for all detected fields
            const dropdowns = detectedFields.map(field => dropdownManager.createDropdown(field));

            expect(dropdowns.length).toBe(detectedFields.length);
            expect(dropdownManager.dropdowns.size).toBe(detectedFields.length);

            // Verify field-dropdown mapping
            detectedFields.forEach(field => {
                const mappedDropdown = dropdownManager.getDropdownByField(field.element);
                expect(mappedDropdown).toBeDefined();
                expect(mappedDropdown.field).toBe(field);
            });
        });

        test('should handle complex form interactions', async () => {
            const detectedFields = await formFieldDetector.detectFields();

            // Simulate a complex workflow
            const workflows = [
                { fieldType: FieldType.TITLE, suggestions: ['Title 1', 'Title 2'] },
                { fieldType: FieldType.PRICE, suggestions: [{ price: 100000 }, { price: 120000 }] },
                { fieldType: FieldType.DESCRIPTION, suggestions: ['Description 1', 'Description 2'] }
            ];

            for (const workflow of workflows) {
                const field = detectedFields.find(f => f.type === workflow.fieldType);
                if (field) {
                    const dropdown = dropdownManager.createDropdown(field);
                    dropdownManager.showDropdown(dropdown.id, workflow.suggestions);

                    expect(dropdown.isVisible).toBe(true);

                    // Simulate user interaction
                    const selectedSuggestion = workflow.suggestions[0];
                    dropdownManager.handleSuggestionSelected(dropdown, selectedSuggestion);

                    // Verify field was updated
                    if (typeof selectedSuggestion === 'string') {
                        expect(field.element.value).toBe(selectedSuggestion);
                    } else if (selectedSuggestion.price) {
                        expect(field.element.value).toBe(selectedSuggestion.price.toString());
                    }
                }
            }
        });
    });
});