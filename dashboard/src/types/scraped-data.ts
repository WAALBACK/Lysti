// Types for scraped data models

export interface VendorCenterOrder {
  orderNumber: string;
  price: number;
  currency: string;
  date: Date;
}

export interface VendorCenterProduct {
  name: string;
  salePrice: number;
  originalPrice: number;
  currency: string;
  quantity: number;
  visible: boolean;
  active: boolean;
  sellerSKU: string;
}

export interface VendorCenterPromotions {
  revenue: number;
  topContributors: string[];
  highlightProducts: {
    product: string;
    sellerSKU: string;
    pageViews: number;
    itemsSold: number;
    revenue: number;
  }[];
}

export interface VendorCenterData {
  id: string;
  userId: string;
  shopName?: string;
  orders: VendorCenterOrder[];
  products: VendorCenterProduct[];
  promotions?: VendorCenterPromotions;
  scrapedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface MarketplaceProduct {
  id: string;
  title: string;
  originalPrice: number;
  discountedPrice?: number;
  discountPercentage?: number;
  currency: string;
  verifiedRating?: number;
  reviewCount?: number;
  flashSale: boolean;
  description?: string;
  specifications?: Record<string, string>;
  technicalSheet?: Record<string, string>;
  mainFeatures?: string[];
  keyFeatures?: string[];
  whatsInTheBox?: string[];
  unitsRemaining?: number;
  specialOffers?: string[];
  reviews?: {
    rating: number;
    comment: string;
    verified: boolean;
    date: Date;
  }[];
  images?: string[];
  category?: string;
  seller?: string;
  sourceUrl: string;
}

export interface MarketplaceData {
  id: string;
  userId?: string;
  region: JumiaRegion;
  domain: string;
  products: MarketplaceProduct[];
  scrapedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface ScrapingSession {
  id: string;
  userId: string;
  type: 'vendorcenter' | 'marketplace';
  domain: string;
  status: 'active' | 'completed' | 'failed' | 'paused';
  startTime: Date;
  endTime?: Date;
  itemsScraped: number;
  errors: {
    type: string;
    message: string;
    timestamp: Date;
  }[];
  rateLimit: {
    requestsPerMinute: number;
    currentRequests: number;
    resetTime: Date;
  };
  marketplaceDataId?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface DataValidationLog {
  id: string;
  userId?: string;
  dataType: 'vendorcenter' | 'marketplace' | 'product';
  dataId: string;
  validationRules: ValidationRule[];
  validationResults: ValidationResult[];
  isValid: boolean;
  errors?: ValidationError[];
  warnings?: ValidationWarning[];
  createdAt: Date;
}

export interface ValidationRule {
  field: string;
  rule: string;
  parameters?: any;
}

export interface ValidationResult {
  field: string;
  rule: string;
  passed: boolean;
  value?: any;
}

export interface ValidationError {
  field: string;
  message: string;
  code: string;
}

export interface ValidationWarning {
  field: string;
  message: string;
  code: string;
}

export type JumiaRegion = 
  | 'nigeria'
  | 'kenya' 
  | 'uganda'
  | 'ivory-coast'
  | 'egypt'
  | 'ghana'
  | 'senegal'
  | 'morocco'
  | 'algeria';

export const JUMIA_DOMAINS: Record<JumiaRegion, string> = {
  'nigeria': 'jumia.com.ng',
  'kenya': 'jumia.co.ke',
  'uganda': 'jumia.ug',
  'ivory-coast': 'jumia.ci',
  'egypt': 'jumia.com.eg',
  'ghana': 'jumia.com.gh',
  'senegal': 'jumia.sn',
  'morocco': 'jumia.ma',
  'algeria': 'jumia.com.dz'
};

export const JUMIA_CURRENCIES: Record<JumiaRegion, string> = {
  'nigeria': 'NGN',
  'kenya': 'KES',
  'uganda': 'UGX',
  'ivory-coast': 'XOF',
  'egypt': 'EGP',
  'ghana': 'GHS',
  'senegal': 'XOF',
  'morocco': 'MAD',
  'algeria': 'DZD'
};

export const JUMIA_COMMISSION_RATES: Record<JumiaRegion, number> = {
  'nigeria': 0.15,
  'kenya': 0.12,
  'uganda': 0.12,
  'ivory-coast': 0.14,
  'egypt': 0.13,
  'ghana': 0.13,
  'senegal': 0.14,
  'morocco': 0.12,
  'algeria': 0.15
};