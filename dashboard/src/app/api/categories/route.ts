import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { FirestoreService } from '@/services/firestore-service'
import { getCommissionRate, getCurrencyByCountryCode } from '@/lib/countryUtils'

export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)
    let userCountry = 'KE' // default

    if (session?.user?.id) {
      const firestoreService = new FirestoreService()
      const user = await firestoreService.getUserById(session.user.id)
      if (user?.countryCode) {
        userCountry = user.countryCode
      }
    }

    const firestoreService = new FirestoreService()
    const categories = await firestoreService.getCategories()

    // Override commission rates based on user's country
    const userCurrency = getCurrencyByCountryCode(userCountry)

    return NextResponse.json({
      categories: categories.map(cat => ({
        id: cat.id,
        name: cat.name,
        commissionPercent: getCommissionRate(userCountry, cat.name),
        currencyCode: userCurrency
      })),
      userCountry,
      userCurrency
    })

  } catch (error) {
    console.error('Get categories error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Admin endpoint to create/update categories
export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    // Check if user is admin (you might want to add role checking)
    if (session.user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 })
    }

    const body = await request.json()
    const { name, commissionPercent, currencyCode = 'KES' } = body

    if (!name || commissionPercent === undefined) {
      return NextResponse.json(
        { error: 'Name and commission percent are required' },
        { status: 400 }
      )
    }

    const firestoreService = new FirestoreService()
    const category = await firestoreService.upsertCategory({
      name,
      commissionPercent,
      currencyCode
    })

    return NextResponse.json({
      message: 'Category saved successfully',
      category
    })

  } catch (error) {
    console.error('Save category error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}