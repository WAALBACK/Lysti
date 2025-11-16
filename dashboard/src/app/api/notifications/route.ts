import { NextRequest, NextResponse } from 'next/server'
import { FirestoreService } from '@/services/firestore-service'
import { z } from 'zod'

const createNotificationSchema = z.object({
  type: z.enum(['account_security', 'system_error', 'activity_export', 'subscription_plan']),
  title: z.string().min(1),
  message: z.string().min(1),
  priority: z.enum(['low', 'medium', 'high']).default('medium'),
  metadata: z.record(z.any()).optional(),
})

const updateNotificationSchema = z.object({
  isRead: z.boolean().optional(),
  isDismissed: z.boolean().optional(),
})

const bulkUpdateSchema = z.object({
  notificationIds: z.array(z.string()),
  action: z.enum(['mark_read', 'mark_unread', 'dismiss', 'delete']),
})

export async function GET(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id')
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const firestoreService = new FirestoreService()
    const { searchParams } = new URL(request.url)
    const page = parseInt(searchParams.get('page') || '1')
    const limit = parseInt(searchParams.get('limit') || '20')
    const type = searchParams.get('type')
    const isRead = searchParams.get('isRead')
    const priority = searchParams.get('priority')

    // Get notifications with filtering
    const isReadFilter = isRead !== null ? isRead === 'true' : undefined
    const notifications = await firestoreService.getNotifications(userId, isReadFilter)

    // Apply additional filters
    let filteredNotifications = notifications
    if (type) {
      filteredNotifications = filteredNotifications.filter(n => n.type === type)
    }
    if (priority) {
      filteredNotifications = filteredNotifications.filter(n => n.priority === priority)
    }

    // Sort by createdAt desc
    filteredNotifications.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())

    // Pagination
    const total = filteredNotifications.length
    const startIndex = (page - 1) * limit
    const endIndex = startIndex + limit
    const paginatedNotifications = filteredNotifications.slice(startIndex, endIndex)
    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      data: paginatedNotifications,
      pagination: {
        page,
        limit,
        total,
        totalPages,
      },
    })
  } catch (error) {
    console.error('Get notifications error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id')
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const firestoreService = new FirestoreService()
    const body = await request.json()
    const { type, title, message, priority, metadata } = createNotificationSchema.parse(body)

    const notificationId = await firestoreService.addNotification(userId, {
      type,
      title,
      message,
      priority,
      isRead: false,
      isDismissed: false,
      metadata
    })

    return NextResponse.json({
      data: {
        id: notificationId,
        type,
        title,
        message,
        priority,
        isRead: false,
        isDismissed: false,
        metadata,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Create notification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id')
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const firestoreService = new FirestoreService()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')
    const bulk = searchParams.get('bulk') === 'true'

    if (bulk) {
      const body = await request.json()
      const { notificationIds, action } = bulkUpdateSchema.parse(body)

      // For bulk operations, we'll need to implement batch updates in FirestoreService
      // For now, handle individually
      for (const notificationId of notificationIds) {
        switch (action) {
          case 'mark_read':
            await firestoreService.markNotificationAsRead(userId, notificationId)
            break
          case 'mark_unread':
            // Need to implement markUnread in FirestoreService
            await firestoreService.updateNotification(userId, notificationId, { isRead: false })
            break
          case 'dismiss':
            await firestoreService.updateNotification(userId, notificationId, { isDismissed: true })
            break
          case 'delete':
            await firestoreService.deleteNotification(userId, notificationId)
            break
        }
      }

      return NextResponse.json({ message: 'Notifications updated successfully' })
    }

    if (!id) {
      return NextResponse.json(
        { error: 'ID parameter required' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const updateData = updateNotificationSchema.parse(body)

    await firestoreService.updateNotification(userId, id, updateData)

    return NextResponse.json({ message: 'Notification updated successfully' })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Update notification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const userId = request.headers.get('x-user-id')
    if (!userId) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const firestoreService = new FirestoreService()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'ID parameter required' },
        { status: 400 }
      )
    }

    await firestoreService.deleteNotification(userId, id)

    return NextResponse.json({ message: 'Notification deleted successfully' })
  } catch (error) {
    console.error('Delete notification error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}