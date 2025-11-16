/**
 * Tests for Invisible Scraping Orchestrator
 * Validates orchestration logic and invisible session management
 */

const { InvisibleScrapingOrchestrator } = require('../src/extension/services/invisibleScrapingOrchestrator.js');

// Mock environment
global.process = { env: { NODE_ENV: 'test' } };
global.chrome = {
  storage: {
    local: {
      set: jest.fn(),
      get: jest.fn()
    }
  }
};

describe('InvisibleScrapingOrchestrator', () => {
  let orchestrator;

  beforeEach(() => {
    orchestrator = new InvisibleScrapingOrchestrator();
    jest.clearAllMocks();
  });

  afterEach(() => {
    if (orchestrator) {
      orchestrator.stopInvisibleOperations();
    }
  });

  describe('Initialization', () => {
    test('should initialize in invisible mode', () => {
      expect(orchestrator.isActive).toBe(true);
      expect(orchestrator.sessions).toBeInstanceOf(Map);
      expect(orchestrator.schedules).toBeInstanceOf(Map);
      expect(orchestrator.priorities).toBeInstanceOf(Map);
      expect(orchestrator.healthMetrics).toBeInstanceOf(Map);
      expect(orchestrator.retryQueue).toBeInstanceOf(Array);
    });

    test('should suppress console logs in production', () => {
      const originalConsoleLog = console.log;
      const originalConsoleWarn = console.warn;
      const originalConsoleError = console.error;

      // Create orchestrator with production environment
      global.process.env.NODE_ENV = 'production';
      const prodOrchestrator = new InvisibleScrapingOrchestrator();

      // Console methods should be suppressed
      console.log('test');
      console.warn('test');
      console.error('test');

      // Restore original console methods
      console.log = originalConsoleLog;
      console.warn = originalConsoleWarn;
      console.error = originalConsoleError;

      prodOrchestrator.stopInvisibleOperations();
    });
  });

  describe('Session Management', () => {
    test('should create invisible session with proper configuration', () => {
      const config = {
        domain: 'jumia.com.ng',
        type: 'vendorcenter',
        priority: 'high',
        rateLimit: 10
      };

      const sessionId = orchestrator.createInvisibleSession(config);

      expect(sessionId).toMatch(/^invisible_\d+_[a-z0-9]+$/);
      expect(orchestrator.sessions.has(sessionId)).toBe(true);

      const session = orchestrator.sessions.get(sessionId);
      expect(session.domain).toBe(config.domain);
      expect(session.type).toBe(config.type);
      expect(session.priority).toBe(config.priority);
      expect(session.invisible).toBe(true);
      expect(session.status).toBe('initializing');
      expect(session.stealth).toBeDefined();
      expect(session.rateLimit).toBeDefined();
    });

    test('should generate unique session IDs', () => {
      const sessionId1 = orchestrator.createInvisibleSession({ domain: 'test1.com', type: 'vendorcenter' });
      const sessionId2 = orchestrator.createInvisibleSession({ domain: 'test2.com', type: 'marketplace' });

      expect(sessionId1).not.toBe(sessionId2);
      expect(orchestrator.sessions.size).toBe(2);
    });

    test('should generate stealth configuration for sessions', () => {
      const sessionId = orchestrator.createInvisibleSession({
        domain: 'jumia.com.ng',
        type: 'vendorcenter'
      });

      const session = orchestrator.sessions.get(sessionId);
      expect(session.stealth.userAgent).toMatch(/Mozilla\/5\.0/);
      expect(session.stealth.fingerprint).toBeDefined();
      expect(session.stealth.behaviorPattern).toBeDefined();
    });
  });

  describe('Schedule Management', () => {
    test('should schedule invisible scraping with proper configuration', () => {
      const config = {
        domain: 'jumia.co.ke',
        type: 'marketplace',
        priority: 'medium',
        interval: 300000,
        maxRetries: 3
      };

      const scheduleId = orchestrator.scheduleInvisibleScraping(config);

      expect(scheduleId).toMatch(/^schedule_\d+_[a-z0-9]+$/);
      expect(orchestrator.schedules.has(scheduleId)).toBe(true);
      expect(orchestrator.priorities.has(scheduleId)).toBe(true);

      const schedule = orchestrator.schedules.get(scheduleId);
      expect(schedule.domain).toBe(config.domain);
      expect(schedule.type).toBe(config.type);
      expect(schedule.priority).toBe(config.priority);
      expect(schedule.interval).toBe(config.interval);
      expect(schedule.invisible).toBe(true);
      expect(schedule.active).toBe(true);
    });

    test('should calculate priority scores correctly', () => {
      const highPrioritySchedule = {
        priority: 'high',
        retryCount: 0
      };

      const mediumPrioritySchedule = {
        priority: 'medium',
        retryCount: 1
      };

      const lowPrioritySchedule = {
        priority: 'low',
        retryCount: 2
      };

      expect(orchestrator.calculatePriority(highPrioritySchedule)).toBe(100);
      expect(orchestrator.calculatePriority(mediumPrioritySchedule)).toBe(40); // 50 - 10
      expect(orchestrator.calculatePriority(lowPrioritySchedule)).toBe(1); // max(1, 10 - 20)
    });
  });

  describe('Health Monitoring', () => {
    test('should initialize global health metrics', () => {
      orchestrator.updateInvisibleHealthMetrics();

      expect(orchestrator.healthMetrics.has('global')).toBe(true);
      const global = orchestrator.healthMetrics.get('global');
      expect(global.totalSessions).toBe(0);
      expect(global.activeSessions).toBe(0);
      expect(global.completedSessions).toBe(0);
      expect(global.errorSessions).toBe(0);
      expect(global.successRate).toBe(0);
    });

    test('should update health metrics when sessions are created', () => {
      const sessionId1 = orchestrator.createInvisibleSession({
        domain: 'test.com',
        type: 'vendorcenter'
      });

      const sessionId2 = orchestrator.createInvisibleSession({
        domain: 'test2.com',
        type: 'marketplace'
      });

      orchestrator.updateInvisibleHealthMetrics();

      const global = orchestrator.healthMetrics.get('global');
      expect(global.totalSessions).toBe(2);
    });

    test('should track session-specific events', () => {
      const sessionId = orchestrator.createInvisibleSession({
        domain: 'test.com',
        type: 'vendorcenter'
      });

      orchestrator.updateInvisibleHealthMetrics(sessionId, 'session_started');

      expect(orchestrator.healthMetrics.has(sessionId)).toBe(true);
      const sessionMetrics = orchestrator.healthMetrics.get(sessionId);
      expect(sessionMetrics.events).toHaveLength(1);
      expect(sessionMetrics.events[0].event).toBe('session_started');
    });
  });

  describe('Error Handling', () => {
    test('should handle session errors invisibly', async () => {
      const sessionId = orchestrator.createInvisibleSession({
        domain: 'test.com',
        type: 'vendorcenter'
      });

      const error = new Error('Test error');
      await orchestrator.handleInvisibleError(sessionId, error);

      const session = orchestrator.sessions.get(sessionId);
      expect(session.status).toBe('error');
      expect(session.errors).toHaveLength(1);
      expect(session.errors[0].message).toBe('Test error');
      expect(orchestrator.retryQueue).toHaveLength(1);
    });

    test('should add failed sessions to retry queue', async () => {
      const sessionId = orchestrator.createInvisibleSession({
        domain: 'test.com',
        type: 'vendorcenter'
      });

      const error = new Error('Network error');
      await orchestrator.handleInvisibleError(sessionId, error);

      expect(orchestrator.retryQueue).toHaveLength(1);
      const retryItem = orchestrator.retryQueue[0];
      expect(retryItem.sessionId).toBe(sessionId);
      expect(retryItem.error).toBe(error);
      expect(retryItem.retryCount).toBe(0);
      expect(retryItem.maxRetries).toBe(3);
      expect(retryItem.invisible).toBe(true);
    });
  });

  describe('Retry Logic', () => {
    test('should calculate retry delays with exponential backoff', () => {
      expect(orchestrator.calculateRetryDelay(0)).toBe(30000); // 30 seconds
      expect(orchestrator.calculateRetryDelay(1)).toBe(60000); // 1 minute
      expect(orchestrator.calculateRetryDelay(2)).toBe(120000); // 2 minutes
      expect(orchestrator.calculateRetryDelay(3)).toBe(240000); // 4 minutes
    });

    test('should handle max retries reached', () => {
      const sessionId = orchestrator.createInvisibleSession({
        domain: 'test.com',
        type: 'vendorcenter'
      });

      orchestrator.handleInvisibleMaxRetriesReached(sessionId);

      const session = orchestrator.sessions.get(sessionId);
      expect(session.status).toBe('failed');
    });
  });

  describe('Stealth Features', () => {
    test('should generate human-like delays', () => {
      const delay1 = orchestrator.calculateHumanLikeDelay();
      const delay2 = orchestrator.calculateHumanLikeDelay();

      expect(delay1).toBeGreaterThanOrEqual(3000);
      expect(delay1).toBeLessThanOrEqual(12000);
      expect(delay2).toBeGreaterThanOrEqual(3000);
      expect(delay2).toBeLessThanOrEqual(12000);
      
      // Should generate different delays
      expect(delay1).not.toBe(delay2);
    });

    test('should generate realistic user agents', () => {
      const userAgent = orchestrator.generateStealthUserAgent();
      expect(userAgent).toMatch(/Mozilla\/5\.0/);
      expect(userAgent).toMatch(/Chrome\/\d+\.\d+\.\d+\.\d+/);
      expect(userAgent).toMatch(/Safari\/\d+\.\d+/);
    });

    test('should generate stealth fingerprints', () => {
      const fingerprint = orchestrator.generateStealthFingerprint();
      
      expect(fingerprint.screen.width).toBeGreaterThanOrEqual(1920);
      expect(fingerprint.screen.height).toBeGreaterThanOrEqual(1080);
      expect(fingerprint.timezone).toBeDefined();
      expect(fingerprint.language).toBeDefined();
      expect(fingerprint.platform).toBeDefined();
    });

    test('should generate behavior patterns', () => {
      const pattern = orchestrator.generateBehaviorPattern();
      
      expect(pattern.scrollSpeed).toBeGreaterThanOrEqual(100);
      expect(pattern.clickDelay).toBeGreaterThanOrEqual(500);
      expect(pattern.readingTime).toBeGreaterThanOrEqual(2000);
      expect(pattern.mouseMovements).toBeGreaterThanOrEqual(5);
    });
  });

  describe('Session Monitoring', () => {
    test('should detect stalled sessions', () => {
      const sessionId = orchestrator.createInvisibleSession({
        domain: 'test.com',
        type: 'vendorcenter'
      });

      const session = orchestrator.sessions.get(sessionId);
      session.status = 'active';
      session.startTime = Date.now() - 700000; // 11+ minutes ago

      orchestrator.monitorInvisibleSessions();

      expect(orchestrator.retryQueue).toHaveLength(1);
      expect(session.status).toBe('stalled');
    });

    test('should cleanup completed sessions', () => {
      const sessionId = orchestrator.createInvisibleSession({
        domain: 'test.com',
        type: 'vendorcenter'
      });

      const session = orchestrator.sessions.get(sessionId);
      session.status = 'completed';
      session.startTime = Date.now() - 3700000; // 1+ hour ago

      orchestrator.monitorInvisibleSessions();

      expect(orchestrator.sessions.has(sessionId)).toBe(false);
    });
  });

  describe('Health Status', () => {
    test('should provide invisible health status', () => {
      const sessionId = orchestrator.createInvisibleSession({
        domain: 'test.com',
        type: 'vendorcenter'
      });

      const status = orchestrator.getInvisibleHealthStatus();

      expect(status.isActive).toBe(true);
      expect(status.totalSessions).toBe(1);
      expect(status.activeSessions).toBe(0); // Not started yet
      expect(status.queuedRetries).toBe(0);
      expect(status.activeSchedules).toBe(0);
      expect(status.globalMetrics).toBeDefined();
    });
  });

  describe('Cleanup', () => {
    test('should stop invisible operations and cleanup', () => {
      const sessionId = orchestrator.createInvisibleSession({
        domain: 'test.com',
        type: 'vendorcenter'
      });

      orchestrator.stopInvisibleOperations();

      expect(orchestrator.isActive).toBe(false);
      expect(orchestrator.sessions.size).toBe(0);
      expect(orchestrator.schedules.size).toBe(0);
      expect(orchestrator.priorities.size).toBe(0);
      expect(orchestrator.healthMetrics.size).toBe(0);
      expect(orchestrator.retryQueue).toHaveLength(0);
    });
  });

  describe('Integration', () => {
    test('should handle session execution flow', async () => {
      // Mock the scraper imports
      jest.doMock('../src/extension/content/vendorcenter-scraper.js', () => ({
        VendorCenterScraper: class {
          constructor() {}
          async scrapeInvisibly() {
            return { itemsScraped: 5 };
          }
        }
      }));

      const sessionId = orchestrator.createInvisibleSession({
        domain: 'jumia.com.ng',
        type: 'vendorcenter'
      });

      // Mock the scraper methods
      orchestrator.getInvisibleVendorCenterScraper = jest.fn().mockResolvedValue({
        scrapeInvisibly: jest.fn().mockResolvedValue({ itemsScraped: 5 })
      });

      const result = await orchestrator.executeInvisibleSession(sessionId);

      const session = orchestrator.sessions.get(sessionId);
      expect(session.status).toBe('completed');
      expect(session.itemsScraped).toBe(5);
      expect(result.itemsScraped).toBe(5);
    });
  });
});