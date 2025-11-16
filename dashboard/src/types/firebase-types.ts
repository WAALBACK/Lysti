// Firebase-specific type definitions
export interface UserProfile {
  name?: string
  email: string
  role: string
  countryCode: string
  currency: string
  createdAt: Date
  updatedAt: Date
}

export interface SellerData {
  id: string
  type: 'competitor_analysis' | 'product_history' | 'report'
  data: Record<string, any> // Encrypted JSON data
  createdAt: Date
  updatedAt: Date
}

export interface Notification {
  id: string
  type: 'account_security' | 'system_error' | 'activity_export' | 'subscription_plan'
  title: string
  message: string
  priority: 'low' | 'medium' | 'high'
  isRead: boolean
  isDismissed: boolean
  createdAt: Date
  updatedAt: Date
  metadata?: Record<string, any>
}

export interface SellerListing {
  id: string
  title: string
  description?: string
  sku?: string
  costs: {
    buyingPrice: number
    shippingCost: number
    packagingCost: number
  }
  desiredPrice?: number
  globalPrice?: number
  categoryId: string
  createdAt: Date
  updatedAt: Date
}

export interface CompetitorListing {
  id: string
  title: string
  description?: string
  brand?: string
  price: number
  imageUrl?: string
  sellerName?: string
  rating?: number
  reviewCount?: number
  badges?: string[]
  categoryId: string
  sourceUrl: string
  scrapedAt: Date
}

export interface ScrapingSession {
  id: string
  type: 'vendorcenter' | 'marketplace'
  domain: string
  status: 'active' | 'completed' | 'failed' | 'paused'
  startTime: Date
  endTime?: Date
  itemsScraped: number
  errors: Array<{
    type: string
    message: string
    timestamp: Date
  }>
  rateLimit: {
    requestsPerMinute: number
    currentRequests: number
    resetTime: Date
  }
}

export interface Category {
  id: string
  name: string
  commissionPercent: number
  currencyCode: string
  createdAt: Date
  updatedAt: Date
}

export interface Recommendation {
  id: string
  userId: string
  sellerListingId: string
  recommendedPrice: number
  reasoning: string
  alternatives?: Array<{
    price: number
    reasoning: string
  }>
  aiProvider: string
  confidence?: number
  createdAt: Date
}

export interface VendorCenterData {
  id: string
  shopName?: string
  orders: Array<{
    orderNumber: string
    price: number
    currency: string
    date: Date
  }>
  products: Array<{
    name: string
    salePrice: number
    originalPrice: number
    currency: string
    quantity: number
    visible: boolean
    active: boolean
    sellerSKU?: string
  }>
  promotions?: {
    revenue: number
    topContributors: Array<{
      productName: string
      sellerSKU: string
      pageViews: number
      itemsSold: number
      revenue: number
    }>
    highlightProducts: Array<{
      productName: string
      sellerSKU: string
      pageViews: number
      itemsSold: number
      revenue: number
    }>
  }
  scrapedAt: Date
  createdAt: Date
  updatedAt: Date
}

export interface MarketplaceData {
  id: string
  region: string
  domain: string
  products: Array<{
    productId: string
    title: string
    originalPrice: number
    discountedPrice?: number
    discountPercentage?: number
    currency: string
    verifiedRating?: number
    reviewCount?: number
    flashSale: boolean
    description?: string
    specifications?: Record<string, string>
    technicalSheet?: Record<string, any>
    mainFeatures?: string[]
    keyFeatures?: string[]
    whatsInTheBox?: string[]
    unitsRemaining?: number
    specialOffers?: string[]
    reviews?: Array<{
      rating: number
      comment: string
      verified: boolean
      date: Date
    }>
    images?: string[]
    category?: string
    seller?: string
    sourceUrl: string
  }>
  scrapedAt: Date
  createdAt: Date
  updatedAt: Date
}

export interface ScreenshotOCR {
  id: string
  rawText: string
  extractedJson?: Record<string, any>
  status: 'pending_review' | 'processed' | 'failed'
  filePath?: string
  reviewExpiresAt: Date
  createdAt: Date
  updatedAt: Date
}

export interface DataValidationLog {
  id: string
  dataType: 'vendorcenter' | 'marketplace' | 'product'
  dataId: string
  validationRules: Array<{
    rule: string
    description: string
  }>
  validationResults: Array<{
    rule: string
    passed: boolean
    message?: string
  }>
  isValid: boolean
  errors?: Array<{
    field: string
    message: string
  }>
  warnings?: Array<{
    field: string
    message: string
  }>
  createdAt: Date
}