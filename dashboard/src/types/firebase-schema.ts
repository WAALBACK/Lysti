import { DocumentReference, Timestamp } from "firebase-admin/firestore";

/**
 * Firebase Firestore Schema Types
 * 
 * This file contains TypeScript interfaces for all Firebase collections
 * used in the marketplace platform.
 */

// User Collection Schema
export interface User {
  email: string; // Required - User's email address
  displayName: string; // Required - User's display name
  country: string; // Required - User's country code
  role: string; // Required - User role (admin, seller, etc.)
  subscriptionTier: string; // Required - Subscription level
  createdAt: Timestamp; // Required - Account creation timestamp
  currencyPreference?: string; // Optional - Preferred currency
  photoUrl?: string; // Optional - Profile photo URL
}

// Product Collection Schema
export interface Product {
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

// Category Collection Schema
export interface Category {
  name: string; // Required - Category name
  commissionRate: number; // Required - Commission rate (Float)
  country: string; // Required - Country code
  createdAt: Timestamp; // Required - Category creation timestamp
  description?: string; // Optional - Category description
}

// ScrapingSession Collection Schema
export interface ScrapingSession {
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

// SellerListing Collection Schema
export interface SellerListing {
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

// Recommendation Collection Schema
export interface Recommendation {
  recommendationType: string; // Required - Type of recommendation
  value: string; // Required - Recommendation value
  confidenceScore: number; // Required - Confidence score (Float)
  createdAt: Timestamp; // Required - Recommendation timestamp
  sellerListing: DocumentReference<SellerListing>; // Required - Listing reference
  reasoning?: string; // Optional - AI reasoning
  alternativeSuggestions?: string[]; // Optional - Alternative suggestions
}

// Enums for better type safety
export enum UserRole {
  ADMIN = 'admin',
  SELLER = 'seller',
  SCRAPER = 'scraper',
  USER = 'user'
}

export enum SubscriptionTier {
  FREE = 'free',
  BASIC = 'basic',
  PREMIUM = 'premium',
  ENTERPRISE = 'enterprise'
}

export enum ScrapingStatus {
  PENDING = 'pending',
  RUNNING = 'running',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled'
}

export enum RecommendationType {
  PRICE_OPTIMIZATION = 'price_optimization',
  CATEGORY_SUGGESTION = 'category_suggestion',
  MARKET_ANALYSIS = 'market_analysis',
  PROFIT_IMPROVEMENT = 'profit_improvement'
}

// PricingInsight Collection Schema
export interface PricingInsight {
  userId?: string; // Optional - User who generated the insight
  productTitle: string; // Required - Product title
  category: string; // Required - Product category
  region: string; // Required - Market region
  recommendedPrice: number; // Required - Recommended price (Float)
  reasoning: string; // Required - AI reasoning for the price
  confidence: number; // Required - Confidence score (Float)
  marketData: {
    averagePrice: number; // Market average price
    competitorCount: number; // Number of competitors analyzed
    priceRange: { min: number; max: number }; // Price range
  }; // Required - Market analysis data
  source: string; // Required - Data source ('database', 'ai', 'hybrid')
  createdAt: Timestamp; // Required - Creation timestamp
  appliedByUser?: boolean; // Optional - Whether user applied the recommendation
  userFeedback?: string; // Optional - User feedback ('helpful', 'not_helpful', 'partially_helpful')
  updatedAt?: Timestamp; // Optional - Last update timestamp
}

// Collection names as constants
export const COLLECTIONS = {
  USERS: 'users',
  PRODUCTS: 'products',
  CATEGORIES: 'categories',
  SCRAPING_SESSIONS: 'scrapingSessions',
  SELLER_LISTINGS: 'sellerListings',
  RECOMMENDATIONS: 'recommendations',
  PRICING_INSIGHTS: 'pricingInsights'
} as const;