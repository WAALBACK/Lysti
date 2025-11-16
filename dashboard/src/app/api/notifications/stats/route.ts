import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const [total, unread, byTypeResult, byPriorityResult] = await Promise.all([
      prisma.notification.count({
        where: { userId: session.user.id }
      }),
      prisma.notification.count({
        where: { userId: session.user.id, isRead: false }
      }),
      prisma.notification.groupBy({
        by: ['type'],
        where: { userId: session.user.id },
        _count: { type: true },
      }),
      prisma.notification.groupBy({
        by: ['priority'],
        where: { userId: session.user.id },
        _count: { priority: true },
      }),
    ])

    const byType: Record<string, number> = {
      account_security: 0,
      system_error: 0,
      activity_export: 0,
      subscription_plan: 0,
    }

    const byPriority: Record<string, number> = {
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

    return NextResponse.json({
      data: {
        total,
        unread,
        byType,
        byPriority,
      }
    })
  } catch (error) {
    console.error('Get notification stats error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}