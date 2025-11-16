import { 
  DocumentReference, 
  Timestamp, 
  DocumentSnapshot
} from 'firebase/firestore';
import { BaseFirestoreService, QueryFilter, OrderByClause } from './base-firestore-service';
import { Product, Category } from '../types/firebase-schema';
import { FirebaseErrorHandler, ErrorContext } from '../lib/firebase-error-handler-enhanced';
import { validateProductData } from '../utils/firebase-validation';

export interface ProductFilters {
  category?: string;
  priceMin?: number;
  priceMax?: number;
  sellerName?: string;
  rating?: number;
  country?: string;
}

export interface ProductSearchOptions {
  filters?: ProductFilters;
  sortBy?: 'createdAt' | 'price' | 'rating' | 'reviewCount';
  sortOrder?: 'asc' | 'desc';
  limitCount?: number;
}

export class ProductService extends BaseFirestoreService {
  private readonly collectionPath = 'products';

  constructor() {
    super();
  }

  /**
   * Create a new product with validation
   */
  async createProduct(productData: Omit<Product, 'createdAt'>): Promise<string> {
    try {
      const product: Product = {
        ...productData,
        createdAt: Timestamp.now()
      };

      if (!validateProductData(product)) {
        throw new Error('Invalid product data');
      }

      return await this.createDocument<Product>(this.collectionPath, product);
    } catch (error) {
      const context: ErrorContext = { operation: 'createProduct', collection: this.collectionPath };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Get product by ID
   */
  async getProductById(id: string): Promise<(Product & { id: string }) | null> {
    try {
      return await this.getDocument<Product & { id: string }>(this.collectionPath, id);
    } catch (error) {
      const context: ErrorContext = { operation: 'getProductById', collection: this.collectionPath, documentId: id };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Update product with validation
   */
  async updateProduct(id: string, updates: Partial<Product>): Promise<void> {
    try {
      // Get existing product to validate complete data
      const existing = await this.getDocument<Product & { id: string }>(this.collectionPath, id);
      if (!existing) {
        throw new Error('Product not found');
      }

      const updatedProduct = { ...existing, ...updates };
      if (!validateProductData(updatedProduct)) {
        throw new Error('Invalid product data after update');
      }

      await this.updateDocument<Product>(this.collectionPath, id, updates);
    } catch (error) {
      const context: ErrorContext = { operation: 'updateProduct', collection: this.collectionPath, documentId: id };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Delete product
   */
  async deleteProduct(id: string): Promise<void> {
    try {
      await this.deleteDocument(this.collectionPath, id);
    } catch (error) {
      const context: ErrorContext = { operation: 'deleteProduct', collection: this.collectionPath, documentId: id };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Search products with filters
   */
  async searchProducts(options: ProductSearchOptions = {}): Promise<{
    products: (Product & { id: string })[];
    hasMore: boolean;
  }> {
    try {
      const { filters = {}, sortBy = 'createdAt', sortOrder = 'desc', limitCount = 20 } = options;
      
      const queryFilters: QueryFilter[] = [];
      const orderBy: OrderByClause[] = [{ field: sortBy, direction: sortOrder }];

      // Apply filters
      if (filters.category) {
        queryFilters.push({ field: 'category', operator: '==', value: filters.category });
      }

      if (filters.sellerName) {
        queryFilters.push({ field: 'sellerName', operator: '==', value: filters.sellerName });
      }

      if (filters.priceMin !== undefined) {
        queryFilters.push({ field: 'price', operator: '>=', value: filters.priceMin });
      }

      if (filters.priceMax !== undefined) {
        queryFilters.push({ field: 'price', operator: '<=', value: filters.priceMax });
      }

      if (filters.rating !== undefined) {
        queryFilters.push({ field: 'rating', operator: '>=', value: filters.rating });
      }

      const results = await this.queryDocuments<Product & { id: string }>(
        this.collectionPath, 
        queryFilters, 
        orderBy, 
        limitCount + 1
      );
      
      const hasMore = results.length > limitCount;
      const products = hasMore ? results.slice(0, -1) : results;

      return {
        products,
        hasMore
      };
    } catch (error) {
      const context: ErrorContext = { operation: 'searchProducts', collection: this.collectionPath };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Get products by seller
   */
  async getProductsBySeller(
    sellerName: string,
    limitCount: number = 20
  ): Promise<(Product & { id: string })[]> {
    try {
      const filters: QueryFilter[] = [
        { field: 'sellerName', operator: '==', value: sellerName }
      ];
      
      const orderBy: OrderByClause[] = [
        { field: 'createdAt', direction: 'desc' }
      ];

      return await this.queryDocuments<Product & { id: string }>(
        this.collectionPath, 
        filters, 
        orderBy, 
        limitCount
      );
    } catch (error) {
      const context: ErrorContext = { operation: 'getProductsBySeller', collection: this.collectionPath, metadata: { sellerName } };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Get products in price range
   */
  async getProductsInPriceRange(
    minPrice: number,
    maxPrice: number,
    limitCount: number = 20
  ): Promise<(Product & { id: string })[]> {
    try {
      const filters: QueryFilter[] = [
        { field: 'price', operator: '>=', value: minPrice },
        { field: 'price', operator: '<=', value: maxPrice }
      ];
      
      const orderBy: OrderByClause[] = [
        { field: 'price', direction: 'asc' }
      ];

      return await this.queryDocuments<Product & { id: string }>(
        this.collectionPath, 
        filters, 
        orderBy, 
        limitCount
      );
    } catch (error) {
      const context: ErrorContext = { operation: 'getProductsInPriceRange', collection: this.collectionPath, metadata: { minPrice, maxPrice } };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Get top-rated products
   */
  async getTopRatedProducts(
    minRating: number = 4.0,
    limitCount: number = 20
  ): Promise<(Product & { id: string })[]> {
    try {
      const filters: QueryFilter[] = [
        { field: 'rating', operator: '>=', value: minRating }
      ];
      
      const orderBy: OrderByClause[] = [
        { field: 'rating', direction: 'desc' }
      ];

      return await this.queryDocuments<Product & { id: string }>(
        this.collectionPath, 
        filters, 
        orderBy, 
        limitCount
      );
    } catch (error) {
      const context: ErrorContext = { operation: 'getTopRatedProducts', collection: this.collectionPath, metadata: { minRating } };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Get product by SKU
   */
  async getProductBySku(sku: string): Promise<(Product & { id: string }) | null> {
    try {
      const filters: QueryFilter[] = [
        { field: 'sku', operator: '==', value: sku }
      ];

      const results = await this.queryDocuments<Product & { id: string }>(
        this.collectionPath, 
        filters, 
        [], 
        1
      );
      
      return results.length > 0 ? results[0] : null;
    } catch (error) {
      const context: ErrorContext = { operation: 'getProductBySku', collection: this.collectionPath, metadata: { sku } };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Update product category relationship
   */
  async updateProductCategory(
    productId: string, 
    categoryRef: DocumentReference<Category>
  ): Promise<void> {
    try {
      await this.updateDocument<Product>(this.collectionPath, productId, { category: categoryRef as any });
    } catch (error) {
      const context: ErrorContext = { operation: 'updateProductCategory', collection: this.collectionPath, documentId: productId };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Remove product category relationship
   */
  async removeProductCategory(productId: string): Promise<void> {
    try {
      await this.updateDocument<Product>(this.collectionPath, productId, { category: null });
    } catch (error) {
      const context: ErrorContext = { operation: 'removeProductCategory', collection: this.collectionPath, documentId: productId };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Get products without category
   */
  async getUncategorizedProducts(limitCount: number = 20): Promise<(Product & { id: string })[]> {
    try {
      const filters: QueryFilter[] = [
        { field: 'category', operator: '==', value: null }
      ];
      
      const orderBy: OrderByClause[] = [
        { field: 'createdAt', direction: 'desc' }
      ];

      return await this.queryDocuments<Product & { id: string }>(
        this.collectionPath, 
        filters, 
        orderBy, 
        limitCount
      );
    } catch (error) {
      const context: ErrorContext = { operation: 'getUncategorizedProducts', collection: this.collectionPath };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Bulk update products
   */
  async bulkUpdateProducts(updates: { id: string; data: Partial<Product> }[]): Promise<void> {
    try {
      await this.batchUpdateDocuments<Product>(this.collectionPath, updates);
    } catch (error) {
      const context: ErrorContext = { operation: 'bulkUpdateProducts', collection: this.collectionPath, metadata: { updateCount: updates.length } };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Get all products (simplified for stats)
   */
  async getAllProducts(): Promise<(Product & { id: string })[]> {
    try {
      return await this.queryDocuments<Product & { id: string }>(this.collectionPath);
    } catch (error) {
      const context: ErrorContext = { operation: 'getAllProducts', collection: this.collectionPath };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }

  /**
   * Get product statistics
   */
  async getProductStats(): Promise<{
    totalProducts: number;
    averagePrice: number;
    averageRating: number;
    categorizedProducts: number;
    uncategorizedProducts: number;
  }> {
    try {
      // Note: This is a simplified implementation
      // For production, consider using Firestore aggregation queries or Cloud Functions
      const allProducts = await this.getAllProducts();
      
      const totalProducts = allProducts.length;
      const productsWithPrice = allProducts.filter(p => p.price !== undefined);
      const productsWithRating = allProducts.filter(p => p.rating !== undefined);
      const categorizedProducts = allProducts.filter(p => p.category !== undefined).length;
      
      const averagePrice = productsWithPrice.length > 0 
        ? productsWithPrice.reduce((sum, p) => sum + (p.price || 0), 0) / productsWithPrice.length
        : 0;
        
      const averageRating = productsWithRating.length > 0
        ? productsWithRating.reduce((sum, p) => sum + (p.rating || 0), 0) / productsWithRating.length
        : 0;

      return {
        totalProducts,
        averagePrice,
        averageRating,
        categorizedProducts,
        uncategorizedProducts: totalProducts - categorizedProducts
      };
    } catch (error) {
      const context: ErrorContext = { operation: 'getProductStats', collection: this.collectionPath };
      throw FirebaseErrorHandler.handleError(error, context);
    }
  }
}