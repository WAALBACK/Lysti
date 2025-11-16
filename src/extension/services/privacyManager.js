/**
 * Privacy Manager Service
 *
 * Handles privacy controls, consent management, and user data protection
 * for the VendorCentre AI Recommendations extension.
 */

class PrivacyManager {
    constructor() {
        this.consentKey = 'privacyConsent';
        this.preferencesKey = 'privacyPreferences';
        this.consentVersion = '1.0';
        this.initialized = false;
    }

    /**
     * Initialize privacy manager
     */
    async initialize() {
        if (this.initialized) return;

        try {
            await this.checkAndUpdateConsent();
            this.initialized = true;
            console.log('PrivacyManager initialized');
        } catch (error) {
            console.error('Failed to initialize PrivacyManager:', error);
        }
    }

    /**
     * Check and update user consent status
     */
    async checkAndUpdateConsent() {
        const consent = await this.getStoredConsent();

        if (!consent || consent.version !== this.consentVersion) {
            // Need to show privacy notice
            await this.showPrivacyNotice();
        }
    }

    /**
     * Get stored consent information
     */
    async getStoredConsent() {
        try {
            const result = await chrome.storage.local.get([this.consentKey]);
            return result[this.consentKey] || null;
        } catch (error) {
            console.error('Error getting stored consent:', error);
            return null;
        }
    }

    /**
     * Store user consent
     */
    async storeConsent(consentData) {
        try {
            const consent = {
                granted: consentData.granted,
                timestamp: Date.now(),
                version: this.consentVersion,
                preferences: consentData.preferences || this.getDefaultPreferences()
            };

            await chrome.storage.local.set({ [this.consentKey]: consent });
            console.log('Privacy consent stored:', consent);
            return true;
        } catch (error) {
            console.error('Error storing consent:', error);
            return false;
        }
    }

    /**
     * Get default privacy preferences
     */
    getDefaultPreferences() {
        return {
            aiRecommendations: true,
            dataCollection: true,
            analytics: false,
            errorReporting: true,
            dataRetention: 365 // days
        };
    }

    /**
     * Get current privacy preferences
     */
    async getPrivacyPreferences() {
        try {
            const consent = await this.getStoredConsent();
            return consent ? consent.preferences : this.getDefaultPreferences();
        } catch (error) {
            console.error('Error getting privacy preferences:', error);
            return this.getDefaultPreferences();
        }
    }

    /**
     * Update specific privacy preferences
     */
    async updatePrivacyPreferences(updates) {
        try {
            const currentPrefs = await this.getPrivacyPreferences();
            const newPrefs = { ...currentPrefs, ...updates };

            const consent = await this.getStoredConsent();
            if (consent) {
                consent.preferences = newPrefs;
                await chrome.storage.local.set({ [this.consentKey]: consent });
            }

            console.log('Privacy preferences updated:', newPrefs);
            return true;
        } catch (error) {
            console.error('Error updating privacy preferences:', error);
            return false;
        }
    }

    /**
     * Check if user has consented to AI recommendations
     */
    async hasConsentedToAI() {
        const prefs = await this.getPrivacyPreferences();
        return prefs.aiRecommendations === true;
    }

    /**
     * Check if user has consented to data collection
     */
    async hasConsentedToDataCollection() {
        const prefs = await this.getPrivacyPreferences();
        return prefs.dataCollection === true;
    }

    /**
     * Opt out of AI recommendations
     */
    async optOutOfAI() {
        return await this.updatePrivacyPreferences({ aiRecommendations: false });
    }

    /**
     * Opt out of data collection
     */
    async optOutOfDataCollection() {
        return await this.updatePrivacyPreferences({ dataCollection: false });
    }

    /**
     * Show privacy notice to user
     */
    async showPrivacyNotice() {
        return new Promise((resolve) => {
            // Create privacy notice overlay
            const overlay = this.createPrivacyNoticeOverlay();

            // Handle user response
            const handleConsent = async (granted, preferences = null) => {
                await this.storeConsent({
                    granted,
                    preferences: preferences || this.getDefaultPreferences()
                });

                // Remove overlay
                document.body.removeChild(overlay);

                resolve(granted);
            };

            // Add event listeners
            overlay.querySelector('#accept-privacy').addEventListener('click', () => {
                const prefs = this.getPreferencesFromForm(overlay);
                handleConsent(true, prefs);
            });

            overlay.querySelector('#decline-privacy').addEventListener('click', () => {
                handleConsent(false);
            });

            // Add to page
            document.body.appendChild(overlay);
        });
    }

