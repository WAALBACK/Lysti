/**
 * Feedback Collector for AI Recommendations System
 * Collects user feedback and satisfaction ratings
 */

class FeedbackCollector {
    constructor() {
        this.feedbackQueue = [];
        this.satisfactionRatings = new Map();
        this.isEnabled = true;
        
        this.initializeFeedbackSystem();
    }

    initializeFeedbackSystem() {
        // Check user preferences
        chrome.storage.sync.get(['feedbackEnabled'], (result) => {
            this.isEnabled = result.feedbackEnabled !== false;
        });

        // Send feedback every 2 minutes
        setInterval(() => {
            this.sendFeedback();
        }, 120000);

        // Show satisfaction survey periodically
        this.scheduleSatisfactionSurvey();
    }

    // Collect implicit feedback from user actions
    collectImplicitFeedback(fieldType, action, context = {}) {
        if (!this.isEnabled) return;

        const feedback = {
            type: 'implicit',
            fieldType,
            action,
            timestamp: Date.now(),
            context,
            sessionId: window.analyticsTracker?.sessionId
        };

        this.feedbackQueue.push(feedback);

        // Track with analytics
        if (window.analyticsTracker) {
            window.analyticsTracker.trackFeatureUsage('feedback_collection', action, {
                fieldType,
                feedbackType: 'implicit'
            });
        }
    }

    // Show feedback prompt for specific recommendation
    showRecommendationFeedback(fieldType, suggestion, container) {
        if (!this.isEnabled) return;

        const feedbackId = `feedback_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        
        const feedbackHTML = `
            <div class="ai-feedback-prompt" id="${feedbackId}" style="
                margin-top: 8px;
                padding: 8px;
                background: #f8f9fa;
                border-radius: 4px;
                border-left: 3px solid #007bff;
                font-size: 12px;
                color: #6c757d;
            ">
                <div style="margin-bottom: 6px;">Was this suggestion helpful?</div>
                <div class="feedback-buttons" style="display: flex; gap: 8px;">
                    <button class="feedback-btn feedback-positive" data-rating="positive" style="
                        padding: 4px 8px;
                        border: 1px solid #28a745;
                        background: #fff;
                        color: #28a745;
                        border-radius: 3px;
                        cursor: pointer;
                        font-size: 11px;
                    ">👍 Yes</button>
                    <button class="feedback-btn feedback-negative" data-rating="negative" style="
                        padding: 4px 8px;
                        border: 1px solid #dc3545;
                        background: #fff;
                        color: #dc3545;
                        border-radius: 3px;
                        cursor: pointer;
                        font-size: 11px;
                    ">👎 No</button>
                    <button class="feedback-btn feedback-dismiss" data-rating="dismiss" style="
                        padding: 4px 8px;
                        border: 1px solid #6c757d;
                        background: #fff;
                        color: #6c757d;
                        border-radius: 3px;
                        cursor: pointer;
                        font-size: 11px;
                    ">Skip</button>
                </div>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', feedbackHTML);

        const feedbackElement = document.getElementById(feedbackId);
        const buttons = feedbackElement.querySelectorAll('.feedback-btn');

        buttons.forEach(button => {
            button.addEventListener('click', (e) => {
                const rating = e.target.getAttribute('data-rating');
                this.handleRecommendationFeedback(fieldType, suggestion, rating, feedbackId);
            });
        });

        // Auto-hide after 30 seconds
        setTimeout(() => {
            if (document.getElementById(feedbackId)) {
                this.hideFeedbackPrompt(feedbackId);
            }
        }, 30000);
    }

