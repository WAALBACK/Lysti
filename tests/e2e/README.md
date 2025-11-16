# End-to-End Testing Suite

This directory contains comprehensive end-to-end tests for the SellSwift (Jumia Seller Optimizer) using Playwright, covering extension functionality, dashboard workflows, performance benchmarks, and accessibility compliance.

## Test Structure

### Test Files

- **`extension-basic.spec.js`** - Basic Chrome extension functionality tests
  - Extension loading and initialization
  - Content script injection
  - Popup interface functionality
  - Background script operations

- **`dashboard-workflow.spec.js`** - Dashboard user workflow tests
  - Authentication flows
  - Data synchronization
  - UI component interactions
  - API endpoint testing

- **`complete-workflow.spec.js`** - Full user journey from extension to dashboard
  - End-to-end user scenarios
  - Cross-platform data flow
  - Session management
  - Error handling workflows

- **`jumia-integration.spec.js`** - Chrome extension integration with Jumia pages
  - Multi-domain support testing
  - Page detection and scraping
  - Anti-detection mechanisms
  - Stealth operation validation

- **`performance.spec.js`** - Performance testing for OCR and AI processing
  - Response time benchmarks
  - Memory usage monitoring
  - Concurrent operation testing
  - Load testing scenarios

- **`accessibility.spec.js`** - Accessibility compliance tests
  - WCAG 2.1 guideline validation
  - Keyboard navigation testing
  - Screen reader compatibility
  - Color contrast verification

- **`requirements-validation.spec.js`** - Tests mapped to specific requirements
  - Feature requirement validation
  - Business logic verification
  - User story acceptance testing
  - Edge case handling

## Running Tests

### Prerequisites

1. Install dependencies:
   ```bash
   npm install
   ```

2. Install Playwright browsers:
   ```bash
   npx playwright install
   ```

### Test Commands

```bash
# Run all e2e tests
npm run test:e2e

# Run tests with UI mode (interactive)
npm run test:e2e:ui

# Run tests in headed mode (visible browser)
npm run test:e2e:headed

# Run specific test suites
npm run test:e2e:extension     # Extension functionality tests
npm run test:e2e:dashboard     # Dashboard workflow tests
npm run test:e2e:performance   # Performance benchmark tests
npm run test:e2e:accessibility # Accessibility compliance tests

# Debug and development
npm run test:e2e:debug         # Interactive debugging mode
npm run test:e2e --grep "specific test"  # Run specific tests

# Generate reports
npm run test:e2e -- --reporter=html      # HTML test report
npm run test:e2e -- --reporter=json      # JSON test report

# Cross-browser testing
npm run test:e2e -- --project=chromium   # Chrome/Chromium only
npm run test:e2e -- --project=firefox    # Firefox only
npm run test:e2e -- --project=webkit     # Safari/WebKit only
```

## Test Coverage

### Requirements Validation

The test suite validates all requirements from the requirements document:

1. **Requirement 1**: Profit Calculator Overlay
   - Overlay display on Jumia Vendor Centre
   - Auto-population of product data
   - Real-time profit calculations

2. **Requirement 2**: Dashboard Access
   - Optimize button functionality
   - Dashboard interface
   - Session management

3. **Requirement 3**: Screenshot Upload and OCR
   - File format support
   - OCR processing
   - AI data structuring
   - Error handling

4. **Requirement 4**: Competitor Comparison
   - Comparison table display
   - Visual difference indicators
   - Price comparison calculations

5. **Requirement 5**: AI Recommendations
   - Title optimization
   - Description improvements
   - Pricing recommendations

6. **Requirement 6**: Keyword Optimization
   - Missing keyword identification
   - Keyword suggestions
   - Placement recommendations

7. **Requirement 7**: Profit and ROI Dashboard
   - Breakeven calculations
   - ROI analysis
   - Competitor margin estimation

8. **Requirement 8**: Performance Snapshot
   - Optimization scoring
   - Gap analysis
   - Performance metrics

9. **Requirement 9**: Export and Save
   - Save functionality
   - PDF/Excel export
   - Report generation

### Additional Test Categories

#### Performance Testing
- **OCR Processing**: Text extraction speed and accuracy
- **AI Response Time**: Recommendation generation performance
- **Page Load Times**: Dashboard and extension loading benchmarks
- **Memory Usage**: Extension memory footprint monitoring
- **Concurrent Operations**: Multi-tab and parallel processing tests
- **Network Performance**: API response times and data transfer rates

#### Accessibility Testing
- **Keyboard Navigation**: Tab order and keyboard-only interaction
- **Screen Reader Support**: ARIA labels and semantic HTML validation
- **Color Contrast**: WCAG AA/AAA compliance verification
- **Focus Management**: Proper focus handling and visual indicators
- **Alternative Text**: Image and icon accessibility descriptions
- **Form Accessibility**: Label associations and error messaging

#### Cross-browser Testing
- **Chrome/Chromium**: Primary browser support and extension compatibility
- **Firefox**: Cross-browser functionality validation
- **Safari/WebKit**: macOS and iOS compatibility testing
- **Edge**: Microsoft browser support verification
- **Mobile Browsers**: Responsive design and touch interaction testing

#### Security Testing
- **Authentication**: Login/logout flows and session management
- **Authorization**: Role-based access control validation
- **Data Protection**: Encryption and secure data handling
- **Input Validation**: XSS and injection attack prevention
- **CORS**: Cross-origin request security verification

