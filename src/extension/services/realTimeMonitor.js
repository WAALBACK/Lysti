/**
 * Real-time Monitoring Service for AI Recommendations
 * Provides real-time monitoring capabilities and health checks
 */

class RealTimeMonitor {
    constructor() {
        this.isActive = false;
        this.healthChecks = new Map();
        this.performanceThresholds = {
            apiResponseTime: 2000,
            dbQueryTime: 1000,
            dropdownRenderTime: 100,
            memoryUsage: 50 * 1024 * 1024, // 50MB
            errorRate: 0.05 // 5%
        };
        
        this.alerts = [];
        this.monitoringInterval = null;
        this.healthCheckInterval = null;
        
        this.initializeMonitoring();
    }

    initializeMonitoring() {
        // Start monitoring when analytics tracker is available
        if (window.analyticsTracker && window.performanceMonitor) {
            this.startMonitoring();
        } else {
            // Wait for dependencies
            setTimeout(() => this.initializeMonitoring(), 1000);
        }
    }

    startMonitoring() {
        if (this.isActive) return;
        
        this.isActive = true;
        
        // Monitor performance metrics every 10 seconds
        this.monitoringInterval = setInterval(() => {
            this.checkPerformanceMetrics();
        }, 10000);
        
        // Run health checks every 30 seconds
        this.healthCheckInterval = setInterval(() => {
            this.runHealthChecks();
        }, 30000);
        
        // Monitor system resources every 15 seconds
        setInterval(() => {
            this.monitorSystemResources();
        }, 15000);
        
        console.log('Real-time monitoring started');
    }

    stopMonitoring() {
        this.isActive = false;
        
        if (this.monitoringInterval) {
            clearInterval(this.monitoringInterval);
            this.monitoringInterval = null;
        }
        
        if (this.healthCheckInterval) {
            clearInterval(this.healthCheckInterval);
            this.healthCheckInterval = null;
        }
        
        console.log('Real-time monitoring stopped');
    }

    // Check performance metrics against thresholds
    checkPerformanceMetrics() {
        if (!window.performanceMonitor) return;
        
        const summary = window.performanceMonitor.getPerformanceSummary();
        
        // Check API response times
        Object.entries(summary.metrics).forEach(([metric, data]) => {
            if (metric.includes('api_call') && data.averageDuration > this.performanceThresholds.apiResponseTime) {
                this.createAlert('slow_api_response', {
                    metric,
                    averageDuration: data.averageDuration,
                    threshold: this.performanceThresholds.apiResponseTime,
                    severity: data.averageDuration > this.performanceThresholds.apiResponseTime * 2 ? 'high' : 'medium'
                });
            }
            
            if (metric.includes('db_query') && data.averageDuration > this.performanceThresholds.dbQueryTime) {
                this.createAlert('slow_database_query', {
                    metric,
                    averageDuration: data.averageDuration,
                    threshold: this.performanceThresholds.dbQueryTime,
                    severity: data.averageDuration > this.performanceThresholds.dbQueryTime * 2 ? 'high' : 'medium'
                });
            }
            
            if (metric.includes('dropdown_render') && data.averageDuration > this.performanceThresholds.dropdownRenderTime) {
                this.createAlert('slow_ui_render', {
                    metric,
                    averageDuration: data.averageDuration,
                    threshold: this.performanceThresholds.dropdownRenderTime,
                    severity: 'medium'
                });
            }
        });
        
        // Check error rates
        if (summary.alerts > 0) {
            const recentAlerts = window.performanceMonitor.getAlerts('high');
            if (recentAlerts.length > 0) {
                this.createAlert('high_error_rate', {
                    alertCount: recentAlerts.length,
                    severity: 'high'
                });
            }
        }
    }

