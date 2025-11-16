/**
 * Tests for Invisible Session Manager
 * Validates session tracking and performance monitoring
 */

const { InvisibleSessionManager } = require('../src/extension/services/invisibleSessionManager.js');

describe('InvisibleSessionManager', () => {
  let sessionManager;

  beforeEach(() => {
    sessionManager = new InvisibleSessionManager();
    jest.clearAllMocks();
  });

  afterEach(() => {
    if (sessionManager) {
      sessionManager.shutdownInvisible();
    }
  });

  describe('Initialization', () => {
    test('should initialize with proper data structures', () => {
      expect(sessionManager.sessions).toBeInstanceOf(Map);
      expect(sessionManager.sessionHistory).toBeInstanceOf(Map);
      expect(sessionManager.performanceMetrics).toBeInstanceOf(Map);
      expect(sessionManager.statusTracking).toBeInstanceOf(Map);
      expect(sessionManager.isMonitoring).toBe(true);
    });
  });

  describe('Session Creation', () => {
    test('should create invisible session with comprehensive configuration', () => {
      const config = {
        type: 'vendorcenter',
        domain: 'jumia.com.ng',
        userId: 'user123',
        priority: 'high',
        rateLimit: 10,
        maxRetries: 3
      };

      const sessionId = sessionManager.createInvisibleSession(config);

      expect(sessionId).toMatch(/^session_\d+_[a-z0-9]+$/);
      expect(sessionManager.sessions.has(sessionId)).toBe(true);

      const session = sessionManager.sessions.get(sessionId);
      expect(session.type).toBe(config.type);
      expect(session.domain).toBe(config.domain);
      expect(session.userId).toBe(config.userId);
      expect(session.priority).toBe(config.priority);
      expect(session.status).toBe('initializing');
      expect(session.invisible).toBe(true);
      expect(session.silent).toBe(true);
      expect(session.noNotifications).toBe(true);
      expect(session.backgroundOnly).toBe(true);
    });

    test('should initialize session tracking data', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      expect(sessionManager.statusTracking.has(sessionId)).toBe(true);
      expect(sessionManager.performanceMetrics.has(sessionId)).toBe(true);

      const statusTracking = sessionManager.statusTracking.get(sessionId);
      expect(statusTracking.statusHistory).toHaveLength(1);
      expect(statusTracking.statusHistory[0].status).toBe('initializing');
      expect(statusTracking.phaseHistory).toHaveLength(1);
      expect(statusTracking.phaseHistory[0].phase).toBe('setup');
    });

    test('should generate stealth configuration', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      const session = sessionManager.sessions.get(sessionId);
      expect(session.stealth.userAgent).toMatch(/Mozilla\/5\.0/);
      expect(session.stealth.fingerprint).toBeDefined();
      expect(session.stealth.behaviorProfile).toBeDefined();
      expect(session.stealth.proxyConfig).toBeDefined();
    });
  });

  describe('Status Management', () => {
    test('should update session status invisibly', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      sessionManager.updateInvisibleSessionStatus(sessionId, 'active', 'scraping');

      const session = sessionManager.sessions.get(sessionId);
      expect(session.status).toBe('active');
      expect(session.phase).toBe('scraping');
      expect(session.startedAt).toBeDefined();

      const statusTracking = sessionManager.statusTracking.get(sessionId);
      expect(statusTracking.statusHistory).toHaveLength(2);
      expect(statusTracking.statusHistory[1].status).toBe('active');
      expect(statusTracking.statusHistory[1].previousStatus).toBe('initializing');
    });

    test('should update completion timing', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      sessionManager.updateInvisibleSessionStatus(sessionId, 'completed');

      const session = sessionManager.sessions.get(sessionId);
      expect(session.status).toBe('completed');
      expect(session.completedAt).toBeDefined();
    });

    test('should track progress updates', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      sessionManager.updateInvisibleSessionProgress(sessionId, 50, 'Halfway complete');

      const session = sessionManager.sessions.get(sessionId);
      expect(session.progress).toBe(50);

      const statusTracking = sessionManager.statusTracking.get(sessionId);
      expect(statusTracking.milestones).toHaveLength(1);
      expect(statusTracking.milestones[0].progress).toBe(50);
      expect(statusTracking.milestones[0].details).toBe('Halfway complete');
    });
  });

  describe('Performance Metrics', () => {
    test('should record performance metrics invisibly', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      sessionManager.recordInvisiblePerformanceMetric(sessionId, {
        itemsScraped: 5,
        responseTime: 1500
      });

      const session = sessionManager.sessions.get(sessionId);
      expect(session.performance.itemsScraped).toBe(5);
      expect(session.performance.requestCount).toBe(1);
      expect(session.performance.averageResponseTime).toBe(1500);
      expect(session.performance.successRate).toBe(100);

      const performanceMetrics = sessionManager.performanceMetrics.get(sessionId);
      expect(performanceMetrics.checkpoints).toHaveLength(1);
      expect(performanceMetrics.responseTimeHistory).toHaveLength(1);
    });

    test('should calculate average response time correctly', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      sessionManager.recordInvisiblePerformanceMetric(sessionId, { responseTime: 1000 });
      sessionManager.recordInvisiblePerformanceMetric(sessionId, { responseTime: 2000 });
      sessionManager.recordInvisiblePerformanceMetric(sessionId, { responseTime: 3000 });

      const session = sessionManager.sessions.get(sessionId);
      expect(session.performance.averageResponseTime).toBe(2000);
      expect(session.performance.requestCount).toBe(3);
    });

    test('should calculate success rate with errors', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      sessionManager.recordInvisiblePerformanceMetric(sessionId, { responseTime: 1000 });
      sessionManager.recordInvisiblePerformanceMetric(sessionId, { responseTime: 1500 });
      sessionManager.recordInvisiblePerformanceMetric(sessionId, { error: new Error('Test error') });

      const session = sessionManager.sessions.get(sessionId);
      expect(session.performance.requestCount).toBe(3);
      expect(session.performance.errorCount).toBe(1);
      expect(session.performance.successRate).toBeCloseTo(66.67, 1);
    });
  });

  describe('Error Handling', () => {
    test('should handle session errors invisibly', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      const error = new Error('Test error');
      sessionManager.handleInvisibleSessionError(sessionId, error, 'high');

      const session = sessionManager.sessions.get(sessionId);
      expect(session.errors).toHaveLength(1);
      expect(session.errors[0].type).toBe('Error');
      expect(session.errors[0].message).toBe('Test error');
      expect(session.errors[0].severity).toBe('high');
    });

    test('should handle warnings separately from errors', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      const warning = new Error('Warning message');
      sessionManager.handleInvisibleSessionError(sessionId, warning, 'medium');

      const session = sessionManager.sessions.get(sessionId);
      expect(session.errors).toHaveLength(0);
      expect(session.warnings).toHaveLength(1);
      expect(session.warnings[0].severity).toBe('medium');
    });

    test('should trigger retry logic for high severity errors', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng',
        maxRetries: 2
      });

      const error = new Error('High severity error');
      sessionManager.handleInvisibleSessionError(sessionId, error, 'high');

      const session = sessionManager.sessions.get(sessionId);
      expect(session.retry.count).toBe(1);
      expect(session.retry.nextRetryAt).toBeDefined();
      expect(session.status).toBe('retrying');
    });

    test('should fail session after max retries', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke',
        maxRetries: 1
      });

      const session = sessionManager.sessions.get(sessionId);
      session.retry.count = 1; // Already at max

      const error = new Error('Final error');
      sessionManager.handleInvisibleSessionError(sessionId, error, 'high');

      expect(session.status).toBe('failed');
      expect(session.completedAt).toBeDefined();
    });
  });

  describe('Health Scoring', () => {
    test('should calculate health score based on performance', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      sessionManager.updateInvisibleHealthScore(sessionId);

      const session = sessionManager.sessions.get(sessionId);
      expect(session.health.score).toBe(100); // Perfect score initially
      expect(session.health.issues).toHaveLength(0);
    });

    test('should deduct points for errors', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      const session = sessionManager.sessions.get(sessionId);
      session.errors.push({ type: 'Error', message: 'Test error' });
      session.warnings.push({ type: 'Warning', message: 'Test warning' });

      sessionManager.updateInvisibleHealthScore(sessionId);

      expect(session.health.score).toBe(88); // 100 - 10 (error) - 2 (warning)
    });

    test('should deduct points for low success rate', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      const session = sessionManager.sessions.get(sessionId);
      session.performance.successRate = 80; // Below 90%

      sessionManager.updateInvisibleHealthScore(sessionId);

      expect(session.health.score).toBe(95); // 100 - 5 (90-80)*0.5
      expect(session.health.issues).toContain('Low success rate');
    });

    test('should deduct points for slow response times', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      const session = sessionManager.sessions.get(sessionId);
      session.performance.averageResponseTime = 6000; // Over 5 seconds

      sessionManager.updateInvisibleHealthScore(sessionId);

      expect(session.health.score).toBe(90); // 100 - 10
      expect(session.health.issues).toContain('Slow response times');
    });
  });

  describe('Retry Logic', () => {
    test('should calculate exponential backoff delays', () => {
      expect(sessionManager.calculateBackoffDelay(1, 'exponential')).toBe(30000);
      expect(sessionManager.calculateBackoffDelay(2, 'exponential')).toBe(60000);
      expect(sessionManager.calculateBackoffDelay(3, 'exponential')).toBe(120000);
    });

    test('should calculate linear backoff delays', () => {
      expect(sessionManager.calculateBackoffDelay(1, 'linear')).toBe(30000);
      expect(sessionManager.calculateBackoffDelay(2, 'linear')).toBe(60000);
      expect(sessionManager.calculateBackoffDelay(3, 'linear')).toBe(90000);
    });

    test('should use fixed delay for unknown strategy', () => {
      expect(sessionManager.calculateBackoffDelay(1, 'unknown')).toBe(30000);
      expect(sessionManager.calculateBackoffDelay(5, 'fixed')).toBe(30000);
    });
  });

  describe('Session Monitoring', () => {
    test('should detect stalled sessions', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      const session = sessionManager.sessions.get(sessionId);
      session.status = 'active';
      session.lastActivity = Date.now() - 400000; // 6+ minutes ago

      sessionManager.trackInvisibleSessions();

      expect(session.errors).toHaveLength(1);
      expect(session.errors[0].message).toContain('stalled');
    });

    test('should handle retry attempts', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      const session = sessionManager.sessions.get(sessionId);
      session.status = 'retrying';
      session.retry.nextRetryAt = Date.now() - 1000; // Past retry time

      sessionManager.trackInvisibleSessions();

      expect(session.status).toBe('active');
      expect(session.retry.nextRetryAt).toBeNull();
    });
  });

  describe('Session History', () => {
    test('should move completed sessions to history', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      sessionManager.moveSessionToHistory(sessionId);

      expect(sessionManager.sessionHistory.has(sessionId)).toBe(true);
      const historyEntry = sessionManager.sessionHistory.get(sessionId);
      expect(historyEntry.session).toBeDefined();
      expect(historyEntry.archivedAt).toBeDefined();
    });

    test('should limit history size', () => {
      // Create more than 100 sessions to test limit
      for (let i = 0; i < 105; i++) {
        const sessionId = sessionManager.createInvisibleSession({
          type: 'marketplace',
          domain: `test${i}.com`
        });
        sessionManager.moveSessionToHistory(sessionId);
      }

      expect(sessionManager.sessionHistory.size).toBe(100);
    });
  });

  describe('Performance Summary', () => {
    test('should provide invisible performance summary', () => {
      const sessionId1 = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      const sessionId2 = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      sessionManager.updateInvisibleSessionStatus(sessionId1, 'active');
      sessionManager.updateInvisibleSessionStatus(sessionId2, 'completed');

      const summary = sessionManager.getInvisiblePerformanceSummary();

      expect(summary.activeSessions).toBe(1);
      expect(summary.completedSessions).toBe(1);
      expect(summary.totalSessions).toBe(2);
      expect(summary.totalItemsScraped).toBe(0);
      expect(summary.averageHealthScore).toBe(100);
    });
  });

  describe('Cleanup', () => {
    test('should cleanup old sessions', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'vendorcenter',
        domain: 'jumia.com.ng'
      });

      const session = sessionManager.sessions.get(sessionId);
      session.status = 'completed';
      session.completedAt = Date.now() - 3700000; // Over 1 hour ago

      sessionManager.cleanupInvisibleSessions();

      expect(sessionManager.sessions.has(sessionId)).toBe(false);
      expect(sessionManager.sessionHistory.has(sessionId)).toBe(true);
    });

    test('should shutdown invisible operations', () => {
      const sessionId = sessionManager.createInvisibleSession({
        type: 'marketplace',
        domain: 'jumia.co.ke'
      });

      sessionManager.shutdownInvisible();

      expect(sessionManager.isMonitoring).toBe(false);
      expect(sessionManager.sessions.size).toBe(0);
      expect(sessionManager.statusTracking.size).toBe(0);
      expect(sessionManager.performanceMetrics.size).toBe(0);
      expect(sessionManager.sessionHistory.has(sessionId)).toBe(true);
    });
  });

  describe('Stealth Configuration', () => {
    test('should generate realistic stealth fingerprints', () => {
      const fingerprint = sessionManager.generateStealthFingerprint();

      expect(fingerprint.screen.width).toBeGreaterThanOrEqual(1920);
      expect(fingerprint.screen.height).toBeGreaterThanOrEqual(1080);
      expect(fingerprint.screen.colorDepth).toBe(24);
      expect(fingerprint.navigator.language).toBe('en-US');
      expect(fingerprint.navigator.platform).toBe('Win32');
      expect(fingerprint.timezone).toBeDefined();
    });

    test('should generate behavior profiles', () => {
      const profile = sessionManager.generateBehaviorProfile();

      expect(profile.scrollSpeed).toBeGreaterThanOrEqual(100);
      expect(profile.clickDelay).toBeGreaterThanOrEqual(500);
      expect(profile.readingTime).toBeGreaterThanOrEqual(2000);
      expect(profile.mouseMovements).toBeGreaterThanOrEqual(5);
      expect(profile.typingSpeed).toBeGreaterThanOrEqual(50);
    });
  });
});