    // Handle recommendation feedback
    handleRecommendationFeedback(fieldType, suggestion, rating, feedbackId) {
        if (rating === 'dismiss') {
            this.hideFeedbackPrompt(feedbackId);
            return;
        }

        const feedback = {
            type: 'explicit',
            subType: 'recommendation_rating',
            fieldType,
            suggestionId: suggestion.id,
            suggestionConfidence: suggestion.confidence,
            rating: rating === 'positive' ? 5 : 1,
            timestamp: Date.now(),
            sessionId: window.analyticsTracker?.sessionId
        };

        this.feedbackQueue.push(feedback);

        // Show thank you message
        this.showThankYouMessage(feedbackId);

        // Track with analytics
        if (window.analyticsTracker) {
            window.analyticsTracker.trackUserFeedback(fieldType, feedback.rating, null, {
                suggestionId: suggestion.id,
                suggestionConfidence: suggestion.confidence
            });
        }

        // If negative feedback, show detailed feedback form
        if (rating === 'negative') {
            setTimeout(() => {
                this.showDetailedFeedbackForm(fieldType, suggestion, feedbackId);
            }, 1500);
        }
    }

    // Show detailed feedback form for negative ratings
    showDetailedFeedbackForm(fieldType, suggestion, containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        const formHTML = `
            <div class="detailed-feedback-form" style="
                margin-top: 8px;
                padding: 12px;
                background: #fff3cd;
                border: 1px solid #ffeaa7;
                border-radius: 4px;
                font-size: 12px;
            ">
                <div style="margin-bottom: 8px; font-weight: 500;">Help us improve:</div>
                <div style="margin-bottom: 8px;">
                    <label style="display: block; margin-bottom: 4px;">What was wrong with this suggestion?</label>
                    <select class="feedback-reason" style="
                        width: 100%;
                        padding: 4px;
                        border: 1px solid #ddd;
                        border-radius: 3px;
                        font-size: 11px;
                    ">
                        <option value="">Select a reason...</option>
                        <option value="irrelevant">Not relevant to my product</option>
                        <option value="inaccurate">Information seems incorrect</option>
                        <option value="too_generic">Too generic/not specific enough</option>
                        <option value="poor_quality">Poor quality suggestion</option>
                        <option value="confusing">Confusing or unclear</option>
                        <option value="other">Other</option>
                    </select>
                </div>
                <div style="margin-bottom: 8px;">
                    <label style="display: block; margin-bottom: 4px;">Additional comments (optional):</label>
                    <textarea class="feedback-comments" placeholder="Tell us more..." style="
                        width: 100%;
                        height: 50px;
                        padding: 4px;
                        border: 1px solid #ddd;
                        border-radius: 3px;
                        font-size: 11px;
                        resize: vertical;
                    "></textarea>
                </div>
                <div style="display: flex; gap: 8px; justify-content: flex-end;">
                    <button class="feedback-submit" style="
                        padding: 4px 12px;
                        background: #007bff;
                        color: white;
                        border: none;
                        border-radius: 3px;
                        cursor: pointer;
                        font-size: 11px;
                    ">Submit</button>
                    <button class="feedback-cancel" style="
                        padding: 4px 12px;
                        background: #6c757d;
                        color: white;
                        border: none;
                        border-radius: 3px;
                        cursor: pointer;
                        font-size: 11px;
                    ">Cancel</button>
                </div>
            </div>
        `;

        container.innerHTML = formHTML;

        const submitBtn = container.querySelector('.feedback-submit');
        const cancelBtn = container.querySelector('.feedback-cancel');
        const reasonSelect = container.querySelector('.feedback-reason');
        const commentsTextarea = container.querySelector('.feedback-comments');

        submitBtn.addEventListener('click', () => {
            const reason = reasonSelect.value;
            const comments = commentsTextarea.value.trim();

            if (!reason) {
                reasonSelect.style.borderColor = '#dc3545';
                return;
            }

            const detailedFeedback = {
                type: 'explicit',
                subType: 'detailed_feedback',
                fieldType,
                suggestionId: suggestion.id,
                reason,
                comments,
                timestamp: Date.now(),
                sessionId: window.analyticsTracker?.sessionId
            };

            this.feedbackQueue.push(detailedFeedback);
            this.showThankYouMessage(containerId);
        });

        cancelBtn.addEventListener('click', () => {
            this.hideFeedbackPrompt(containerId);
        });
    }