    // Run comprehensive health checks
    async runHealthChecks() {
        const healthStatus = {
            timestamp: Date.now(),
            overall: 'healthy',
            checks: {}
        };

        // Check API connectivity
        try {
            const apiCheck = await this.checkAPIHealth();
            healthStatus.checks.api = apiCheck;
            if (!apiCheck.healthy) healthStatus.overall = 'degraded';
        } catch (error) {
            healthStatus.checks.api = { healthy: false, error: error.message };
            healthStatus.overall = 'unhealthy';
        }

        // Check extension functionality
        const extensionCheck = this.checkExtensionHealth();
        healthStatus.checks.extension = extensionCheck;
        if (!extensionCheck.healthy) healthStatus.overall = 'degraded';

        // Check memory usage
        const memoryCheck = this.checkMemoryHealth();
        healthStatus.checks.memory = memoryCheck;
        if (!memoryCheck.healthy) healthStatus.overall = 'degraded';

        // Check analytics system
        const analyticsCheck = this.checkAnalyticsHealth();
        healthStatus.checks.analytics = analyticsCheck;
        if (!analyticsCheck.healthy) healthStatus.overall = 'degraded';

        // Store health check result
        this.healthChecks.set(Date.now(), healthStatus);
        
        // Keep only last 50 health checks
        if (this.healthChecks.size > 50) {
            const oldestKey = Math.min(...this.healthChecks.keys());
            this.healthChecks.delete(oldestKey);
        }

        // Create alerts for unhealthy systems
        if (healthStatus.overall !== 'healthy') {
            this.createAlert('system_health_degraded', {
                overall: healthStatus.overall,
                failedChecks: Object.entries(healthStatus.checks)
                    .filter(([, check]) => !check.healthy)
                    .map(([name]) => name),
                severity: healthStatus.overall === 'unhealthy' ? 'high' : 'medium'
            });
        }

        // Track health status with analytics
        if (window.analyticsTracker) {
            window.analyticsTracker.trackFeatureUsage('health_check', healthStatus.overall, {
                checks: Object.keys(healthStatus.checks).length,
                failedChecks: Object.values(healthStatus.checks).filter(check => !check.healthy).length
            });
        }
    }

    // Check API health
    async checkAPIHealth() {
        try {
            const startTime = Date.now();
            const response = await fetch('/api/analytics/ai-recommendations?timeframe=1h', {
                method: 'GET',
                headers: { 'Content-Type': 'application/json' }
            });
            
            const responseTime = Date.now() - startTime;
            
            return {
                healthy: response.ok,
                responseTime,
                status: response.status,
                statusText: response.statusText
            };
        } catch (error) {
            return {
                healthy: false,
                error: error.message
            };
        }
    }

    // Check extension functionality
    checkExtensionHealth() {
        const checks = {
            formDetector: !!window.formFieldDetector,
            dropdownManager: !!window.dropdownManager,
            analyticsTracker: !!window.analyticsTracker,
            performanceMonitor: !!window.performanceMonitor,
            feedbackCollector: !!window.feedbackCollector
        };

        const healthyCount = Object.values(checks).filter(Boolean).length;
        const totalChecks = Object.keys(checks).length;

        return {
            healthy: healthyCount === totalChecks,
            healthyComponents: healthyCount,
            totalComponents: totalChecks,
            components: checks
        };
    }

    // Check memory usage
    checkMemoryHealth() {
        if (!performance.memory) {
            return { healthy: true, note: 'Memory API not available' };
        }

        const memoryUsage = performance.memory.usedJSHeapSize;
        const memoryLimit = performance.memory.jsHeapSizeLimit;
        const usagePercentage = (memoryUsage / memoryLimit) * 100;

        return {
            healthy: memoryUsage < this.performanceThresholds.memoryUsage,
            usage: memoryUsage,
            limit: memoryLimit,
            usagePercentage: usagePercentage.toFixed(1),
            threshold: this.performanceThresholds.memoryUsage
        };
    }

