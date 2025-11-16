# SellSwift Dashboard

A comprehensive, enterprise-grade Next.js 14 dashboard for the SellSwift (Jumia Seller Optimizer) Chrome extension, featuring AI-powered product optimization, competitor analysis, OCR processing, real-time data synchronization, and advanced analytics across all 9 Jumia country domains.

## 🛡️ Security Features

- **🔐 Authentication**: NextAuth.js with JWT-based session management and secure password hashing
- **🗄️ Database**: Prisma ORM with SQLite/PostgreSQL/MySQL support and encrypted data storage
- **🚦 Rate Limiting**: Built-in protection against brute-force attacks (100 requests/15min)
- **🔒 Security Headers**: CSP, X-Frame-Options, CORS protection, HTTPS enforcement
- **📝 Input Validation**: Zod schemas preventing injection attacks and data sanitization
- **🔑 Password Security**: bcrypt hashing with 12 computational rounds
- **📊 Monitoring**: Comprehensive logging, audit trails, and security event tracking
- **🔐 Session Security**: HttpOnly, Secure, SameSite cookies with automatic cleanup

## ✨ Features

### Core Functionality
- 🚀 **Next.js 14** with App Router, Server Components, and Server Actions
- 📘 **TypeScript** for complete type safety and enhanced developer experience
- 🎨 **Tailwind CSS** with custom design system and dark mode support
- 🔄 **Zustand** for efficient client-side state management
- 🔍 **React Query** for optimized data fetching, caching, and synchronization
- 📱 **Fully Responsive** design optimized for desktop and mobile devices
- 🔐 **Secure Authentication** with session management and role-based access
- 📊 **Real-time Analytics** with profit calculations and performance metrics
- 🎯 **AI-Powered Recommendations** for intelligent product listing optimization
- 🔄 **Extension Integration** with seamless data sync and session management
- 🗃️ **Database Integration** with Prisma ORM and multiple provider support
- 📈 **Performance Monitoring** with comprehensive logging and error tracking

### Advanced Features
- 🤖 **AI Recommendation Engine**: Intelligent analysis of competitor data for optimization suggestions
- 🔍 **OCR Processing**: Tesseract.js integration for text extraction from product images
- 📊 **Keyword Analysis**: Advanced gap analysis and SEO optimization recommendations
- 📈 **Profit Dashboard**: Real-time profit calculations with customizable margins
- 📊 **Competitor Comparison**: Side-by-side analysis of competitor listings
- 📋 **Bulk Operations**: Process multiple products simultaneously
- 📊 **Export Functionality**: Generate detailed reports in multiple formats
- 🔄 **Data Synchronization**: Real-time sync between extension and dashboard
- 📱 **Progressive Web App**: Installable PWA with offline capabilities
- 🌍 **Multi-language Support**: Internationalization ready architecture

### UI/UX Features
- 🎨 **Modern Design System**: Consistent component library with accessibility
- 🌙 **Dark Mode**: Complete dark theme implementation
- ⚡ **Performance Optimized**: Code splitting, lazy loading, and optimized bundles
- 📱 **Mobile-First**: Responsive design with touch-friendly interactions
- 🎯 **Intuitive Navigation**: Streamlined user experience with clear information hierarchy
- 🔄 **Real-time Updates**: Live data synchronization and instant feedback
- 📊 **Interactive Charts**: Recharts integration for data visualization
- 🎭 **Loading States**: Skeleton screens and smooth transitions
- 🔔 **Notification System**: Toast notifications and status updates
- 🎯 **Form Validation**: Real-time validation with helpful error messages

## 🚀 Getting Started

### Prerequisites

- **Node.js 18+** (LTS recommended)
- **npm 8+** or **yarn 1.22+**
- **Database**: SQLite (development) or PostgreSQL/MySQL (production)
- **Chrome Extension**: SellSwift Chrome extension for full functionality
- **Git** for version control

### Installation

1. **Clone the repository:**
```bash
git clone <repository-url>
cd SellSwift/dashboard
```

2. **Install dependencies:**
```bash
npm install
```

3. **Set up environment variables:**
```bash
cp .env.local.example .env.local
```

Edit `.env.local` with your configuration (see Environment Variables section below).

