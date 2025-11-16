import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const privacySettingsSchema = z.object({
  dataCollectionConsent: z.boolean().default(false),
  personalizationConsent: z.boolean().default(false),
  historicalAnalysisConsent: z.boolean().default(false),
  crossSessionTrackingConsent: z.boolean().default(false),
  showPrivacyNotices: z.boolean().default(true),
  dataRetentionPeriod: z.number().min(1).max(365).default(30), // days
  consentDate: z.string().optional(),
  lastUpdated: z.string().optional()
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get privacy settings from database
    const privacyData = await prisma.sellerData.findFirst({
      where: {
        userId: session.user.id,
        type: 'privacy_settings'
      }
    })

    let privacySettings
    if (privacyData) {
      privacySettings = privacyData.data as any
    } else {
      // Return default privacy-first settings
      privacySettings = {
        dataCollectionConsent: false,
        personalizationConsent: false,
        historicalAnalysisConsent: false,
        crossSessionTrackingConsent: false,
        showPrivacyNotices: true,
        dataRetentionPeriod: 30,
        consentDate: null,
        lastUpdated: null
      }
    }

    return NextResponse.json({ 
      success: true,
      data: privacySettings 
    })
  } catch (error) {
    console.error('Get privacy settings error:', error)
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
    const settings = privacySettingsSchema.parse({
      ...body,
      consentDate: new Date().toISOString(),
      lastUpdated: new Date().toISOString()
    })

    // Save privacy settings
    const savedSettings = await prisma.sellerData.upsert({
      where: {
        userId_type: {
          userId: session.user.id,
          type: 'privacy_settings'
        }
      },
      update: {
        data: settings,
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        type: 'privacy_settings',
        data: settings
      }
    })

    // If user revoked consent, clean up their data
    if (!settings.historicalAnalysisConsent || !settings.personalizationConsent) {
      await cleanupUserData(session.user.id, settings)
    }

    return NextResponse.json({ 
      success: true,
      data: savedSettings.data 
    }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Create privacy settings error:', error)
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

    const body = await request.json()
    const settings = privacySettingsSchema.parse({
      ...body,
      lastUpdated: new Date().toISOString()
    })

    // Update privacy settings
    const updatedSettings = await prisma.sellerData.upsert({
      where: {
        userId_type: {
          userId: session.user.id,
          type: 'privacy_settings'
        }
      },
      update: {
        data: settings,
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        type: 'privacy_settings',
        data: settings
      }
    })

    // If user revoked consent, clean up their data
    if (!settings.historicalAnalysisConsent || !settings.personalizationConsent) {
      await cleanupUserData(session.user.id, settings)
    }

    return NextResponse.json({ 
      success: true,
      data: updatedSettings.data 
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Update privacy settings error:', error)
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

    // Delete privacy settings and all associated data
    await prisma.sellerData.deleteMany({
      where: {
        userId: session.user.id,
        type: 'privacy_settings'
      }
    })

    // Clean up all personalization data
    await cleanupUserData(session.user.id, {
      dataCollectionConsent: false,
      personalizationConsent: false,
      historicalAnalysisConsent: false,
      crossSessionTrackingConsent: false
    })

    return NextResponse.json({ 
      success: true,
      message: 'Privacy settings and associated data deleted successfully' 
    })
  } catch (error) {
    console.error('Delete privacy settings error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

/**
 * Clean up user data based on privacy settings
 */
async function cleanupUserData(userId: string, settings: any) {
  try {
    const cleanupTasks = []

    // If historical analysis consent is revoked, delete pattern data
    if (!settings.historicalAnalysisConsent) {
      cleanupTasks.push(
        prisma.sellerData.deleteMany({
          where: {
            userId,
            type: { in: ['user_patterns', 'success_patterns', 'historical_data'] }
          }
        })
      )
    }

    // If personalization consent is revoked, delete personalization data
    if (!settings.personalizationConsent) {
      cleanupTasks.push(
        prisma.sellerData.deleteMany({
          where: {
            userId,
            type: { in: ['personalization_cache', 'recommendation_history'] }
          }
        })
      )
    }

    // If cross-session tracking is revoked, delete session data
    if (!settings.crossSessionTrackingConsent) {
      cleanupTasks.push(
        prisma.sellerData.deleteMany({
          where: {
            userId,
            type: { in: ['session_data', 'cross_session_patterns'] }
          }
        })
      )
    }

    await Promise.all(cleanupTasks)
    console.log(`Cleaned up user data for user ${userId} based on privacy settings`)
  } catch (error) {
    console.error('Error cleaning up user data:', error)
    throw error
  }
}