    // Check analytics system health
    checkAnalyticsHealth() {
        if (!window.analyticsTracker) {
            return { healthy: false, error: 'Analytics tracker not available' };
        }

        const status = window.analyticsTracker.getStatus();
        const summary = window.analyticsTracker.getAnalyticsSummary();

        return {
            healthy: status.enabled && status.eventCount < 1000, // Prevent queue overflow
            enabled: status.enabled,
            eventCount: status.eventCount,
            sessionDuration: summary.sessionDuration,
            performanceMetricsCount: status.performanceMetricsCount
        };
    }

    // Monitor system resources
    monitorSystemResources() {
        if (performance.memory && window.analyticsTracker) {
            const memoryUsage = performance.memory.usedJSHeapSize;
            window.analyticsTracker.trackResourceUsage('memory', memoryUsage);
        }

        // Monitor network connectivity
        if (navigator.onLine !== undefined) {
            window.analyticsTracker?.trackResourceUsage('network_status', navigator.onLine ? 1 : 0);
        }

        // Monitor page visibility
        if (document.visibilityState) {
            window.analyticsTracker?.trackResourceUsage('page_visibility', 
                document.visibilityState === 'visible' ? 1 : 0);
        }
    }

    // Create monitoring alert
    createAlert(type, data) {
        const alert = {
            id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type,
            timestamp: Date.now(),
            severity: data.severity || 'medium',
            data
        };

        this.alerts.push(alert);

        // Keep only last 20 alerts
        if (this.alerts.length > 20) {
            this.alerts = this.alerts.slice(-20);
        }

        // Log high severity alerts
        if (alert.severity === 'high') {
            console.warn('Real-time Monitor Alert:', alert);
        }

        // Track alert with analytics
        if (window.analyticsTracker) {
            window.analyticsTracker.trackError(new Error(`Monitor Alert: ${type}`), {
                component: 'RealTimeMonitor',
                alertData: data
            });
        }

        // Send alert to dashboard if configured
        this.sendAlertToDashboard(alert);
    }

    // Send alert to monitoring dashboard
    async sendAlertToDashboard(alert) {
        try {
            await fetch('/api/monitoring/alerts', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    alert,
                    timestamp: Date.now(),
                    source: 'extension'
                })
            });
        } catch (error) {
            console.warn('Failed to send alert to dashboard:', error);
        }
    }

    // Get current monitoring status
    getMonitoringStatus() {
        const latestHealthCheck = this.healthChecks.size > 0 
            ? Array.from(this.healthChecks.values()).pop()
            : null;

        return {
            isActive: this.isActive,
            alertCount: this.alerts.length,
            recentAlerts: this.alerts.filter(alert => 
                Date.now() - alert.timestamp < 60 * 60 * 1000 // Last hour
            ).length,
            healthStatus: latestHealthCheck?.overall || 'unknown',
            lastHealthCheck: latestHealthCheck?.timestamp,
            thresholds: this.performanceThresholds
        };
    }

    // Get recent alerts
    getRecentAlerts(severity = null, limit = 10) {
        let alerts = [...this.alerts].reverse(); // Most recent first
        
        if (severity) {
            alerts = alerts.filter(alert => alert.severity === severity);
        }
        
        return alerts.slice(0, limit);
    }

    // Get health check history
    getHealthHistory(limit = 10) {
        const history = Array.from(this.healthChecks.entries())
            .sort(([a], [b]) => b - a) // Most recent first
            .slice(0, limit)
            .map(([timestamp, status]) => ({ timestamp, ...status }));
        
        return history;
    }

    // Update performance thresholds
    updateThresholds(newThresholds) {
        this.performanceThresholds = { ...this.performanceThresholds, ...newThresholds };
        
        // Track threshold changes
        if (window.analyticsTracker) {
            window.analyticsTracker.trackFeatureUsage('threshold_update', 'updated', {
                updatedThresholds: Object.keys(newThresholds)
            });
        }
    }
}

// Create global instance
window.realTimeMonitor = new RealTimeMonitor();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = RealTimeMonitor;
}