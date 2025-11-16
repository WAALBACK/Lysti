/**
 * Tests for Dropdown Manager
 * Tests the DropdownManager class for managing multiple AI recommendation dropdowns
 */

// Mock AIRecommendationDropdown
global.AIRecommendationDropdown = class MockAIRecommendationDropdown {
    constructor(field, options) {
        this.id = `dropdown_${Math.random().toString(36).substr(2, 9)}`;
        this.field = field;
        this.fieldType = field.type;
        this.options = options;
        this.isVisible = false;
        this.createdAt = Date.now();
        this.element = {
            matches: jest.fn().mockReturnValue(false)
        };
    }

    show(suggestions = []) {
        this.isVisible = true;
        this.suggestions = suggestions;
    }

    hide() {
        this.isVisible = false;
    }

    showLoading() {
        this.loading = true;
    }

    hideLoading() {
        this.loading = false;
    }

    positionDropdown() {
        // Mock positioning
    }

    destroy() {
        this.destroyed = true;
    }
};

// Mock DOM environment
global.window = {
    HTMLElement: class HTMLElement {},
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    requestAnimationFrame: jest.fn(cb => setTimeout(cb, 0))
};

global.document = {
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
    createElement: jest.fn(() => ({
        addEventListener: jest.fn(),
        removeEventListener: jest.fn(),
        matches: jest.fn().mockReturnValue(false)
    }))
};

const { DropdownManager, getDropdownManager } = require('../src/extension/services/dropdownManager');

