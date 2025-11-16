# VendorCentre AI Recommendations Developer Guide

## System Architecture

### Overview
The VendorCentre AI Recommendations system is a browser extension that enhances Jumia VendorCentre product listing pages with intelligent suggestions. The system consists of three main components:

1. **Content Script**: Runs in the browser and handles UI interactions
2. **API Layer**: Firebase-based backend for data storage and AI processing
3. **Database**: Firestore collections storing scraped competitor data and AI-generated content

### Architecture Diagram
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Content Script│    │   API Endpoints │    │   Firestore DB  │
│                 │    │                 │    │                 │
│ • Field Detection│◄──►│ • /api/scraped-│◄──►│ • scraped-data  │
│ • Dropdown UI   │    │   data          │    │ • ai-content    │
│ • Event Handling│    │ • /api/ai-      │    │ • user-feedback │
│                 │    │   content       │    │                 │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         └───────────────────────┼───────────────────────┘
                                 ▼
                    ┌─────────────────┐
                    │   AI Services   │
                    │                 │
                    │ • Gemini AI     │
                    │ • Content Gen   │
                    │ • Analysis      │
                    └─────────────────┘
```

## Core Components

### Content Script Architecture

#### FormFieldDetector
```typescript
class FormFieldDetector {
  detectFields(): DetectedField[]
  monitorDynamicChanges(): void
  classifyField(element: HTMLElement): FieldType
}
```

**Key Methods:**
- `detectFields()`: Scans DOM for input fields using multiple selector strategies
- `monitorDynamicChanges()`: Uses MutationObserver for dynamic content
- `classifyField()`: Classifies fields based on attributes and context

#### DropdownManager
```typescript
class DropdownManager {
  createDropdown(field: DetectedField): HTMLElement
  showDropdown(field: DetectedField, suggestions: Suggestion[]): void
  hideDropdown(): void
}
```

**Features:**
- Responsive positioning with collision detection
- Keyboard navigation (arrow keys, enter, escape)
- Accessibility support (ARIA labels, focus management)

#### APIClient
```typescript
class APIClient {
  async fetchCompetitorData(query: ProductQuery): Promise<CompetitorData[]>
  async generateContent(request: ContentRequest): Promise<GeneratedContent>
  async storeFeedback(feedback: UserFeedback): Promise<void>
}
```

**Data Flow:**
1. Query competitor data from Firestore
2. If insufficient data, call AI generation
3. Store AI results back to database
4. Cache results for performance

### Database Schema

#### Scraped Data Collection
```typescript
interface ScrapedData {
  id: string;
  url: string;
  title: string;
  description: string;
  price: number;
  currency: string;
  category: string;
  region: string;
  rating: number;
  reviewCount: number;
  specifications: Record<string, any>;
  highlights: string[];
  scrapedAt: Timestamp;
  sellerId?: string;
}
```

#### AI Content Collection
```typescript
interface AIContent {
  id: string;
  type: 'title' | 'description' | 'specifications' | 'highlights';
  category: string;
  region: string;
  productAttributes: Record<string, any>;
  content: string;
  confidence: number;
  generatedAt: Timestamp;
  usageCount: number;
  successRate: number;
}
```

#### User Feedback Collection
```typescript
interface UserFeedback {
  id: string;
  userId: string;
  fieldType: FieldType;
  originalContent: string;
  suggestedContent: string;
  action: 'applied' | 'dismissed' | 'modified';
  rating?: number;
  timestamp: Timestamp;
}
```

## API Endpoints

### Scraped Data Endpoints

#### GET /api/scraped-data
Fetches competitor data for content generation.

**Query Parameters:**
- `category`: Product category
- `region`: Geographic region
- `limit`: Maximum results (default: 50)
- `minRating`: Minimum product rating filter

**Response:**
```json
{
  "data": [
    {
      "id": "doc_id",
      "title": "Competitor Product Title",
      "description": "Detailed product description...",
      "price": 299.99,
      "rating": 4.5,
      "specifications": {...}
    }
  ],
  "total": 150,
  "hasMore": true
}
```

#### POST /api/scraped-data
Stores new scraped competitor data.

**Request Body:**
```json
{
  "url": "https://jumia.com/product",
  "title": "Product Title",
  "description": "Product description",
  "price": 199.99,
  "category": "electronics",
  "region": "ng",
  "rating": 4.2
}
```

### AI Content Endpoints

#### POST /api/ai-content-generation
Generates new content when database data is insufficient.

**Request Body:**
```json
{
  "type": "title",
  "category": "electronics",
  "attributes": {
    "brand": "Samsung",
    "model": "Galaxy S24",
    "color": "black"
  },
  "context": {
    "competitorTitles": ["Title 1", "Title 2"],
    "targetAudience": "tech-savvy"
  }
}
```

**Response:**
```json
{
  "suggestions": [
    {
      "content": "Samsung Galaxy S24 Black - Premium Smartphone",
      "confidence": 0.85,
      "reasoning": "Based on competitor analysis and product attributes"
    }
  ]
}
```

## Development Setup

### Prerequisites
- Node.js 18+
- Firebase CLI
- Chrome Extension Developer Tools
- TypeScript 4.9+

### Local Development
```bash
# Clone repository
git clone <repository-url>
cd vendorcentre-ai-recommendations

