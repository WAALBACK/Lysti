# Complete System Generation Prompt for Lysti - Jumia Seller Optimization Platform

## System Overview

Create a comprehensive Chrome extension and Next.js dashboard platform designed to help Jumia sellers optimize their product listings through AI-powered competitor analysis, keyword optimization, profit calculations, and automated data scraping across all 9 Jumia country domains.

## Core Architecture

### 1. Chrome Extension (Manifest V3)
- **Name**: Ecolist
- **Version**: 1.1.0
- **Description**: Optimize your Jumia listings with competitor analysis, profit calculations, and AI-powered recommendations across all 9 Jumia countries

#### Extension Structure:
```
src/extension/
├── background/
│   ├── background.js (Service Worker)
│   └── invisibleBackgroundHandler.js
├── content/
│   ├── content.js (Main content script)
│   ├── marketplace-scraper.js
│   ├── marketplace-scraper-stealth.js
│   ├── vendorcenter-scraper.js
│   ├── vendorcenter-ai-integration.js
│   ├── competitor-analyzer.js
│   ├── profit-calculator.js
│   ├── currency-manager.js
│   ├── ai-dropdown-system.js
│   ├── invisibleScrapingIntegration.js
│   └── overlay.css
├── services/
│   ├── fieldTypes.js
│   ├── formFieldDetector.js
│   ├── dynamicContentMonitor.js
│   ├── dynamicContentHandler.js
│   ├── contentWaitingStrategies.js
│   ├── browserCompatibility.js
│   ├── responsivePositioning.js
│   ├── aiRecommendationDropdown.js
│   ├── dropdownManager.js
│   ├── aiDropdownIntegration.js
│   ├── intelligentAPIClient.js
│   ├── databaseQueryOptimizer.js
│   ├── databaseIntegrationManager.js
│   ├── databaseIntegratedContextAnalyzer.js
│   ├── productAttributeExtractor.js
│   ├── skuGenerator.js
│   ├── skuSuggestionDropdown.js
│   ├── pricingIntegration.js
│   ├── pricingDropdown.js
│   ├── specificationDropdown.js
│   ├── categoryRefinementService.js
│   ├── categorySuggestionDropdown.js
│   ├── intelligentContentDropdowns.js
│   ├── aiContentStorageIntegration.js
│   ├── recommendationRefreshSystem.js
│   ├── personalizationSystem.js
│   ├── comprehensiveErrorHandler.js
│   ├── secureDataHandler.js
│   ├── privacyManager.js
│   ├── securityMonitor.js
│   ├── invisibleErrorHandler.js
│   ├── invisibleErrorIntegration.js
│   ├── invisibleBackgroundScraper.js
│   ├── invisibleScrapingOrchestrator.js
│   ├── stealthCoordinator.js
│   ├── behaviorSimulator.js
│   ├── stealthSessionManager.js
│   ├── antiDetectionService.js
│   ├── realTimeMonitor.js
│   ├── feedbackCollector.js
│   ├── performanceMonitor.js
│   └── analyticsTracker.js
├── popup/
│   ├── popup.html
│   └── popup.js
├── landing/
│   ├── index.html
│   ├── style.css
│   └── script.js
└── icons/
    └── Logo (2).png
```

#### Key Extension Features:
1. **Profit Calculator**: Real-time profit calculations with Jumia fees and margins
2. **Competitor Analysis**: Automated scraping and analysis of competitor products
3. **AI-Powered Recommendations**: Intelligent optimization suggestions for titles, descriptions, and pricing
4. **OCR Processing**: Extract text from competitor product images using Tesseract.js
5. **Anti-Detection System**: Stealth scraping with behavior simulation and session management
6. **Dynamic Content Handling**: Advanced waiting strategies for JavaScript-heavy pages
7. **Multi-Marketplace Support**: Works across all 9 Jumia domains
8. **Invisible Background Scraping**: Silent data collection without user awareness
9. **AI Dropdown System**: Intelligent form field suggestions and auto-completion
10. **Real-time Monitoring**: Performance tracking and analytics

#### Supported Jumia Domains:
- 🇳🇬 Nigeria: jumia.com.ng
- 🇰🇪 Kenya: jumia.co.ke
- 🇺🇬 Uganda: jumia.ug
- 🇨🇮 Ivory Coast: jumia.ci
- 🇪🇬 Egypt: jumia.com.eg
- 🇬🇭 Ghana: jumia.com.gh
- 🇸🇳 Senegal: jumia.sn
- 🇲🇦 Morocco: jumia.ma
- 🇩🇿 Algeria: jumia.com.dz

