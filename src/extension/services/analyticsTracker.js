/**
 * Analytics Tracker for AI Recommendations System
 * Tracks user interactions, performance metrics, and system usage
 */

class AnalyticsTracker {
    constructor() {
        this.sessionId = this.generateSessionId();
        this.events = [];
        this.performanceMetrics = new Map();
        this.errorCounts = new Map();
        this.isEnabled = true;
        
        this.initializeTracker();
    }

    initializeTracker() {
        // Check user privacy preferences
        chrome.storage.sync.get(['analyticsEnabled'], (result) => {
            this.isEnabled = result.analyticsEnabled !== false; // Default to enabled
        });

        // Batch send events every 30 seconds
        setInterval(() => {
            this.flushEvents();
        }, 30000);

        // Send events before page unload
        window.addEventListener('beforeunload', () => {
            this.flushEvents();
        });
    }

    generateSessionId() {
        return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    }

    // Track dropdown interactions
    trackDropdownOpen(fieldType, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('dropdown_open', {
            fieldType,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            url: window.location.href,
            ...context
        });
    }

    trackDropdownClose(fieldType, duration, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('dropdown_close', {
            fieldType,
            duration,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });
    }

    trackSuggestionSelect(fieldType, suggestion, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('suggestion_select', {
            fieldType,
            suggestionId: suggestion.id,
            confidence: suggestion.confidence,
            reasoning: suggestion.reasoning ? 'provided' : 'none',
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });
    }

    trackRecommendationApply(fieldType, suggestion, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('recommendation_apply', {
            fieldType,
            suggestionId: suggestion.id,
            confidence: suggestion.confidence,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            success: true,
            ...context
        });
    }

    trackRecommendationReject(fieldType, suggestion, reason, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('recommendation_reject', {
            fieldType,
            suggestionId: suggestion.id,
            confidence: suggestion.confidence,
            reason,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });
    }

    // Track performance metrics
    trackPerformance(metric, value, context = {}) {
        if (!this.isEnabled) return;

        const key = `${metric}_${context.fieldType || 'general'}`;
        
        if (!this.performanceMetrics.has(key)) {
            this.performanceMetrics.set(key, []);
        }
        
        this.performanceMetrics.get(key).push({
            value,
            timestamp: Date.now(),
            ...context
        });

        // Also add as event for detailed tracking
        this.addEvent('performance_metric', {
            metric,
            value,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });
    }

    // Track API response times
    trackAPIResponse(endpoint, responseTime, success, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('api_response', {
            endpoint,
            responseTime,
            success,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });

        this.trackPerformance('api_response_time', responseTime, { endpoint });
    }

    // Track errors
    trackError(error, context = {}) {
        if (!this.isEnabled) return;

        const errorType = error.name || 'UnknownError';
        const errorKey = `${errorType}_${context.component || 'unknown'}`;
        
        this.errorCounts.set(errorKey, (this.errorCounts.get(errorKey) || 0) + 1);

        this.addEvent('error', {
            errorType,
            errorMessage: error.message,
            component: context.component,
            action: context.action,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            stack: error.stack ? 'available' : 'none',
            ...context
        });
    }

    // Track user satisfaction
    trackUserFeedback(fieldType, rating, feedback, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('user_feedback', {
            fieldType,
            rating,
            feedback: feedback ? 'provided' : 'none',
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });
    }

    // Track feature usage
    trackFeatureUsage(feature, action, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('feature_usage', {
            feature,
            action,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });
    }

    // Track database query performance
    trackDatabaseQuery(queryType, responseTime, resultCount, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('database_query', {
            queryType,
            responseTime,
            resultCount,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            success: context.success !== false,
            cacheHit: context.cacheHit || false,
            queryComplexity: context.queryComplexity || 'simple',
            ...context
        });

        this.trackPerformance('db_query_time', responseTime, { queryType });
        
        // Track query efficiency metrics
        if (resultCount !== undefined) {
            this.trackPerformance('db_result_count', resultCount, { queryType });
            
            // Calculate efficiency score (results per ms)
            const efficiency = resultCount / Math.max(responseTime, 1);
            this.trackPerformance('db_query_efficiency', efficiency, { queryType });
        }
    }

