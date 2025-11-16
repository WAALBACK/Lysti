/**
 * Security Monitor Service
 *
 * Provides security monitoring, audit logging, and abuse prevention
 * for the VendorCentre AI Recommendations extension.
 */

class SecurityMonitor {
    constructor() {
        this.auditLogKey = 'securityAuditLog';
        this.rateLimitKey = 'rateLimitData';
        this.maxLogEntries = 1000;
        this.maxLogsPerHour = 100;
        this.suspiciousPatterns = {
            rapidRequests: { threshold: 50, window: 60000 }, // 50 requests per minute
            largePayloads: { threshold: 1024 * 1024 }, // 1MB
            unusualHours: { start: 2, end: 6 }, // 2 AM to 6 AM
            repeatedFailures: { threshold: 10, window: 300000 } // 10 failures in 5 minutes
        };
        this.initialized = false;
    }

    /**
     * Initialize security monitor
     */
    async initialize() {
        if (this.initialized) return;

        try {
            await this.cleanOldLogs();
            this.initialized = true;
            console.log('SecurityMonitor initialized');
        } catch (error) {
            console.error('Failed to initialize SecurityMonitor:', error);
        }
    }

    /**
     * Log security event
     */
    async logSecurityEvent(eventType, details, severity = 'info') {
        try {
            await this.initialize();

            const event = {
                timestamp: Date.now(),
                type: eventType,
                severity: severity,
                details: this.sanitizeLogDetails(details),
                userAgent: navigator.userAgent,
                url: window.location.href,
                sessionId: await this.getSessionId()
            };

            // Check for suspicious activity
            await this.checkForSuspiciousActivity(event);

            // Store the event
            await this.storeAuditEvent(event);

            // Log to console for development
            console.log(`[SECURITY ${severity.toUpperCase()}]`, eventType, details);

        } catch (error) {
            console.error('Error logging security event:', error);
        }
    }

    /**
     * Log API call for audit
     */
    async logAPICall(endpoint, method, status, responseTime, requestSize = 0) {
        const details = {
            endpoint: this.maskSensitiveEndpoint(endpoint),
            method: method,
            status: status,
            responseTime: responseTime,
            requestSize: requestSize,
            timestamp: Date.now()
        };

        const severity = status >= 400 ? 'warning' : 'info';
        await this.logSecurityEvent('api_call', details, severity);
    }

    /**
     * Log user interaction
     */
    async logUserInteraction(action, element, additionalData = {}) {
        const details = {
            action: action,
            element: element,
            ...additionalData
        };

        await this.logSecurityEvent('user_interaction', details, 'info');
    }

    /**
     * Check rate limiting
     */
    async checkRateLimit(userId = 'anonymous', action = 'general') {
        try {
            const rateLimitData = await this.getRateLimitData();
            const key = `${userId}_${action}`;
            const now = Date.now();
            const windowStart = now - 3600000; // 1 hour window

            // Initialize if not exists
            if (!rateLimitData[key]) {
                rateLimitData[key] = [];
            }

            // Clean old entries
            rateLimitData[key] = rateLimitData[key].filter(timestamp => timestamp > windowStart);

            // Check limit
            if (rateLimitData[key].length >= this.maxLogsPerHour) {
                await this.logSecurityEvent('rate_limit_exceeded', {
                    userId: userId,
                    action: action,
                    count: rateLimitData[key].length
                }, 'warning');

                return { allowed: false, remainingTime: 3600000 - (now - rateLimitData[key][0]) };
            }

            // Add current request
            rateLimitData[key].push(now);
            await this.storeRateLimitData(rateLimitData);

            return { allowed: true, remaining: this.maxLogsPerHour - rateLimitData[key].length };

        } catch (error) {
            console.error('Error checking rate limit:', error);
            return { allowed: true }; // Allow on error to avoid blocking legitimate users
        }
    }

    /**
     * Detect and prevent abuse
     */
    async detectAbuse(userId = 'anonymous', action = 'general', data = {}) {
        const issues = [];

        // Check payload size
        if (data.payloadSize > this.suspiciousPatterns.largePayloads.threshold) {
            issues.push('large_payload');
        }

        // Check for unusual timing
        const hour = new Date().getHours();
        if (hour >= this.suspiciousPatterns.unusualHours.start &&
            hour < this.suspiciousPatterns.unusualHours.end) {
            issues.push('unusual_hours');
        }

        // Check for rapid requests
        const rateCheck = await this.checkRateLimit(userId, action);
        if (!rateCheck.allowed) {
            issues.push('rate_limit_exceeded');
        }

        // Check for repeated failures
        if (data.status >= 400) {
            const failureCheck = await this.checkRepeatedFailures(userId);
            if (!failureCheck.allowed) {
                issues.push('repeated_failures');
            }
        }

        if (issues.length > 0) {
            await this.logSecurityEvent('abuse_detected', {
                userId: userId,
                action: action,
                issues: issues,
                data: data
            }, 'error');

            return { blocked: true, reasons: issues };
        }

        return { blocked: false };
    }