# Install dependencies
npm install

# Set up Firebase
firebase init
firebase emulators:start

# Build extension
npm run build

# Load extension in Chrome
# 1. Open chrome://extensions/
# 2. Enable "Developer mode"
# 3. Click "Load unpacked"
# 4. Select dist/ folder
```

### Testing
```bash
# Unit tests
npm run test:unit

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e

# Performance tests
npm run test:performance
```

## Maintenance Procedures

### Database Maintenance

#### Data Cleanup
```typescript
// Remove old scraped data (older than 30 days)
const cleanupOldData = async () => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const snapshot = await db.collection('scraped-data')
    .where('scrapedAt', '<', thirtyDaysAgo)
    .get();

  const batch = db.batch();
  snapshot.docs.forEach(doc => batch.delete(doc.ref));
  await batch.commit();
};
```

#### Index Optimization
Ensure these Firestore indexes exist:
- `scraped-data`: category + region + rating
- `ai-content`: category + type + usageCount
- `user-feedback`: userId + timestamp

### Performance Monitoring

#### Key Metrics to Monitor
- API response times (< 500ms target)
- Database query performance
- Content script memory usage
- User interaction success rates
- AI generation quality scores

#### Alert Thresholds
- API errors > 5% of requests
- Database queries > 2 seconds
- Memory usage > 100MB
- Content generation failures > 10%

### Content Quality Assurance

#### AI Content Validation
```typescript
const validateContent = (content: string, type: ContentType): boolean => {
  const rules = {
    title: {
      minLength: 10,
      maxLength: 100,
      required: ['brand', 'model']
    },
    description: {
      minLength: 50,
      maxLength: 2000,
      required: ['features', 'benefits']
    }
  };

  const rule = rules[type];
  if (!rule) return false;

  return content.length >= rule.minLength &&
         content.length <= rule.maxLength &&
         rule.required.every(keyword =>
           content.toLowerCase().includes(keyword)
         );
};
```

## Deployment Process

### Content Script Deployment
1. Update version in `manifest.json`
2. Build production bundle: `npm run build:prod`
3. Test extension on staging environment
4. Submit to Chrome Web Store
5. Update documentation with new features

### API Deployment
1. Deploy Firebase functions: `firebase deploy --only functions`
2. Update Firestore security rules if needed
3. Run database migrations
4. Update API documentation
5. Monitor error rates post-deployment

### Database Migration
```typescript
// Example migration: Add new field to existing documents
const migrateAddField = async () => {
  const snapshot = await db.collection('ai-content').get();

  const batch = db.batch();
  snapshot.docs.forEach(doc => {
    const data = doc.data();
    if (!data.hasOwnProperty('usageCount')) {
      batch.update(doc.ref, { usageCount: 0 });
    }
  });

  await batch.commit();
};
```

## Troubleshooting Guide

### Common Issues

#### Content Script Not Loading
**Symptoms:** Dropdowns don't appear on VendorCentre pages
**Causes:**
- Manifest permissions incorrect
- Content script injection failed
- Page structure changed

**Solutions:**
1. Check console for errors
2. Verify manifest.json permissions
3. Update content script selectors

#### API Timeouts
**Symptoms:** Slow loading or timeout errors
**Causes:**
- Database queries unoptimized
- Network issues
- High concurrent load

**Solutions:**
1. Add database indexes
2. Implement caching layer
3. Add request queuing

#### AI Generation Failures
**Symptoms:** No suggestions generated
**Causes:**
- Gemini API quota exceeded
- Invalid request format
- Content filtering triggered

**Solutions:**
1. Check API quotas and billing
2. Validate request parameters
3. Implement fallback strategies

### Debug Tools

#### Browser DevTools
```javascript
// Debug field detection
window.debugFieldDetection = true;

// Monitor API calls
window.debugAPI = true;

// Log dropdown events
window.debugDropdowns = true;
```

#### Firebase Debug
```bash
# View function logs
firebase functions:log

# Debug database queries
firebase emulators:start --debug
```

## Future Enhancements

### Planned Features
- **Multi-language Support**: Expand beyond English markets
- **Advanced Analytics**: Detailed performance tracking dashboard
- **Custom Templates**: User-defined content templates
- **Bulk Operations**: Apply recommendations to multiple listings
- **A/B Testing**: Test different suggestion strategies

### Architecture Improvements
- **Microservices Migration**: Split monolithic functions
- **GraphQL API**: More flexible data fetching
- **Real-time Updates**: Live competitor data synchronization
- **Machine Learning Pipeline**: Advanced content optimization models

### Performance Optimizations
- **Edge Caching**: CDN for static assets
- **Query Optimization**: Advanced Firestore query patterns
- **Lazy Loading**: On-demand component loading
- **Service Worker**: Offline capability

---

**Version**: 2.0
**Last Updated**: October 2024
**Maintainers**: Development Team