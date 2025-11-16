import { PrismaClient } from '@prisma/client'
import { prisma } from '@/lib/prisma'
import {
  DatabaseNotification,
  NotificationPreference,
  NotificationType,
  NotificationPriority,
  NotificationFilters
} from '@/types'

export interface CreateNotificationData {
  userId: string
  type: NotificationType
  title: string
  message: string
  priority?: NotificationPriority
  metadata?: Record<string, any>
}

export interface NotificationStats {
  total: number
  unread: number
  byType: Record<NotificationType, number>
  byPriority: Record<NotificationPriority, number>
}

export class NotificationService {
  private client: PrismaClient = prisma

  /**
   * Create a new notification
   */
  async createNotification(data: CreateNotificationData): Promise<DatabaseNotification> {
    const notification = await this.client.notification.create({
      data: {
        userId: data.userId,
        type: data.type,
        title: data.title,
        message: data.message,
        priority: data.priority || 'medium',
        metadata: data.metadata ? JSON.stringify(data.metadata) : null,
      },
    })

    // Check user preferences for this notification type
    const preference = await this.getUserPreference(data.userId, data.type)

    // If in-app notifications are enabled, we can handle real-time delivery here
    if (preference?.inAppEnabled) {
      // TODO: Implement real-time notification delivery (WebSocket, etc.)
      console.log('In-app notification enabled for user:', data.userId)
    }

    // If email notifications are enabled, we can queue email here
    if (preference?.emailEnabled) {
      // TODO: Implement email notification queuing
      console.log('Email notification queued for user:', data.userId)
    }

    return {
      ...notification,
      type: notification.type as NotificationType,
      priority: notification.priority as NotificationPriority,
      metadata: notification.metadata ? JSON.parse(notification.metadata as string) : undefined,
      createdAt: notification.createdAt.toISOString(),
      updatedAt: notification.updatedAt.toISOString(),
    }
  }

