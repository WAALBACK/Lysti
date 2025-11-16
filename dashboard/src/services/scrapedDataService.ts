import { db } from '@/lib/firebase-auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  Timestamp,
  writeBatch,
  runTransaction
} from 'firebase/firestore';
import {
  VendorCenterData,
  MarketplaceData,
  ScrapingSession,
  DataValidationLog,
  JumiaRegion
} from '@/types/scraped-data';

export class ScrapedDataService {
  private checkFirebaseConnection() {
    if (!db) {
      throw new Error('Firebase Firestore not initialized');
    }
    console.log('✅ Firebase Firestore connection verified');
  }

  // VendorCenter Data Methods
  async createVendorCenterData(data: Omit<VendorCenterData, 'id' | 'createdAt' | 'updatedAt'>) {
    this.checkFirebaseConnection();
    const vendorCenterCollection = collection(db, 'vendorCenterData');
    const docData = {
      userId: data.userId,
      shopName: data.shopName,
      orders: data.orders,
      products: data.products,
      promotions: data.promotions,
      scrapedAt: Timestamp.fromDate(data.scrapedAt),
      createdAt: Timestamp.fromDate(new Date()),
      updatedAt: Timestamp.fromDate(new Date())
    };

    const docRef = await addDoc(vendorCenterCollection, docData);
    return {
      id: docRef.id,
      ...docData,
      scrapedAt: data.scrapedAt,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  async getVendorCenterDataByUserId(userId: string, limitCount = 10) {
    const vendorCenterCollection = collection(db, 'vendorCenterData');
    const q = query(
      vendorCenterCollection,
      where('userId', '==', userId),
      orderBy('scrapedAt', 'desc'),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        scrapedAt: data.scrapedAt?.toDate() || new Date(),
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as VendorCenterData;
    });
  }

  async getLatestVendorCenterData(userId: string) {
    const vendorCenterCollection = collection(db, 'vendorCenterData');
    const q = query(
      vendorCenterCollection,
      where('userId', '==', userId),
      orderBy('scrapedAt', 'desc'),
      limit(1)
    );

    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) return null;

    const doc = querySnapshot.docs[0];
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      scrapedAt: data.scrapedAt?.toDate() || new Date(),
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date()
    } as VendorCenterData;
  }

  // Marketplace Data Methods
  async createMarketplaceData(data: Omit<MarketplaceData, 'id' | 'createdAt' | 'updatedAt'>) {
    this.checkFirebaseConnection();
    const marketplaceCollection = collection(db, 'marketplaceData');
    const docData = {
      userId: data.userId,
      region: data.region,
      domain: data.domain,
      products: data.products,
      scrapedAt: Timestamp.fromDate(data.scrapedAt),
      createdAt: Timestamp.fromDate(new Date()),
      updatedAt: Timestamp.fromDate(new Date())
    };

    const docRef = await addDoc(marketplaceCollection, docData);
    return {
      id: docRef.id,
      ...docData,
      scrapedAt: data.scrapedAt,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  async getMarketplaceDataByRegion(region: JumiaRegion, limitCount = 10) {
    const marketplaceCollection = collection(db, 'marketplaceData');
    const q = query(
      marketplaceCollection,
      where('region', '==', region),
      orderBy('scrapedAt', 'desc'),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        scrapedAt: data.scrapedAt?.toDate() || new Date(),
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as MarketplaceData;
    });
  }

  async getMarketplaceDataByUserId(userId: string, region?: JumiaRegion, limitCount = 10) {
    const marketplaceCollection = collection(db, 'marketplaceData');
    let q = query(
      marketplaceCollection,
      where('userId', '==', userId),
      orderBy('scrapedAt', 'desc'),
      limit(limitCount)
    );

    if (region) {
      q = query(q, where('region', '==', region));
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        scrapedAt: data.scrapedAt?.toDate() || new Date(),
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as MarketplaceData;
    });
  }

  async getLatestMarketplaceData(region: JumiaRegion) {
    const marketplaceCollection = collection(db, 'marketplaceData');
    const q = query(
      marketplaceCollection,
      where('region', '==', region),
      orderBy('scrapedAt', 'desc'),
      limit(1)
    );

    const querySnapshot = await getDocs(q);
    if (querySnapshot.empty) return null;

    const doc = querySnapshot.docs[0];
    const data = doc.data();
    return {
      id: doc.id,
      ...data,
      scrapedAt: data.scrapedAt?.toDate() || new Date(),
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date()
    } as MarketplaceData;
  }

  // Scraping Session Methods
  async createScrapingSession(data: Omit<ScrapingSession, 'id' | 'createdAt' | 'updatedAt'>) {
    const scrapingSessionCollection = collection(db, 'scrapingSessions');
    const docData = {
      userId: data.userId,
      type: data.type,
      domain: data.domain,
      status: data.status,
      startTime: Timestamp.fromDate(data.startTime),
      endTime: data.endTime ? Timestamp.fromDate(data.endTime) : null,
      itemsScraped: data.itemsScraped,
      errors: data.errors,
      rateLimit: data.rateLimit,
      marketplaceDataId: data.marketplaceDataId,
      createdAt: Timestamp.fromDate(new Date()),
      updatedAt: Timestamp.fromDate(new Date())
    };

    const docRef = await addDoc(scrapingSessionCollection, docData);
    return {
      id: docRef.id,
      ...docData,
      startTime: data.startTime,
      endTime: data.endTime,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  async updateScrapingSession(id: string, data: Partial<ScrapingSession>) {
    const docRef = doc(db, 'scrapingSessions', id);
    const updateData: any = {
      updatedAt: Timestamp.fromDate(new Date())
    };

    if (data.status) updateData.status = data.status;
    if (data.endTime) updateData.endTime = Timestamp.fromDate(data.endTime);
    if (data.itemsScraped !== undefined) updateData.itemsScraped = data.itemsScraped;
    if (data.errors) updateData.errors = data.errors;
    if (data.rateLimit) updateData.rateLimit = data.rateLimit;

    await updateDoc(docRef, updateData);
    return { id, ...data };
  }

  async getActiveScrapingSessions(userId?: string) {
    const scrapingSessionCollection = collection(db, 'scrapingSessions');
    let q = query(
      scrapingSessionCollection,
      where('status', '==', 'active'),
      orderBy('startTime', 'desc')
    );

    if (userId) {
      q = query(q, where('userId', '==', userId));
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        startTime: data.startTime?.toDate() || new Date(),
        endTime: data.endTime?.toDate(),
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as ScrapingSession;
    });
  }

  async getScrapingSessionsByUserId(userId: string, limitCount = 20) {
    const scrapingSessionCollection = collection(db, 'scrapingSessions');
    const q = query(
      scrapingSessionCollection,
      where('userId', '==', userId),
      orderBy('startTime', 'desc'),
      limit(limitCount)
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        startTime: data.startTime?.toDate() || new Date(),
        endTime: data.endTime?.toDate(),
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date()
      } as ScrapingSession;
    });
  }

  // Data Validation Methods
  async createDataValidationLog(data: Omit<DataValidationLog, 'id'>) {
    const validationLogCollection = collection(db, 'dataValidationLogs');
    const docData = {
      userId: data.userId,
      dataType: data.dataType,
      dataId: data.dataId,
      validationRules: data.validationRules,
      validationResults: data.validationResults,
      isValid: data.isValid,
      errors: data.errors,
      warnings: data.warnings,
      createdAt: Timestamp.fromDate(data.createdAt)
    };

    const docRef = await addDoc(validationLogCollection, docData);
    return {
      id: docRef.id,
      ...docData,
      createdAt: data.createdAt
    };
  }

  async getValidationLogsByDataId(dataId: string) {
    const validationLogCollection = collection(db, 'dataValidationLogs');
    const q = query(
      validationLogCollection,
      where('dataId', '==', dataId),
      orderBy('createdAt', 'desc')
    );

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date()
      } as DataValidationLog;
    });
  }

  async getFailedValidations(dataType?: string, limitCount = 50) {
    const validationLogCollection = collection(db, 'dataValidationLogs');
    let q = query(
      validationLogCollection,
      where('isValid', '==', false),
      orderBy('createdAt', 'desc'),
      limit(limitCount)
    );

    if (dataType) {
      q = query(q, where('dataType', '==', dataType));
    }

    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date()
      } as DataValidationLog;
    });
  }

  // Analytics and Statistics Methods
  async getScrapingStats(userId?: string, days = 30) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const scrapingSessionCollection = collection(db, 'scrapingSessions');
    let q = query(
      scrapingSessionCollection,
      where('startTime', '>=', Timestamp.fromDate(startDate)),
      orderBy('startTime', 'desc')
    );

    if (userId) {
      q = query(q, where('userId', '==', userId));
    }

    const querySnapshot = await getDocs(q);
    const sessions = querySnapshot.docs.map(doc => {
      const data = doc.data();
      return {
        type: data.type,
        status: data.status,
        itemsScraped: data.itemsScraped || 0,
        startTime: data.startTime?.toDate(),
        endTime: data.endTime?.toDate()
      };
    });

    const totalSessions = sessions.length;
    const completedSessions = sessions.filter((s) => s.status === 'completed').length;
    const failedSessions = sessions.filter((s) => s.status === 'failed').length;
    const totalItemsScraped = sessions.reduce((sum, s) => sum + s.itemsScraped, 0);

    return {
      totalSessions,
      completedSessions,
      failedSessions,
      successRate: totalSessions > 0 ? (completedSessions / totalSessions) * 100 : 0,
      totalItemsScraped,
      averageItemsPerSession: totalSessions > 0 ? totalItemsScraped / totalSessions : 0
    };
  }

  // Product retrieval methods for AI content generation
  async getScrapedProductsByCategory(category: string, limitCount = 20) {
    const marketplaceCollection = collection(db, 'marketplaceData');
    const q = query(
      marketplaceCollection,
      orderBy('scrapedAt', 'desc'),
      limit(50) // Get more records to filter
    );

    const querySnapshot = await getDocs(q);
    const allProducts: any[] = [];

    querySnapshot.docs.forEach(doc => {
      const data = doc.data() as any;
      if (data.products) {
        data.products.forEach((product: any) => {
          if (product.category === category || product.category?.toLowerCase().includes(category.toLowerCase())) {
            allProducts.push({
              ...product,
              marketplaceDataId: doc.id,
              scrapedAt: data.scrapedAt?.toDate() || new Date()
            });
          }
        });
      }
    });

    return allProducts.slice(0, limitCount);
  }

  async searchScrapedProducts(searchQuery: string, region: JumiaRegion, limitCount = 20) {
    const marketplaceCollection = collection(db, 'marketplaceData');
    const q = query(
      marketplaceCollection,
      where('region', '==', region),
      orderBy('scrapedAt', 'desc'),
      limit(50)
    );

    const querySnapshot = await getDocs(q);
    const allProducts: any[] = [];

    querySnapshot.docs.forEach(doc => {
      const data = doc.data() as any;
      if (data.products) {
        data.products.forEach((product: any) => {
          if (product.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
              product.description?.toLowerCase().includes(searchQuery.toLowerCase())) {
            allProducts.push({
              ...product,
              marketplaceDataId: doc.id,
              scrapedAt: data.scrapedAt?.toDate() || new Date()
            });
          }
        });
      }
    });

    return allProducts.slice(0, limitCount);
  }

  // Count Methods
  async getVendorCenterDataCount(userId: string): Promise<number> {
    const vendorCenterCollection = collection(db, 'vendorCenterData');
    const q = query(vendorCenterCollection, where('userId', '==', userId));
    const querySnapshot = await getDocs(q);
    return querySnapshot.size;
  }

  async getMarketplaceProductCount(region?: JumiaRegion): Promise<number> {
    const marketplaceCollection = collection(db, 'marketplaceData');
    let q = query(marketplaceCollection);

    if (region) {
      q = query(marketplaceCollection, where('region', '==', region));
    }

    const querySnapshot = await getDocs(q);
    // Count total products across all marketplace data records
    return querySnapshot.docs.reduce((total, doc) => {
      const data = doc.data();
      return total + (data.products?.length || 0);
    }, 0);
  }

  // Cleanup Methods
  async cleanupOldData(days = 90) {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - days);
    const cutoffTimestamp = Timestamp.fromDate(cutoffDate);

    // Note: Firestore doesn't have a direct equivalent to deleteMany with date filters
    // This would need to be implemented with batched deletes based on queries
    // For now, return placeholder values
    console.log(`Cleanup old data (older than ${days} days) - would need batched delete implementation`);

    return {
      deletedMarketplace: 0,
      deletedVendorCenter: 0,
      deletedValidationLogs: 0
    };
  }
}

export const scrapedDataService = new ScrapedDataService();