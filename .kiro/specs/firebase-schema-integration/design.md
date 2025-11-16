# Design Document

## Overview

This design implements a comprehensive Firebase Firestore schema for a marketplace platform that supports user management, product catalog, scraping operations, seller listings, and AI-powered recommendations. The schema leverages Firestore's document-based structure with proper relationships, indexing strategies, and data validation to ensure scalability and performance.

## Architecture

### Database Technology

- **Primary Database**: Firebase Firestore
- **Schema Definition**: TypeScript interfaces with Firestore validation rules
- **Relationships**: Document references and subcollections where appropriate
- **Indexing**: Composite indexes for complex queries
- **Security**: Firestore Security Rules for access control

### Schema Structure

The Firebase schema consists of six main collections, each designed to handle specific aspects of the marketplace platform:

```typescript
// Core Collections
- users/           // User profiles and authentication data
- products/        // Product catalog from various marketplaces
- categories/      // Product categories with commission rates
- scrapingSessions/ // Scraping operation tracking
- sellerListings/  // Seller product listings with cost tracking
- recommendations/ // AI-generated recommendations
```

## Components and Interfaces

### User Collection Schema

```typescript
interface User {
  email: string; // Required - User's email address
  displayName: string; // Required - User's display name
  country: string; // Required - User's country code
  role: string; // Required - User role (admin, seller, etc.)
  subscriptionTier: string; // Required - Subscription level
  createdAt: Timestamp; // Required - Account creation timestamp
  currencyPreference?: string; // Optional - Preferred currency
  photoUrl?: string; // Optional - Profile photo URL
}
```

**Indexes Required:**

- Single field: `country`, `role`, `subscriptionTier`
- Composite: `country + role`, `subscriptionTier + createdAt`

### Product Collection Schema

```typescript
interface Product {
  title: string; // Required - Product title
  sku: string; // Required - Product SKU
  marketplaceURL: string; // Required - Original marketplace URL
  createdAt: Timestamp; // Required - Product creation timestamp
  description?: string; // Optional - Product description
  price?: number; // Optional - Product price (Float)
  imageUrl?: string; // Optional - Product image URL
  category?: DocumentReference<Category>; // Optional - Category reference
  sellerName?: string; // Optional - Seller name
  rating?: number; // Optional - Product rating (Float)
  reviewCount?: number; // Optional - Number of reviews (Int)
}
```

**Indexes Required:**

- Single field: `sku`, `category`, `sellerName`, `createdAt`
- Composite: `category + price`, `sellerName + rating`, `category + createdAt`

### Category Collection Schema

```typescript
interface Category {
  name: string; // Required - Category name
  commissionRate: number; // Required - Commission rate (Float)
  country: string; // Required - Country code
  createdAt: Timestamp; // Required - Category creation timestamp
  description?: string; // Optional - Category description
}
```

**Indexes Required:**

- Single field: `country`, `name`
- Composite: `country + name`, `country + commissionRate`

### ScrapingSession Collection Schema

```typescript
interface ScrapingSession {
  status: string; // Required - Session status
  startTime: Timestamp; // Required - Session start time
  country: string; // Required - Target country
  createdAt: Timestamp; // Required - Session creation timestamp
  user: DocumentReference<User>; // Required - User reference
  endTime?: Timestamp; // Optional - Session end time
  itemsScraped?: number; // Optional - Number of items scraped (Int)
  durationMinutes?: number; // Optional - Session duration (Int)
  errors?: string[]; // Optional - Array of error messages
}
```

**Indexes Required:**

- Single field: `user`, `country`, `status`, `startTime`
- Composite: `user + status`, `country + startTime`, `user + createdAt`

### SellerListing Collection Schema

```typescript
interface SellerListing {
  costBuying: number; // Required - Buying cost (Float)
  createdAt: Timestamp; // Required - Listing creation timestamp
  user: DocumentReference<User>; // Required - Seller reference
  product: DocumentReference<Product>; // Required - Product reference
  costShipping?: number; // Optional - Shipping cost (Float)
  costPackaging?: number; // Optional - Packaging cost (Float)
  targetPrice?: number; // Optional - Target selling price (Float)
  currentPrice?: number; // Optional - Current selling price (Float)
  activeStatus?: boolean; // Optional - Listing active status
}
```

**Indexes Required:**

- Single field: `user`, `product`, `activeStatus`, `createdAt`
- Composite: `user + activeStatus`, `product + activeStatus`, `user + createdAt`

