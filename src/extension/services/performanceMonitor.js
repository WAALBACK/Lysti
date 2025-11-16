/**
 * Performance Monitor for AI Recommendations System
 * Monitors system performance, response times, and resource usage
 */

class PerformanceMonitor {
    constructor() {
        this.metrics = new Map();
        this.thresholds = {
            apiResponseTime: 2000, // 2 seconds
            dropdownRenderTime: 100, // 100ms
            fieldDetectionTime: 500, // 500ms
            memoryUsage: 50 * 1024 * 1024, // 50MB
            errorRate: 0.05 // 5%
        };
        
        this.alerts = [];
        this.isMonitoring = true;
        
        this.initializeMonitoring();
    }

    initializeMonitoring() {
        // Monitor memory usage every 30 seconds
        setInterval(() => {
            this.checkMemoryUsage();
        }, 30000);

        // Monitor error rates every minute
        setInterval(() => {
            this.checkErrorRates();
        }, 60000);

        // Clean up old metrics every 5 minutes
        setInterval(() => {
            this.cleanupOldMetrics();
        }, 300000);
    }

    // Start timing an operation
    startTiming(operation, context = {}) {
        const timingId = `${operation}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        this.metrics.set(timingId, {
            operation,
            startTime: performance.now(),
            context,
            timestamp: Date.now()
        });

        return timingId;
    }

    // End timing and record metric
    endTiming(timingId, success = true, additionalData = {}) {
        const metric = this.metrics.get(timingId);
        if (!metric) {
            console.warn('Performance Monitor: Invalid timing ID:', timingId);
            return null;
        }

        const endTime = performance.now();
        const duration = endTime - metric.startTime;

        const result = {
            operation: metric.operation,
            duration,
            success,
            timestamp: metric.timestamp,
            context: metric.context,
            ...additionalData
        };

        // Store the result
        const operationKey = `timing_${metric.operation}`;
        if (!this.metrics.has(operationKey)) {
            this.metrics.set(operationKey, []);
        }
        
        this.metrics.get(operationKey).push(result);

        // Check against thresholds
        this.checkPerformanceThreshold(metric.operation, duration);

        // Track with analytics
        if (window.analyticsTracker) {
            window.analyticsTracker.trackPerformance(metric.operation, duration, {
                success,
                ...metric.context,
                ...additionalData
            });
        }

        // Clean up timing record
        this.metrics.delete(timingId);

        return result;
    }

    // Monitor API call performance
    monitorAPICall(endpoint, promise) {
        const timingId = this.startTiming('api_call', { endpoint });
        const startTime = Date.now();

        return promise
            .then(response => {
                const responseTime = Date.now() - startTime;
                this.endTiming(timingId, true, { 
                    endpoint, 
                    responseTime,
                    status: response.status || 'unknown'
                });

                // Track API-specific metrics
                this.trackAPIMetrics(endpoint, responseTime, true);

                return response;
            })
            .catch(error => {
                const responseTime = Date.now() - startTime;
                this.endTiming(timingId, false, { 
                    endpoint, 
                    responseTime,
                    error: error.message
                });

                // Track API-specific metrics
                this.trackAPIMetrics(endpoint, responseTime, false);

                throw error;
            });
    }

    // Monitor dropdown rendering performance
    monitorDropdownRender(fieldType, renderFunction) {
        const timingId = this.startTiming('dropdown_render', { fieldType });

        try {
            const result = renderFunction();
            
            // Handle both sync and async render functions
            if (result && typeof result.then === 'function') {
                return result
                    .then(res => {
                        this.endTiming(timingId, true, { fieldType });
                        return res;
                    })
                    .catch(error => {
                        this.endTiming(timingId, false, { fieldType, error: error.message });
                        throw error;
                    });
            } else {
                this.endTiming(timingId, true, { fieldType });
                return result;
            }
        } catch (error) {
            this.endTiming(timingId, false, { fieldType, error: error.message });
            throw error;
        }
    }

    // Monitor field detection performance
    monitorFieldDetection(detectionFunction) {
        const timingId = this.startTiming('field_detection');

        try {
            const result = detectionFunction();
            
            if (result && typeof result.then === 'function') {
                return result
                    .then(fields => {
                        this.endTiming(timingId, true, { fieldsFound: fields ? fields.length : 0 });
                        return fields;
                    })
                    .catch(error => {
                        this.endTiming(timingId, false, { error: error.message });
                        throw error;
                    });
            } else {
                this.endTiming(timingId, true, { fieldsFound: result ? result.length : 0 });
                return result;
            }
        } catch (error) {
            this.endTiming(timingId, false, { error: error.message });
            throw error;
        }
    }

    // Track API-specific metrics
    trackAPIMetrics(endpoint, responseTime, success) {
        const key = `api_${endpoint.replace(/[^a-zA-Z0-9]/g, '_')}`;
        
        if (!this.metrics.has(key)) {
            this.metrics.set(key, {
                totalCalls: 0,
                successfulCalls: 0,
                totalResponseTime: 0,
                minResponseTime: Infinity,
                maxResponseTime: 0,
                recentCalls: []
            });
        }

        const apiMetrics = this.metrics.get(key);
        apiMetrics.totalCalls++;
        if (success) apiMetrics.successfulCalls++;
        
        apiMetrics.totalResponseTime += responseTime;
        apiMetrics.minResponseTime = Math.min(apiMetrics.minResponseTime, responseTime);
        apiMetrics.maxResponseTime = Math.max(apiMetrics.maxResponseTime, responseTime);
        
        // Keep recent calls for trend analysis
        apiMetrics.recentCalls.push({
            timestamp: Date.now(),
            responseTime,
            success
        });

        // Keep only last 100 calls
        if (apiMetrics.recentCalls.length > 100) {
            apiMetrics.recentCalls = apiMetrics.recentCalls.slice(-100);
        }
    }

    // Check performance against thresholds
    checkPerformanceThreshold(operation, duration) {
        const threshold = this.thresholds[`${operation}Time`] || this.thresholds.apiResponseTime;
        
        if (duration > threshold) {
            this.createAlert('performance_threshold_exceeded', {
                operation,
                duration,
                threshold,
                severity: duration > threshold * 2 ? 'high' : 'medium'
            });
        }
    }

    // Check memory usage
    checkMemoryUsage() {
        if (performance.memory) {
            const memoryUsage = performance.memory.usedJSHeapSize;
            
            if (memoryUsage > this.thresholds.memoryUsage) {
                this.createAlert('high_memory_usage', {
                    currentUsage: memoryUsage,
                    threshold: this.thresholds.memoryUsage,
                    severity: memoryUsage > this.thresholds.memoryUsage * 1.5 ? 'high' : 'medium'
                });
            }

            // Track memory usage
            if (window.analyticsTracker) {
                window.analyticsTracker.trackPerformance('memory_usage', memoryUsage);
            }
        }
    }

    // Check error rates
    checkErrorRates() {
        const now = Date.now();
        const oneHourAgo = now - (60 * 60 * 1000);

        let totalOperations = 0;
        let failedOperations = 0;

        // Check timing operations
        for (const [key, operations] of this.metrics.entries()) {
            if (key.startsWith('timing_') && Array.isArray(operations)) {
                const recentOps = operations.filter(op => op.timestamp > oneHourAgo);
                totalOperations += recentOps.length;
                failedOperations += recentOps.filter(op => !op.success).length;
            }
        }

        if (totalOperations > 0) {
            const errorRate = failedOperations / totalOperations;
            
            if (errorRate > this.thresholds.errorRate) {
                this.createAlert('high_error_rate', {
                    errorRate,
                    threshold: this.thresholds.errorRate,
                    totalOperations,
                    failedOperations,
                    severity: errorRate > this.thresholds.errorRate * 2 ? 'high' : 'medium'
                });
            }
        }
    }

    // Create performance alert
    createAlert(type, data) {
        const alert = {
            id: `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            type,
            timestamp: Date.now(),
            severity: data.severity || 'medium',
            data
        };

