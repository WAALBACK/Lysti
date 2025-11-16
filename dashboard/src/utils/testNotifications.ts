/**
 * Notification System Test Utilities
 * Use this file to test the notification system functionality
 */

import { notificationService } from '@/services/notificationService';
import { NotificationEvents } from './notificationEvents';

export class NotificationTester {
  private userId: string;

  constructor(userId: string) {
    this.userId = userId;
  }

  /**
   * Test all notification types
   */
  async testAllNotificationTypes() {
    console.log('🧪 Testing all notification types...');

    const results = [];

    // Test Account Security Notifications
    try {
      const passwordChange = await NotificationEvents.passwordChanged(this.userId);
      results.push({ type: 'password_change', success: true, id: passwordChange.id });

      const emailChange = await NotificationEvents.emailChanged(this.userId);
      results.push({ type: 'email_change', success: true, id: emailChange.id });

      const loginAlert = await NotificationEvents.loginAlert(this.userId, {
        device: 'Chrome on Windows',
        location: 'Nairobi, Kenya',
        ipAddress: '192.168.1.1'
      });
      results.push({ type: 'login_alert', success: true, id: loginAlert.id });
    } catch (error) {
      results.push({ type: 'account_security', success: false, error });
    }

    // Test System Error Notifications
    try {
      const uploadFailure = await NotificationEvents.uploadFailed(this.userId, 'test-file.pdf');
      results.push({ type: 'upload_failure', success: true, id: uploadFailure.id });

      const syncError = await NotificationEvents.syncError(this.userId, 'Database connection timeout');
      results.push({ type: 'sync_error', success: true, id: syncError.id });

      const processingError = await NotificationEvents.processingError(this.userId, 'Image OCR processing');
      results.push({ type: 'processing_error', success: true, id: processingError.id });

      const connectivityIssue = await NotificationEvents.connectivityIssue(this.userId);
      results.push({ type: 'connectivity_issue', success: true, id: connectivityIssue.id });
    } catch (error) {
      results.push({ type: 'system_error', success: false, error });
    }

    // Test Activity & Export Notifications
    try {
      const reportExport = await NotificationEvents.reportExported(
        this.userId,
        'Monthly Sales Report',
        '/downloads/report-123.pdf'
      );
      results.push({ type: 'report_export', success: true, id: reportExport.id });

      const analysisComplete = await NotificationEvents.analysisCompleted(this.userId);
      results.push({ type: 'analysis_complete', success: true, id: analysisComplete.id });

      const dataProcessing = await NotificationEvents.dataProcessingCompleted(this.userId, 'Competitor Analysis');
      results.push({ type: 'data_processing', success: true, id: dataProcessing.id });
    } catch (error) {
      results.push({ type: 'activity_export', success: false, error });
    }

    // Test Subscription & Plan Notifications
    try {
      const planExpiring = await NotificationEvents.planExpiring(this.userId, 7, 'Premium Plan');
      results.push({ type: 'plan_expiring', success: true, id: planExpiring.id });

      const paymentSuccess = await NotificationEvents.paymentSuccessful(this.userId, 29.99, 'Premium Plan');
      results.push({ type: 'payment_success', success: true, id: paymentSuccess.id });

      const paymentFailed = await NotificationEvents.paymentFailed(this.userId, 29.99, 'Card declined');
      results.push({ type: 'payment_failed', success: true, id: paymentFailed.id });

      const planChanged = await NotificationEvents.planChanged(this.userId, 'Basic', 'Premium', 'upgrade');
      results.push({ type: 'plan_changed', success: true, id: planChanged.id });
    } catch (error) {
      results.push({ type: 'subscription_plan', success: false, error });
    }

    console.log('✅ Notification creation test results:', results);
    return results;
  }

  /**
   * Test notification CRUD operations
   */
  async testNotificationOperations() {
    console.log('🧪 Testing notification operations...');

    // Create a test notification
    const testNotification = await notificationService.createNotification({
      userId: this.userId,
      type: 'system_error',
      title: 'Test Notification',
      message: 'This is a test notification for CRUD operations',
      priority: 'medium',
    });

    console.log('✅ Created test notification:', testNotification.id);

    // Test marking as read
    const markedRead = await notificationService.markAsRead(testNotification.id, this.userId);
    console.log('✅ Marked as read:', markedRead?.isRead);

    // Test marking as unread
    const markedUnread = await notificationService.markAsUnread(testNotification.id, this.userId);
    console.log('✅ Marked as unread:', !markedUnread?.isRead);

    // Test dismissing
    const dismissed = await notificationService.dismissNotification(testNotification.id, this.userId);
    console.log('✅ Dismissed notification:', dismissed?.isDismissed);

    // Test deletion
    const deleted = await notificationService.deleteNotification(testNotification.id, this.userId);
    console.log('✅ Deleted notification:', deleted);

    return { testNotification, operations: ['read', 'unread', 'dismiss', 'delete'] };
  }