#### Error Handling & Edge Cases
- **Network Failures**: Offline scenarios and connection issues
- **Invalid Inputs**: Malformed data and boundary condition testing
- **Missing Data**: Graceful degradation when data is unavailable
- **Rate Limiting**: API throttling and quota management
- **Browser Compatibility**: Older browser version support

## Configuration

Tests are configured in `playwright.config.js` with:

### Browser Configuration
- **Chrome Extension Support**: Automatic extension loading and testing
- **Multiple Browser Projects**: Chrome, Firefox, Safari, and mobile browsers
- **Headless/Headed Modes**: Configurable browser visibility
- **Device Emulation**: Mobile and tablet testing scenarios

### Test Environment
- **Dashboard Server**: Automatic Next.js development server startup
- **Database Setup**: Test database initialization and cleanup
- **Environment Variables**: Secure test configuration management
- **Parallel Execution**: Concurrent test running for faster feedback

### Reporting & Debugging
- **Screenshot Capture**: Automatic screenshots on test failures
- **Video Recording**: Full test execution recording for debugging
- **HTML Reports**: Comprehensive test result visualization
- **Trace Files**: Detailed execution traces for analysis
- **Console Logging**: Browser console output capture

### Performance Monitoring
- **Timing Metrics**: Page load and interaction timing measurement
- **Memory Profiling**: Memory usage tracking during tests
- **Network Monitoring**: API call timing and response validation
- **Resource Loading**: Asset loading performance analysis

## CI/CD Integration

Tests can be run in CI/CD pipelines:

```yaml
- name: Run E2E Tests
  run: npm run test:e2e
  env:
    CI: true
```

## Test Data

Tests use mock data and simulated user interactions. For real OCR testing, actual screenshot files would be needed in the test environment.

## Debugging

- Use `npm run test:e2e:debug` for interactive debugging
- Use `npm run test:e2e:ui` for visual test runner
- Check `test-results/` directory for screenshots and videos of failed tests
- Use `page.pause()` in test code for manual debugging

## Browser Extensions

For extension testing, the tests load the extension from the project root. Ensure the `manifest.json` is present and valid.

## Performance Benchmarks

### Processing Times
- **OCR Processing**: < 30 seconds per image (target: < 15 seconds)
- **AI Response Time**: < 45 seconds for recommendations (target: < 30 seconds)
- **Competitor Analysis**: < 10 seconds per product (target: < 5 seconds)
- **Profit Calculations**: < 2 seconds for complex scenarios

### Loading Performance
- **Dashboard Load Time**: < 10 seconds initial load (target: < 5 seconds)
- **Extension Injection**: < 2 seconds on page load (target: < 1 second)
- **Data Sync**: < 5 seconds for typical datasets (target: < 3 seconds)
- **Upload Response**: < 1 second for file uploads (target: < 500ms)

### Memory Usage
- **Extension Memory**: < 50MB baseline (target: < 30MB)
- **Dashboard Memory**: < 100MB for typical usage (target: < 75MB)
- **Peak Memory**: < 200MB during intensive operations

### Network Performance
- **API Response Time**: < 2 seconds for most endpoints (target: < 1 second)
- **Data Transfer**: Optimized payload sizes < 1MB per request
- **Concurrent Requests**: Support for 10+ simultaneous operations

### Scalability Targets
- **Concurrent Users**: Support 100+ simultaneous dashboard users
- **Data Volume**: Handle 10,000+ products per user efficiently
- **Request Rate**: 1000+ API requests per minute per user

## Accessibility Standards

### WCAG Compliance
Tests validate compliance with:
- **WCAG 2.1 Level AA**: Primary compliance target
- **WCAG 2.1 Level AAA**: Enhanced accessibility features
- **Section 508**: US federal accessibility requirements
- **EN 301 549**: European accessibility standard

### Keyboard Navigation
- **Tab Order**: Logical and intuitive navigation sequence
- **Focus Indicators**: Clear visual focus indicators for all interactive elements
- **Keyboard Shortcuts**: Efficient keyboard-only operation
- **Skip Links**: Quick navigation to main content areas
- **Modal Management**: Proper focus trapping in dialogs and overlays

### Screen Reader Support
- **ARIA Labels**: Comprehensive labeling for all UI elements
- **Semantic HTML**: Proper use of headings, lists, and landmarks
- **Live Regions**: Dynamic content announcements
- **Form Labels**: Clear associations between labels and form controls
- **Error Messages**: Accessible error reporting and validation

### Visual Accessibility
- **Color Contrast**: Minimum 4.5:1 ratio for normal text, 3:1 for large text
- **Color Independence**: Information not conveyed by color alone
- **Text Scaling**: Support for 200% zoom without horizontal scrolling
- **High Contrast Mode**: Compatibility with system high contrast themes

### Motor Accessibility
- **Click Targets**: Minimum 44x44 pixel touch targets
- **Hover States**: Clear hover and active states for interactive elements
- **Timeout Management**: Sufficient time for user interactions
- **Motion Sensitivity**: Respect for reduced motion preferences

### Testing Tools Integration
- **axe-core**: Automated accessibility testing
- **Lighthouse**: Performance and accessibility auditing
- **WAVE**: Web accessibility evaluation
- **Color Oracle**: Color blindness simulation
- **Screen Reader Testing**: NVDA, JAWS, and VoiceOver compatibility