### 2. Next.js Dashboard (Version 15)

#### Tech Stack:
- **Framework**: Next.js 15 with App Router
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI primitives
- **Database**: PostgreSQL/SQLite with Prisma ORM
- **Authentication**: NextAuth.js
- **AI Services**: Google Gemini API
- **Real-time**: Firebase Firestore
- **File Storage**: Firebase Storage
- **OCR**: Tesseract.js
- **State Management**: Zustand
- **Forms**: React Hook Form with Zod validation
- **Charts**: Recharts
- **Animations**: Framer Motion

#### Dashboard Structure:
```
dashboard/
├── src/
│   ├── app/
│   │   ├── layout.tsx
│   │   ├── page.tsx
│   │   ├── auth/
│   │   │   ├── signin/page.tsx
│   │   │   └── signup/page.tsx
│   │   ├── dashboard/page.tsx
│   │   ├── upload/page.tsx
│   │   ├── compare/page.tsx
│   │   ├── optimize/page.tsx
│   │   ├── settings/page.tsx
│   │   ├── plans/page.tsx
│   │   ├── report/page.tsx
│   │   ├── error.tsx
│   │   └── api/
│   │       ├── auth/[...nextauth]/route.ts
│   │       ├── ai-recommendations/
│   │       │   ├── route.ts
│   │       │   ├── highlights/route.ts
│   │       │   ├── specifications/route.ts
│   │       │   ├── competitor-analysis/route.ts
│   │       │   ├── content-patterns/route.ts
│   │       │   ├── similar-products/route.ts
│   │       │   └── data-quality/route.ts
│   │       ├── ai-content-generation/route.ts
│   │       ├── ai-content-fallback/route.ts
│   │       ├── ai-content-storage/route.ts
│   │       ├── ai-content-optimization/route.ts
│   │       ├── ai-content-reuse/route.ts
│   │       ├── ai-content-feedback/route.ts
│   │       ├── specification-recommendations/route.ts
│   │       ├── category-suggestions/route.ts
│   │       ├── pricing-insights/
│   │       │   ├── analytics/route.ts
│   │       │   └── feedback/route.ts
│   │       ├── profit-calculations/route.ts
│   │       ├── scraped-data/
│   │       │   ├── route.ts
│   │       │   ├── sessions/route.ts
│   │       │   └── stats/route.ts
│   │       ├── notifications/
│   │       │   ├── route.ts
│   │       │   └── stats/route.ts
│   │       ├── notifications-preferences/route.ts
│   │       ├── user-preferences/route.ts
│   │       ├── privacy-settings/route.ts
│   │       ├── user-patterns/
│   │       │   ├── track-success/route.ts
│   │       │   └── successful/route.ts
│   │       ├── monitoring/alerts/route.ts
│   │       ├── analytics/ai-recommendations/route.ts
│   │       ├── feedback/ai-recommendations/route.ts
│   │       ├── firebase-gemini/route.ts
│   │       ├── test-gemini/route.ts
│   │       ├── ocr/process/route.ts
│   │       ├── categories/route.ts
│   │       ├── recommend/price/route.ts
│   │       ├── seller-data/route.ts
│   │       └── auth/register/route.ts
│   ├── components/
│   │   ├── layout/
│   │   │   └── DashboardLayout.tsx
│   │   ├── providers/
│   │   │   └── Providers.tsx
│   │   ├── session/
│   │   │   └── SessionInitializer.tsx
│   │   ├── dashboard/
│   │   │   └── DashboardOverview.tsx
│   │   ├── upload/
│   │   │   ├── FileUpload.tsx
│   │   │   └── UploadPage.tsx
│   │   ├── comparison/
│   │   │   └── CompetitorComparisonTable.tsx
│   │   ├── analysis/
│   │   │   ├── CompetitorAnalysisPage.tsx
│   │   │   └── KeywordAnalysisPanel.tsx
│   │   ├── recommendations/
│   │   │   └── RecommendationPanel.tsx
│   │   ├── ai-content/
│   │   │   ├── AIContentGenerationPanel.tsx
│   │   │   └── AIContentAnalytics.tsx
│   │   ├── notifications/
│   │   │   ├── NotificationBell.tsx
│   │   │   └── ToastNotification.tsx
│   │   ├── privacy/
│   │   │   └── PrivacySettingsPanel.tsx
│   │   ├── monitoring/
│   │   │   └── AIRecommendationsMonitoringDashboard.tsx
│   │   └── ui/
│   │       ├── alert.tsx
│   │       ├── badge.tsx
│   │       ├── button.tsx
│   │       ├── card.tsx
│   │       ├── input.tsx
│   │       ├── label.tsx
│   │       ├── select.tsx
│   │       ├── switch.tsx
│   │       ├── tabs.tsx
│   │       ├── textarea.tsx
│   │       └── LoadingSpinner.tsx
│   ├── services/
│   │   ├── aiService.ts
│   │   ├── firebaseGeminiService.ts
│   │   ├── aiContentGenerationService.ts
│   │   ├── aiContentStorageService.ts
│   │   ├── aiContentClientService.ts
│   │   ├── aiContentFallbackService.ts
│   │   ├── hybridRecommendationService.ts
│   │   ├── specificationRecommendationEngine.ts
│   │   ├── highlightsRecommendationService.ts
│   │   ├── pricingRecommendationGenerator.ts
│   │   ├── recommendationService.ts
│   │   ├── keywordAnalysisService.ts
│   │   ├── competitorAnalysisService.ts
│   │   ├── dataQualityService.ts
│   │   ├── product-service.ts
│   │   ├── user-service.ts
│   │   ├── scrapedDataService.ts
│   │   ├── notificationService.ts
│   │   ├── ocrService.ts
│   │   ├── firestore-service.ts
│   │   ├── firebase-storage-service.ts
│   │   ├── base-firestore-service.ts
│   │   └── productContextAnalyzer.ts
│   ├── lib/
│   │   ├── firebase-config.ts
│   │   ├── firebase-admin.ts
│   │   ├── firebase-auth.ts
│   │   ├── firebase-auth-context.tsx
│   │   ├── firebase-error-handler.ts
│   │   ├── firebase-error-handler-enhanced.ts
│   │   ├── firebase-batch-operations.ts
│   │   ├── firebase-connection-manager.ts
│   │   ├── firebase-test-utils.ts
│   │   ├── auth.ts
│   │   ├── prisma.ts
│   │   ├── utils.ts
│   │   ├── logger.ts
│   │   ├── rate-limit.ts
│   │   ├── constants.ts
│   │   ├── countryUtils.ts
│   │   └── react-types.ts
│   ├── hooks/
│   │   ├── useFileUpload.ts
│   │   ├── useNotifications.ts
│   │   └── useToast.ts
│   ├── store/
│   │   ├── useAppStore.ts
│   │   └── useUIStore.ts
│   ├── utils/
│   │   ├── dataValidation.ts
│   │   ├── notificationEvents.ts
│   │   ├── testNotifications.ts
│   │   ├── firebase-utils.ts
│   │   └── firebase-validation.ts
│   ├── types/
│   │   ├── index.ts
│   │   ├── ocr.ts
│   │   ├── scraped-data.ts
│   │   ├── firebase-types.ts
│   │   ├── firebase-schema.ts
│   │   └── next-auth.d.ts
│   ├── middleware/
│   │   ├── firebase-auth.ts
│   │   └── middleware.ts
│   └── styles/
│       └── globals.css
├── prisma/
│   ├── schema.prisma
│   └── migrations/
│       ├── 20250913000000_add_jumia_models/migration.sql
│       ├── 20250913134900_add_country_currency_to_user/migration.sql
│       └── 20250922000000_add_scraped_data_schema/migration.sql
├── scripts/
│   ├── migrate-to-firebase.ts
│   └── test-prisma-client.js
├── package.json
├── next.config.js
├── tailwind.config.js
├── tsconfig.json
├── components.json
├── .env
├── .env.local
└── README.md
```