  /**
   * Get notifications for a user with optional filters
   */
  async getNotifications(
    userId: string,
    filters: NotificationFilters = {},
    page: number = 1,
    limit: number = 20
  ): Promise<{ notifications: DatabaseNotification[]; total: number; totalPages: number }> {
    const where: any = { userId }

    if (filters.type) where.type = filters.type
    if (filters.priority) where.priority = filters.priority
    if (filters.isRead !== undefined) where.isRead = filters.isRead
    if (filters.isDismissed !== undefined) where.isDismissed = filters.isDismissed

    if (filters.dateFrom || filters.dateTo) {
      where.createdAt = {}
      if (filters.dateFrom) where.createdAt.gte = new Date(filters.dateFrom)
      if (filters.dateTo) where.createdAt.lte = new Date(filters.dateTo)
    }

    const [notifications, total] = await Promise.all([
      this.client.notification.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      this.client.notification.count({ where }),
    ])

    const totalPages = Math.ceil(total / limit)

    return {
      notifications: notifications.map(n => ({
        ...n,
        type: n.type as NotificationType,
        priority: n.priority as NotificationPriority,
        metadata: n.metadata ? JSON.parse(n.metadata as string) : undefined,
        createdAt: n.createdAt.toISOString(),
        updatedAt: n.updatedAt.toISOString(),
      })),
      total,
      totalPages
    }
  }

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string, userId: string): Promise<DatabaseNotification | null> {
    const notification = await this.client.notification.findFirst({
      where: { id: notificationId, userId },
    })

    if (!notification) return null

    const updated = await this.client.notification.update({
      where: { id: notificationId },
      data: { isRead: true, updatedAt: new Date() },
    })

    return {
      ...updated,
      type: updated.type as NotificationType,
      priority: updated.priority as NotificationPriority,
      metadata: updated.metadata ? JSON.parse(updated.metadata as string) : undefined,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    }
  }

  /**
   * Mark notification as unread
   */
  async markAsUnread(notificationId: string, userId: string): Promise<DatabaseNotification | null> {
    const notification = await this.client.notification.findFirst({
      where: { id: notificationId, userId },
    })

    if (!notification) return null

    const updated = await this.client.notification.update({
      where: { id: notificationId },
      data: { isRead: false, updatedAt: new Date() },
    })

    return {
      ...updated,
      type: updated.type as NotificationType,
      priority: updated.priority as NotificationPriority,
      metadata: updated.metadata ? JSON.parse(updated.metadata as string) : undefined,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    }
  }

  /**
   * Dismiss notification
   */
  async dismissNotification(notificationId: string, userId: string): Promise<DatabaseNotification | null> {
    const notification = await this.client.notification.findFirst({
      where: { id: notificationId, userId },
    })

    if (!notification) return null

    const updated = await this.client.notification.update({
      where: { id: notificationId },
      data: { isDismissed: true, updatedAt: new Date() },
    })

    return {
      ...updated,
      type: updated.type as NotificationType,
      priority: updated.priority as NotificationPriority,
      metadata: updated.metadata ? JSON.parse(updated.metadata as string) : undefined,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    }
  }

  /**
   * Delete notification
   */
  async deleteNotification(notificationId: string, userId: string): Promise<boolean> {
    const notification = await this.client.notification.findFirst({
      where: { id: notificationId, userId },
    })

    if (!notification) return false

    await this.client.notification.delete({
      where: { id: notificationId },
    })

    return true
  }

  /**
   * Bulk operations on notifications
   */
  async bulkMarkAsRead(notificationIds: string[], userId: string): Promise<number> {
    const result = await this.client.notification.updateMany({
      where: {
        id: { in: notificationIds },
        userId,
      },
      data: { isRead: true, updatedAt: new Date() },
    })

    return result.count
  }

  async bulkMarkAsUnread(notificationIds: string[], userId: string): Promise<number> {
    const result = await this.client.notification.updateMany({
      where: {
        id: { in: notificationIds },
        userId,
      },
      data: { isRead: false, updatedAt: new Date() },
    })

    return result.count
  }

  async bulkDismiss(notificationIds: string[], userId: string): Promise<number> {
    const result = await this.client.notification.updateMany({
      where: {
        id: { in: notificationIds },
        userId,
      },
      data: { isDismissed: true, updatedAt: new Date() },
    })

    return result.count
  }

  async bulkDelete(notificationIds: string[], userId: string): Promise<number> {
    const result = await this.client.notification.deleteMany({
      where: {
        id: { in: notificationIds },
        userId,
      },
    })

    return result.count
  }

  /**
   * Get notification statistics for a user
   */
  async getNotificationStats(userId: string): Promise<NotificationStats> {
    const [total, unread, byTypeResult, byPriorityResult] = await Promise.all([
      this.client.notification.count({ where: { userId } }),
      this.client.notification.count({ where: { userId, isRead: false } }),
      this.client.notification.groupBy({
        by: ['type'],
        where: { userId },
        _count: { type: true },
      }),
      this.client.notification.groupBy({
        by: ['priority'],
        where: { userId },
        _count: { priority: true },
      }),
    ])

    const byType: Record<NotificationType, number> = {
      account_security: 0,
      system_error: 0,
      activity_export: 0,
      subscription_plan: 0,
    }

    const byPriority: Record<NotificationPriority, number> = {
      low: 0,
      medium: 0,
      high: 0,
    }

    byTypeResult.forEach(item => {
      byType[item.type] = item._count.type
    })

    byPriorityResult.forEach(item => {
      byPriority[item.priority] = item._count.priority
    })

    return { total, unread, byType, byPriority }
  }

  /**
   * Get user notification preferences
   */
  async getUserPreferences(userId: string): Promise<NotificationPreference[]> {
    const preferences = await this.client.notificationPreference.findMany({
      where: { userId },
      orderBy: { notificationType: 'asc' },
    })

    return preferences.map(pref => ({
      ...pref,
      notificationType: pref.notificationType as NotificationType,
    }))
  }

  /**
   * Get specific user preference for a notification type
   */
  async getUserPreference(userId: string, type: NotificationType): Promise<NotificationPreference | null> {
    const preference = await this.client.notificationPreference.findUnique({
      where: {
        userId_notificationType: {
          userId,
          notificationType: type,
        },
      },
    })

    if (!preference) return null

    return {
      ...preference,
      notificationType: preference.notificationType as NotificationType,
    }
  }

  /**
   * Update or create notification preference
   */
  async updateUserPreference(
    userId: string,
    type: NotificationType,
    updates: Partial<Omit<NotificationPreference, 'id' | 'userId' | 'notificationType'>>
  ): Promise<NotificationPreference> {
    const preference = await this.client.notificationPreference.upsert({
      where: {
        userId_notificationType: {
          userId,
          notificationType: type,
        },
      },
      update: updates,
      create: {
        userId,
        notificationType: type,
        emailEnabled: updates.emailEnabled ?? true,
        inAppEnabled: updates.inAppEnabled ?? true,
        autoDismiss: updates.autoDismiss ?? false,
        autoDismissDelay: updates.autoDismissDelay,
      },
    })

    return {
      ...preference,
      notificationType: preference.notificationType as NotificationType,
    }
  }

  /**
   * Bulk update notification preferences
   */
  async bulkUpdatePreferences(
    userId: string,
    preferences: Array<{
      type: NotificationType
      emailEnabled?: boolean
      inAppEnabled?: boolean
      autoDismiss?: boolean
      autoDismissDelay?: number
    }>
  ): Promise<NotificationPreference[]> {
    const results = await Promise.all(
      preferences.map(pref =>
        this.updateUserPreference(userId, pref.type, {
          emailEnabled: pref.emailEnabled,
          inAppEnabled: pref.inAppEnabled,
          autoDismiss: pref.autoDismiss,
          autoDismissDelay: pref.autoDismissDelay,
        })
      )
    )

    return results
  }

  /**
   * Auto-dismiss notifications based on user preferences
   */
  async processAutoDismiss(userId: string): Promise<number> {
    const preferences = await this.getUserPreferences(userId)
    const autoDismissTypes = preferences
      .filter(pref => pref.autoDismiss && pref.autoDismissDelay)
      .map(pref => pref.notificationType)

    if (autoDismissTypes.length === 0) return 0

    const cutoffTime = new Date()
    cutoffTime.setMinutes(cutoffTime.getMinutes() - Math.max(...preferences
      .filter(pref => pref.autoDismissDelay)
      .map(pref => pref.autoDismissDelay!)
    ))

    const result = await this.client.notification.updateMany({
      where: {
        userId,
        type: { in: autoDismissTypes },
        isRead: true,
        isDismissed: false,
        createdAt: { lt: cutoffTime },
      },
      data: { isDismissed: true, updatedAt: new Date() },
    })

    return result.count
  }

  /**
   * Create predefined notification templates
   */
  async createAccountSecurityNotification(
    userId: string,
    action: 'password_change' | 'email_change' | 'login_alert',
    metadata?: Record<string, any>
  ): Promise<DatabaseNotification> {
    const templates = {
      password_change: {
        title: 'Password Changed',
        message: 'Your password has been successfully changed.',
        priority: 'high' as NotificationPriority,
      },
      email_change: {
        title: 'Email Address Updated',
        message: 'Your email address has been successfully updated.',
        priority: 'high' as NotificationPriority,
      },
      login_alert: {
        title: 'New Login Detected',
        message: 'A new login was detected to your account.',
        priority: 'medium' as NotificationPriority,
      },
    }

    const template = templates[action]
    return this.createNotification({
      userId,
      type: 'account_security',
      title: template.title,
      message: template.message,
      priority: template.priority,
      metadata,
    })
  }

  async createSystemErrorNotification(
    userId: string,
    errorType: 'upload_failure' | 'sync_error' | 'processing_error' | 'connectivity_issue',
    details?: string
  ): Promise<DatabaseNotification> {
    const templates = {
      upload_failure: {
        title: 'Upload Failed',
        message: 'Your file upload has failed. Please try again.',
        priority: 'high' as NotificationPriority,
      },
      sync_error: {
        title: 'Sync Error',
        message: 'Data synchronization has encountered an error.',
        priority: 'medium' as NotificationPriority,
      },
      processing_error: {
        title: 'Processing Error',
        message: 'An error occurred while processing your data.',
        priority: 'medium' as NotificationPriority,
      },
      connectivity_issue: {
        title: 'Connectivity Issue',
        message: 'Connection to our servers has been lost.',
        priority: 'low' as NotificationPriority,
      },
    }

    const template = templates[errorType]
    return this.createNotification({
      userId,
      type: 'system_error',
      title: template.title,
      message: details || template.message,
      priority: template.priority,
    })
  }

  async createActivityExportNotification(
    userId: string,
    exportType: 'report' | 'analysis' | 'data_processing',
    downloadUrl?: string
  ): Promise<DatabaseNotification> {
    const templates = {
      report: {
        title: 'Report Export Complete',
        message: 'Your report has been exported successfully.',
        priority: 'medium' as NotificationPriority,
      },
      analysis: {
        title: 'Analysis Complete',
        message: 'Your data analysis has been completed.',
        priority: 'medium' as NotificationPriority,
      },
      data_processing: {
        title: 'Data Processing Complete',
        message: 'Your data processing has been completed.',
        priority: 'low' as NotificationPriority,
      },
    }

    const template = templates[exportType]
    return this.createNotification({
      userId,
      type: 'activity_export',
      title: template.title,
      message: template.message,
      priority: template.priority,
      metadata: downloadUrl ? { downloadUrl } : undefined,
    })
  }

  async createSubscriptionNotification(
    userId: string,
    action: 'plan_expiring' | 'payment_success' | 'payment_failed' | 'plan_changed',
    metadata?: Record<string, any>
  ): Promise<DatabaseNotification> {
    const templates = {
      plan_expiring: {
        title: 'Plan Expiring Soon',
        message: 'Your subscription plan is expiring soon.',
        priority: 'high' as NotificationPriority,
      },
      payment_success: {
        title: 'Payment Successful',
        message: 'Your payment has been processed successfully.',
        priority: 'medium' as NotificationPriority,
      },
      payment_failed: {
        title: 'Payment Failed',
        message: 'Your payment could not be processed.',
        priority: 'high' as NotificationPriority,
      },
      plan_changed: {
        title: 'Plan Updated',
        message: 'Your subscription plan has been updated.',
        priority: 'medium' as NotificationPriority,
      },
    }

    const template = templates[action]
    return this.createNotification({
      userId,
      type: 'subscription_plan',
      title: template.title,
      message: template.message,
      priority: template.priority,
      metadata,
    })
  }
}

// Export singleton instance
export const notificationService = new NotificationService()