### Recommendation Collection Schema

```typescript
interface Recommendation {
  recommendationType: string; // Required - Type of recommendation
  value: string; // Required - Recommendation value
  confidenceScore: number; // Required - Confidence score (Float)
  createdAt: Timestamp; // Required - Recommendation timestamp
  sellerListing: DocumentReference<SellerListing>; // Required - Listing reference
  reasoning?: string; // Optional - AI reasoning
  alternativeSuggestions?: string[]; // Optional - Alternative suggestions
}
```

**Indexes Required:**

- Single field: `sellerListing`, `recommendationType`, `confidenceScore`
- Composite: `sellerListing + createdAt`, `recommendationType + confidenceScore`

## Data Models

### Relationship Patterns

1. **User → ScrapingSession**: One-to-many via document reference
2. **User → SellerListing**: One-to-many via document reference
3. **Product → SellerListing**: One-to-many via document reference
4. **Category → Product**: One-to-many via document reference
5. **SellerListing → Recommendation**: One-to-many via document reference

### Data Validation Strategy

```typescript
// Firestore Security Rules validation
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    // User validation
    match /users/{userId} {
      allow read, write: if request.auth != null
        && request.auth.uid == userId
        && validateUserData(request.resource.data);
    }

    // Product validation
    match /products/{productId} {
      allow read: if request.auth != null;
      allow write: if request.auth != null
        && hasRole('admin', 'scraper')
        && validateProductData(request.resource.data);
    }

    // Additional validation functions...
  }
}
```

### Type Safety Implementation

```typescript
// Firebase Admin SDK types
import { DocumentReference, Timestamp } from "firebase-admin/firestore";

// Validation utilities
export const validateUserData = (data: any): data is User => {
  return (
    typeof data.email === "string" &&
    typeof data.displayName === "string" &&
    typeof data.country === "string" &&
    typeof data.role === "string" &&
    typeof data.subscriptionTier === "string" &&
    data.createdAt instanceof Timestamp
  );
};

// Similar validation functions for other collections...
```

## Error Handling

### Firestore Error Management

1. **Connection Errors**: Implement retry logic with exponential backoff
2. **Permission Errors**: Provide clear error messages for unauthorized access
3. **Validation Errors**: Return detailed field-level validation errors
4. **Quota Errors**: Implement rate limiting and queue management

```typescript
export class FirestoreErrorHandler {
  static handleError(error: FirestoreError): AppError {
    switch (error.code) {
      case "permission-denied":
        return new AppError("Access denied", 403);
      case "not-found":
        return new AppError("Document not found", 404);
      case "already-exists":
        return new AppError("Document already exists", 409);
      default:
        return new AppError("Database error", 500);
    }
  }
}
```

## Testing Strategy

### Unit Testing

- **Schema Validation**: Test all validation functions with valid/invalid data
- **Type Safety**: Ensure TypeScript interfaces match Firestore documents
- **Error Handling**: Test error scenarios and recovery mechanisms

### Integration Testing

- **CRUD Operations**: Test create, read, update, delete for all collections
- **Relationships**: Verify document references work correctly
- **Indexes**: Confirm query performance with large datasets
- **Security Rules**: Test access control scenarios

### Performance Testing

- **Query Performance**: Benchmark common query patterns
- **Write Performance**: Test batch operations and concurrent writes
- **Index Efficiency**: Verify composite indexes improve query speed
- **Scalability**: Test with realistic data volumes

### Test Data Setup

```typescript
// Test data factories
export const createTestUser = (): User => ({
  email: "test@example.com",
  displayName: "Test User",
  country: "US",
  role: "seller",
  subscriptionTier: "basic",
  createdAt: Timestamp.now(),
  currencyPreference: "USD",
});

// Additional test factories for other collections...
```

## Migration Strategy

### From Prisma to Firebase

1. **Data Export**: Export existing Prisma data to JSON format
2. **Schema Mapping**: Map Prisma models to Firestore collections
3. **Data Transformation**: Convert relational data to document structure
4. **Batch Import**: Use Firestore batch operations for data import
5. **Validation**: Verify data integrity after migration

### Deployment Plan

1. **Phase 1**: Deploy Firebase schema alongside existing Prisma
2. **Phase 2**: Implement dual-write to both databases
3. **Phase 3**: Migrate read operations to Firebase
4. **Phase 4**: Remove Prisma dependencies
5. **Phase 5**: Optimize Firebase indexes and security rules
