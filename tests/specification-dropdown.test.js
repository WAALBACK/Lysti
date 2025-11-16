/**
 * Tests for Specification Dropdown Service
 * Validates categorized suggestions, content application, and duplication prevention
 */

// Polyfill for TextEncoder/TextDecoder
const { TextEncoder, TextDecoder } = require('util');
global.TextEncoder = TextEncoder;
global.TextDecoder = TextDecoder;

const { JSDOM } = require('jsdom');

// Mock the global environment
const dom = new JSDOM(`
<!DOCTYPE html>
<html>
<head><title>Test</title></head>
<body>
    <form id="vendor-form">
        <textarea id="specifications" name="specifications" placeholder="Enter product specifications"></textarea>
        <textarea id="highlights" name="highlights" placeholder="Enter key highlights"></textarea>
        <input id="title" name="title" value="Samsung Galaxy A54" />
        <select id="category" name="category">
            <option value="electronics">Electronics</option>
        </select>
        <input id="brand" name="brand" value="Samsung" />
    </form>
</body>
</html>
`);

global.window = dom.window;
global.document = dom.window.document;
global.HTMLElement = dom.window.HTMLElement;
global.Event = dom.window.Event;
global.CustomEvent = dom.window.CustomEvent;
global.fetch = jest.fn();

// Mock the dropdown manager
global.window.getDropdownManager = jest.fn(() => ({
    getDropdownByField: jest.fn(),
    createDropdown: jest.fn(() => ({ id: 'test-dropdown' })),
    showDropdownLoading: jest.fn(),
    hideDropdownLoading: jest.fn(),
    showDropdown: jest.fn(),
    hideDropdown: jest.fn()
}));

// Mock the AIRecommendationDropdown
global.window.AIRecommendationDropdown = class MockAIRecommendationDropdown {
    constructor(field, options) {
        this.id = 'mock-dropdown';
        this.field = field;
        this.options = options;
    }
};

// Load the specification dropdown service
const specificationDropdownModule = require('../src/extension/services/specificationDropdown.js');
const { SpecificationDropdown, getSpecificationDropdown } = specificationDropdownModule;

