// Core application types for Jumia Seller Optimizer Dashboard

export interface User {
  id: string;
  email: string;
  name: string;
  avatar?: string;
  subscription: SubscriptionTier;
  createdAt: string;
  lastLoginAt: string;
}

export type SubscriptionTier = 'free' | 'premium' | 'enterprise';

export interface ProductData {
  id?: string;
  title: string;
  price: number;
  originalPrice?: number;
  discount?: number;
  category: string;
  brand?: string;
  description?: string;
  images?: string[];
  url: string;
  sku?: string;
  availability?: 'in_stock' | 'out_of_stock' | 'limited';
  rating?: number;
  reviewCount?: number;
  extractedAt: number;
  country: JumiaCountry;
}

export interface ProfitData {
  costPrice: number;
  sellingPrice: number;
  shippingCost?: number;
  packagingCost?: number;
  additionalCosts?: number;
  commissionRate: number;
  commissionAmount: number;
  totalCosts: number;
  netProfit: number;
  profitMargin: number;
  roi: number;
  breakevenPrice: number;
  currency: CurrencyInfo;
  calculatedAt: number;
}

export interface CurrencyInfo {
  country: JumiaCountry;
  currency: string;
  symbol: string;
  locale: string;
}

export type JumiaCountry = 
  | 'Nigeria' 
  | 'Egypt' 
  | 'Kenya' 
  | 'Morocco' 
  | 'Côte d\'Ivoire' 
  | 'Ghana' 
  | 'Uganda' 
  | 'Algeria' 
  | 'Senegal';

export interface ExtensionContext {
  version: string;
  userAgent: string;
  currentUrl: string;
  domain: string;
  timestamp: number;
}

export interface SessionData {
  sessionId: string;
  sessionToken: string;
  userId?: string;
  userToken?: string;
  productData?: ProductData;
  profitData?: ProfitData;
  extensionContext?: ExtensionContext;
  createdAt: number;
  validatedAt?: number;
  source: 'extension' | 'manual';
}

export interface CompetitorData {
  id: string;
  productTitle: string;
  price: number;
  originalPrice?: number;
  discount?: number;
  rating?: number;
  reviewCount?: number;
  seller?: string;
  url: string;
  images?: string[];
  extractedAt: number;
  similarity?: number;
}

export interface OptimizationRecommendation {
  id: string;
  type: 'title' | 'description' | 'pricing' | 'keywords' | 'images' | 'features';
  priority: 'high' | 'medium' | 'low';
  title: string;
  description: string;
  currentValue?: string;
  suggestedValue?: string;
  impact: {
    visibility?: number;
    conversion?: number;
    profit?: number;
  };
  confidence: number;
  reasoning: string;
}

export interface AnalysisResult {
  id: string;
  productData: ProductData;
  profitData: ProfitData;
  competitors: CompetitorData[];
  recommendations: OptimizationRecommendation[];
  keywordAnalysis?: KeywordAnalysis;
  performanceScore: number;
  createdAt: number;
  updatedAt: number;
}

export interface KeywordAnalysis {
  primaryKeywords: Keyword[];
  secondaryKeywords: Keyword[];
  missingKeywords: Keyword[];
  competitorKeywords: Keyword[];
  suggestions: KeywordSuggestion[];
}

export interface Keyword {
  term: string;
  frequency: number;
  relevance: number;
  competition: 'low' | 'medium' | 'high';
  searchVolume?: number;
}

export interface KeywordSuggestion {
  keyword: string;
  reason: string;
  placement: 'title' | 'description' | 'both';
  priority: number;
}

export interface UploadedImage {
  id: string;
  file: File;
  preview: string;
  status: 'uploading' | 'processing' | 'completed' | 'error';
  progress: number;
  extractedText?: string;
  error?: string;
}

export interface DashboardStats {
  totalAnalyses: number;
  averageProfit: number;
  topPerformingCategory: string;
  optimizationScore: number;
  lastAnalysisDate?: string;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  message?: string;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

// Form types
export interface ProductFormData {
  title: string;
  price: number;
  costPrice: number;
  category: string;
  description?: string;
  images?: File[];
}

export interface UserPreferences {
  defaultCurrency: string;
  defaultCountry: JumiaCountry;
  notifications: {
    email: boolean;
    browser: boolean;
    recommendations: boolean;
    // New notification preferences
    accountSecurity: {
      email: boolean;
      inApp: boolean;
      autoDismiss: boolean;
    };
    systemErrors: {
      email: boolean;
      inApp: boolean;
      autoDismiss: boolean;
    };
    activityExports: {
      email: boolean;
      inApp: boolean;
      autoDismiss: boolean;
    };
    subscriptionPlans: {
      email: boolean;
      inApp: boolean;
      autoDismiss: boolean;
    };
  };
  dashboard: {
    theme: 'light' | 'dark' | 'auto';
    layout: 'compact' | 'comfortable';
    defaultView: 'overview' | 'analysis' | 'recommendations';
  };
}

// Navigation types
export interface NavigationItem {
  name: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  current?: boolean;
  badge?: string | number;
}

export interface BreadcrumbItem {
  name: string;
  href?: string;
  current?: boolean;
}

// State management types
export interface AppState {
  user: User | null;
  session: SessionData | null;
  currentAnalysis: AnalysisResult | null;
  analyses: AnalysisResult[];
  isLoading: boolean;
  error: string | null;
}

export interface UIState {
  sidebarOpen: boolean;
  theme: 'light' | 'dark';
  notifications: ToastNotification[];
}

export interface ToastNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message?: string;
  duration?: number;
  actions?: NotificationAction[];
}

export interface NotificationAction {
  label: string;
  action: () => void;
  style?: 'primary' | 'secondary';
}

// Notification System Types
export type NotificationType =
  | 'account_security'
  | 'system_error'
  | 'activity_export'
  | 'subscription_plan';

export type NotificationPriority = 'low' | 'medium' | 'high';

export interface DatabaseNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  priority: NotificationPriority;
  isRead: boolean;
  isDismissed: boolean;
  createdAt: string;
  updatedAt: string;
  metadata?: Record<string, any>;
}

export interface NotificationPreference {
  id: string;
  userId: string;
  notificationType: NotificationType;
  emailEnabled: boolean;
  inAppEnabled: boolean;
  autoDismiss: boolean;
  autoDismissDelay?: number;
}

export interface NotificationFilters {
  type?: NotificationType;
  priority?: NotificationPriority;
  isRead?: boolean;
  isDismissed?: boolean;
  dateFrom?: string;
  dateTo?: string;
}

export interface NotificationStats {
  total: number;
  unread: number;
  byType: Record<NotificationType, number>;
  byPriority: Record<NotificationPriority, number>;
}

// Keep Notification as alias for backward compatibility
export type Notification = ToastNotification;