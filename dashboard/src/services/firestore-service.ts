import { db } from '@/lib/firebase-auth'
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
  writeBatch,
  runTransaction
} from 'firebase/firestore'
import type {
  UserProfile,
  SellerData,
  Notification,
  SellerListing,
  CompetitorListing,
  Category,
  Recommendation,
  VendorCenterData,
  MarketplaceData,
  ScrapingSession,
  ScreenshotOCR,
  DataValidationLog
} from '@/types/firebase-types'
import { Timestamp } from 'firebase/firestore'

export class FirestoreService {
  // User operations
  async getUserProfile(userId: string): Promise<UserProfile | null> {
    const docRef = doc(db, 'users', userId, 'profile', 'data')
    const docSnap = await getDoc(docRef)
    return docSnap.exists() ? docSnap.data() as UserProfile : null
  }

  async updateUserProfile(userId: string, data: Partial<UserProfile>): Promise<void> {
    const docRef = doc(db, 'users', userId, 'profile', 'data')
    await updateDoc(docRef, { ...data, updatedAt: new Date() })
  }

  async createUserProfile(userId: string, profile: Omit<UserProfile, 'createdAt' | 'updatedAt'>): Promise<void> {
    const docRef = doc(db, 'users', userId, 'profile', 'data')
    await updateDoc(docRef, {
      ...profile,
      createdAt: new Date(),
      updatedAt: new Date()
    })
  }

  // Seller data operations

  async addSellerData(userId: string, data: Omit<SellerData, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const collectionRef = collection(db, 'users', userId, 'sellerData')
    const docRef = await addDoc(collectionRef, {
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    })
    return docRef.id
  }