4. **Set up the database:**
```bash
# Generate Prisma client
npx prisma generate

# Run database migrations
npx prisma migrate dev --name init

# (Optional) Seed database with sample data
npx prisma db seed
```

5. **Start the development server:**
```bash
npm run dev
```

6. **Open your browser:**
Navigate to [http://localhost:3000](http://localhost:3000)

### 🔧 Database Setup

The dashboard supports multiple database providers for different environments:

**SQLite (Development):**
```env
DATABASE_URL="file:./dev.db"
```

**PostgreSQL (Production):**
```env
DATABASE_URL="postgresql://username:password@localhost:5432/sellswift?schema=public"
```

**MySQL (Production):**
```env
DATABASE_URL="mysql://username:password@localhost:3306/sellswift"
```

After changing the database provider in `prisma/schema.prisma`, regenerate the client:
```bash
npx prisma generate
npx prisma migrate dev
```

## 📁 Project Structure

```
dashboard/
├── prisma/                          # Database schema and migrations
│   ├── schema.prisma               # Database schema with models
│   ├── migrations/                 # Database migration files
│   └── dev.db                      # SQLite database (development)
├── src/
│   ├── app/                         # Next.js App Router
│   │   ├── api/                     # API routes
│   │   │   ├── auth/                # Authentication endpoints
│   │   │   │   ├── [...nextauth]/   # NextAuth.js handler
│   │   │   │   └── register/        # User registration
│   │   │   ├── seller-data/         # CRUD operations for seller data
│   │   │   ├── sync/                # Data synchronization
│   │   │   │   └── competitor/      # Competitor data sync
│   │   │   ├── ocr/                 # OCR processing endpoints
│   │   │   ├── recommend/           # Price recommendation endpoints
│   │   │   ├── categories/          # Category management (commission, currency)
│   │   │   ├── notifications/       # Notifications API
│   │   │   │   └── stats/           # Notification statistics
│   │   │   └── notifications-preferences/ # User notification preferences
│   │   ├── auth/                    # Authentication pages
│   │   │   ├── signin/              # Login page
│   │   │   └── signup/              # Registration page
│   │   ├── dashboard/               # Main dashboard page
│   │   ├── optimize/                # Product optimization page
│   │   ├── compare/                 # Competitor comparison page
│   │   ├── upload/                  # File upload page
│   │   ├── report/                  # Reports and analytics page
│   │   ├── settings/                # User settings page
│   │   ├── plans/                   # Subscription plans page
│   │   ├── layout.tsx               # Root layout
│   │   ├── page.tsx                 # Home page
│   │   ├── error.tsx                # Error boundary
│   │   ├── globals.css              # Global styles
│   │   └── loading.tsx              # Loading UI
│   ├── components/                  # React components
│   │   ├── analysis/                # Analysis components
│   │   │   ├── KeywordAnalysisPanel.tsx
│   │   │   ├── CompetitorAnalysisPage.tsx
│   │   │   └── PerformanceSnapshot.tsx
│   │   ├── dashboard/               # Dashboard components
│   │   │   └── DashboardOverview.tsx
│   │   ├── layout/                  # Layout components
│   │   │   └── DashboardLayout.tsx
│   │   ├── providers/               # Context providers
│   │   │   └── Providers.tsx
│   │   ├── recommendations/         # AI recommendation components
│   │   │   └── RecommendationPanel.tsx
│   │   ├── session/                 # Session management
│   │   │   └── SessionInitializer.tsx
│   │   ├── ui/                      # Reusable UI components
│   │   │   ├── LoadingSpinner.tsx
│   │   │   └── Table.tsx
│   │   ├── upload/                  # Upload components
│   │   │   ├── FileUpload.tsx
│   │   │   └── UploadPage.tsx
│   │   └── comparison/              # Comparison components
│   │       └── CompetitorComparisonTable.tsx
│   ├── lib/                         # Core utilities
│   │   ├── auth.ts                  # NextAuth.js configuration
│   │   ├── prisma.ts                # Database client
│   │   ├── logger.ts                # Logging utility
│   │   ├── rate-limit.ts            # Rate limiting
│   │   ├── utils.ts                 # General utilities
│   │   └── react-types.ts           # React type definitions
│   ├── middleware.ts                # Authentication middleware
│   ├── hooks/                       # Custom React hooks
│   │   └── useFileUpload.ts         # File upload hook
│   ├── store/                       # State management
│   │   ├── useAppStore.ts           # Application state
│   │   └── useUIStore.ts            # UI state
│   ├── services/                    # Business logic services
│   │   ├── aiService.ts             # AI recommendation service
│   │   ├── keywordAnalysisService.ts # Keyword analysis
│   │   ├── ocrService.ts            # OCR processing
│   │   └── recommendationService.ts # Recommendation engine
│   ├── styles/                      # Styling
│   │   └── globals.css              # Global CSS with Tailwind
│   ├── types/                       # TypeScript definitions
│   │   ├── index.ts                 # Main type definitions
│   │   ├── next-auth.d.ts           # NextAuth.js types
│   │   └── ocr.ts                   # OCR-specific types
│   └── utils/                       # Utility functions
│       ├── analytics.ts             # Analytics utilities
│       ├── encryption.ts            # Data encryption
│       ├── performanceConfig.ts     # Performance configuration
│       └── security.ts              # Security utilities
├── .env.local                       # Environment variables (gitignored)
├── next.config.js                   # Next.js configuration
├── tailwind.config.js               # Tailwind CSS configuration
├── tsconfig.json                    # TypeScript configuration
├── jest.config.js                   # Jest testing configuration
├── playwright.config.js             # E2E testing configuration
├── package.json                     # Dependencies and scripts
└── README.md                        # This file
```

## 🔑 Key Components

### 🔐 Authentication System

The dashboard implements a comprehensive authentication system:

- **NextAuth.js** (`src/lib/auth.ts`): JWT-based authentication with secure session management
- **User Registration** (`src/app/api/auth/register/route.ts`): Secure user registration with password hashing
- **Session Management**: HttpOnly, Secure, SameSite cookies for maximum security
- **Middleware Protection** (`src/middleware.ts`): Route-level authentication and rate limiting

### 🗄️ Database Integration

- **Prisma ORM** (`src/lib/prisma.ts`): Type-safe database operations
- **Schema Definition** (`prisma/schema.prisma`): Complete database schema with relationships
- **Migration System**: Automated database migrations and schema updates
- **Data Models**: Users, Sessions, SellerData with proper relationships and constraints

### 🛡️ Security Components

- **Rate Limiting** (`src/lib/rate-limit.ts`): Protection against brute-force attacks
- **Input Validation** (`src/app/api/*/route.ts`): Zod schemas for all API inputs
- **Logging System** (`src/lib/logger.ts`): Comprehensive security event logging
- **Security Headers** (`next.config.js`): CSP, X-Frame-Options, CORS protection

### 🤖 AI Services

- **AI Recommendation Engine** (`src/services/aiService.ts`): Generates optimization suggestions
- **Keyword Analysis** (`src/services/keywordAnalysisService.ts`): SEO and keyword gap analysis
- **OCR Processing** (`src/services/ocrService.ts`): Text extraction from images
- **Recommendation Service** (`src/services/recommendationService.ts`): Intelligent product optimization

### State Management

The dashboard uses Zustand for client-side state management:

- **AppStore** (`src/store/useAppStore.ts`): Application data, user sessions, analysis results
- **UIStore** (`src/store/useUIStore.ts`): UI state, notifications, and theme preferences

### Session Integration

Seamless Chrome extension integration:

- **SessionInitializer** (`src/components/session/SessionInitializer.tsx`): Session validation and data loading
- **Extension Bridge**: Secure communication between extension and dashboard
- **Auto-redirect**: Automatic login flow from extension to dashboard
- **Data Synchronization**: Real-time sync of seller data and preferences

### Dashboard Layout

- DashboardLayout — src/components/layout/DashboardLayout.tsx
- DashboardOverview — src/components/dashboard/DashboardOverview.tsx
- Authentication Pages — Sign-in and sign-up forms with validation

### Notifications
- Components — src/components/notifications/NotificationBell.tsx, src/components/notifications/ToastNotification.tsx
- Hooks — src/hooks/useNotifications.ts, src/hooks/useToast.ts
- API — /api/notifications, /api/notifications/stats, /api/notifications-preferences
- Utilities — src/utils/notificationEvents.ts, src/utils/testNotifications.ts

## 📜 Available Scripts

### Development
- `npm run dev` - Start development server with hot reload
- `npm run build` - Build for production
- `npm run start` - Start production server
- `npm run lint` - Run ESLint for code quality
- `npm run type-check` - Run TypeScript type checking

### Database
- `npx prisma generate` - Generate Prisma client
- `npx prisma migrate dev` - Run database migrations (development)
- `npx prisma migrate deploy` - Run database migrations (production)
- `npx prisma studio` - Open Prisma Studio (database GUI)
- `npx prisma db push` - Push schema changes to database
- `npx prisma db seed` - Seed database with initial data

### Testing
- `npm test` - Run test suite
- `npm run test:watch` - Run tests in watch mode
- `npm run test:coverage` - Run tests with coverage report
- `npm run test:e2e` - Run end-to-end tests with Playwright

### Security & Quality
- `npm audit` - Check for security vulnerabilities
- `npm audit fix` - Fix security vulnerabilities automatically

## 📊 Pages and Features

### Dashboard Home (`/`)
- Welcome screen with quick actions
- Recent activity feed
- Performance overview cards
- Tips and notifications panel

### Authentication Pages
- **Sign In** (`/auth/signin`): Secure login with validation
- **Sign Up** (`/auth/signup`): User registration with password requirements

### Core Features
- **Dashboard** (`/dashboard`): Main analytics and overview
- **Optimize** (`/optimize`): AI-powered product optimization
- **Compare** (`/compare`): Competitor analysis and comparison
- **Upload** (`/upload`): File upload for competitor screenshots
- **Report** (`/report`): Generate and view detailed reports
- **Settings** (`/settings`): User preferences and configuration

### Additional Pages
- **Plans** (`/plans`): Subscription and pricing information
- **Error** (`/error`): Error boundary and fallback UI

## 🔗 API Endpoints

The dashboard provides secure API endpoints for extension communication:

### Authentication
- POST /api/auth/register — User registration
- POST /api/auth/[...nextauth] — NextAuth.js authentication

### Data Management
- GET /api/seller-data — Retrieve user's seller data
- POST /api/seller-data — Create new seller data
- PUT /api/seller-data?id={id} — Update existing data
- DELETE /api/seller-data?id={id} — Delete data

### Synchronization
- POST /api/sync — Sync data from extension
- POST /api/sync/competitor — Sync competitor data
- GET /api/sync?since=YYYY-MM-DD — Get recent changes

### OCR
- POST /api/ocr/process — Process images with OCR
- GET  /api/ocr/process?status=pending_review&limit=10 — Fetch OCR results pending review

### Price Recommendations
- POST /api/recommend/price — Generate pricing recommendation

### Categories
- GET  /api/categories — Get categories with commission rates
- POST /api/categories — Create/update category (admin)

### Notifications
- GET  /api/notifications — List user notifications
- GET  /api/notifications/stats — Get notification statistics
- PUT  /api/notifications-preferences — Update user notification preferences

## ⚙️ Environment Variables

Create a `.env.local` file in the root directory with the following variables:

```env
# Database Configuration
DATABASE_URL="file:./dev.db"  # SQLite for development
# DATABASE_URL="postgresql://username:password@localhost:5432/jumia_optimizer?schema=public"  # PostgreSQL for production
# DATABASE_URL="mysql://username:password@localhost:3306/jumia_optimizer"  # MySQL for production

# NextAuth.js Configuration
NEXTAUTH_SECRET="your-super-secret-key-here-change-in-production"
NEXTAUTH_URL="http://localhost:3000"

# JWT Configuration
JWT_SECRET="another-secret-for-jwt-tokens"

# CORS and Security
EXTENSION_ORIGIN="chrome-extension://your-extension-id"
DASHBOARD_ORIGIN="http://localhost:3000"

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100

# AI Services (Optional)
GEMINI_API_KEY="your-gemini-api-key"
ANTHROPIC_API_KEY="your-anthropic-api-key"

# Monitoring (Optional)
SENTRY_DSN=""  # For error tracking
NEXT_PUBLIC_GA_ID=""  # Google Analytics

# Legacy API Configuration (if needed)
NEXT_PUBLIC_API_URL=http://localhost:3001/api
NEXT_PUBLIC_DASHBOARD_URL=http://localhost:3000
```

### 🔐 Security Notes

- **Never commit `.env.local`** to version control
- **Use strong, unique secrets** for production
- **Rotate secrets regularly** in production environments
- **Use environment-specific values** for different deployment stages

## 🔗 Chrome Extension Integration

The dashboard integrates seamlessly with the SellSwift Chrome extension through a secure authentication and data synchronization system.

### Authentication Flow

1. **Extension Detection**: Extension checks user authentication status
2. **Auto-redirect**: Unauthenticated users are redirected to dashboard login
3. **Seamless Login**: After login/registration, users are redirected back to extension
4. **Session Persistence**: Secure session tokens maintained across extension and dashboard

### Data Security

- **Row-level Security**: Users can only access their own data
- **Input Validation**: All data validated with Zod schemas
- **Rate Limiting**: API endpoints protected against abuse
- **Encryption**: Sensitive data encrypted before storage
- **Audit Logging**: All data access logged for security monitoring

## 🎨 Styling

The dashboard uses Tailwind CSS with a custom design system:

### Color Palette

- **Primary**: Blue shades for main actions and branding
- **Jumia**: Orange shades matching Jumia's brand colors
- **Success**: Green shades for positive metrics
- **Warning**: Yellow shades for caution states
- **Error**: Red shades for errors and negative metrics

### Component Classes

Custom component classes are defined in `src/styles/globals.css`:

- `.btn-primary`, `.btn-secondary`, `.btn-ghost` - Button variants
- `.input-field` - Form input styling
- `.card`, `.card-header` - Card components
- `.loading-shimmer` - Loading state animations

## 📊 TypeScript Types

Comprehensive type definitions are available in `src/types/index.ts`:

- **ProductData**: Jumia product information
- **CompetitorData**: Competitor analysis data
- **ProfitData**: Profit calculations and metrics
- **SessionData**: Extension session management
- **User**: User account and preferences
- **AnalysisResult**: Complete analysis with recommendations
- **OptimizationRecommendation**: AI-generated optimization suggestions

## 🚀 Deployment

### Production Checklist

Before deploying to production:

1. **Environment Configuration**
    - Set `NODE_ENV=production`
    - Configure production database (PostgreSQL/MySQL recommended)
    - Set strong, unique secrets for `NEXTAUTH_SECRET` and `JWT_SECRET`
    - Configure production CORS origins

2. **Database Setup**
    ```bash
    # Update schema.prisma for production database
    npx prisma generate
    npx prisma migrate deploy
    npx prisma db seed  # If you have seed data
    ```

3. **Security Hardening**
    - Enable HTTPS with SSL certificate
    - Configure security headers in production
    - Set up monitoring and alerting
    - Enable database backups
    - Configure log aggregation

4. **Performance Optimization**
    ```bash
    npm run build
    npm run start
    ```

### Recommended Hosting Platforms

- **Vercel**: Excellent Next.js support with automatic deployments
- **Railway**: Great for full-stack apps with database support
- **AWS**: For enterprise deployments with advanced scaling
- **DigitalOcean**: Cost-effective with good performance

### SSL/HTTPS Configuration

The dashboard requires HTTPS in production. Configure SSL certificates:

- **Let's Encrypt**: Free SSL certificates (recommended)
- **Cloud Provider**: AWS Certificate Manager, Cloudflare SSL
- **Custom**: Purchase from certificate authorities

## 🧪 Testing

### Unit Tests
```bash
npm test
npm run test:watch
npm run test:coverage
```

### End-to-End Tests
```bash
npm run test:e2e
```

### Testing Configuration
- **Jest**: Unit testing framework
- **React Testing Library**: Component testing utilities
- **Playwright**: End-to-end testing
- **Jest DOM**: DOM testing utilities

## 🔧 Troubleshooting

### Common Issues

#### Database Connection Issues
```bash
# Reset database
npx prisma migrate reset

# Re-seed database
npx prisma db seed
```

#### Authentication Problems
- Check `NEXTAUTH_SECRET` and `NEXTAUTH_URL` in `.env.local`
- Ensure database is running and accessible
- Clear browser cookies and local storage

#### Extension Integration Issues
- Verify extension ID matches `EXTENSION_ORIGIN` in environment variables
- Check CORS configuration in `next.config.js`
- Ensure extension and dashboard are on the same domain/protocol

#### Performance Issues
- Run `npm run build` to optimize production build
- Check database query performance with Prisma Studio
- Monitor bundle size with `npm run analyze`

#### Build Errors
```bash
# Clear Next.js cache
rm -rf .next

# Reinstall dependencies
rm -rf node_modules package-lock.json
npm install
```

## 🤝 Contributing

We welcome contributions! Please follow these guidelines:

### Getting Started

1. **Fork the repository**
2. **Create a feature branch:**
    ```bash
    git checkout -b feature/your-feature-name
    ```
3. **Set up development environment:**
    ```bash
    npm install
    npx prisma generate
    npx prisma migrate dev
    cp .env.local.example .env.local
    ```
4. **Start development:**
    ```bash
    npm run dev
    ```

### Development Workflow

1. **Make your changes** following the established patterns
2. **Run quality checks:**
    ```bash
    npm run lint
    npm run type-check
    npm test
    npm audit
    ```
3. **Test security features** if modifying auth/database code
4. **Update documentation** for any new features
5. **Commit with clear messages:**
    ```bash
    git commit -m "feat: add new authentication feature

    - Implement secure JWT token handling
    - Add rate limiting protection
    - Update API documentation"
    ```

### Code Quality Guidelines

#### Security First
- **Never commit secrets** or sensitive data
- **Validate all inputs** using Zod schemas
- **Use parameterized queries** for database operations
- **Implement proper authentication** for new endpoints
- **Add security headers** for new routes

#### TypeScript Standards
- **Strict typing** for all new code
- **Interface definitions** for API responses
- **Generic types** where appropriate
- **Proper error handling** with typed errors

#### Testing Requirements
- **Unit tests** for utility functions
- **Integration tests** for API endpoints
- **Security tests** for authentication flows
- **E2E tests** for critical user journeys

#### Database Guidelines
- **Use Prisma migrations** for schema changes
- **Implement row-level security** for user data
- **Add proper indexes** for performance
- **Validate data constraints** at the database level

### Pull Request Process

1. **Create a descriptive PR** with:
    - Clear title and description
    - Screenshots for UI changes
    - Security impact assessment
    - Breaking changes noted

2. **Code Review Requirements:**
    - At least one maintainer review
    - All CI checks passing
    - Security review for auth/database changes
    - Documentation updated

3. **Merge Process:**
    - Squash and merge for clean history
    - Delete feature branch after merge
    - Update changelog if needed

### Areas for Contribution

- 🔐 **Security Enhancements**: Rate limiting, encryption, audit logging
- 🗄️ **Database Optimization**: Query optimization, indexing, caching
- 📊 **Analytics**: Performance monitoring, error tracking, user analytics
- 🎨 **UI/UX**: Responsive design, accessibility, user experience
- 📚 **Documentation**: API docs, user guides, developer documentation
- 🧪 **Testing**: Unit tests, integration tests, security testing
- 🤖 **AI Features**: Enhanced recommendation algorithms, new analysis types
- 📱 **Mobile Experience**: PWA improvements, mobile-specific features

### Security Considerations

When contributing security-related code:

- Follow OWASP guidelines
- Implement defense in depth
- Add comprehensive logging
- Consider edge cases and attack vectors
- Document security assumptions

### Getting Help

- **Issues**: Use GitHub issues for bugs and feature requests
- **Discussions**: Use GitHub discussions for questions
- **Security**: Report security issues privately to maintainers

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

## 📞 Support

For support and questions:

- Create an issue in the repository
- Contact the development team
- Check the documentation wiki

## 🗺️ Roadmap

Upcoming features:

- [ ] Advanced competitor analysis with machine learning
- [ ] AI-powered listing optimization with predictive analytics
- [ ] Bulk product analysis and optimization
- [ ] Advanced performance analytics dashboard
- [ ] Mobile app companion for iOS and Android
- [ ] API for third-party integrations
- [ ] Multi-market support (beyond Jumia)
- [ ] Advanced reporting with custom dashboards
- [ ] Real-time notifications and alerts
- [ ] Integration with external marketplaces
- [ ] Advanced pricing optimization algorithms
- [ ] Social media integration for marketing
- [ ] Advanced SEO analysis and recommendations

---

Built with ❤️ for Jumia sellers worldwide