# Overlay UI Component

The overlay UI component provides a sidebar interface for the Jumia Seller Optimizer extension, similar to vidIQ's YouTube sidebar. It displays product information and provides real-time profit calculations.

## Features

### Product Information Display
- **Product Name**: Extracted from page title/heading
- **Current Price**: Active selling price
- **Original Price**: Crossed-out price (if on sale)
- **Discount Percentage**: Calculated discount amount
- **Commission Rate**: Platform commission percentage

### Profit Calculator
- **Cost Price Input**: User enters their product cost
- **Real-time Calculations**: Updates as user types
- **Profit Metrics**:
  - Profit per unit (after commission)
  - Profit margin percentage
  - Breakeven price point
  - Return on Investment (ROI)

### Status Indicators
- **Visual Status Dots**: Color-coded status indicators
- **Status Messages**: Contextual feedback messages
- **Profitability Alerts**: Immediate feedback on profit/loss

### Action Buttons
- **Optimize with EcomBoost**: Opens dashboard for detailed analysis
- **Refresh Data**: Re-extracts product data from page

## Design Principles

### Visual Design
- **Sidebar Layout**: Fixed position on the right side
- **Responsive Design**: Adapts to different screen sizes
- **Professional Styling**: Clean, modern interface
- **Brand Consistency**: Matches extension branding

### User Experience
- **Non-intrusive**: Doesn't interfere with Jumia interface
- **Toggle Visibility**: Can be shown/hidden as needed
- **Smooth Animations**: CSS transitions for better UX
- **Keyboard Accessible**: Supports keyboard navigation

### Performance
- **Lightweight**: Minimal DOM impact
- **Efficient Updates**: Only updates when data changes
- **Memory Management**: Proper cleanup on page unload

## Technical Implementation

### HTML Structure
```html
<div class="jumia-optimizer-overlay">
  <div class="jumia-optimizer-header">
    <!-- Title and close button -->
  </div>
  <div class="jumia-optimizer-content">
    <!-- Product info, calculator, actions -->
  </div>
</div>
```

### CSS Classes
- `.jumia-optimizer-overlay`: Main container
- `.jumia-optimizer-header`: Top section with title
- `.jumia-optimizer-content`: Scrollable content area
- `.jumia-optimizer-section`: Content sections
- `.jumia-optimizer-button`: Action buttons
- `.status-dot`: Status indicators

### JavaScript Functions
- `createOverlayUI()`: Creates and injects overlay
- `showOverlay()` / `hideOverlay()`: Controls visibility
- `updateOverlayData()`: Updates displayed information
- `calculateProfit()`: Performs profit calculations
- `removeOverlay()`: Cleanup function

## Profit Calculation Logic

### Commission Handling
```javascript
const commissionAmount = (sellingPrice * commissionRate) / 100;
const netRevenue = sellingPrice - commissionAmount;
```

### Profit Metrics
```javascript
const profit = netRevenue - costPrice;
const margin = (profit / netRevenue) * 100;
const breakeven = costPrice / (1 - (commissionRate / 100));
const roi = (profit / costPrice) * 100;
```

### Status Determination
- **Profitable**: Green dot, positive profit message
- **Loss**: Red dot, negative profit message
- **Breakeven**: Yellow dot, breakeven message
- **Loading**: Blue spinning dot during operations

## Responsive Behavior

### Desktop (> 1200px)
- Full 350px width sidebar
- All features visible
- Optimal user experience

### Tablet (768px - 1200px)
- Reduced to 300px width
- Maintains functionality
- Adjusted spacing

### Mobile (< 768px)
- Full-width overlay
- Stacked layout
- Touch-optimized controls

## Integration Points

### Content Script Integration
- Automatically created when extension loads
- Updates when product data changes
- Responds to extension enable/disable

### Background Script Communication
- Sends dashboard open requests
- Receives settings updates
- Reports user interactions

### Data Synchronization
- Real-time updates from DOM extraction
- Maintains state across page navigation
- Handles dynamic content changes

## Error Handling

### Missing Data
- Graceful degradation when data unavailable
- Clear indicators for missing information
- Fallback values and messages

### Calculation Errors
- Input validation for cost price
- Handles edge cases (zero values, negatives)
- Error messages for invalid inputs

### DOM Errors
- Safe element queries with error catching
- Fallback behavior for missing elements
- Logging for debugging purposes

## Testing

### Unit Tests
- Overlay creation and destruction
- Profit calculation accuracy
- Event handling functionality
- Data update mechanisms

### Integration Tests
- Content script integration
- Background script communication
- DOM interaction reliability

### Visual Tests
- Cross-browser compatibility
- Responsive design validation
- Accessibility compliance

## Accessibility

### Keyboard Navigation
- Tab order for all interactive elements
- Enter/Space key support for buttons
- Escape key to close overlay

### Screen Reader Support
- Proper ARIA labels and roles
- Semantic HTML structure
- Descriptive text for status indicators

### Visual Accessibility
- High contrast color scheme
- Readable font sizes
- Clear visual hierarchy

## Performance Considerations

### DOM Efficiency
- Minimal DOM queries
- Cached element references
- Efficient event delegation

### Memory Management
- Event listener cleanup
- Interval clearing
- Reference nullification

### Update Optimization
- Debounced input handling
- Change detection before updates
- Selective DOM updates

## Future Enhancements

### Planned Features
- Historical profit tracking
- Competitor price alerts
- Bulk calculation tools
- Export functionality

### UI Improvements
- Customizable themes
- Resizable overlay
- Keyboard shortcuts
- Advanced settings panel

### Integration Expansions
- Multiple marketplace support
- Advanced analytics
- Team collaboration features
- API integrations