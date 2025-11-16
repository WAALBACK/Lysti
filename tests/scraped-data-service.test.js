const { describe, it, expect, beforeEach, afterEach } = require('@jest/globals');

// Mock Prisma client
const mockPrisma = {
  vendorCenterData: {
    create: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    deleteMany: jest.fn(),
    count: jest.fn()
  },
  marketplaceData: {
    create: jest.fn(),
    findMany: jest.fn(),
    findFirst: jest.fn(),
    deleteMany: jest.fn()
  },
  scrapingSession: {
    create: jest.fn(),
    update: jest.fn(),
    findMany: jest.fn()
  },
  scrapedProduct: {
    create: jest.fn(),
    findMany: jest.fn(),
    count: jest.fn()
  },
  dataValidationLog: {
    create: jest.fn(),
    findMany: jest.fn(),
    deleteMany: jest.fn()
  }
};

// Mock the prisma import
jest.mock('../dashboard/src/lib/prisma', () => ({
  prisma: mockPrisma
}));

// Import after mocking
const { ScrapedDataService } = require('../dashboard/src/services/scrapedDataService');

describe('ScrapedDataService', () => {
  let service;

  beforeEach(() => {
    service = new ScrapedDataService();
    // Clear all mocks
    Object.values(mockPrisma).forEach(model => {
      Object.values(model).forEach(method => {
        if (typeof method === 'function') {
          method.mockClear();
        }
      });
    });
  });

  describe('VendorCenter Data Operations', () => {
    const mockVendorCenterData = {
      userId: 'user123',
      shopName: 'Test Shop',
      orders: [
        {
          orderNumber: 'ORD001',
          price: 1500,
          currency: 'NGN',
          date: new Date()
        }
      ],
      products: [
        {
          name: 'Test Product',
          salePrice: 2000,
          originalPrice: 2500,
          currency: 'NGN',
          quantity: 10,
          visible: true,
          active: true,
          sellerSKU: 'SKU001'
        }
      ],
      scrapedAt: new Date()
    };

    it('should create vendor center data successfully', async () => {
      const expectedResult = { id: 'vc123', ...mockVendorCenterData };
      mockPrisma.vendorCenterData.create.mockResolvedValue(expectedResult);

      const result = await service.createVendorCenterData(mockVendorCenterData);

      expect(mockPrisma.vendorCenterData.create).toHaveBeenCalledWith({
        data: mockVendorCenterData
      });
      expect(result).toEqual(expectedResult);
    });

    it('should get vendor center data by user ID', async () => {
      const expectedResults = [{ id: 'vc123', ...mockVendorCenterData }];
      mockPrisma.vendorCenterData.findMany.mockResolvedValue(expectedResults);

      const result = await service.getVendorCenterDataByUserId('user123', 5);

      expect(mockPrisma.vendorCenterData.findMany).toHaveBeenCalledWith({
        where: { userId: 'user123' },
        orderBy: { scrapedAt: 'desc' },
        take: 5,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      expect(result).toEqual(expectedResults);
    });

    it('should get latest vendor center data', async () => {
      const expectedResult = { id: 'vc123', ...mockVendorCenterData };
      mockPrisma.vendorCenterData.findFirst.mockResolvedValue(expectedResult);

      const result = await service.getLatestVendorCenterData('user123');

      expect(mockPrisma.vendorCenterData.findFirst).toHaveBeenCalledWith({
        where: { userId: 'user123' },
        orderBy: { scrapedAt: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      expect(result).toEqual(expectedResult);
    });
  });

  describe('Marketplace Data Operations', () => {
    const mockMarketplaceData = {
      userId: 'user123',
      region: 'nigeria',
      domain: 'jumia.com.ng',
      products: [
        {
          id: 'prod123',
          title: 'Test Product',
          originalPrice: 5000,
          currency: 'NGN',
          sourceUrl: 'https://jumia.com.ng/test-product'
        }
      ],
      scrapedAt: new Date()
    };

    it('should create marketplace data successfully', async () => {
      const expectedResult = { id: 'mp123', ...mockMarketplaceData };
      mockPrisma.marketplaceData.create.mockResolvedValue(expectedResult);

      const result = await service.createMarketplaceData(mockMarketplaceData);

      expect(mockPrisma.marketplaceData.create).toHaveBeenCalledWith({
        data: mockMarketplaceData
      });
      expect(result).toEqual(expectedResult);
    });

    it('should get marketplace data by region', async () => {
      const expectedResults = [{ id: 'mp123', ...mockMarketplaceData }];
      mockPrisma.marketplaceData.findMany.mockResolvedValue(expectedResults);

      const result = await service.getMarketplaceDataByRegion('nigeria', 20);

      expect(mockPrisma.marketplaceData.findMany).toHaveBeenCalledWith({
        where: { region: 'nigeria' },
        orderBy: { scrapedAt: 'desc' },
        take: 20,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      expect(result).toEqual(expectedResults);
    });

    it('should get marketplace data by user ID with region filter', async () => {
      const expectedResults = [{ id: 'mp123', ...mockMarketplaceData }];
      mockPrisma.marketplaceData.findMany.mockResolvedValue(expectedResults);

      const result = await service.getMarketplaceDataByUserId('user123', 'kenya', 15);

      expect(mockPrisma.marketplaceData.findMany).toHaveBeenCalledWith({
        where: { 
          userId: 'user123',
          region: 'kenya'
        },
        orderBy: { scrapedAt: 'desc' },
        take: 15,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      expect(result).toEqual(expectedResults);
    });
  });

  describe('Scraping Session Operations', () => {
    const mockScrapingSession = {
      userId: 'user123',
      type: 'marketplace',
      domain: 'jumia.com.ng',
      status: 'active',
      startTime: new Date(),
      itemsScraped: 0,
      errors: [],
      rateLimit: {
        requestsPerMinute: 10,
        currentRequests: 0,
        resetTime: new Date()
      }
    };

    it('should create scraping session successfully', async () => {
      const expectedResult = { id: 'session123', ...mockScrapingSession };
      mockPrisma.scrapingSession.create.mockResolvedValue(expectedResult);

      const result = await service.createScrapingSession(mockScrapingSession);

      expect(mockPrisma.scrapingSession.create).toHaveBeenCalledWith({
        data: mockScrapingSession
      });
      expect(result).toEqual(expectedResult);
    });

    it('should update scraping session status', async () => {
      const updateData = { 
        status: 'completed', 
        endTime: new Date(), 
        itemsScraped: 50 
      };
      const expectedResult = { id: 'session123', ...mockScrapingSession, ...updateData };
      mockPrisma.scrapingSession.update.mockResolvedValue(expectedResult);

      const result = await service.updateScrapingSession('session123', updateData);

      expect(mockPrisma.scrapingSession.update).toHaveBeenCalledWith({
        where: { id: 'session123' },
        data: updateData
      });
      expect(result).toEqual(expectedResult);
    });

    it('should get active scraping sessions', async () => {
      const expectedResults = [{ id: 'session123', ...mockScrapingSession }];
      mockPrisma.scrapingSession.findMany.mockResolvedValue(expectedResults);

      const result = await service.getActiveScrapingSessions('user123');

      expect(mockPrisma.scrapingSession.findMany).toHaveBeenCalledWith({
        where: { 
          status: 'active',
          userId: 'user123'
        },
        orderBy: { startTime: 'desc' },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          },
          marketplaceData: {
            select: {
              id: true,
              region: true,
              domain: true
            }
          }
        }
      });
      expect(result).toEqual(expectedResults);
    });
  });

  describe('Scraped Products Operations', () => {
    const mockProductData = {
      productId: 'prod123',
      title: 'Test Product',
      originalPrice: 5000,
      currency: 'NGN',
      sourceUrl: 'https://jumia.com.ng/test-product',
      scrapedAt: new Date()
    };

    it('should create scraped product successfully', async () => {
      const expectedResult = { id: 'sp123', marketplaceDataId: 'mp123', ...mockProductData };
      mockPrisma.scrapedProduct.create.mockResolvedValue(expectedResult);

      const result = await service.createScrapedProduct('mp123', mockProductData);

      expect(mockPrisma.scrapedProduct.create).toHaveBeenCalledWith({
        data: {
          marketplaceDataId: 'mp123',
          ...mockProductData,
          flashSale: false
        }
      });
      expect(result).toEqual(expectedResult);
    });

    it('should search scraped products by query', async () => {
      const expectedResults = [{ id: 'sp123', ...mockProductData }];
      mockPrisma.scrapedProduct.findMany.mockResolvedValue(expectedResults);

      const result = await service.searchScrapedProducts('smartphone', 'nigeria', 25);

      expect(mockPrisma.scrapedProduct.findMany).toHaveBeenCalledWith({
        where: {
          OR: [
            { title: { contains: 'smartphone', mode: 'insensitive' } },
            { description: { contains: 'smartphone', mode: 'insensitive' } },
            { category: { contains: 'smartphone', mode: 'insensitive' } }
          ],
          marketplaceData: {
            region: 'nigeria'
          }
        },
        orderBy: { scrapedAt: 'desc' },
        take: 25,
        include: {
          marketplaceData: {
            select: {
              region: true,
              domain: true
            }
          }
        }
      });
      expect(result).toEqual(expectedResults);
    });
  });

  describe('Analytics and Statistics', () => {
    it('should calculate scraping statistics correctly', async () => {
      const mockSessions = [
        { type: 'marketplace', status: 'completed', itemsScraped: 50, startTime: new Date(), endTime: new Date() },
        { type: 'vendorcenter', status: 'completed', itemsScraped: 30, startTime: new Date(), endTime: new Date() },
        { type: 'marketplace', status: 'failed', itemsScraped: 0, startTime: new Date(), endTime: null }
      ];
      mockPrisma.scrapingSession.findMany.mockResolvedValue(mockSessions);

      const result = await service.getScrapingStats('user123', 7);

      expect(result).toEqual({
        totalSessions: 3,
        completedSessions: 2,
        failedSessions: 1,
        successRate: 66.66666666666666,
        totalItemsScraped: 80,
        averageItemsPerSession: 26.666666666666668
      });
    });

    it('should get marketplace product count', async () => {
      mockPrisma.scrapedProduct.count.mockResolvedValue(150);

      const result = await service.getMarketplaceProductCount('nigeria');

      expect(mockPrisma.scrapedProduct.count).toHaveBeenCalledWith({
        where: {
          marketplaceData: { region: 'nigeria' }
        }
      });
      expect(result).toBe(150);
    });

    it('should get vendor center data count', async () => {
      mockPrisma.vendorCenterData.count.mockResolvedValue(25);

      const result = await service.getVendorCenterDataCount('user123');

      expect(mockPrisma.vendorCenterData.count).toHaveBeenCalledWith({
        where: { userId: 'user123' }
      });
      expect(result).toBe(25);
    });
  });

  describe('Data Cleanup', () => {
    it('should cleanup old data successfully', async () => {
      mockPrisma.marketplaceData.deleteMany.mockResolvedValue({ count: 10 });
      mockPrisma.vendorCenterData.deleteMany.mockResolvedValue({ count: 5 });
      mockPrisma.dataValidationLog.deleteMany.mockResolvedValue({ count: 15 });

      const result = await service.cleanupOldData(30);

      expect(result).toEqual({
        deletedMarketplace: 10,
        deletedVendorCenter: 5,
        deletedValidationLogs: 15
      });

      // Verify that delete operations were called with correct date filters
      const calls = mockPrisma.marketplaceData.deleteMany.mock.calls[0][0];
      expect(calls.where.scrapedAt.lt).toBeInstanceOf(Date);
    });
  });

  describe('Data Validation Logs', () => {
    const mockValidationLog = {
      userId: 'user123',
      dataType: 'marketplace',
      dataId: 'mp123',
      validationRules: [{ field: 'title', rule: 'required' }],
      validationResults: [{ field: 'title', rule: 'required', passed: true }],
      isValid: true,
      createdAt: new Date()
    };

    it('should create validation log successfully', async () => {
      const expectedResult = { id: 'vl123', ...mockValidationLog };
      mockPrisma.dataValidationLog.create.mockResolvedValue(expectedResult);

      const result = await service.createDataValidationLog(mockValidationLog);

      expect(mockPrisma.dataValidationLog.create).toHaveBeenCalledWith({
        data: mockValidationLog
      });
      expect(result).toEqual(expectedResult);
    });

    it('should get failed validations', async () => {
      const expectedResults = [{ id: 'vl123', ...mockValidationLog, isValid: false }];
      mockPrisma.dataValidationLog.findMany.mockResolvedValue(expectedResults);

      const result = await service.getFailedValidations('marketplace', 10);

      expect(mockPrisma.dataValidationLog.findMany).toHaveBeenCalledWith({
        where: { 
          isValid: false,
          dataType: 'marketplace'
        },
        orderBy: { createdAt: 'desc' },
        take: 10,
        include: {
          user: {
            select: {
              id: true,
              name: true,
              email: true
            }
          }
        }
      });
      expect(result).toEqual(expectedResults);
    });
  });
});