    /**
     * Check for repeated failures
     */
    async checkRepeatedFailures(userId) {
        try {
            const logs = await this.getAuditLogs();
            const now = Date.now();
            const window = this.suspiciousPatterns.repeatedFailures.window;

            const recentFailures = logs.filter(log =>
                log.type === 'api_call' &&
                log.details.status >= 400 &&
                (now - log.timestamp) < window
            );

            return {
                allowed: recentFailures.length < this.suspiciousPatterns.repeatedFailures.threshold,
                count: recentFailures.length
            };
        } catch (error) {
            console.error('Error checking repeated failures:', error);
            return { allowed: true };
        }
    }

    /**
     * Check for suspicious activity patterns
     */
    async checkForSuspiciousActivity(event) {
        // Implement pattern detection logic here
        const suspiciousIndicators = [];

        // Check for rapid API calls
        if (event.type === 'api_call') {
            const rapidCheck = await this.checkRapidRequests();
            if (!rapidCheck.allowed) {
                suspiciousIndicators.push('rapid_requests');
            }
        }

        // Check for unusual user agent patterns
        if (this.isSuspiciousUserAgent(event.userAgent)) {
            suspiciousIndicators.push('suspicious_user_agent');
        }

        // Check for unusual URL patterns
        if (this.isSuspiciousURL(event.url)) {
            suspiciousIndicators.push('suspicious_url');
        }

        if (suspiciousIndicators.length > 0) {
            await this.logSecurityEvent('suspicious_activity', {
                indicators: suspiciousIndicators,
                originalEvent: event
            }, 'warning');
        }
    }

    /**
     * Check for rapid requests
     */
    async checkRapidRequests() {
        try {
            const logs = await this.getAuditLogs();
            const now = Date.now();
            const window = this.suspiciousPatterns.rapidRequests.window;

            const recentRequests = logs.filter(log =>
                log.type === 'api_call' &&
                (now - log.timestamp) < window
            );

            return {
                allowed: recentRequests.length < this.suspiciousPatterns.rapidRequests.threshold,
                count: recentRequests.length
            };
        } catch (error) {
            console.error('Error checking rapid requests:', error);
            return { allowed: true };
        }
    }

    /**
     * Check if user agent looks suspicious
     */
    isSuspiciousUserAgent(userAgent) {
        if (!userAgent) return false;

        const suspiciousPatterns = [
            /bot/i,
            /crawler/i,
            /spider/i,
            /scraper/i,
            /headless/i
        ];

        return suspiciousPatterns.some(pattern => pattern.test(userAgent));
    }

    /**
     * Check if URL looks suspicious
     */
    isSuspiciousURL(url) {
        if (!url) return false;

        // Check for non-HTTPS in production
        if (!url.startsWith('https://') && !url.startsWith('http://localhost')) {
            return true;
        }

        return false;
    }

    /**
     * Sanitize log details to prevent sensitive data leakage
     */
    sanitizeLogDetails(details) {
        const sanitized = { ...details };

        // Remove or mask sensitive fields
        const sensitiveFields = ['password', 'token', 'key', 'secret', 'auth'];
        sensitiveFields.forEach(field => {
            if (sanitized[field]) {
                sanitized[field] = '[REDACTED]';
            }
        });

        // Mask sensitive endpoint data
        if (sanitized.endpoint) {
            sanitized.endpoint = this.maskSensitiveEndpoint(sanitized.endpoint);
        }

        return sanitized;
    }

    /**
     * Mask sensitive parts of endpoints
     */
    maskSensitiveEndpoint(endpoint) {
        // Mask API keys, tokens, etc. in URLs
        return endpoint.replace(/([?&])(token|key|auth)=[^&]*/gi, '$1$2=[MASKED]');
    }

    /**
     * Store audit event
     */
    async storeAuditEvent(event) {
        try {
            const logs = await this.getAuditLogs();
            logs.push(event);

            // Keep only recent logs
            if (logs.length > this.maxLogEntries) {
                logs.splice(0, logs.length - this.maxLogEntries);
            }

            await chrome.storage.local.set({ [this.auditLogKey]: logs });
        } catch (error) {
            console.error('Error storing audit event:', error);
        }
    }

