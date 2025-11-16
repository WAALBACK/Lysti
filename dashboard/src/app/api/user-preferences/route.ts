import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { prisma } from '@/lib/prisma'
import { z } from 'zod'

const userPreferencesSchema = z.object({
  aiRecommendations: z.object({
    enabled: z.boolean().default(true),
    pricingEnabled: z.boolean().default(true),
    skuEnabled: z.boolean().default(true),
    specificationsEnabled: z.boolean().default(true),
    confidenceThreshold: z.number().min(0).max(1).default(0.7),
    maxSuggestions: z.number().min(1).max(10).default(5)
  }).optional(),
  personalization: z.object({
    useHistoricalData: z.boolean().default(true),
    adaptToSuccessPatterns: z.boolean().default(true),
    crossCategoryLearning: z.boolean().default(false),
    regionSpecificTuning: z.boolean().default(true)
  }).optional(),
  fieldPreferences: z.record(z.any()).optional(),
  uiPreferences: z.object({
    dropdownPosition: z.enum(['below', 'above', 'auto']).default('auto'),
    animationsEnabled: z.boolean().default(true),
    compactMode: z.boolean().default(false),
    keyboardShortcuts: z.boolean().default(true)
  }).optional()
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Get user preferences from database
    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: {
        id: true,
        countryCode: true,
        currency: true,
        // We'll store preferences in a JSON field or separate table
        // For now, we'll use the existing user fields and extend with defaults
      }
    })

    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 })
    }

    // Check if user has stored preferences (we'll need to add this to schema)
    // For now, return default preferences with user's region info
    const preferences = {
      aiRecommendations: {
        enabled: true,
        pricingEnabled: true,
        skuEnabled: true,
        specificationsEnabled: true,
        confidenceThreshold: 0.7,
        maxSuggestions: 5
      },
      personalization: {
        useHistoricalData: true,
        adaptToSuccessPatterns: true,
        crossCategoryLearning: false,
        regionSpecificTuning: true
      },
      fieldPreferences: {},
      uiPreferences: {
        dropdownPosition: 'auto',
        animationsEnabled: true,
        compactMode: false,
        keyboardShortcuts: true
      },
      regionInfo: {
        countryCode: user.countryCode,
        currency: user.currency
      }
    }

    return NextResponse.json({ 
      success: true,
      data: preferences 
    })
  } catch (error) {
    console.error('Get user preferences error:', error)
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
    const preferences = userPreferencesSchema.parse(body)

    // For now, we'll store preferences in the user's sellerData as a JSON record
    // In a production system, you'd want a dedicated preferences table
    const savedPreferences = await prisma.sellerData.upsert({
      where: {
        userId_type: {
          userId: session.user.id,
          type: 'user_preferences'
        }
      },
      update: {
        data: preferences,
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        type: 'user_preferences',
        data: preferences
      }
    })

    return NextResponse.json({ 
      success: true,
      data: savedPreferences.data 
    }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Create user preferences error:', error)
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
    const preferences = userPreferencesSchema.parse(body)

    // Update existing preferences
    const updatedPreferences = await prisma.sellerData.upsert({
      where: {
        userId_type: {
          userId: session.user.id,
          type: 'user_preferences'
        }
      },
      update: {
        data: preferences,
        updatedAt: new Date()
      },
      create: {
        userId: session.user.id,
        type: 'user_preferences',
        data: preferences
      }
    })

    return NextResponse.json({ 
      success: true,
      data: updatedPreferences.data 
    })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Update user preferences error:', error)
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

    // Delete user preferences
    await prisma.sellerData.deleteMany({
      where: {
        userId: session.user.id,
        type: 'user_preferences'
      }
    })

    return NextResponse.json({ 
      success: true,
      message: 'User preferences deleted successfully' 
    })
  } catch (error) {
    console.error('Delete user preferences error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}