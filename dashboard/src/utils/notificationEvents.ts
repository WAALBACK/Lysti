import { notificationService } from '@/services/notificationService';

/**
 * Notification Events Utility
 * Provides functions to generate notifications for various application events
 */

export class NotificationEvents {
  /**
   * Account Security Events
   */
  static async passwordChanged(userId: string) {
    return await notificationService.createAccountSecurityNotification(
      userId,
      'password_change'
    );
  }

  static async emailChanged(userId: string) {
    return await notificationService.createAccountSecurityNotification(
      userId,
      'email_change'
    );
  }

  static async loginAlert(userId: string, metadata?: {
    device?: string;
    location?: string;
    ipAddress?: string;
  }) {
    return await notificationService.createAccountSecurityNotification(
      userId,
      'login_alert',
      metadata
    );
  }

  /**
   * System & Error Events
   */
  static async uploadFailed(userId: string, fileName?: string) {
    return await notificationService.createSystemErrorNotification(
      userId,
      'upload_failure',
      fileName ? `Failed to upload: ${fileName}` : undefined
    );
  }

  static async syncError(userId: string, details?: string) {
    return await notificationService.createSystemErrorNotification(
      userId,
      'sync_error',
      details
    );
  }

  static async processingError(userId: string, operation?: string) {
    return await notificationService.createSystemErrorNotification(
      userId,
      'processing_error',
      operation ? `Error processing: ${operation}` : undefined
    );
  }

  static async connectivityIssue(userId: string) {
    return await notificationService.createSystemErrorNotification(
      userId,
      'connectivity_issue'
    );
  }

  /**
   * Activity & Export Events
   */
  static async reportExported(userId: string, reportType: string, downloadUrl?: string) {
    return await notificationService.createActivityExportNotification(
      userId,
      'report',
      downloadUrl
    );
  }

  static async analysisCompleted(userId: string, analysisType?: string) {
    return await notificationService.createActivityExportNotification(
      userId,
      'analysis'
    );
  }

  static async dataProcessingCompleted(userId: string, dataType?: string) {
    return await notificationService.createActivityExportNotification(
      userId,
      'data_processing'
    );
  }

  /**
   * Subscription & Plan Events
   */
  static async planExpiring(userId: string, daysUntilExpiry: number, planName?: string) {
    const message = planName
      ? `Your ${planName} plan expires in ${daysUntilExpiry} day${daysUntilExpiry > 1 ? 's' : ''}`
      : `Your plan expires in ${daysUntilExpiry} day${daysUntilExpiry > 1 ? 's' : ''}`;

    return await notificationService.createSubscriptionNotification(
      userId,
      'plan_expiring',
      { daysUntilExpiry, planName, message }
    );
  }

  static async paymentSuccessful(userId: string, amount?: number, planName?: string) {
    return await notificationService.createSubscriptionNotification(
      userId,
      'payment_success',
      { amount, planName }
    );
  }

  static async paymentFailed(userId: string, amount?: number, reason?: string) {
    return await notificationService.createSubscriptionNotification(
      userId,
      'payment_failed',
      { amount, reason }
    );
  }

  static async planChanged(userId: string, oldPlan?: string, newPlan?: string, changeType?: 'upgrade' | 'downgrade') {
    return await notificationService.createSubscriptionNotification(
      userId,
      'plan_changed',
      { oldPlan, newPlan, changeType }
    );
  }

  /**
   * Bulk Notification Creation
   */
  static async createMultipleNotifications(
    userId: string,
    notifications: Array<{
      type: 'account_security' | 'system_error' | 'activity_export' | 'subscription_plan';
      title: string;
      message: string;
      priority?: 'low' | 'medium' | 'high';
      metadata?: Record<string, any>;
    }>
  ) {
    const results = await Promise.allSettled(
      notifications.map(notification =>
        notificationService.createNotification({
          userId,
          type: notification.type,
          title: notification.title,
          message: notification.message,
          priority: notification.priority,
          metadata: notification.metadata,
        })
      )
    );

    return results.map((result, index) => ({
      success: result.status === 'fulfilled',
      data: result.status === 'fulfilled' ? result.value : null,
      error: result.status === 'rejected' ? result.reason : null,
      original: notifications[index],
    }));
  }

