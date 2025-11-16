# Lysti - Production Setup & Security Guide

## Overview

This guide covers the production-ready implementation of Lysti (Jumia Seller Optimizer), including the Next.js 14 dashboard and Chrome extension. It covers AI-powered price recommendations, competitor analysis, OCR processing, secure data management, and comprehensive security measures for enterprise deployment.

## 🚨 Security Warnings

### CRITICAL: API Key Security
- **NEVER** expose database service role keys or AI provider keys to the client/extension
- All database and AI operations must go through secure server-side API routes
- Extension communicates with Next.js API routes, which handle all sensitive operations
- Use environment variables for all sensitive configuration
- Rotate API keys regularly and monitor usage
- Implement API key scoping and rate limiting

### Data Privacy & Protection
- **Encryption**: OCR raw text and sensitive data encrypted before storage using AES-256
- **Data Retention**: Sensitive data auto-deletes after 7 days with configurable retention policies
- **Row-Level Security**: RLS enforced on all database tables ensuring user data isolation
- **Access Control**: User data is strictly isolated by user ID with no cross-user access
- **GDPR Compliance**: Data processing complies with GDPR and privacy regulations
- **Audit Logging**: All data access and modifications are logged for security auditing

## Setup Instructions

### 1. Database Setup

#### Database Configuration
The schema supports multiple database providers for different environments:

**Development (SQLite):**
```bash
# In dashboard/prisma/schema.prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}
```

**Production (PostgreSQL):**
```bash
# In dashboard/prisma/schema.prisma
datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}
```

**Alternative (MySQL):**
```bash
# In dashboard/prisma/schema.prisma
datasource db {
  provider = "mysql"
  url      = env("DATABASE_URL")
}
```

#### Environment Variables
Create/update `dashboard/.env.local`:

```env
# Database Configuration
DATABASE_URL="file:./dev.db"  # SQLite for development
# DATABASE_URL="postgresql://username:password@localhost:5432/lysti?schema=public"  # PostgreSQL for production

# NextAuth.js Configuration
NEXTAUTH_SECRET="your-super-secret-key-here-change-in-production"
NEXTAUTH_URL="http://localhost:3000"

# JWT Configuration
JWT_SECRET="another-secret-for-jwt-tokens"

# CORS and Security
EXTENSION_ORIGIN="chrome-extension://your-extension-id"
DASHBOARD_ORIGIN="http://localhost:3000"

# AI Services (server-side only)
GEMINI_API_KEY="AIza-your-gemini-key"
ANTHROPIC_API_KEY="sk-ant-your-claude-key"
AI_PROVIDER="gemini"

# Security & Encryption
ENCRYPTION_KEY="your-32-character-encryption-key"

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# Monitoring (Optional)
SENTRY_DSN=""  # For error tracking
NEXT_PUBLIC_GA_ID=""  # Google Analytics
```

#### Run Migrations
```bash
cd dashboard
npx prisma generate
npx prisma db push
```

### 2. Database Security Configuration

#### Row-Level Security (RLS) Policies
Enable RLS on all tables and create policies for PostgreSQL:

```sql
-- Enable RLS on all user data tables
ALTER TABLE "User" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Session" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "SellerData" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "CompetitorListing" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ScreenshotOCR" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Recommendation" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "Notification" ENABLE ROW LEVEL SECURITY;

-- Example policies for user data isolation
CREATE POLICY "Users can only access their own seller data"
ON "SellerData"
FOR ALL USING (user_id = current_user_id());

CREATE POLICY "Users can only access their own competitor data"
ON "CompetitorListing"
FOR ALL USING (user_id = current_user_id());

CREATE POLICY "Users can only access their own OCR data"
ON "ScreenshotOCR"
FOR ALL USING (user_id = current_user_id());

-- Function to get current user ID (implement based on your auth system)
CREATE OR REPLACE FUNCTION current_user_id()
RETURNS TEXT AS $$
BEGIN
  RETURN current_setting('app.current_user_id', true);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

#### Database Functions
Create a function for automatic cleanup of expired OCR data:

```sql
CREATE OR REPLACE FUNCTION cleanup_expired_ocr()
RETURNS void AS $$
BEGIN
  DELETE FROM screenshot_ocr
  WHERE review_expires_at < NOW()
  AND status IN ('approved', 'rejected');
END;
$$ LANGUAGE plpgsql;