### 3. Firebase Functions

#### Structure:
```
functions/
├── src/
│   └── index.ts
├── package.json
└── tsconfig.json
```

#### Functions:
1. **processOCR**: Automated OCR processing with notifications
2. **generateRecommendation**: AI-powered price recommendations
3. **cleanupExpiredData**: Automated data cleanup (7-day retention)
4. **processScrapingCompletion**: Handle scraping session notifications

### 4. Database Schema (Prisma)

#### Core Models:
- **User**: Authentication and profile data
- **Account/Session**: NextAuth.js integration
- **SellerData**: Encrypted seller information
- **Notification/NotificationPreference**: Notification system
- **Category**: Product categories with commission rates
- **CompetitorListing**: Scraped competitor data
- **SellerListing**: User's product listings
- **ScreenshotOCR**: OCR processing with 7-day retention
- **Recommendation**: AI-generated recommendations
- **VendorCenterData**: Scraped vendor center data
- **MarketplaceData**: Scraped marketplace data
- **ScrapingSession**: Session tracking and monitoring
- **ScrapedProduct**: Individual product data
- **DataValidationLog**: Data quality tracking

### 5. Key Features Implementation

#### AI-Powered Recommendations:
- **Google Gemini Integration**: Advanced AI for content generation and analysis
- **Intelligent Recommendations**: Context-aware optimization suggestions
- **Pattern Recognition**: Market trend analysis and competitive intelligence
- **Performance Prediction**: ROI and conversion impact estimates
- **Automated Categorization**: Smart product category suggestions