describe('DropdownManager', () => {
    let manager;
    let mockField;

    beforeEach(() => {
        // Clear all mocks
        jest.clearAllMocks();

        // Create manager instance
        manager = new DropdownManager();

        // Create mock field
        mockField = {
            element: document.createElement('input'),
            type: 'price',
            context: { placeholder: 'Enter price' }
        };
    });

    afterEach(() => {
        if (manager) {
            manager.destroy();
        }
    });

    describe('Constructor and Initialization', () => {
        test('should initialize with correct default state', () => {
            expect(manager.dropdowns).toBeInstanceOf(Map);
            expect(manager.activeDropdown).toBeNull();
            expect(manager.fieldDropdownMap).toBeInstanceOf(Map);
            expect(manager.config.maxConcurrentDropdowns).toBe(3);
            expect(manager.config.hideOthersOnShow).toBe(true);
        });

        test('should initialize global event listeners', () => {
            expect(document.addEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
            expect(document.addEventListener).toHaveBeenCalledWith('click', expect.any(Function));
            expect(window.addEventListener).toHaveBeenCalledWith('resize', expect.any(Function));
            expect(window.addEventListener).toHaveBeenCalledWith('scroll', expect.any(Function));
        });
    });

    describe('createDropdown', () => {
        test('should create a new dropdown for a field', () => {
            const dropdown = manager.createDropdown(mockField);

            expect(dropdown).toBeDefined();
            expect(dropdown.field).toBe(mockField);
            expect(dropdown.fieldType).toBe('price');
            expect(manager.dropdowns.has(dropdown.id)).toBe(true);
            expect(manager.fieldDropdownMap.get(mockField.element)).toBe(dropdown);
        });

        test('should return existing dropdown for same field', () => {
            const dropdown1 = manager.createDropdown(mockField);
            const dropdown2 = manager.createDropdown(mockField);

            expect(dropdown1).toBe(dropdown2);
            expect(manager.dropdowns.size).toBe(1);
        });

        test('should enforce maximum concurrent dropdowns', () => {
            // Create maximum allowed dropdowns
            const fields = [];
            for (let i = 0; i < 4; i++) {
                fields.push({
                    element: document.createElement('input'),
                    type: `field${i}`
                });
            }

            // Create first 3 dropdowns
            const dropdowns = fields.slice(0, 3).map(field => manager.createDropdown(field));
            expect(manager.dropdowns.size).toBe(3);

            // Create 4th dropdown - should cleanup oldest
            const fourthDropdown = manager.createDropdown(fields[3]);
            expect(manager.dropdowns.size).toBe(3); // Still 3 total
            expect(manager.dropdowns.has(dropdowns[0].id)).toBe(false); // Oldest removed
            expect(manager.dropdowns.has(fourthDropdown.id)).toBe(true);
        });

        test('should handle missing AIRecommendationDropdown gracefully', () => {
            const originalAI = global.AIRecommendationDropdown;
            delete global.AIRecommendationDropdown;

            const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

            const dropdown = manager.createDropdown(mockField);
            expect(dropdown).toBeNull();
            expect(consoleSpy).toHaveBeenCalledWith('AIRecommendationDropdown not available');

            global.AIRecommendationDropdown = originalAI;
            consoleSpy.mockRestore();
        });
    });

    describe('showDropdown and hideDropdown', () => {
        let dropdown;

        beforeEach(() => {
            dropdown = manager.createDropdown(mockField);
        });

        test('should show dropdown with suggestions', () => {
            const suggestions = [{ text: 'Suggestion 1' }, { text: 'Suggestion 2' }];

            manager.showDropdown(dropdown.id, suggestions);

            expect(dropdown.isVisible).toBe(true);
            expect(dropdown.suggestions).toEqual(suggestions);
            expect(manager.activeDropdown).toBe(dropdown);
        });

        test('should hide other dropdowns when showing new one', () => {
            const field2 = {
                element: document.createElement('input'),
                type: 'sku'
            };
            const dropdown2 = manager.createDropdown(field2);

            // Show first dropdown
            manager.showDropdown(dropdown.id);
            expect(dropdown.isVisible).toBe(true);
            expect(dropdown2.isVisible).toBe(false);

            // Show second dropdown - first should be hidden
            manager.showDropdown(dropdown2.id);
            expect(dropdown.isVisible).toBe(false);
            expect(dropdown2.isVisible).toBe(true);
        });

        test('should hide specific dropdown', () => {
            manager.showDropdown(dropdown.id);
            expect(dropdown.isVisible).toBe(true);

            manager.hideDropdown(dropdown.id);
            expect(dropdown.isVisible).toBe(false);
            expect(manager.activeDropdown).toBeNull();
        });

        test('should handle non-existent dropdown gracefully', () => {
            const consoleSpy = jest.spyOn(console, 'warn').mockImplementation();

            manager.showDropdown('non-existent-id');
            expect(consoleSpy).toHaveBeenCalledWith('Dropdown non-existent-id not found');

            manager.hideDropdown('non-existent-id');
            // Should not throw

            consoleSpy.mockRestore();
        });
    });

    describe('destroyDropdown', () => {
        test('should destroy dropdown and clean up references', () => {
            const dropdown = manager.createDropdown(mockField);
            manager.showDropdown(dropdown.id);

            manager.destroyDropdown(dropdown.id);

            expect(manager.dropdowns.has(dropdown.id)).toBe(false);
            expect(manager.fieldDropdownMap.has(mockField.element)).toBe(false);
            expect(manager.activeDropdown).toBeNull();
            expect(dropdown.destroyed).toBe(true);
        });

        test('should handle destroying non-existent dropdown', () => {
            expect(() => manager.destroyDropdown('non-existent')).not.toThrow();
        });
    });

    describe('Dropdown Retrieval Methods', () => {
        let dropdown;

        beforeEach(() => {
            dropdown = manager.createDropdown(mockField);
        });

        test('should get dropdown by field element', () => {
            const retrieved = manager.getDropdownByField(mockField.element);
            expect(retrieved).toBe(dropdown);
        });

        test('should get dropdown by ID', () => {
            const retrieved = manager.getDropdownById(dropdown.id);
            expect(retrieved).toBe(dropdown);
        });

        test('should return null for non-existent dropdowns', () => {
            expect(manager.getDropdownByField(document.createElement('div'))).toBeNull();
            expect(manager.getDropdownById('non-existent')).toBeNull();
        });

        test('should get all dropdowns', () => {
            const field2 = { element: document.createElement('input'), type: 'sku' };
            const dropdown2 = manager.createDropdown(field2);

            const all = manager.getAllDropdowns();
            expect(all).toHaveLength(2);
            expect(all).toContain(dropdown);
            expect(all).toContain(dropdown2);
        });

        test('should get visible dropdowns', () => {
            const field2 = { element: document.createElement('input'), type: 'sku' };
            const dropdown2 = manager.createDropdown(field2);

            manager.showDropdown(dropdown.id);

            const visible = manager.getVisibleDropdowns();
            expect(visible).toHaveLength(1);
            expect(visible[0]).toBe(dropdown);
        });
    });

    describe('Loading States', () => {
        let dropdown;

        beforeEach(() => {
            dropdown = manager.createDropdown(mockField);
        });

        test('should show and hide loading state', () => {
            manager.showDropdownLoading(dropdown.id);
            expect(dropdown.loading).toBe(true);
            expect(manager.activeDropdown).toBe(dropdown);

            manager.hideDropdownLoading(dropdown.id);
            expect(dropdown.loading).toBe(false);
        });

        test('should hide other dropdowns when showing loading', () => {
            const field2 = { element: document.createElement('input'), type: 'sku' };
            const dropdown2 = manager.createDropdown(field2);

            manager.showDropdown(dropdown.id);
            manager.showDropdownLoading(dropdown2.id);

            expect(dropdown.isVisible).toBe(false);
            expect(dropdown2.loading).toBe(true);
        });
    });

    describe('Positioning', () => {
        let dropdown;

        beforeEach(() => {
            dropdown = manager.createDropdown(mockField);
        });

        test('should position individual dropdown', () => {
            const positionSpy = jest.spyOn(dropdown, 'positionDropdown');

            manager.positionDropdown(dropdown.id);

            expect(positionSpy).toHaveBeenCalled();
        });

        test('should reposition all visible dropdowns', () => {
            const field2 = { element: document.createElement('input'), type: 'sku' };
            const dropdown2 = manager.createDropdown(field2);

            manager.showDropdown(dropdown.id);
            manager.showDropdown(dropdown2.id);

            const positionSpy1 = jest.spyOn(dropdown, 'positionDropdown');
            const positionSpy2 = jest.spyOn(dropdown2, 'positionDropdown');

            manager.repositionAllDropdowns();

            expect(positionSpy1).toHaveBeenCalled();
            expect(positionSpy2).toHaveBeenCalled();
        });
    });

    describe('Event Handling', () => {
        let dropdown;

        beforeEach(() => {
            dropdown = manager.createDropdown(mockField);
        });

        test('should handle global Escape key', () => {
            manager.showDropdown(dropdown.id);
            expect(dropdown.isVisible).toBe(true);

            const escapeEvent = new KeyboardEvent('keydown', { key: 'Escape' });
            manager.handleGlobalKeydown(escapeEvent);

            expect(dropdown.isVisible).toBe(false);
        });

        test('should handle Tab key with active dropdown', () => {
            manager.showDropdown(dropdown.id);
            expect(manager.activeDropdown).toBe(dropdown);

            const tabEvent = new KeyboardEvent('keydown', { key: 'Tab' });
            manager.handleGlobalKeydown(tabEvent);

            expect(dropdown.isVisible).toBe(false);
        });

        test('should handle window resize with debouncing', async () => {
            const repositionSpy = jest.spyOn(manager, 'repositionAllDropdowns');

            manager.handleWindowResize();

            // Should debounce the call
            expect(repositionSpy).not.toHaveBeenCalled();

            // Wait for debounce timeout
            await new Promise(resolve => setTimeout(resolve, 150));

            expect(repositionSpy).toHaveBeenCalled();
        });

        test('should handle window scroll with throttling', () => {
            const repositionSpy = jest.spyOn(manager, 'repositionAllDropdowns');

            manager.handleWindowScroll();

            expect(repositionSpy).not.toHaveBeenCalled();

            // Simulate requestAnimationFrame callback
            expect(window.requestAnimationFrame).toHaveBeenCalled();
        });

        test('should handle suggestion selection', () => {
            const suggestion = { id: 'suggestion1', confidence: 85 };
            const dispatchSpy = jest.spyOn(manager, 'dispatchEvent');
            const logSpy = jest.spyOn(manager, 'logAnalytics');

            manager.handleSuggestionSelected(dropdown, suggestion);

            expect(logSpy).toHaveBeenCalledWith('suggestion_selected', {
                dropdownId: dropdown.id,
                fieldType: dropdown.fieldType,
                suggestionId: suggestion.id,
                confidence: suggestion.confidence
            });

            expect(dispatchSpy).toHaveBeenCalledWith('suggestion-applied', {
                dropdownId: dropdown.id,
                fieldType: dropdown.fieldType,
                suggestion: suggestion
            });
        });

        test('should handle field focus and blur', () => {
            const dispatchSpy = jest.spyOn(manager, 'dispatchEvent');

            manager.handleFieldFocus(dropdown);
            expect(dispatchSpy).toHaveBeenCalledWith('field-focused', {
                dropdownId: dropdown.id,
                fieldType: dropdown.fieldType
            });

            manager.handleFieldBlur(dropdown);
            // Blur has a timeout, so we need to wait
            setTimeout(() => {
                expect(dispatchSpy).toHaveBeenCalledWith('field-blurred', expect.any(Object));
            }, 200);
        });
    });

    describe('Configuration', () => {
        test('should update configuration', () => {
            manager.updateConfig({
                maxConcurrentDropdowns: 5,
                hideOthersOnShow: false
            });

            expect(manager.config.maxConcurrentDropdowns).toBe(5);
            expect(manager.config.hideOthersOnShow).toBe(false);
        });

        test('should re-initialize event listeners when reposition config changes', () => {
            const removeSpy = jest.spyOn(manager, 'removeGlobalEventListeners');
            const initSpy = jest.spyOn(manager, 'initializeGlobalEventListeners');

            manager.updateConfig({ repositionOnResize: false });

            expect(removeSpy).toHaveBeenCalled();
            expect(initSpy).toHaveBeenCalled();
        });
    });

    describe('Statistics', () => {
        test('should return correct statistics', () => {
            const dropdown = manager.createDropdown(mockField);
            manager.showDropdown(dropdown.id);

            const stats = manager.getStats();

            expect(stats.totalDropdowns).toBe(1);
            expect(stats.visibleDropdowns).toBe(1);
            expect(stats.activeDropdown).toBe(dropdown.id);
            expect(stats.fieldMappings).toBe(1);
            expect(stats.config).toEqual(manager.config);
        });
    });

    describe('Cleanup and Destruction', () => {
        test('should destroy all dropdowns and clean up', () => {
            const dropdown1 = manager.createDropdown(mockField);
            const dropdown2 = manager.createDropdown({
                element: document.createElement('input'),
                type: 'sku'
            });

            manager.destroy();

            expect(manager.dropdowns.size).toBe(0);
            expect(manager.fieldDropdownMap.size).toBe(0);
            expect(manager.activeDropdown).toBeNull();
            expect(dropdown1.destroyed).toBe(true);
            expect(dropdown2.destroyed).toBe(true);
        });

        test('should remove global event listeners on destroy', () => {
            manager.destroy();

            expect(document.removeEventListener).toHaveBeenCalledWith('keydown', expect.any(Function));
            expect(document.removeEventListener).toHaveBeenCalledWith('click', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('resize', expect.any(Function));
            expect(window.removeEventListener).toHaveBeenCalledWith('scroll', expect.any(Function));
        });
    });

    describe('Singleton Pattern', () => {
        test('should return same instance from getDropdownManager', () => {
            const instance1 = getDropdownManager();
            const instance2 = getDropdownManager();

            expect(instance1).toBe(instance2);
            expect(instance1).toBeInstanceOf(DropdownManager);
        });
    });

    describe('Event Dispatching', () => {
        test('should dispatch custom events', () => {
            const eventData = { dropdownId: 'test-id', fieldType: 'price' };

            manager.dispatchEvent('test-event', eventData);

            expect(document.dispatchEvent).toHaveBeenCalledWith(
                expect.objectContaining({
                    type: 'dropdown-manager-test-event',
                    detail: expect.objectContaining({
                        ...eventData,
                        timestamp: expect.any(Number),
                        manager: manager
                    })
                })
            );
        });
    });

    describe('Analytics', () => {
        test('should log analytics data', () => {
            const consoleSpy = jest.spyOn(console, 'log').mockImplementation();
            const dispatchSpy = jest.spyOn(manager, 'dispatchEvent');

            const action = 'test_action';
            const data = { key: 'value' };

            manager.logAnalytics(action, data);

            expect(consoleSpy).toHaveBeenCalledWith('DropdownManager Analytics:', {
                action,
                ...data,
                timestamp: expect.any(Number)
            });

            expect(dispatchSpy).toHaveBeenCalledWith('analytics', {
                action,
                data
            });

            consoleSpy.mockRestore();
        });
    });
});