-- Schedule cleanup (requires pg_cron extension)
SELECT cron.schedule('cleanup-ocr', '0 2 * * *', 'SELECT cleanup_expired_ocr();');
```

### 3. API Routes

The following API routes have been implemented:

- `POST /api/sync/competitor` - Sync competitor data from extension
- `POST /api/recommend/price` - Get AI price recommendations
- `POST /api/ocr/process` - Process screenshot OCR
- `GET /api/ocr/process` - Get OCR results for review

### 4. Extension Updates

#### Content Script Integration
Update the extension's content scripts to use the new API endpoints:

```javascript
// Initialize with dashboard API URL
const profitCalculator = new ProfitCalculator();
await profitCalculator.initialize('https://your-dashboard.com');

const competitorAnalyzer = new CompetitorAnalyzer();
await competitorAnalyzer.initialize('https://your-dashboard.com');
```

#### Manifest Permissions
Ensure the extension has the necessary permissions:

```json
{
  "permissions": [
    "activeTab",
    "storage",
    "https://your-dashboard.com/*"
  ],
  "host_permissions": [
    "https://your-dashboard.com/*"
  ]
}
```

### 5. Notification System

The notification system has been enhanced to support:
- OCR review requests
- AI recommendation alerts
- Scraping completion notifications
- System error alerts

### 6. Testing

#### Run Tests
```bash
# Extension tests
npm test

# Dashboard tests
cd dashboard
npm test
```

#### Manual Testing Checklist
- [ ] Category auto-detection works
- [ ] Commission rates load from API
- [ ] Competitor scraping and sync
- [ ] AI price recommendations
- [ ] OCR processing and review
- [ ] Notification delivery
- [ ] Data cleanup after 7 days

## Architecture Overview

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Chrome        │    │   Next.js API   │    │   Database       │
│   Extension     │◄──►│   Routes        │◄──►│   PostgreSQL     │
│                 │    │                 │    │   /SQLite        │
│ • Content       │    │ • /api/sync/    │    │                 │
│   Scripts       │    │ • /api/recommend│    │ • Categories     │
│ • Profit Calc   │    │ • /api/ocr/     │    │ • Competitor     │
│ • Competitor    │    │ • /api/ai-      │    │   Listings       │
│   Analysis      │    │   content/      │    │ • OCR Data       │
│ • Anti-Detection│    │ • /api/scraped- │    │ • Recommendations│
│ • Stealth       │    │   data/         │    │ • Notifications  │
│   Scraping      │    │ • /api/profit-  │    │ • Audit Logs     │
└─────────────────┘    │   calculations/ │    └─────────────────┘
                       └─────────────────┘
```

## Security Best Practices

### API Key Management
- Store all keys in server environment variables
- Use different keys for different services
- Rotate keys regularly
- Monitor key usage

### Data Encryption
- Encrypt sensitive OCR text before storage
- Use secure encryption algorithms
- Store encryption keys securely

### Rate Limiting
- Implement rate limiting on API routes
- Prevent abuse of AI services
- Monitor request patterns

### Audit Logging
- Log all sensitive operations
- Monitor for suspicious activity
- Implement alerting for security events

## Deployment Checklist

- [ ] Environment variables configured
- [ ] Database migrations applied
- [ ] RLS policies created
- [ ] SSL certificates installed
- [ ] API keys secured
- [ ] Monitoring and logging set up
- [ ] Backup strategy implemented
- [ ] CDN configured for static assets

## Troubleshooting

### Common Issues

1. **API Key Exposure**
   - Check that keys are not logged
   - Verify client-side code doesn't access server keys
   - Use environment variables, not hardcoded values

2. **Database Connection Issues**
   - Verify DATABASE_URL format
   - Check database project settings
   - Ensure RLS policies are correct

3. **OCR Processing Failures**
   - Check file size limits
   - Verify image preprocessing
   - Monitor AI service quotas

4. **Extension Communication**
   - Verify CORS settings
   - Check API endpoint URLs
   - Ensure HTTPS is used

5. **Anti-Detection Issues**
   - Monitor scraping success rates
   - Check behavior simulation patterns
   - Verify stealth session management

6. **Performance Problems**
   - Monitor invisible scraping performance
   - Check database query optimization
   - Verify caching mechanisms

## Support

For issues or questions:
1. Check the troubleshooting section
2. Review security warnings
3. Contact the development team
4. Check logs for error details

## Version History

- v1.0.0: Initial production implementation
  - AI price recommendations
  - Competitor analysis and sync
  - OCR processing with review system
  - Secure data management
  - Notification system enhancements