  // Notification operations
  async getNotifications(userId: string, isRead?: boolean): Promise<Notification[]> {
    const collectionRef = collection(db, 'users', userId, 'notifications')
    const q = isRead !== undefined
      ? query(collectionRef, where('isRead', '==', isRead), orderBy('createdAt', 'desc'))
      : query(collectionRef, orderBy('createdAt', 'desc'))

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Notification))
  }

  async addNotification(userId: string, notification: Omit<Notification, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const collectionRef = collection(db, 'users', userId, 'notifications')
    const docRef = await addDoc(collectionRef, {
      ...notification,
      createdAt: new Date(),
      updatedAt: new Date()
    })
    return docRef.id
  }

  async markNotificationAsRead(userId: string, notificationId: string): Promise<void> {
    const docRef = doc(db, 'users', userId, 'notifications', notificationId)
    await updateDoc(docRef, {
      isRead: true,
      updatedAt: new Date()
    })
  }

  async updateNotification(userId: string, notificationId: string, updates: Partial<Notification>): Promise<void> {
    const docRef = doc(db, 'users', userId, 'notifications', notificationId)
    await updateDoc(docRef, { ...updates, updatedAt: new Date() })
  }

  async deleteNotification(userId: string, notificationId: string): Promise<void> {
    const docRef = doc(db, 'users', userId, 'notifications', notificationId)
    await deleteDoc(docRef)
  }

  // Seller listing operations
  async getSellerListings(userId: string, categoryId?: string): Promise<SellerListing[]> {
    const collectionRef = collection(db, 'users', userId, 'sellerListings')
    const q = categoryId
      ? query(collectionRef, where('categoryId', '==', categoryId), orderBy('createdAt', 'desc'))
      : query(collectionRef, orderBy('createdAt', 'desc'))

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SellerListing))
  }

  async addSellerListing(userId: string, listing: Omit<SellerListing, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const collectionRef = collection(db, 'users', userId, 'sellerListings')
    const docRef = await addDoc(collectionRef, {
      ...listing,
      createdAt: new Date(),
      updatedAt: new Date()
    })
    return docRef.id
  }

  // Competitor listing operations

  async addCompetitorListing(userId: string, listing: Omit<CompetitorListing, 'id'>): Promise<string> {
    const collectionRef = collection(db, 'users', userId, 'competitorListings')
    const docRef = await addDoc(collectionRef, listing)
    return docRef.id
  }

  // Category operations


  // Recommendation operations
  async getRecommendations(userId: string, sellerListingId?: string): Promise<Recommendation[]> {
    const collectionRef = collection(db, 'recommendations')
    const q = sellerListingId
      ? query(collectionRef, where('userId', '==', userId), where('sellerListingId', '==', sellerListingId), orderBy('createdAt', 'desc'))
      : query(collectionRef, where('userId', '==', userId), orderBy('createdAt', 'desc'))

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Recommendation))
  }

  async addRecommendation(recommendation: Omit<Recommendation, 'id' | 'createdAt'>): Promise<string> {
    const collectionRef = collection(db, 'recommendations')
    const docRef = await addDoc(collectionRef, {
      ...recommendation,
      createdAt: new Date()
    })
    return docRef.id
  }

  // OCR operations



  // Scraping session operations
  async getScrapingSessions(userId: string, type?: string): Promise<ScrapingSession[]> {
    const collectionRef = collection(db, 'users', userId, 'scrapingSessions')
    const q = type
      ? query(collectionRef, where('type', '==', type), orderBy('startTime', 'desc'))
      : query(collectionRef, orderBy('startTime', 'desc'))

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ScrapingSession))
  }

  async addScrapingSession(userId: string, session: Omit<ScrapingSession, 'id'>): Promise<string> {
    const collectionRef = collection(db, 'users', userId, 'scrapingSessions')
    const docRef = await addDoc(collectionRef, session)
    return docRef.id
  }

  async updateScrapingSession(userId: string, sessionId: string, updates: Partial<ScrapingSession>): Promise<void> {
    const docRef = doc(db, 'users', userId, 'scrapingSessions', sessionId)
    await updateDoc(docRef, updates)
  }

  // Vendor center data operations
  async getVendorCenterData(userId: string): Promise<VendorCenterData[]> {
    const collectionRef = collection(db, 'users', userId, 'vendorCenterData')
    const q = query(collectionRef, orderBy('scrapedAt', 'desc'))

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as VendorCenterData))
  }

  async addVendorCenterData(userId: string, data: Omit<VendorCenterData, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const collectionRef = collection(db, 'users', userId, 'vendorCenterData')
    const docRef = await addDoc(collectionRef, {
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    })
    return docRef.id
  }

  // Marketplace data operations
  async getMarketplaceData(userId: string, region?: string): Promise<MarketplaceData[]> {
    const collectionRef = collection(db, 'users', userId, 'marketplaceData')
    const q = region
      ? query(collectionRef, where('region', '==', region), orderBy('scrapedAt', 'desc'))
      : query(collectionRef, orderBy('scrapedAt', 'desc'))

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as MarketplaceData))
  }

  async addMarketplaceData(userId: string, data: Omit<MarketplaceData, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const collectionRef = collection(db, 'users', userId, 'marketplaceData')
    const docRef = await addDoc(collectionRef, {
      ...data,
      createdAt: new Date(),
      updatedAt: new Date()
    })
    return docRef.id
  }

  // Batch operations for data migration
  async batchCreateDocuments(collectionPath: string, documents: any[]): Promise<void> {
    const batch = writeBatch(db)

    documents.forEach(docData => {
      const docRef = doc(collection(db, collectionPath))
      batch.set(docRef, docData)
    })

    await batch.commit()
  }

  // Transaction for complex operations
  async transferSellerListing(fromUserId: string, toUserId: string, listingId: string): Promise<void> {
    await runTransaction(db, async (transaction) => {
      const fromRef = doc(db, 'users', fromUserId, 'sellerListings', listingId)
      const toRef = doc(db, 'users', toUserId, 'sellerListings', listingId)

      const fromDoc = await transaction.get(fromRef)
      if (!fromDoc.exists()) {
        throw new Error('Listing not found')
      }

      transaction.delete(fromRef)
      transaction.set(toRef, fromDoc.data())
    })
  }

  // Data validation log operations
  async addDataValidationLog(log: Omit<DataValidationLog, 'id' | 'createdAt'>): Promise<string> {
    const collectionRef = collection(db, 'dataValidationLogs')
    const docRef = await addDoc(collectionRef, {
      ...log,
      createdAt: new Date()
    })
    return docRef.id
  }

  async getDataValidationLogs(userId?: string, dataType?: string): Promise<DataValidationLog[]> {
    const collectionRef = collection(db, 'dataValidationLogs')
    let q = query(collectionRef, orderBy('createdAt', 'desc'))

    if (userId) {
      q = query(q, where('userId', '==', userId))
    }

    if (dataType) {
      q = query(q, where('dataType', '==', dataType))
    }

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as DataValidationLog))
  }

  // Screenshot OCR operations
  async getScreenshotOCRs(userId: string, status?: string): Promise<ScreenshotOCR[]> {
    const collectionRef = collection(db, 'users', userId, 'screenshotOCR')
    let q = query(collectionRef, orderBy('createdAt', 'desc'))

    if (status) {
      q = query(q, where('status', '==', status))
    }

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ScreenshotOCR))
  }

  async addScreenshotOCR(userId: string, ocr: Omit<ScreenshotOCR, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const collectionRef = collection(db, 'users', userId, 'screenshotOCR')
    const docData = {
      ...ocr,
      createdAt: Timestamp.fromDate(new Date()),
      updatedAt: Timestamp.fromDate(new Date())
    }

    const docRef = await addDoc(collectionRef, docData)
    return docRef.id
  }

  async updateScreenshotOCR(userId: string, ocrId: string, updates: Partial<ScreenshotOCR>): Promise<void> {
    const docRef = doc(db, 'users', userId, 'screenshotOCR', ocrId)
    await updateDoc(docRef, {
      ...updates,
      updatedAt: Timestamp.fromDate(new Date())
    })
  }

  // Category operations
  async getCategories(): Promise<Category[]> {
    const collectionRef = collection(db, 'categories')
    const q = query(collectionRef, orderBy('name'))

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Category))
  }

  async getCategory(categoryId: string): Promise<Category | null> {
    const docRef = doc(db, 'categories', categoryId)
    const docSnap = await getDoc(docRef)
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } as Category : null
  }

  async upsertCategory(categoryData: { name: string; commissionPercent: number; currencyCode: string }): Promise<Category> {
    const collectionRef = collection(db, 'categories')
    const q = query(collectionRef, where('name', '==', categoryData.name))
    const querySnapshot = await getDocs(q)

    if (!querySnapshot.empty) {
      // Update existing
      const docRef = querySnapshot.docs[0].ref
      await updateDoc(docRef, {
        ...categoryData,
        updatedAt: Timestamp.fromDate(new Date())
      })
      return { id: docRef.id, ...categoryData } as Category
    } else {
      // Create new
      const docData = {
        ...categoryData,
        createdAt: Timestamp.fromDate(new Date()),
        updatedAt: Timestamp.fromDate(new Date())
      }
      const docRef = await addDoc(collectionRef, docData)
      return {
        id: docRef.id,
        ...docData,
        createdAt: docData.createdAt.toDate(),
        updatedAt: docData.updatedAt.toDate()
      } as Category
    }
  }

  // User operations (basic)
  async getUserById(userId: string): Promise<any> {
    const docRef = doc(db, 'users', userId)
    const docSnap = await getDoc(docRef)
    return docSnap.exists() ? { id: docSnap.id, ...docSnap.data() } : null
  }

  // Competitor listing operations
  async getCompetitorListings(userId: string, categoryId?: string, limitCount = 20): Promise<CompetitorListing[]> {
    const collectionRef = collection(db, 'users', userId, 'competitorListings')
    let q = query(collectionRef, orderBy('scrapedAt', 'desc'), limit(limitCount))

    if (categoryId) {
      q = query(q, where('categoryId', '==', categoryId))
    }

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as CompetitorListing))
  }

  // Recommendation operations
  async createRecommendation(recommendation: Omit<Recommendation, 'id' | 'createdAt'>): Promise<string> {
    const collectionRef = collection(db, 'recommendations')
    const docData = {
      ...recommendation,
      createdAt: Timestamp.fromDate(new Date())
    }

    const docRef = await addDoc(collectionRef, docData)
    return docRef.id
  }

  // Seller data operations
  async getSellerData(userId: string, type?: string): Promise<SellerData[]> {
    const collectionRef = collection(db, 'users', userId, 'sellerData')
    let q = query(collectionRef, orderBy('createdAt', 'desc'))

    if (type) {
      q = query(q, where('type', '==', type))
    }

    const querySnapshot = await getDocs(q)
    return querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as SellerData))
  }

  async createSellerData(userId: string, data: Omit<SellerData, 'id' | 'createdAt' | 'updatedAt'>): Promise<SellerData> {
    const collectionRef = collection(db, 'users', userId, 'sellerData')
    const docData = {
      ...data,
      createdAt: Timestamp.fromDate(new Date()),
      updatedAt: Timestamp.fromDate(new Date())
    }

    const docRef = await addDoc(collectionRef, docData)
    return {
      id: docRef.id,
      ...docData,
      createdAt: new Date(),
      updatedAt: new Date()
    }
  }

  async updateSellerData(userId: string, dataId: string, updates: Partial<SellerData>): Promise<void> {
    const docRef = doc(db, 'users', userId, 'sellerData', dataId)
    await updateDoc(docRef, {
      ...updates,
      updatedAt: Timestamp.fromDate(new Date())
    })
  }

  async deleteSellerData(userId: string, dataId: string): Promise<void> {
    const docRef = doc(db, 'users', userId, 'sellerData', dataId)
    await deleteDoc(docRef)
  }
}