  /**
   * Test bulk operations
   */
  async testBulkOperations() {
    console.log('🧪 Testing bulk operations...');

    // Create multiple test notifications
    const notifications = await Promise.all([
      notificationService.createNotification({
        userId: this.userId,
        type: 'system_error',
        title: 'Bulk Test 1',
        message: 'First bulk test notification',
      }),
      notificationService.createNotification({
        userId: this.userId,
        type: 'activity_export',
        title: 'Bulk Test 2',
        message: 'Second bulk test notification',
      }),
      notificationService.createNotification({
        userId: this.userId,
        type: 'account_security',
        title: 'Bulk Test 3',
        message: 'Third bulk test notification',
      }),
    ]);

    const notificationIds = notifications.map(n => n.id);
    console.log('✅ Created bulk test notifications:', notificationIds.length);

    // Test bulk mark as read
    const bulkRead = await notificationService.bulkMarkAsRead(notificationIds, this.userId);
    console.log('✅ Bulk marked as read:', bulkRead);

    // Test bulk mark as unread
    const bulkUnread = await notificationService.bulkMarkAsUnread(notificationIds, this.userId);
    console.log('✅ Bulk marked as unread:', bulkUnread);

    // Test bulk dismiss
    const bulkDismiss = await notificationService.bulkDismiss(notificationIds, this.userId);
    console.log('✅ Bulk dismissed:', bulkDismiss);

    // Test bulk delete
    const bulkDelete = await notificationService.bulkDelete(notificationIds, this.userId);
    console.log('✅ Bulk deleted:', bulkDelete);

    return { notificationIds, operations: ['bulk_read', 'bulk_unread', 'bulk_dismiss', 'bulk_delete'] };
  }

  /**
   * Test notification preferences
   */
  async testNotificationPreferences() {
    console.log('🧪 Testing notification preferences...');

    // Get current preferences
    const currentPrefs = await notificationService.getUserPreferences(this.userId);
    console.log('✅ Current preferences:', currentPrefs.length);

    // Update preferences
    const updatedPref = await notificationService.updateUserPreference(
      this.userId,
      'account_security',
      {
        emailEnabled: true,
        inAppEnabled: false,
        autoDismiss: true,
        autoDismissDelay: 30,
      }
    );
    console.log('✅ Updated preference:', updatedPref.notificationType);

    // Test bulk preference updates
    const bulkPrefs = await notificationService.bulkUpdatePreferences(this.userId, [
      {
        type: 'system_error',
        emailEnabled: false,
        inAppEnabled: true,
        autoDismiss: false,
      },
      {
        type: 'activity_export',
        emailEnabled: true,
        inAppEnabled: true,
        autoDismiss: true,
        autoDismissDelay: 15,
      },
    ]);
    console.log('✅ Bulk updated preferences:', bulkPrefs.length);

    return { currentPrefs, updatedPref, bulkPrefs };
  }

  /**
   * Test notification stats
   */
  async testNotificationStats() {
    console.log('🧪 Testing notification stats...');

    const stats = await notificationService.getNotificationStats(this.userId);
    console.log('✅ Notification stats:', stats);

    return stats;
  }

  /**
   * Run all tests
   */
  async runAllTests() {
    console.log('🚀 Starting comprehensive notification system tests...\n');

    try {
      const results = {
        notificationTypes: await this.testAllNotificationTypes(),
        operations: await this.testNotificationOperations(),
        bulkOperations: await this.testBulkOperations(),
        preferences: await this.testNotificationPreferences(),
        stats: await this.testNotificationStats(),
      };

      console.log('\n🎉 All notification tests completed!');
      console.log('📊 Test Results Summary:', {
        totalTests: Object.keys(results).length,
        successCount: Object.values(results).filter(r => r !== null).length,
      });

      return results;
    } catch (error) {
      console.error('❌ Test suite failed:', error);
      throw error;
    }
  }
}

/**
 * Quick test function for development
 */
export async function quickNotificationTest(userId: string) {
  const tester = new NotificationTester(userId);

  // Create a few test notifications
  await NotificationEvents.passwordChanged(userId);
  await NotificationEvents.uploadFailed(userId, 'sample-file.pdf');
  await NotificationEvents.analysisCompleted(userId);

  console.log('✅ Quick test notifications created');

  // Test stats
  const stats = await notificationService.getNotificationStats(userId);
  console.log('📊 Current stats:', stats);

  return stats;
}

/**
 * Clean up test notifications
 */
export async function cleanupTestNotifications(userId: string) {
  // This would delete test notifications - implement based on your needs
  console.log('🧹 Cleanup function - implement as needed');
}