describe('SpecificationDropdown', () => {
    let specDropdown;
    let mockFetch;

    beforeEach(() => {
        specDropdown = new SpecificationDropdown();
        mockFetch = global.fetch;
        jest.clearAllMocks();
    });

    afterEach(() => {
        if (specDropdown) {
            specDropdown.destroy();
        }
    });

    describe('Field Detection', () => {
        test('should detect specification fields correctly', () => {
            const specField = document.getElementById('specifications');
            const detected = specDropdown.detectSpecificationField(specField);

            expect(detected).toBeTruthy();
            expect(detected.type).toBe('specifications');
            expect(detected.element).toBe(specField);
            expect(detected.confidence).toBeGreaterThan(50);
        });

        test('should detect highlights fields correctly', () => {
            const highlightsField = document.getElementById('highlights');
            const detected = specDropdown.detectSpecificationField(highlightsField);

            expect(detected).toBeTruthy();
            expect(detected.type).toBe('highlights');
            expect(detected.element).toBe(highlightsField);
        });

        test('should not detect non-specification fields', () => {
            const titleField = document.getElementById('title');
            const detected = specDropdown.detectSpecificationField(titleField);

            expect(detected).toBeNull();
        });

        test('should extract field context correctly', () => {
            const specField = document.getElementById('specifications');
            const context = specDropdown.extractFieldContext(specField);

            expect(context).toHaveProperty('placeholder');
            expect(context).toHaveProperty('currentValue');
            expect(context).toHaveProperty('required');
            expect(context.placeholder).toBe('Enter product specifications');
        });
    });

    describe('Product Context Extraction', () => {
        test('should extract product context from page', () => {
            const field = { element: document.getElementById('specifications') };
            const context = specDropdown.extractProductContext(field);

            expect(context.title).toBe('Samsung Galaxy A54');
            expect(context.category).toBe('electronics');
            expect(context.brand).toBe('Samsung');
            expect(context.region).toBe('kenya');
        });

        test('should handle missing product information gracefully', () => {
            // Clear the form values
            document.getElementById('title').value = '';
            document.getElementById('category').value = '';
            document.getElementById('brand').value = '';

            const field = { element: document.getElementById('specifications') };
            const context = specDropdown.extractProductContext(field);

            expect(context.title).toBe('');
            expect(context.category).toBe('');
            expect(context.brand).toBe('');
            expect(context.region).toBe('kenya');
        });
    });

    describe('Specification Parsing', () => {
        test('should parse current specifications from field value', () => {
            const currentValue = `• High-quality display
• Long battery life
• Fast charging: 25W
• Camera: 50MP main camera`;

            const parsed = specDropdown.parseCurrentSpecifications(currentValue);

            expect(parsed).toHaveProperty('spec_1');
            expect(parsed).toHaveProperty('spec_2');
            expect(parsed).toHaveProperty('Fast charging');
            expect(parsed).toHaveProperty('Camera');
            expect(parsed['Fast charging']).toBe('25W');
            expect(parsed['Camera']).toBe('50MP main camera');
        });

        test('should handle empty specification values', () => {
            const parsed = specDropdown.parseCurrentSpecifications('');
            expect(parsed).toEqual({});

            const parsedNull = specDropdown.parseCurrentSpecifications(null);
            expect(parsedNull).toEqual({});
        });
    });

    describe('API Integration', () => {
        test('should fetch specification recommendations from API', async () => {
            const mockResponse = {
                success: true,
                data: {
                    recommendations: [
                        {
                            specification: 'Display Size',
                            value: '6.4 inches',
                            category: 'technical',
                            priority: 'high',
                            reasoning: 'Common in this category',
                            confidence: 85
                        },
                        {
                            specification: 'Water Resistant',
                            value: 'IP67',
                            category: 'feature',
                            priority: 'medium',
                            reasoning: 'Popular feature',
                            confidence: 75
                        }
                    ]
                }
            };

            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve(mockResponse)
            });

            const field = {
                element: document.getElementById('specifications'),
                type: 'specifications',
                context: { currentValue: '' }
            };

            const suggestions = await specDropdown.fetchSpecificationRecommendations(field);

            expect(mockFetch).toHaveBeenCalledWith('/api/ai-recommendations/specifications', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: expect.stringContaining('Samsung Galaxy A54')
            });

            expect(suggestions).toHaveLength(2);
            expect(suggestions[0]).toHaveProperty('category');
            expect(suggestions[0]).toHaveProperty('categoryLabel');
            expect(suggestions[0]).toHaveProperty('categoryIcon');
        });

        test('should handle API errors gracefully', async () => {
            mockFetch.mockRejectedValueOnce(new Error('Network error'));

            const field = {
                element: document.getElementById('specifications'),
                type: 'specifications',
                context: { currentValue: '' }
            };

            const suggestions = await specDropdown.generateSpecificationSuggestions(field);

            // Should return fallback suggestions
            expect(suggestions).toHaveLength(6); // 2 per category * 3 categories
            expect(suggestions[0]).toHaveProperty('metadata');
            expect(suggestions[0].metadata.isFallback).toBe(true);
        });
    });

    describe('Suggestion Transformation', () => {
        test('should transform API response to categorized suggestions', () => {
            const apiData = {
                recommendations: [
                    {
                        specification: 'Display Size',
                        value: '6.4 inches',
                        category: 'technical',
                        confidence: 85,
                        reasoning: 'Common specification'
                    },
                    {
                        specification: 'Long Battery Life',
                        value: '',
                        category: 'benefit',
                        confidence: 75,
                        reasoning: 'Customer benefit'
                    }
                ]
            };

            const field = { element: document.getElementById('specifications') };
            const suggestions = specDropdown.transformApiResponseToSuggestions(apiData, field);

            expect(suggestions).toHaveLength(2);
            
            const technicalSuggestion = suggestions.find(s => s.category === 'technical');
            expect(technicalSuggestion).toBeTruthy();
            expect(technicalSuggestion.text).toBe('Display Size: 6.4 inches');
            expect(technicalSuggestion.categoryLabel).toBe('Technical');
            expect(technicalSuggestion.categoryIcon).toBe('🔧');

            const benefitSuggestion = suggestions.find(s => s.category === 'benefit');
            expect(benefitSuggestion).toBeTruthy();
            expect(benefitSuggestion.text).toBe('Long Battery Life');
            expect(benefitSuggestion.categoryLabel).toBe('Benefits');
        });

        test('should sort suggestions by priority and confidence', () => {
            const apiData = {
                recommendations: [
                    { specification: 'Spec1', category: 'technical', confidence: 60 },
                    { specification: 'Spec2', category: 'feature', confidence: 90 },
                    { specification: 'Spec3', category: 'benefit', confidence: 80 }
                ]
            };

            const field = { element: document.getElementById('specifications') };
            const suggestions = specDropdown.transformApiResponseToSuggestions(apiData, field);

            // Should be sorted by priority (feature=1, benefit=2, technical=3) then confidence
            expect(suggestions[0].category).toBe('feature');
            expect(suggestions[1].category).toBe('benefit');
            expect(suggestions[2].category).toBe('technical');
        });
    });

    describe('Content Application', () => {
        test('should apply specification without duplication', () => {
            const field = document.getElementById('specifications');
            field.value = '• High-quality display\n• Long battery life';

            const suggestion = {
                text: 'Fast charging support',
                category: 'feature'
            };

            specDropdown.applySpecificationToField(field, suggestion);

            expect(field.value).toBe('• High-quality display\n• Long battery life\n• Fast charging support');
        });

        test('should detect and prevent duplicate specifications', () => {
            const field = document.getElementById('specifications');
            field.value = '• High-quality display\n• Long battery life';

            const duplicateSuggestion = {
                text: 'High quality display',
                category: 'feature'
            };

            const isDuplicate = specDropdown.isDuplicateSpecification(field.value, duplicateSuggestion.text);
            expect(isDuplicate).toBe(true);
        });

        test('should format specifications consistently', () => {
            // Test bullet point format
            const formatted1 = specDropdown.formatSpecificationForField('• First spec', 'Second spec', {});
            expect(formatted1).toBe('• First spec\n• Second spec');

            // Test numbered format
            const formatted2 = specDropdown.formatSpecificationForField('1. First spec', 'Second spec', {});
            expect(formatted2).toBe('1. First spec\n2. Second spec');

            // Test plain format
            const formatted3 = specDropdown.formatSpecificationForField('First spec', 'Second spec', {});
            expect(formatted3).toBe('First spec\n• Second spec');
        });

        test('should handle empty field correctly', () => {
            const formatted = specDropdown.formatSpecificationForField('', 'First spec', {});
            expect(formatted).toBe('• First spec');
        });
    });

    describe('Caching', () => {
        test('should cache specification suggestions', async () => {
            const field = {
                element: document.getElementById('specifications'),
                type: 'specifications',
                context: { currentValue: '' }
            };

            // Mock successful API response
            mockFetch.mockResolvedValueOnce({
                ok: true,
                json: () => Promise.resolve({
                    success: true,
                    data: { recommendations: [] }
                })
            });

            // First call should hit API
            await specDropdown.generateSpecificationSuggestions(field);
            expect(mockFetch).toHaveBeenCalledTimes(1);

            // Second call should use cache
            await specDropdown.generateSpecificationSuggestions(field);
            expect(mockFetch).toHaveBeenCalledTimes(1);
        });

        test('should refresh cache when field value changes significantly', () => {
            const field = {
                element: document.getElementById('specifications'),
                type: 'specifications',
                context: { currentValue: 'short' }
            };

            // Cache some data
            const cacheKey = specDropdown.getCacheKey(field);
            specDropdown.cache.set(cacheKey, {
                suggestions: [],
                timestamp: Date.now(),
                fieldValue: 'short'
            });

            // Change field value significantly
            field.element.value = 'This is a much longer specification text that should trigger a refresh';

            const shouldRefresh = specDropdown.shouldRefreshRecommendations(field);
            expect(shouldRefresh).toBe(true);
        });
    });

    describe('Fallback Suggestions', () => {
        test('should provide fallback suggestions when API fails', () => {
            const field = { element: document.getElementById('specifications') };
            const fallbacks = specDropdown.getFallbackSuggestions(field);

            expect(fallbacks).toHaveLength(6); // 2 per category * 3 categories
            expect(fallbacks.every(s => s.metadata.isFallback)).toBe(true);
            
            const categories = [...new Set(fallbacks.map(s => s.category))];
            expect(categories).toContain('feature');
            expect(categories).toContain('benefit');
            expect(categories).toContain('technical');
        });
    });

    describe('Event Handling', () => {
        test('should handle field focus events', async () => {
            const specField = document.getElementById('specifications');
            
            // Mock the dropdown manager methods
            const mockDropdownManager = window.getDropdownManager();
            mockDropdownManager.createDropdown.mockReturnValue({ id: 'test-dropdown' });

            // Simulate field focus
            await specDropdown.handleFieldFocus({
                element: specField,
                type: 'specifications',
                context: { currentValue: '' }
            });

            expect(mockDropdownManager.createDropdown).toHaveBeenCalled();
            expect(mockDropdownManager.showDropdownLoading).toHaveBeenCalledWith('test-dropdown');
        });

        test('should handle suggestion selection events', () => {
            const field = document.getElementById('specifications');
            const suggestion = {
                text: 'Test specification',
                category: 'feature',
                confidence: 80
            };

            // Spy on the analytics logging
            const logSpy = jest.spyOn(specDropdown, 'logSpecificationAnalytics');

            specDropdown.handleSuggestionSelected({
                suggestion,
                field: { element: field, type: 'specifications' }
            });

            expect(logSpy).toHaveBeenCalledWith('specification_applied', {
                fieldType: 'specifications',
                category: 'feature',
                confidence: 80,
                isFallback: false
            });
        });
    });

    describe('Singleton Pattern', () => {
        test('should return same instance from getSpecificationDropdown', () => {
            const instance1 = getSpecificationDropdown();
            const instance2 = getSpecificationDropdown();

            expect(instance1).toBe(instance2);
            expect(instance1).toBeInstanceOf(SpecificationDropdown);
        });
    });
});