        this.alerts.push(alert);

        // Keep only last 50 alerts
        if (this.alerts.length > 50) {
            this.alerts = this.alerts.slice(-50);
        }

        // Log high severity alerts
        if (alert.severity === 'high') {
            console.warn('Performance Alert:', alert);
        }

        // Track alert with analytics
        if (window.analyticsTracker) {
            window.analyticsTracker.trackError(new Error(`Performance Alert: ${type}`), {
                component: 'PerformanceMonitor',
                alertData: data
            });
        }
    }

    // Get performance summary
    getPerformanceSummary() {
        const summary = {
            timestamp: Date.now(),
            alerts: this.alerts.length,
            recentAlerts: this.alerts.filter(alert => 
                Date.now() - alert.timestamp < 60 * 60 * 1000
            ).length,
            metrics: {}
        };

        // Summarize timing metrics
        for (const [key, operations] of this.metrics.entries()) {
            if (key.startsWith('timing_') && Array.isArray(operations)) {
                const operationName = key.replace('timing_', '');
                const recentOps = operations.filter(op => 
                    Date.now() - op.timestamp < 60 * 60 * 1000
                );

                if (recentOps.length > 0) {
                    const durations = recentOps.map(op => op.duration);
                    const successRate = recentOps.filter(op => op.success).length / recentOps.length;

                    summary.metrics[operationName] = {
                        count: recentOps.length,
                        averageDuration: durations.reduce((sum, d) => sum + d, 0) / durations.length,
                        minDuration: Math.min(...durations),
                        maxDuration: Math.max(...durations),
                        successRate
                    };
                }
            }
        }

        // Add API metrics
        for (const [key, apiMetrics] of this.metrics.entries()) {
            if (key.startsWith('api_') && apiMetrics.totalCalls) {
                const apiName = key.replace('api_', '');
                summary.metrics[apiName] = {
                    totalCalls: apiMetrics.totalCalls,
                    successRate: apiMetrics.successfulCalls / apiMetrics.totalCalls,
                    averageResponseTime: apiMetrics.totalResponseTime / apiMetrics.totalCalls,
                    minResponseTime: apiMetrics.minResponseTime,
                    maxResponseTime: apiMetrics.maxResponseTime
                };
            }
        }

        return summary;
    }

    // Clean up old metrics
    cleanupOldMetrics() {
        const cutoff = Date.now() - (24 * 60 * 60 * 1000); // 24 hours

        for (const [key, operations] of this.metrics.entries()) {
            if (key.startsWith('timing_') && Array.isArray(operations)) {
                const filtered = operations.filter(op => op.timestamp > cutoff);
                if (filtered.length !== operations.length) {
                    this.metrics.set(key, filtered);
                }
            }
        }

        // Clean up old alerts
        this.alerts = this.alerts.filter(alert => 
            Date.now() - alert.timestamp < 24 * 60 * 60 * 1000
        );
    }

    // Get current alerts
    getAlerts(severity = null) {
        if (severity) {
            return this.alerts.filter(alert => alert.severity === severity);
        }
        return [...this.alerts];
    }

    // Clear alerts
    clearAlerts() {
        this.alerts = [];
    }

    // Enable/disable monitoring
    setMonitoring(enabled) {
        this.isMonitoring = enabled;
    }

    // Get monitoring status
    getStatus() {
        return {
            isMonitoring: this.isMonitoring,
            metricsCount: this.metrics.size,
            alertsCount: this.alerts.length,
            memoryUsage: performance.memory ? performance.memory.usedJSHeapSize : null
        };
    }
}

// Create global instance
window.performanceMonitor = new PerformanceMonitor();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PerformanceMonitor;
}