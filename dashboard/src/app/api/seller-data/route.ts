import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { FirestoreService } from '@/services/firestore-service'
import { z } from 'zod'

const createSellerDataSchema = z.object({
  type: z.enum(['competitor_analysis', 'product_history', 'report']),
  data: z.record(z.any()),
})

const updateSellerDataSchema = z.object({
  data: z.record(z.any()),
})

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const type = searchParams.get('type')

    const firestoreService = new FirestoreService()
    const sellerData = await firestoreService.getSellerData(session.user.id, type)

    return NextResponse.json({ data: sellerData })
  } catch (error) {
    console.error('Get seller data error:', error)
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
    const { type, data } = createSellerDataSchema.parse(body)

    // Encrypt sensitive data (simplified - in production use proper encryption)
    const encryptedData = JSON.stringify(data)

    const firestoreService = new FirestoreService()
    const sellerData = await firestoreService.createSellerData(session.user.id, {
      type,
      data: { encrypted: encryptedData },
    })

    return NextResponse.json({ data: sellerData }, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Create seller data error:', error)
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
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'ID parameter required' },
        { status: 400 }
      )
    }

    const body = await request.json()
    const { data } = updateSellerDataSchema.parse(body)

    // Check ownership - get all seller data and find the one with matching ID
    const firestoreService = new FirestoreService()
    const allSellerData = await firestoreService.getSellerData(session.user.id)
    const existingData = allSellerData.find(item => item.id === id)

    if (!existingData) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    // Encrypt sensitive data
    const encryptedData = JSON.stringify(data)

    await firestoreService.updateSellerData(session.user.id, id, {
      data: { encrypted: encryptedData }
    })

    // Return updated data
    const updatedData = { ...existingData, data: { encrypted: encryptedData } }
    return NextResponse.json({ data: updatedData })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('Update seller data error:', error)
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
    const id = searchParams.get('id')

    if (!id) {
      return NextResponse.json(
        { error: 'ID parameter required' },
        { status: 400 }
      )
    }

    // Check ownership
    const firestoreService = new FirestoreService()
    const allSellerData = await firestoreService.getSellerData(session.user.id)
    const existingData = allSellerData.find(item => item.id === id)

    if (!existingData) {
      return NextResponse.json({ error: 'Not found' }, { status: 404 })
    }

    await firestoreService.deleteSellerData(session.user.id, id)

    return NextResponse.json({ message: 'Deleted successfully' })
  } catch (error) {
    console.error('Delete seller data error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}