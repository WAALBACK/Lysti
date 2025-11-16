/**
 * Debug Script for Dropdown Detection Issues
 * Run this in the browser console on vendor centre page to diagnose dropdown issues
 */

(function() {
    'use strict';
    
    console.log('🔍 Starting Dropdown Detection Debug...');
    
    // Check if we're on vendor centre page
    function checkVendorCentrePage() {
        const url = window.location.href.toLowerCase();
        const isVendorCentre = url.includes('vendor');
        console.log(`📍 Current URL: ${window.location.href}`);
        console.log(`✅ Is Vendor Centre Page: ${isVendorCentre}`);
        return isVendorCentre;
    }
    
    // Check if required scripts are loaded
    function checkScriptLoading() {
        console.log('\n📦 Checking Script Loading:');
        
        const requiredClasses = [
            'FormFieldDetector',
            'SpecificationDropdown', 
            'SKUSuggestionDropdown',
            'PricingDropdown',
            'DropdownManager',
            'AIDropdownIntegration'
        ];
        
        requiredClasses.forEach(className => {
            const exists = typeof window[className] !== 'undefined';
            console.log(`${exists ? '✅' : '❌'} ${className}: ${exists ? 'Loaded' : 'Missing'}`);
        });
        
        // Check for getter functions
        const getterFunctions = [
            'getDropdownManager',
            'getSpecificationDropdown',
            'getAIDropdownIntegration'
        ];
        
        getterFunctions.forEach(funcName => {
            const exists = typeof window[funcName] === 'function';
            console.log(`${exists ? '✅' : '❌'} ${funcName}: ${exists ? 'Available' : 'Missing'}`);
        });
    }
    
    // Scan for form fields that should have dropdowns
    function scanFormFields() {
        console.log('\n🔍 Scanning Form Fields:');
        
        const fieldPatterns = {
            'Pricing Fields': [
                'input[name*="price"]',
                'input[id*="price"]', 
                'input[name*="global"]',
                'input[id*="global"]',
                'input[placeholder*="price"]'
            ],
            'SKU Fields': [
                'input[name*="sku"]',
                'input[id*="sku"]',
                'input[name*="seller"]',
                'input[placeholder*="sku"]'
            ],
            'Specification Fields': [
                'textarea[name*="spec"]',
                'textarea[id*="spec"]',
                'textarea[name*="highlight"]',
                'textarea[id*="highlight"]',
                'textarea[name*="feature"]',
                'textarea[placeholder*="spec"]',
                'textarea[placeholder*="highlight"]'
            ]
        };
        
        Object.entries(fieldPatterns).forEach(([category, selectors]) => {
            console.log(`\n📋 ${category}:`);
            
            selectors.forEach(selector => {
                const elements = document.querySelectorAll(selector);
                if (elements.length > 0) {
                    elements.forEach((el, index) => {
                        console.log(`  ✅ Found: ${selector} [${index}]`);
                        console.log(`     - Name: "${el.name || 'N/A'}"`);
                        console.log(`     - ID: "${el.id || 'N/A'}"`);
                        console.log(`     - Placeholder: "${el.placeholder || 'N/A'}"`);
                        console.log(`     - Classes: "${el.className || 'N/A'}"`);
                        console.log(`     - Visible: ${isElementVisible(el)}`);
                    });
                } else {
                    console.log(`  ❌ Not found: ${selector}`);
                }
            });
        });
    }
    
    // Check if element is visible
    function isElementVisible(element) {
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        
        return rect.width > 0 && 
               rect.height > 0 && 
               style.display !== 'none' && 
               style.visibility !== 'hidden' && 
               style.opacity !== '0';
    }
    
    // Test field detection manually
    function testFieldDetection() {
        console.log('\n🧪 Testing Field Detection:');
        
        if (typeof window.FormFieldDetector === 'undefined') {
            console.log('❌ FormFieldDetector not available');
            return;
        }
        
        try {
            const detector = new window.FormFieldDetector();
            detector.detectFields().then(fields => {
                console.log(`✅ Detected ${fields.length} fields:`);
                fields.forEach(field => {
                    console.log(`  - Type: ${field.type}, Confidence: ${field.confidence}%`);
                    console.log(`    Element: ${field.element.tagName} (${field.element.name || field.element.id || 'unnamed'})`);
                });
            }).catch(error => {
                console.error('❌ Field detection failed:', error);
            });
        } catch (error) {
            console.error('❌ Error creating FormFieldDetector:', error);
        }
    }
    
    // Check for existing dropdowns
    function checkExistingDropdowns() {
        console.log('\n🎯 Checking Existing Dropdowns:');
        
        const dropdownSelectors = [
            '.ai-recommendation-dropdown',
            '.pricing-dropdown',
            '.sku-dropdown',
            '.specification-dropdown',
            '.ai-dropdown',
            '[class*="dropdown"]'
        ];
        
        dropdownSelectors.forEach(selector => {
            const elements = document.querySelectorAll(selector);
            if (elements.length > 0) {
                console.log(`✅ Found ${elements.length} elements matching: ${selector}`);
                elements.forEach((el, index) => {
                    console.log(`  [${index}] Classes: ${el.className}`);
                    console.log(`  [${index}] Visible: ${isElementVisible(el)}`);
                });
            } else {
                console.log(`❌ No elements found for: ${selector}`);
            }
        });
    }
    
    // Check AI dropdown system initialization
    function checkAIDropdownSystem() {
        console.log('\n🤖 Checking AI Dropdown System:');
        
        // Check if system is initialized
        const systemInitialized = window.aiDropdownSystemInitialized;
        console.log(`System Initialized: ${systemInitialized ? '✅' : '❌'}`);
        
        // Check for debug helpers
        if (window.aiDropdownSystem) {
            console.log('✅ Debug helpers available');
            try {
                const stats = window.aiDropdownSystem.getStats();
                console.log('📊 System Stats:', stats);
            } catch (error) {
                console.error('❌ Error getting stats:', error);
            }
        } else {
            console.log('❌ Debug helpers not available');
        }
        
        // Listen for system events
        document.addEventListener('ai-dropdown-system-ready', (event) => {
            console.log('✅ AI Dropdown System Ready Event:', event.detail);
        });
        
        document.addEventListener('ai-dropdown-system-error', (event) => {
            console.error('❌ AI Dropdown System Error Event:', event.detail);
        });
    }
    
    // Manual dropdown creation test
    function testManualDropdownCreation() {
        console.log('\n🔧 Testing Manual Dropdown Creation:');
        
        // Find a price field to test with
        const priceField = document.querySelector('input[name*="price"], input[id*="price"]');
        if (!priceField) {
            console.log('❌ No price field found for testing');
            return;
        }
        
        console.log('✅ Found price field for testing:', priceField);
        
        // Try to create dropdown manually
        if (typeof window.getDropdownManager === 'function') {
            try {
                const manager = window.getDropdownManager();
                const dropdown = manager.createDropdown({
                    element: priceField,
                    type: 'price',
                    context: {
                        section: 'test',
                        label: 'Test Price Field',
                        placeholder: priceField.placeholder || '',
                        required: false,
                        currentValue: priceField.value || ''
                    },
                    confidence: 100
                }, {
                    showConfidence: true,
                    maxSuggestions: 3
                });
                
                if (dropdown) {
                    console.log('✅ Manual dropdown creation successful:', dropdown.id);
                    
                    // Test showing dropdown
                    manager.showDropdown(dropdown.id, [
                        {
                            id: 'test-1',
                            text: '₦10,000',
                            confidence: 90,
                            reasoning: 'Test suggestion'
                        }
                    ]);
                    
                    console.log('✅ Test dropdown displayed');
                } else {
                    console.log('❌ Manual dropdown creation failed');
                }
            } catch (error) {
                console.error('❌ Error in manual dropdown creation:', error);
            }
        } else {
            console.log('❌ DropdownManager not available');
        }
    }
    
    // Check console for errors
    function checkConsoleErrors() {
        console.log('\n🚨 Recent Console Errors:');
        console.log('(Check browser console for any red error messages related to dropdowns, AI, or field detection)');
    }
    
    // Provide recommendations
    function provideRecommendations() {
        console.log('\n💡 Troubleshooting Recommendations:');
        console.log('1. Ensure you are on a vendor centre product creation/editing page');
        console.log('2. Check that the extension is enabled and loaded');
        console.log('3. Refresh the page and wait for all scripts to load');
        console.log('4. Look for any console errors (red messages)');
        console.log('5. Try manually triggering field detection with: window.aiDropdownSystem?.reinitialize()');
        console.log('6. Check if fields have the expected names/IDs that match the patterns');
    }
    
    // Run all checks
    function runAllChecks() {
        console.clear();
        console.log('🔍 DROPDOWN DETECTION DIAGNOSTIC REPORT');
        console.log('=====================================');
        
        if (!checkVendorCentrePage()) {
            console.log('⚠️  Not on vendor centre page - dropdowns may not initialize');
        }
        
        checkScriptLoading();
        scanFormFields();
        checkExistingDropdowns();
        checkAIDropdownSystem();
        testFieldDetection();
        testManualDropdownCreation();
        checkConsoleErrors();
        provideRecommendations();
        
        console.log('\n✅ Diagnostic complete! Check the output above for issues.');
    }
    
    // Make functions available globally for manual testing
    window.dropdownDebug = {
        runAllChecks,
        checkScriptLoading,
        scanFormFields,
        testFieldDetection,
        testManualDropdownCreation,
        checkExistingDropdowns
    };
    
    // Auto-run the diagnostic
    runAllChecks();
    
    console.log('\n🛠️  Manual testing available via: window.dropdownDebug');
    
})();