    /**
     * Get audit logs
     */
    async getAuditLogs() {
        try {
            const result = await chrome.storage.local.get([this.auditLogKey]);
            return result[this.auditLogKey] || [];
        } catch (error) {
            console.error('Error getting audit logs:', error);
            return [];
        }
    }

    /**
     * Store rate limit data
     */
    async storeRateLimitData(data) {
        try {
            await chrome.storage.local.set({ [this.rateLimitKey]: data });
        } catch (error) {
            console.error('Error storing rate limit data:', error);
        }
    }

    /**
     * Get rate limit data
     */
    async getRateLimitData() {
        try {
            const result = await chrome.storage.local.get([this.rateLimitKey]);
            return result[this.rateLimitKey] || {};
        } catch (error) {
            console.error('Error getting rate limit data:', error);
            return {};
        }
    }

    /**
     * Clean old logs and data
     */
    async cleanOldLogs() {
        try {
            const logs = await this.getAuditLogs();
            const rateData = await this.getRateLimitData();
            const now = Date.now();
            const maxAge = 7 * 24 * 60 * 60 * 1000; // 7 days

            // Clean old audit logs
            const recentLogs = logs.filter(log => (now - log.timestamp) < maxAge);

            // Clean old rate limit data
            const cleanRateData = {};
            Object.keys(rateData).forEach(key => {
                cleanRateData[key] = rateData[key].filter(timestamp => (now - timestamp) < maxAge);
                if (cleanRateData[key].length === 0) {
                    delete cleanRateData[key];
                }
            });

            await chrome.storage.local.set({
                [this.auditLogKey]: recentLogs,
                [this.rateLimitKey]: cleanRateData
            });

            console.log(`Cleaned old logs: ${logs.length - recentLogs.length} audit entries removed`);
        } catch (error) {
            console.error('Error cleaning old logs:', error);
        }
    }

    /**
     * Get session ID for tracking
     */
    async getSessionId() {
        try {
            const result = await chrome.storage.session.get(['sessionId']);
            if (result.sessionId) {
                return result.sessionId;
            }

            // Generate new session ID
            const sessionId = this.generateSessionId();
            await chrome.storage.session.set({ sessionId: sessionId });
            return sessionId;
        } catch (error) {
            console.error('Error getting session ID:', error);
            return 'unknown';
        }
    }

    /**
     * Generate unique session ID
     */
    generateSessionId() {
        return 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    /**
     * Export security report
     */
    async exportSecurityReport() {
        try {
            const logs = await this.getAuditLogs();
            const rateData = await this.getRateLimitData();

            const report = {
                generatedAt: new Date().toISOString(),
                totalLogs: logs.length,
                logsByType: this.groupLogsByType(logs),
                logsBySeverity: this.groupLogsBySeverity(logs),
                rateLimitData: rateData,
                summary: this.generateSecuritySummary(logs)
            };

            console.log('Security Report:', report);
            return report;
        } catch (error) {
            console.error('Error exporting security report:', error);
            return null;
        }
    }

    /**
     * Group logs by type
     */
    groupLogsByType(logs) {
        const groups = {};
        logs.forEach(log => {
            groups[log.type] = (groups[log.type] || 0) + 1;
        });
        return groups;
    }

    /**
     * Group logs by severity
     */
    groupLogsBySeverity(logs) {
        const groups = {};
        logs.forEach(log => {
            groups[log.severity] = (groups[log.severity] || 0) + 1;
        });
        return groups;
    }

    /**
     * Generate security summary
     */
    generateSecuritySummary(logs) {
        const now = Date.now();
        const last24h = logs.filter(log => (now - log.timestamp) < 24 * 60 * 60 * 1000);
        const errors = logs.filter(log => log.severity === 'error');
        const warnings = logs.filter(log => log.severity === 'warning');

        return {
            totalEvents: logs.length,
            eventsLast24h: last24h.length,
            errorCount: errors.length,
            warningCount: warnings.length,
            mostCommonEvent: this.getMostCommonEvent(logs)
        };
    }

    /**
     * Get most common event type
     */
    getMostCommonEvent(logs) {
        const typeCount = {};
        logs.forEach(log => {
            typeCount[log.type] = (typeCount[log.type] || 0) + 1;
        });

        let maxType = null;
        let maxCount = 0;
        Object.entries(typeCount).forEach(([type, count]) => {
            if (count > maxCount) {
                maxCount = count;
                maxType = type;
            }
        });

        return { type: maxType, count: maxCount };
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SecurityMonitor;
} else if (typeof window !== 'undefined') {
    window.SecurityMonitor = SecurityMonitor;
}