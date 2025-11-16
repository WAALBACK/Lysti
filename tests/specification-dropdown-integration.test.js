/**
 * Specification Dropdown Integration Tests
 * Tests the complete specification dropdown functionality including API integration
 */

const { SpecificationDropdown } = require('../src/extension/services/specificationDropdown.js');

// Mock dependencies
global.fetch = jest.fn();
global.window = {
    getDropdownManager: jest.fn(),
    getSpecificationDropdown: jest.fn()
};
global.document = {
    dispatchEvent: jest.fn(),
    createElement: jest.fn(() => ({
        textContent: '',
        innerHTML: ''
    }))
};

describe('SpecificationDropdown Integration', () => {
    let specificationDropdown;
    let mockDropdownManager;
    let mockDropdown;

    beforeEach(() => {
        // Reset mocks
        jest.clearAllMocks();
        
        // Create mock dropdown manager
        mockDropdown = {
            id: 'test-dropdown-1',
            show: jest.fn(),
            hide: jest.fn(),
            showLoading: jest.fn(),
            hideLoading: jest.fn()
        };
        
        mockDropdownManager = {
            createDropdown: jest.fn().mockReturnValue(mockDropdown),
            showDropdown: jest.fn(),
            showDropdownLoading: jest.fn(),
            hideDropdownLoading: jest.fn()
        };
        
        global.window.getDropdownManager = jest.fn().mockReturnValue(mockDropdownManager);
        
        // Create specification dropdown instance
        specificationDropdown = new SpecificationDropdown();
        global.window.getSpecificationDropdown = jest.fn().mockReturnValue(specificationDropdown);
    });

    describe('Field Detection', () => {
        test('should detect specification fields correctly', () => {
            const mockElement = {
                tagName: 'textarea',
                name: 'product-specifications',
                id: 'spec-field',
                className: 'form-control',
                placeholder: 'Enter specifications',
                required: false,
                value: ''
            };

            const result = specificationDropdown.detectSpecificationField(mockElement);

            expect(result).toBeTruthy();
            expect(result.type).toBe('specifications');
            expect(result.confidence).toBe(80);
            expect(result.element).toBe(mockElement);
        });

        test('should detect highlights fields correctly', () => {
            const mockElement = {
                tagName: 'textarea',
                name: 'product-highlights',
                id: 'highlights-field',
                className: 'form-control',
                placeholder: 'Enter key features',
                required: true,
                value: ''
            };

            const result = specificationDropdown.detectSpecificationField(mockElement);

            expect(result).toBeTruthy();
            expect(result.type).toBe('highlights');
            expect(result.confidence).toBe(80);
        });

        test('should return null for non-specification fields', () => {
            const mockElement = {
                tagName: 'input',
                name: 'product-title',
                id: 'title-field',
                className: 'form-control',
                placeholder: 'Enter title',
                required: true,
                value: ''
            };

            const result = specificationDropdown.detectSpecificationField(mockElement);

            expect(result).toBeNull();
        });
    });

    describe('Dropdown Creation', () => {
        test('should create specification dropdown successfully', async () => {
            const mockField = {
                element: {
                    tagName: 'textarea',
                    name: 'specifications',
                    value: ''
                },
                type: 'specifications',
                context: {
                    currentValue: ''
                }
            };

            // Mock successful API response
            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    success: true,
                    data: {
                        recommendations: [
                            {
                                specification: 'Display Size',
                                value: '6.1 inches',
                                category: 'technical',
                                priority: 'high',
                                reasoning: 'Common in similar products',
                                confidence: 85
                            },
                            {
                                specification: 'High-quality materials',
                                value: '',
                                category: 'feature',
                                priority: 'medium',
                                reasoning: 'Important product feature',
                                confidence: 75
                            }
                        ]
                    }
                })
            });

            const dropdownId = await specificationDropdown.createSpecificationDropdown(mockField);

            expect(dropdownId).toBe('test-dropdown-1');
            expect(mockDropdownManager.createDropdown).toHaveBeenCalledWith(mockField, {
                categorized: true,
                maxSuggestions: 8,
                showConfidence: true,
                showReasoning: true
            });
            expect(mockDropdownManager.showDropdownLoading).toHaveBeenCalledWith('test-dropdown-1');
            expect(mockDropdownManager.hideDropdownLoading).toHaveBeenCalledWith('test-dropdown-1');
            expect(mockDropdownManager.showDropdown).toHaveBeenCalled();
        });

        test('should handle API errors gracefully', async () => {
            const mockField = {
                element: {
                    tagName: 'textarea',
                    name: 'specifications',
                    value: ''
                },
                type: 'specifications',
                context: {
                    currentValue: ''
                }
            };

            // Mock API error
            global.fetch.mockResolvedValueOnce({
                ok: false,
                status: 500,
                statusText: 'Internal Server Error'
            });

            const dropdownId = await specificationDropdown.createSpecificationDropdown(mockField);

            expect(dropdownId).toBe('test-dropdown-1');
            // Should still create dropdown with fallback suggestions
            expect(mockDropdownManager.showDropdown).toHaveBeenCalled();
            
            // Get the suggestions passed to showDropdown
            const showDropdownCall = mockDropdownManager.showDropdown.mock.calls[0];
            const suggestions = showDropdownCall[1];
            
            expect(suggestions).toHaveLength(5); // Fallback suggestions
            expect(suggestions[0].metadata.isFallback).toBe(true);
        });
    });

    describe('Specification Application', () => {
        test('should apply specification without duplication', () => {
            const mockField = {
                value: '• High-quality materials\n• Durable construction',
                dispatchEvent: jest.fn()
            };

            const suggestion = {
                text: 'Warranty included'
            };

            specificationDropdown.applySpecificationToField(mockField, suggestion);

            expect(mockField.value).toBe('• High-quality materials\n• Durable construction\n• Warranty included');
            expect(mockField.dispatchEvent).toHaveBeenCalledTimes(2); // input and change events
        });

        test('should prevent duplicate specifications', () => {
            const mockField = {
                value: '• High-quality materials\n• Durable construction',
                dispatchEvent: jest.fn()
            };

            const suggestion = {
                text: 'High-quality materials' // Duplicate
            };

            const originalValue = mockField.value;
            specificationDropdown.applySpecificationToField(mockField, suggestion);

            expect(mockField.value).toBe(originalValue); // Should not change
            expect(mockField.dispatchEvent).not.toHaveBeenCalled();
        });

        test('should format specifications consistently', () => {
            const mockField = {
                value: '',
                dispatchEvent: jest.fn()
            };

            const suggestion = {
                text: 'First specification'
            };

            specificationDropdown.applySpecificationToField(mockField, suggestion);

            expect(mockField.value).toBe('• First specification');
        });
    });

    describe('API Integration', () => {
        test('should make correct API request', async () => {
            const mockField = {
                element: {
                    value: '• Existing spec'
                },
                type: 'specifications',
                context: {
                    currentValue: '• Existing spec'
                }
            };

            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    success: true,
                    data: {
                        recommendations: []
                    }
                })
            });

            await specificationDropdown.generateSpecificationRecommendations(mockField);

            expect(global.fetch).toHaveBeenCalledWith('/api/ai-recommendations/specifications', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: expect.stringContaining('"currentSpecifications"')
            });

            // Verify request body structure
            const requestBody = JSON.parse(global.fetch.mock.calls[0][1].body);
            expect(requestBody.userProduct).toBeDefined();
            expect(requestBody.userProduct.currentSpecifications).toBeDefined();
            expect(requestBody.region).toBe('kenya');
        });

        test('should parse current specifications correctly', () => {
            const currentValue = `• Display Size: 6.1 inches
• Battery: 4000mAh
• Camera: 48MP main camera`;

            const parsed = specificationDropdown.parseCurrentSpecifications(currentValue);

            expect(parsed).toEqual({
                'Display Size': '6.1 inches',
                'Battery': '4000mAh',
                'Camera': '48MP main camera'
            });
        });
    });

    describe('Categorized Suggestions', () => {
        test('should format suggestions with categories correctly', () => {
            const apiRecommendations = [
                {
                    specification: 'Display Size',
                    value: '6.1 inches',
                    category: 'technical',
                    priority: 'high',
                    reasoning: 'Technical specification',
                    confidence: 90
                },
                {
                    specification: 'High-quality materials',
                    value: '',
                    category: 'feature',
                    priority: 'medium',
                    reasoning: 'Product feature',
                    confidence: 80
                }
            ];

            const formatted = specificationDropdown.formatRecommendationsForDropdown(apiRecommendations);

            expect(formatted).toHaveLength(2);
            expect(formatted[0].category).toBe('technical');
            expect(formatted[0].categoryLabel).toBe('Technical');
            expect(formatted[0].categoryIcon).toBe('🔧');
            expect(formatted[1].category).toBe('feature');
            expect(formatted[1].categoryLabel).toBe('Features');
            expect(formatted[1].categoryIcon).toBe('⚡');
        });

        test('should sort suggestions by category priority and confidence', () => {
            const apiRecommendations = [
                {
                    specification: 'Low confidence tech',
                    category: 'technical',
                    confidence: 60
                },
                {
                    specification: 'High confidence feature',
                    category: 'feature',
                    confidence: 90
                },
                {
                    specification: 'Medium confidence benefit',
                    category: 'benefit',
                    confidence: 75
                }
            ];

            const formatted = specificationDropdown.formatRecommendationsForDropdown(apiRecommendations);

            // Should be sorted by category priority (feature=1, benefit=2, technical=3), then by confidence
            expect(formatted[0].specification).toBe('High confidence feature');
            expect(formatted[1].specification).toBe('Medium confidence benefit');
            expect(formatted[2].specification).toBe('Low confidence tech');
        });
    });

    describe('Caching', () => {
        test('should cache recommendations', async () => {
            const mockField = {
                element: { value: '' },
                type: 'specifications',
                context: { currentValue: '' }
            };

            global.fetch.mockResolvedValueOnce({
                ok: true,
                json: async () => ({
                    success: true,
                    data: { recommendations: [] }
                })
            });

            // First call
            await specificationDropdown.generateSpecificationRecommendations(mockField);
            expect(global.fetch).toHaveBeenCalledTimes(1);

            // Second call should use cache
            await specificationDropdown.generateSpecificationRecommendations(mockField);
            expect(global.fetch).toHaveBeenCalledTimes(1); // Still only 1 call
        });
    });
});