  /**
   * Scheduled Notification Checks
   * These would typically be called by cron jobs or scheduled tasks
   */
  static async checkExpiringPlans() {
    // This would query the database for plans expiring soon
    // and create notifications for users
    // Implementation would depend on your subscription/user model
    console.log('Checking for expiring plans...');
    // TODO: Implement plan expiry check logic
  }

  static async checkFailedPayments() {
    // Check for failed payment attempts and notify users
    console.log('Checking for failed payments...');
    // TODO: Implement failed payment check logic
  }

  static async cleanupOldNotifications() {
    // Clean up old dismissed notifications
    console.log('Cleaning up old notifications...');
    // TODO: Implement cleanup logic
  }

  /**
   * Real-time Event Handlers
   * These can be called from various parts of the application
   */
  static async handleFileUploadError(userId: string, error: Error, fileName?: string) {
    await this.uploadFailed(userId, fileName);
  }

  static async handleAnalysisComplete(userId: string, analysisId: string, score?: number) {
    await this.analysisCompleted(userId);
  }

  static async handleExportComplete(userId: string, exportType: string, url?: string) {
    if (exportType.toLowerCase().includes('report')) {
      await this.reportExported(userId, exportType, url);
    } else {
      await this.dataProcessingCompleted(userId, exportType);
    }
  }

  static async handlePaymentEvent(
    userId: string,
    eventType: 'success' | 'failed',
    amount?: number,
    planName?: string,
    reason?: string
  ) {
    if (eventType === 'success') {
      await this.paymentSuccessful(userId, amount, planName);
    } else {
      await this.paymentFailed(userId, amount, reason);
    }
  }

  static async handlePlanChange(
    userId: string,
    oldPlan: string,
    newPlan: string
  ) {
    const changeType = this.determinePlanChangeType(oldPlan, newPlan);
    await this.planChanged(userId, oldPlan, newPlan, changeType);
  }

  private static determinePlanChangeType(oldPlan: string, newPlan: string): 'upgrade' | 'downgrade' {
    // Simple logic - you might want to implement more sophisticated plan comparison
    const planHierarchy = {
      'free': 0,
      'basic': 1,
      'premium': 2,
      'enterprise': 3,
    };

    const oldLevel = planHierarchy[oldPlan.toLowerCase() as keyof typeof planHierarchy] ?? 0;
    const newLevel = planHierarchy[newPlan.toLowerCase() as keyof typeof planHierarchy] ?? 0;

    return newLevel > oldLevel ? 'upgrade' : 'downgrade';
  }
}

// Export convenience functions
export const notifyPasswordChanged = NotificationEvents.passwordChanged;
export const notifyEmailChanged = NotificationEvents.emailChanged;
export const notifyLoginAlert = NotificationEvents.loginAlert;
export const notifyUploadFailed = NotificationEvents.uploadFailed;
export const notifySyncError = NotificationEvents.syncError;
export const notifyProcessingError = NotificationEvents.processingError;
export const notifyConnectivityIssue = NotificationEvents.connectivityIssue;
export const notifyReportExported = NotificationEvents.reportExported;
export const notifyAnalysisCompleted = NotificationEvents.analysisCompleted;
export const notifyDataProcessingCompleted = NotificationEvents.dataProcessingCompleted;
export const notifyPlanExpiring = NotificationEvents.planExpiring;
export const notifyPaymentSuccessful = NotificationEvents.paymentSuccessful;
export const notifyPaymentFailed = NotificationEvents.paymentFailed;
export const notifyPlanChanged = NotificationEvents.planChanged;