#### Security & Privacy:
- **Encryption**: AES-256 encryption for sensitive data
- **Row-Level Security**: Database-level access control
- **Data Retention**: Automatic cleanup after 7 days
- **GDPR Compliance**: Privacy-first data handling
- **Audit Logging**: Comprehensive security monitoring
- **Rate Limiting**: API abuse prevention
- **Input Sanitization**: XSS and injection protection

#### Anti-Detection System:
- **Stealth Scraping**: Human-like behavior simulation
- **Session Management**: Rotating user agents and headers
- **Dynamic Content Handling**: JavaScript execution and waiting strategies
- **Error Recovery**: Comprehensive error handling and retry logic
- **Performance Monitoring**: Real-time scraping analytics

#### Notification System:
- **Real-time Notifications**: Firebase-powered instant updates
- **Multiple Types**: Account security, system errors, activity exports, subscription plans
- **Customizable Preferences**: Email and in-app notification controls
- **Auto-dismiss**: Configurable auto-dismiss timers
- **Priority Levels**: High, medium, low priority handling

### 6. Environment Configuration

#### Extension Environment:
```javascript
// manifest.json
{
  "manifest_version": 3,
  "name": "Ecolist",
  "version": "1.1.0",
  "description": "Optimize your Jumia listings with competitor analysis, profit calculations, and AI-powered recommendations across all 9 Jumia countries",
  "permissions": [
    "storage", "activeTab", "tabs", "scripting", "webRequest", 
    "webNavigation", "cookies", "notifications", "identity", 
    "unlimitedStorage", "alarms", "background", "contextMenus", "offscreen"
  ],
  "host_permissions": [
    "https://*.jumia.com/*", "https://*.jumia.com.ng/*", "https://*.jumia.co.ke/*",
    "https://*.jumia.ug/*", "https://*.jumia.ci/*", "https://*.jumia.com.eg/*",
    "https://*.jumia.com.gh/*", "https://*.jumia.sn/*", "https://*.jumia.ma/*",
    "https://*.jumia.com.dz/*", "https://vendorcenter.jumia.com/*",
    "https://localhost:3000/*", "https://*.vercel.app/*", "https://*.firebaseapp.com/*"
  ]
}
```

#### Dashboard Environment:
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/lysti?schema=public"

# Authentication
NEXTAUTH_SECRET="your-super-secret-key-here-change-in-production"
NEXTAUTH_URL="http://localhost:3000"

# AI Services
GEMINI_API_KEY="AIza-your-gemini-key"
AI_PROVIDER="gemini"

# Firebase
FIREBASE_PROJECT_ID="ecolist-f211c"
FIREBASE_CLIENT_EMAIL="firebase-adminsdk@ecolist-f211c.iam.gserviceaccount.com"
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"

# Security
ENCRYPTION_KEY="your-32-character-encryption-key"
EXTENSION_ORIGIN="chrome-extension://your-extension-id"

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

#### Firebase Configuration:
```javascript
const firebaseConfig = {
  apiKey: "AIzaSyAHwbBI5-ltIlV-UsN49T6lfr34e-vAtP8",
  authDomain: "ecolist-f211c.firebaseapp.com",
  databaseURL: "https://ecolist-f211c-default-rtdb.firebaseio.com",
  projectId: "ecolist-f211c",
  storageBucket: "ecolist-f211c.firebasestorage.app",
  messagingSenderId: "45987059245",
  appId: "1:45987059245:web:86c2032253bfda59ab4aa4",
  measurementId: "G-LC4S7LC1DQ"
}
```

### 7. Testing Infrastructure