    // Track cache performance
    trackCachePerformance(cacheType, operation, hit, responseTime, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('cache_performance', {
            cacheType,
            operation,
            hit,
            responseTime,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });

        this.trackPerformance('cache_response_time', responseTime, { cacheType, operation });
        
        // Track cache hit rates
        const hitRateKey = `cache_hit_rate_${cacheType}`;
        if (!this.performanceMetrics.has(hitRateKey)) {
            this.performanceMetrics.set(hitRateKey, []);
        }
        this.performanceMetrics.get(hitRateKey).push({
            value: hit ? 1 : 0,
            timestamp: Date.now(),
            ...context
        });
    }

    // Track user satisfaction with specific recommendations
    trackRecommendationSatisfaction(fieldType, suggestionId, satisfactionScore, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('recommendation_satisfaction', {
            fieldType,
            suggestionId,
            satisfactionScore,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });
    }

    // Track system resource usage
    trackResourceUsage(resourceType, usage, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('resource_usage', {
            resourceType,
            usage,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });

        this.trackPerformance(`resource_${resourceType}`, usage, context);
    }

    // Track A/B test participation and outcomes
    trackABTest(testName, variant, outcome, context = {}) {
        if (!this.isEnabled) return;

        this.addEvent('ab_test', {
            testName,
            variant,
            outcome,
            timestamp: Date.now(),
            sessionId: this.sessionId,
            ...context
        });
    }

    // Add event to queue
    addEvent(eventType, data) {
        this.events.push({
            type: eventType,
            data,
            timestamp: Date.now()
        });

        // Limit queue size
        if (this.events.length > 100) {
            this.events = this.events.slice(-50);
        }
    }

    // Get analytics summary
    getAnalyticsSummary() {
        const summary = {
            sessionId: this.sessionId,
            totalEvents: this.events.length,
            eventTypes: {},
            performanceMetrics: {},
            errorCounts: Object.fromEntries(this.errorCounts),
            sessionDuration: Date.now() - parseInt(this.sessionId.split('_')[1])
        };

        // Count event types
        this.events.forEach(event => {
            summary.eventTypes[event.type] = (summary.eventTypes[event.type] || 0) + 1;
        });

        // Calculate performance averages
        this.performanceMetrics.forEach((values, key) => {
            const average = values.reduce((sum, item) => sum + item.value, 0) / values.length;
            const min = Math.min(...values.map(item => item.value));
            const max = Math.max(...values.map(item => item.value));
            
            summary.performanceMetrics[key] = {
                average: Math.round(average),
                min,
                max,
                count: values.length
            };
        });

        return summary;
    }

    // Send events to analytics endpoint
    async flushEvents() {
        if (!this.isEnabled || this.events.length === 0) return;

        const eventsToSend = [...this.events];
        this.events = [];

        try {
            const response = await fetch('/api/analytics/ai-recommendations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    sessionId: this.sessionId,
                    events: eventsToSend,
                    summary: this.getAnalyticsSummary()
                })
            });

            if (!response.ok) {
                console.warn('Failed to send analytics data:', response.statusText);
                // Re-add events to queue for retry
                this.events.unshift(...eventsToSend);
            }
        } catch (error) {
            console.warn('Analytics tracking error:', error);
            // Re-add events to queue for retry
            this.events.unshift(...eventsToSend);
        }
    }

    // Enable/disable analytics
    setEnabled(enabled) {
        this.isEnabled = enabled;
        chrome.storage.sync.set({ analyticsEnabled: enabled });
        
        if (!enabled) {
            this.events = [];
            this.performanceMetrics.clear();
            this.errorCounts.clear();
        }
    }

    // Get current status
    getStatus() {
        return {
            enabled: this.isEnabled,
            sessionId: this.sessionId,
            eventCount: this.events.length,
            performanceMetricsCount: this.performanceMetrics.size,
            errorCount: Array.from(this.errorCounts.values()).reduce((sum, count) => sum + count, 0)
        };
    }
}

// Create global instance
window.analyticsTracker = new AnalyticsTracker();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = AnalyticsTracker;
}