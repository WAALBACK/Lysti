/**
 * Secure Data Handler Service
 *
 * Provides encryption, secure transmission, and data sanitization
 * for all API communications and sensitive data handling.
 */

class SecureDataHandler {
    constructor() {
        this.encryptionKey = null;
        this.initialized = false;
        this.sanitizationRules = {
            // Remove potentially dangerous characters and patterns
            dangerous: /[<>'"&\\]/g,
            // Remove script tags and event handlers
            scripts: /<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi,
            // Remove javascript: urls
            javascriptUrls: /javascript:/gi,
            // Remove data: urls that might contain scripts
            dataUrls: /data:text\/html/gi
        };
    }

    /**
     * Initialize the secure data handler
     */
    async initialize() {
        if (this.initialized) return;

        try {
            // Generate or retrieve encryption key
            this.encryptionKey = await this.getOrCreateEncryptionKey();
            this.initialized = true;
            console.log('SecureDataHandler initialized successfully');
        } catch (error) {
            console.error('Failed to initialize SecureDataHandler:', error);
            throw error;
        }
    }

    /**
     * Get or create encryption key using Web Crypto API
     */
    async getOrCreateEncryptionKey() {
        try {
            // Try to get existing key from storage
            const storedKey = await this.getStoredKey();
            if (storedKey) {
                return storedKey;
            }

            // Generate new key
            const key = await crypto.subtle.generateKey(
                {
                    name: 'AES-GCM',
                    length: 256
                },
                true, // extractable
                ['encrypt', 'decrypt']
            );

            // Store the key securely
            await this.storeKey(key);

            return key;
        } catch (error) {
            console.error('Error creating encryption key:', error);
            throw error;
        }
    }

    /**
     * Get stored encryption key
     */
    async getStoredKey() {
        try {
            const result = await chrome.storage.local.get(['encryptionKey']);
            if (result.encryptionKey) {
                // Import the key from stored data
                const keyData = this.base64ToArrayBuffer(result.encryptionKey);
                return await crypto.subtle.importKey(
                    'raw',
                    keyData,
                    'AES-GCM',
                    true,
                    ['encrypt', 'decrypt']
                );
            }
            return null;
        } catch (error) {
            console.warn('Error retrieving stored key:', error);
            return null;
        }
    }

    /**
     * Store encryption key securely
     */
    async storeKey(key) {
        try {
            const exportedKey = await crypto.subtle.exportKey('raw', key);
            const keyString = this.arrayBufferToBase64(exportedKey);
            await chrome.storage.local.set({ encryptionKey: keyString });
        } catch (error) {
            console.error('Error storing encryption key:', error);
            throw error;
        }
    }

    /**
     * Encrypt sensitive data before transmission
     */
    async encryptData(data) {
        await this.initialize();

        try {
            const encoder = new TextEncoder();
            const dataBuffer = encoder.encode(JSON.stringify(data));

            const iv = crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV

            const encrypted = await crypto.subtle.encrypt(
                {
                    name: 'AES-GCM',
                    iv: iv
                },
                this.encryptionKey,
                dataBuffer
            );

            // Combine IV and encrypted data
            const combined = new Uint8Array(iv.length + encrypted.byteLength);
            combined.set(iv);
            combined.set(new Uint8Array(encrypted), iv.length);

            return this.arrayBufferToBase64(combined);
        } catch (error) {
            console.error('Error encrypting data:', error);
            throw error;
        }
    }

    /**
     * Decrypt received data
     */
    async decryptData(encryptedData) {
        await this.initialize();

        try {
            const combined = this.base64ToArrayBuffer(encryptedData);
            const iv = combined.slice(0, 12);
            const encrypted = combined.slice(12);

            const decrypted = await crypto.subtle.decrypt(
                {
                    name: 'AES-GCM',
                    iv: iv
                },
                this.encryptionKey,
                encrypted
            );

            const decoder = new TextDecoder();
            return JSON.parse(decoder.decode(decrypted));
        } catch (error) {
            console.error('Error decrypting data:', error);
            throw error;
        }
    }

    /**
     * Sanitize user input data
     */
    sanitizeInput(input) {
        if (typeof input !== 'string') {
            return input;
        }

        let sanitized = input;

        // Apply sanitization rules
        Object.values(this.sanitizationRules).forEach(rule => {
            sanitized = sanitized.replace(rule, '');
        });

        // Trim whitespace
        sanitized = sanitized.trim();

        // Limit length to prevent abuse
        if (sanitized.length > 10000) {
            sanitized = sanitized.substring(0, 10000) + '...';
        }

        return sanitized;
    }

    /**
     * Sanitize API response data
     */
    sanitizeResponse(response) {
        if (!response || typeof response !== 'object') {
            return response;
        }

        const sanitized = { ...response };

        // Sanitize string fields that might contain user-generated content
        const stringFields = ['title', 'description', 'name', 'content', 'message'];

        Object.keys(sanitized).forEach(key => {
            if (stringFields.includes(key) && typeof sanitized[key] === 'string') {
                sanitized[key] = this.sanitizeInput(sanitized[key]);
            } else if (Array.isArray(sanitized[key])) {
                // Sanitize arrays of strings
                sanitized[key] = sanitized[key].map(item =>
                    typeof item === 'string' ? this.sanitizeInput(item) : item
                );
            }
        });

        return sanitized;
    }

    /**
     * Make secure API request with authentication and encryption
     */
    async makeSecureRequest(endpoint, options = {}) {
        await this.initialize();

        try {
            const baseURL = this.getSecureBaseURL();
            const url = `${baseURL}${endpoint}`;

            // Get authentication token
            const authToken = await this.getAuthToken();

            // Prepare headers with security measures
            const secureHeaders = {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
                'X-Client-Version': chrome.runtime.getManifest().version,
                'X-Timestamp': Date.now().toString(),
                ...options.headers
            };

            if (authToken) {
                secureHeaders['Authorization'] = `Bearer ${authToken}`;
            }

            // Encrypt sensitive data in request body
            let requestBody = options.body;
            if (options.body && this.containsSensitiveData(options.body)) {
                const bodyData = JSON.parse(options.body);
                const encryptedData = await this.encryptData(bodyData);
                requestBody = JSON.stringify({ encryptedData });
                secureHeaders['X-Encrypted'] = 'true';
            }

            const secureOptions = {
                ...options,
                headers: secureHeaders,
                body: requestBody
            };

            console.log(`Making secure request to ${url}`);

            const response = await fetch(url, secureOptions);

            if (!response.ok) {
                throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const responseData = await response.json();

            // Decrypt response if it was encrypted
            if (response.headers.get('X-Encrypted') === 'true' && responseData.encryptedData) {
                const decryptedData = await this.decryptData(responseData.encryptedData);
                return this.sanitizeResponse(decryptedData);
            }

            return this.sanitizeResponse(responseData);

        } catch (error) {
            console.error('Secure request failed:', error);
            throw error;
        }
    }

    /**
     * Get secure base URL (HTTPS only)
     */
    getSecureBaseURL() {
        if (typeof window !== 'undefined' && window.location.hostname === 'localhost') {
            return 'http://localhost:3000'; // Allow HTTP for development
        }
        return 'https://your-dashboard-domain.com'; // Must be HTTPS in production
    }

    /**
     * Get authentication token from storage
     */
    async getAuthToken() {
        try {
            const result = await chrome.storage.local.get(['authToken']);
            return result.authToken || null;
        } catch (error) {
            console.warn('Error getting auth token:', error);
            return null;
        }
    }

    /**
     * Check if data contains sensitive information that should be encrypted
     */
    containsSensitiveData(data) {
        if (typeof data !== 'string') return false;

        const sensitivePatterns = [
            /password/i,
            /token/i,
            /secret/i,
            /key/i,
            /credit.?card/i,
            /ssn/i,
            /social.?security/i
        ];

        return sensitivePatterns.some(pattern => pattern.test(data));
    }

    /**
     * Utility: Convert ArrayBuffer to base64
     */
    arrayBufferToBase64(buffer) {
        const bytes = new Uint8Array(buffer);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return btoa(binary);
    }

    /**
     * Utility: Convert base64 to ArrayBuffer
     */
    base64ToArrayBuffer(base64) {
        const binary = atob(base64);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
        }
        return bytes.buffer;
    }

    /**
     * Clear stored encryption keys (for logout/security)
     */
    async clearStoredKeys() {
        try {
            await chrome.storage.local.remove(['encryptionKey', 'authToken']);
            this.encryptionKey = null;
            this.initialized = false;
            console.log('Stored keys cleared');
        } catch (error) {
            console.error('Error clearing stored keys:', error);
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = SecureDataHandler;
} else if (typeof window !== 'undefined') {
    window.SecureDataHandler = SecureDataHandler;
}