    // Show satisfaction survey
    showSatisfactionSurvey() {
        if (!this.isEnabled) return;

        // Check if user has been shown survey recently
        const lastSurvey = localStorage.getItem('ai_recommendations_last_survey');
        if (lastSurvey && Date.now() - parseInt(lastSurvey) < 7 * 24 * 60 * 60 * 1000) {
            return; // Don't show more than once per week
        }

        const surveyId = `satisfaction_survey_${Date.now()}`;
        
        const surveyHTML = `
            <div class="satisfaction-survey" id="${surveyId}" style="
                position: fixed;
                top: 20px;
                right: 20px;
                width: 300px;
                background: white;
                border: 1px solid #ddd;
                border-radius: 8px;
                box-shadow: 0 4px 12px rgba(0,0,0,0.15);
                z-index: 10000;
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                font-size: 14px;
            ">
                <div style="
                    padding: 16px;
                    border-bottom: 1px solid #eee;
                    background: #f8f9fa;
                    border-radius: 8px 8px 0 0;
                ">
                    <div style="font-weight: 600; margin-bottom: 4px;">AI Recommendations Feedback</div>
                    <div style="font-size: 12px; color: #6c757d;">How satisfied are you with our AI suggestions?</div>
                </div>
                <div style="padding: 16px;">
                    <div class="rating-scale" style="margin-bottom: 16px;">
                        <div style="display: flex; justify-content: space-between; margin-bottom: 8px;">
                            <span style="font-size: 12px; color: #6c757d;">Very Dissatisfied</span>
                            <span style="font-size: 12px; color: #6c757d;">Very Satisfied</span>
                        </div>
                        <div style="display: flex; gap: 8px; justify-content: center;">
                            ${[1,2,3,4,5].map(rating => `
                                <button class="rating-btn" data-rating="${rating}" style="
                                    width: 40px;
                                    height: 40px;
                                    border: 2px solid #ddd;
                                    background: white;
                                    border-radius: 50%;
                                    cursor: pointer;
                                    font-weight: 600;
                                    transition: all 0.2s;
                                ">${rating}</button>
                            `).join('')}
                        </div>
                    </div>
                    <div style="display: flex; gap: 8px; justify-content: flex-end;">
                        <button class="survey-later" style="
                            padding: 6px 12px;
                            background: #6c757d;
                            color: white;
                            border: none;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 12px;
                        ">Ask Later</button>
                        <button class="survey-never" style="
                            padding: 6px 12px;
                            background: #dc3545;
                            color: white;
                            border: none;
                            border-radius: 4px;
                            cursor: pointer;
                            font-size: 12px;
                        ">Don't Ask Again</button>
                    </div>
                </div>
            </div>
        `;

        document.body.insertAdjacentHTML('beforeend', surveyHTML);

        const surveyElement = document.getElementById(surveyId);
        const ratingButtons = surveyElement.querySelectorAll('.rating-btn');
        const laterBtn = surveyElement.querySelector('.survey-later');
        const neverBtn = surveyElement.querySelector('.survey-never');

        ratingButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const rating = parseInt(e.target.getAttribute('data-rating'));
                this.handleSatisfactionRating(rating, surveyId);
            });

            btn.addEventListener('mouseenter', (e) => {
                e.target.style.borderColor = '#007bff';
                e.target.style.background = '#e3f2fd';
            });

            btn.addEventListener('mouseleave', (e) => {
                e.target.style.borderColor = '#ddd';
                e.target.style.background = 'white';
            });
        });

        laterBtn.addEventListener('click', () => {
            localStorage.setItem('ai_recommendations_last_survey', Date.now().toString());
            this.hideSurvey(surveyId);
        });

        neverBtn.addEventListener('click', () => {
            localStorage.setItem('ai_recommendations_survey_disabled', 'true');
            this.hideSurvey(surveyId);
        });

        // Auto-hide after 30 seconds
        setTimeout(() => {
            if (document.getElementById(surveyId)) {
                this.hideSurvey(surveyId);
            }
        }, 30000);
    }

    // Handle satisfaction rating
    handleSatisfactionRating(rating, surveyId) {
        const feedback = {
            type: 'explicit',
            subType: 'satisfaction_rating',
            rating,
            timestamp: Date.now(),
            sessionId: window.analyticsTracker?.sessionId
        };

        this.feedbackQueue.push(feedback);
        this.satisfactionRatings.set(Date.now(), rating);

        // Track with analytics
        if (window.analyticsTracker) {
            window.analyticsTracker.trackUserFeedback('overall_satisfaction', rating, null);
        }

        // Show thank you and hide survey
        this.showSurveyThankYou(surveyId);
        
        localStorage.setItem('ai_recommendations_last_survey', Date.now().toString());
    }

    // Show thank you message
    showThankYouMessage(containerId) {
        const container = document.getElementById(containerId);
        if (!container) return;

        container.innerHTML = `
            <div style="
                padding: 12px;
                text-align: center;
                color: #28a745;
                font-size: 12px;
                font-weight: 500;
            ">
                ✓ Thank you for your feedback!
            </div>
        `;

        setTimeout(() => {
            this.hideFeedbackPrompt(containerId);
        }, 2000);
    }

    // Show survey thank you
    showSurveyThankYou(surveyId) {
        const survey = document.getElementById(surveyId);
        if (!survey) return;

        survey.innerHTML = `
            <div style="
                padding: 40px 20px;
                text-align: center;
                color: #28a745;
            ">
                <div style="font-size: 24px; margin-bottom: 8px;">✓</div>
                <div style="font-weight: 600; margin-bottom: 4px;">Thank you!</div>
                <div style="font-size: 12px; color: #6c757d;">Your feedback helps us improve</div>
            </div>
        `;

        setTimeout(() => {
            this.hideSurvey(surveyId);
        }, 3000);
    }

    // Hide feedback prompt
    hideFeedbackPrompt(feedbackId) {
        const element = document.getElementById(feedbackId);
        if (element) {
            element.style.opacity = '0';
            element.style.transition = 'opacity 0.3s';
            setTimeout(() => {
                element.remove();
            }, 300);
        }
    }

    // Hide survey
    hideSurvey(surveyId) {
        const survey = document.getElementById(surveyId);
        if (survey) {
            survey.style.opacity = '0';
            survey.style.transform = 'translateX(100%)';
            survey.style.transition = 'all 0.3s';
            setTimeout(() => {
                survey.remove();
            }, 300);
        }
    }

    // Schedule satisfaction survey
    scheduleSatisfactionSurvey() {
        // Check if surveys are disabled
        if (localStorage.getItem('ai_recommendations_survey_disabled') === 'true') {
            return;
        }

        // Show survey after user has used the system for a while
        setTimeout(() => {
            // Check if user has been active
            if (window.analyticsTracker && window.analyticsTracker.events.length > 10) {
                this.showSatisfactionSurvey();
            }
        }, 5 * 60 * 1000); // 5 minutes
    }

    // Send feedback to server
    async sendFeedback() {
        if (this.feedbackQueue.length === 0) return;

        const feedbackToSend = [...this.feedbackQueue];
        this.feedbackQueue = [];

        try {
            const response = await fetch('/api/feedback/ai-recommendations', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    feedback: feedbackToSend,
                    timestamp: Date.now()
                })
            });

            if (!response.ok) {
                // Re-add feedback to queue for retry
                this.feedbackQueue.unshift(...feedbackToSend);
            }
        } catch (error) {
            console.warn('Failed to send feedback:', error);
            // Re-add feedback to queue for retry
            this.feedbackQueue.unshift(...feedbackToSend);
        }
    }

    // Get feedback summary
    getFeedbackSummary() {
        const ratings = Array.from(this.satisfactionRatings.values());
        
        return {
            totalFeedback: this.feedbackQueue.length,
            satisfactionRatings: ratings.length,
            averageSatisfaction: ratings.length > 0 
                ? ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length 
                : null,
            isEnabled: this.isEnabled
        };
    }

    // Enable/disable feedback collection
    setEnabled(enabled) {
        this.isEnabled = enabled;
        chrome.storage.sync.set({ feedbackEnabled: enabled });
    }
}

// Create global instance
window.feedbackCollector = new FeedbackCollector();

// Export for use in other modules
if (typeof module !== 'undefined' && module.exports) {
    module.exports = FeedbackCollector;
}