    /**
     * Create privacy notice overlay HTML
     */
    createPrivacyNoticeOverlay() {
        const overlay = document.createElement('div');
        overlay.id = 'privacy-notice-overlay';
        overlay.innerHTML = `
            <div id="privacy-notice-modal">
                <div id="privacy-notice-header">
                    <h2>Privacy Notice</h2>
                    <p>We value your privacy and want to be transparent about how we handle your data.</p>
                </div>

                <div id="privacy-notice-content">
                    <h3>What we collect:</h3>
                    <ul>
                        <li>Product information you enter in VendorCentre forms</li>
                        <li>Usage analytics to improve our service</li>
                        <li>Error reports to fix issues</li>
                    </ul>

                    <h3>How we use your data:</h3>
                    <ul>
                        <li>Generate AI-powered product recommendations</li>
                        <li>Analyze competitor data for pricing insights</li>
                        <li>Improve our extension's performance</li>
                    </ul>

                    <h3>Your privacy controls:</h3>
                    <div id="privacy-preferences">
                        <label>
                            <input type="checkbox" id="pref-ai" checked>
                            Enable AI recommendations
                        </label>
                        <label>
                            <input type="checkbox" id="pref-data" checked>
                            Allow data collection for improvements
                        </label>
                        <label>
                            <input type="checkbox" id="pref-analytics">
                            Share anonymous usage analytics
                        </label>
                        <label>
                            <input type="checkbox" id="pref-errors" checked>
                            Send error reports
                        </label>
                    </div>

                    <p><small>You can change these settings anytime in the extension options.</small></p>
                </div>

                <div id="privacy-notice-actions">
                    <button id="decline-privacy" class="privacy-btn privacy-btn-secondary">Decline</button>
                    <button id="accept-privacy" class="privacy-btn privacy-btn-primary">Accept & Continue</button>
                </div>
            </div>
        `;

        // Add styles
        const style = document.createElement('style');
        style.textContent = `
            #privacy-notice-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background: rgba(0, 0, 0, 0.7);
                z-index: 10000;
                display: flex;
                align-items: center;
                justify-content: center;
            }

            #privacy-notice-modal {
                background: white;
                border-radius: 8px;
                max-width: 500px;
                max-height: 80vh;
                overflow-y: auto;
                box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
            }

            #privacy-notice-header {
                padding: 20px;
                border-bottom: 1px solid #eee;
            }

            #privacy-notice-header h2 {
                margin: 0 0 10px 0;
                color: #333;
            }

            #privacy-notice-content {
                padding: 20px;
            }

            #privacy-notice-content h3 {
                margin-top: 20px;
                margin-bottom: 10px;
                color: #555;
            }

            #privacy-notice-content ul {
                margin: 0 0 15px 20px;
            }

            #privacy-preferences {
                margin: 15px 0;
            }

            #privacy-preferences label {
                display: block;
                margin: 8px 0;
                cursor: pointer;
            }

            #privacy-notice-actions {
                padding: 20px;
                border-top: 1px solid #eee;
                display: flex;
                justify-content: flex-end;
                gap: 10px;
            }

            .privacy-btn {
                padding: 8px 16px;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
            }

            .privacy-btn-primary {
                background: #007bff;
                color: white;
            }

            .privacy-btn-secondary {
                background: #6c757d;
                color: white;
            }

            .privacy-btn:hover {
                opacity: 0.9;
            }
        `;

        overlay.appendChild(style);
        return overlay;
    }

    /**
     * Get preferences from the privacy notice form
     */
    getPreferencesFromForm(overlay) {
        return {
            aiRecommendations: overlay.querySelector('#pref-ai').checked,
            dataCollection: overlay.querySelector('#pref-data').checked,
            analytics: overlay.querySelector('#pref-analytics').checked,
            errorReporting: overlay.querySelector('#pref-errors').checked,
            dataRetention: 365
        };
    }

    /**
     * Show data usage transparency information
     */
    showDataUsageInfo() {
        const info = {
            collected: [
                'Product titles, descriptions, and specifications',
                'Pricing information',
                'Category and brand data',
                'Usage patterns (anonymized)'
            ],
            purpose: [
                'Generate personalized AI recommendations',
                'Compare with competitor data',
                'Improve recommendation accuracy',
                'Fix technical issues'
            ],
            storage: 'Data is encrypted and stored securely for 365 days',
            sharing: 'Data is never sold or shared with third parties'
        };

        console.log('Data Usage Transparency:', info);
        // In a real implementation, this would show a UI modal
        return info;
    }

    /**
     * Clear all stored privacy-related data
     */
    async clearPrivacyData() {
        try {
            await chrome.storage.local.remove([this.consentKey, this.preferencesKey]);
            console.log('Privacy data cleared');
            return true;
        } catch (error) {
            console.error('Error clearing privacy data:', error);
            return false;
        }
    }

    /**
     * Export user's data for transparency
     */
    async exportUserData() {
        try {
            const consent = await this.getStoredConsent();
            const preferences = await this.getPrivacyPreferences();

            const exportData = {
                consent: consent,
                preferences: preferences,
                exportDate: new Date().toISOString(),
                dataUsage: this.showDataUsageInfo()
            };

            // In a real implementation, this would download a file
            console.log('User data export:', exportData);
            return exportData;
        } catch (error) {
            console.error('Error exporting user data:', error);
            return null;
        }
    }
}

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = PrivacyManager;
} else if (typeof window !== 'undefined') {
    window.PrivacyManager = PrivacyManager;
}