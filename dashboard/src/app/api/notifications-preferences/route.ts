import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const updatePreferenceSchema = z.object({
  notificationType: z.enum(['account_security', 'system_error', 'activity_export', 'subscription_plan']),
  emailEnabled: z.boolean().optional(),
  inAppEnabled: z.boolean().optional(),
  autoDismiss: z.boolean().optional(),
  autoDismissDelay: z.number().min(1).max(1440).optional(), // 1 minute to 24 hours
})

const bulkUpdateSchema = z.object({
  preferences: z.array(updatePreferenceSchema),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const preferences = await prisma.notificationPreference.findMany({
      where: { userId: session.user.id },
      orderBy: { notificationType: 'asc' },
    })

    return NextResponse.json({ data: preferences })
  } catch (error) {
    console.error('Get notification preferences error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { notificationType, emailEnabled, inAppEnabled, autoDismiss, autoDismissDelay } = updatePreferenceSchema.parse(body)

    const preference = await prisma.notificationPreference.upsert({
      where: {
        userId_notificationType: {
          userId: session.user.id,
          notificationType,
        },
      },
      update: {
        emailEnabled,
        inAppEnabled,
        autoDismiss,
        autoDismissDelay,
      },
      create: {
        userId: session.user.id,
        notificationType,
        emailEnabled: emailEnabled ?? true,
        inAppEnabled: inAppEnabled ?? true,
        autoDismiss: autoDismiss ?? false,
        autoDismissDelay,
      },
    })

    return NextResponse.json({ data: preference }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Create notification preference error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const bulk = searchParams.get('bulk') === 'true'

    if (bulk) {
      const body = await request.json()
      const { preferences } = bulkUpdateSchema.parse(body)

      const results = await Promise.all(
        preferences.map(async (pref) => {
          return await prisma.notificationPreference.upsert({
            where: {
              userId_notificationType: {
                userId: session.user.id,
                notificationType: pref.notificationType,
              },
            },
            update: {
              emailEnabled: pref.emailEnabled,
              inAppEnabled: pref.inAppEnabled,
              autoDismiss: pref.autoDismiss,
              autoDismissDelay: pref.autoDismissDelay,
            },
            create: {
              userId: session.user.id,
              notificationType: pref.notificationType,
              emailEnabled: pref.emailEnabled ?? true,
              inAppEnabled: pref.inAppEnabled ?? true,
              autoDismiss: pref.autoDismiss ?? false,
              autoDismissDelay: pref.autoDismissDelay,
            },
          })
        })
      )

      return NextResponse.json({ data: results })
    }

    const body = await request.json()
    const { notificationType, emailEnabled, inAppEnabled, autoDismiss, autoDismissDelay } = updatePreferenceSchema.parse(body)

    const preference = await prisma.notificationPreference.upsert({
      where: {
        userId_notificationType: {
          userId: session.user.id,
          notificationType,
        },
      },
      update: {
        emailEnabled,
        inAppEnabled,
        autoDismiss,
        autoDismissDelay,
      },
      create: {
        userId: session.user.id,
        notificationType,
        emailEnabled: emailEnabled ?? true,
        inAppEnabled: inAppEnabled ?? true,
        autoDismiss: autoDismiss ?? false,
        autoDismissDelay,
      },
    })

    return NextResponse.json({ data: preference })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Update notification preference error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const notificationType = searchParams.get('type')

    if (!notificationType) {
      return NextResponse.json(
        { error: 'Type parameter required' },
        { status: 400 }
      )
    }

    await prisma.notificationPreference.deleteMany({
      where: {
        userId: session.user.id,
        notificationType: notificationType as any,
      },
    })

    return NextResponse.json({ message: 'Notification preference deleted successfully' })
  } catch (error) {
    console.error('Delete notification preference error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}