/**
 * Simple test for Specification Dropdown Service
 * Basic functionality verification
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
    <textarea id="specifications" name="specifications" placeholder="Enter product specifications"></textarea>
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

describe('SpecificationDropdown Basic Tests', () => {
    test('should load the module correctly', () => {
        const specModule = require('../src/extension/services/specificationDropdown.js');
        expect(specModule).toBeDefined();
        expect(specModule.SpecificationDropdown).toBeDefined();
        expect(specModule.getSpecificationDropdown).toBeDefined();
    });

    test('should create instance via getSpecificationDropdown', () => {
        const { getSpecificationDropdown } = require('../src/extension/services/specificationDropdown.js');
        const instance = getSpecificationDropdown();
        expect(instance).toBeDefined();
        expect(typeof instance.detectSpecificationField).toBe('function');
        expect(typeof instance.applySpecificationToField).toBe('function');
    });

    test('should detect specification field', () => {
        const { getSpecificationDropdown } = require('../src/extension/services/specificationDropdown.js');
        const specDropdown = getSpecificationDropdown();
        
        const specField = document.getElementById('specifications');
        const detected = specDropdown.detectSpecificationField(specField);
        
        expect(detected).toBeTruthy();
        expect(detected.type).toBe('specifications');
        expect(detected.element).toBe(specField);
    });

    test('should format specifications correctly', () => {
        const { getSpecificationDropdown } = require('../src/extension/services/specificationDropdown.js');
        const specDropdown = getSpecificationDropdown();
        
        const formatted = specDropdown.formatSpecificationForField('', 'First spec', {});
        expect(formatted).toBe('• First spec');
        
        const formatted2 = specDropdown.formatSpecificationForField('• First spec', 'Second spec', {});
        expect(formatted2).toBe('• First spec\n• Second spec');
    });

    test('should detect duplicates correctly', () => {
        const { getSpecificationDropdown } = require('../src/extension/services/specificationDropdown.js');
        const specDropdown = getSpecificationDropdown();
        
        const isDuplicate = specDropdown.isDuplicateSpecification(
            '• High-quality display\n• Long battery life',
            'High quality display'
        );
        expect(isDuplicate).toBe(true);
        
        const isNotDuplicate = specDropdown.isDuplicateSpecification(
            '• High-quality display',
            'Fast charging'
        );
        expect(isNotDuplicate).toBe(false);
    });
});