#### Test Structure:
```
tests/
├── e2e/
│   ├── extension-basic.spec.js
│   ├── dashboard-workflow.spec.js
│   ├── performance.spec.js
│   ├── accessibility.spec.js
│   ├── complete-workflow.spec.js
│   ├── jumia-integration.spec.js
│   ├── requirements-validation.spec.js
│   └── vendorcenter-ai-recommendations.spec.js
├── unit/
│   ├── content.test.js
│   ├── security.test.js
│   ├── performance.test.js
│   ├── user-management.test.js
│   ├── export-service.test.js
│   ├── ai-integration.test.js
│   ├── ocr-service.test.js
│   ├── competitor-comparison.test.js
│   ├── keyword-analysis.test.js
│   ├── recommendation-service.test.js
│   ├── ai-content-generation.test.js
│   ├── data-validation.test.js
│   ├── scraped-data-service.test.js
│   ├── notification-service.test.js
│   └── invisible-error-handling.test.js
└── setup.js
```

### 8. Documentation

#### Required Documentation Files:
- **README.md**: Comprehensive project overview
- **EXTENSION_INSTALL_GUIDE.md**: Extension installation instructions
- **SETUP_AND_SECURITY.md**: Production setup and security guide
- **docs/ai-recommendation-system.md**: AI system documentation
- **docs/ocr-service.md**: OCR processing guide
- **docs/invisible-background-scraping.md**: Stealth scraping documentation
- **docs/competitor-comparison-component.md**: Competitor analysis guide
- **docs/vendorcentre-ai-recommendations-user-guide.md**: User guide
- **docs/vendorcentre-ai-recommendations-developer-guide.md**: Developer guide

### 9. Build and Deployment

#### Package.json Scripts:
```json
{
  "scripts": {
    "build": "npm run build:extension && npm run build:dashboard && npm run build:functions",
    "build:extension": "node scripts/build-extension.js",
    "build:dashboard": "cd dashboard && npm run build",
    "build:functions": "cd functions && npm run build",
    "dev": "concurrently \"npm run dev:extension\" \"npm run dev:dashboard\" \"npm run dev:functions\"",
    "test": "npm run test:extension && npm run test:dashboard && npm run test:functions",
    "test:e2e": "playwright test",
    "deploy": "npm run build && npm run deploy:dashboard && npm run deploy:functions",
    "package": "npm run build && node scripts/package-extension.js"
  }
}
```

### 10. Key Implementation Details

#### Extension Content Script Features:
1. **Overlay UI**: Comprehensive profit calculator with real-time updates
2. **Data Extraction**: Advanced DOM parsing for product information
3. **AI Integration**: Real-time AI recommendations and suggestions
4. **Stealth Mode**: Invisible background scraping without user awareness
5. **Error Handling**: Comprehensive error recovery and reporting
6. **Performance Monitoring**: Real-time performance tracking

#### Dashboard API Routes:
1. **AI Recommendations**: `/api/ai-recommendations/*`
2. **Content Generation**: `/api/ai-content-generation`
3. **OCR Processing**: `/api/ocr/process`
4. **Scraped Data**: `/api/scraped-data/*`
5. **Notifications**: `/api/notifications/*`
6. **User Management**: `/api/user-preferences`
7. **Analytics**: `/api/analytics/*`

#### Security Implementation:
1. **Input Sanitization**: All user inputs sanitized to prevent XSS
2. **API Rate Limiting**: Configurable rate limits per endpoint
3. **Data Encryption**: Sensitive data encrypted before storage
4. **Session Management**: Secure session handling with tokens
5. **CORS Protection**: Proper CORS configuration for API security

### 11. Deployment Requirements

#### Infrastructure:
- **Database**: PostgreSQL (production) / SQLite (development)
- **Hosting**: Vercel/Netlify for dashboard
- **Functions**: Firebase Functions for serverless operations
- **Storage**: Firebase Storage for file uploads
- **CDN**: Firebase Hosting for static assets
- **Monitoring**: Firebase Analytics and custom logging

#### Environment Setup:
1. **Development**: Local SQLite database with Firebase emulators
2. **Staging**: PostgreSQL with Firebase staging project
3. **Production**: Managed PostgreSQL with Firebase production project

### 12. Performance Specifications

#### Extension Performance:
- **Loading Time**: < 100ms initialization
- **Memory Usage**: < 50MB peak memory
- **CPU Usage**: < 5% during active scraping
- **Network**: Optimized requests with caching

#### Dashboard Performance:
- **Page Load**: < 2 seconds initial load
- **API Response**: < 500ms average response time
- **Database Queries**: Optimized with proper indexing
- **Caching**: Redis/Memory caching for frequent queries

This comprehensive prompt contains all the architectural details, file structures, configurations, and implementation specifics needed to recreate the exact Lysti - Jumia Seller Optimization Platform system. The system includes advanced features like AI-powered recommendations, stealth scraping, real-time notifications, comprehensive security measures, and a full-featured dashboard with OCR processing capabilities.