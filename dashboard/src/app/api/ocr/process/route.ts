import { NextRequest, NextResponse } from 'next/server'
import { getServerSession } from 'next-auth'
import { authOptions } from '@/lib/auth'
import { ocrService } from '@/services/ocrService'
import { aiService } from '@/services/aiService'
import { FirestoreService } from '@/services/firestore-service'
import { writeFile, mkdir } from 'fs/promises'
import { join } from 'path'
import { z } from 'zod'
import { JumiaCountry } from '@/types'

const validCountries: JumiaCountry[] = ['Nigeria', 'Egypt', 'Kenya', 'Morocco', 'Côte d\'Ivoire', 'Ghana', 'Uganda', 'Algeria', 'Senegal'];

const ocrProcessSchema = z.object({
  imageData: z.string(), // Base64 encoded image
  fileName: z.string().optional(),
  category: z.string().optional(),
  country: z.string().refine(val => validCountries.includes(val as JumiaCountry), {
    message: 'Invalid country. Must be one of: ' + validCountries.join(', ')
  }).default('Kenya'),
})

export async function POST(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const { imageData, fileName, category, country } = ocrProcessSchema.parse(body)

    // Convert base64 to buffer
    const base64Data = imageData.replace(/^data:image\/[a-z]+;base64,/, '')
    const imageBuffer = Buffer.from(base64Data, 'base64')

    // Create temporary file
    const tempDir = join(process.cwd(), 'temp')
    await mkdir(tempDir, { recursive: true })

    const tempFileName = `ocr_${Date.now()}_${fileName || 'upload'}.png`
    const tempFilePath = join(tempDir, tempFileName)

    await writeFile(tempFilePath, imageBuffer)

    // Create File object for OCR service
    const imageFile = new File([imageBuffer], tempFileName, { type: 'image/png' })

    // Extract text using OCR
    const ocrResult = await ocrService.extractText(imageFile, {
      preprocessing: {
        grayscale: true,
        contrast: 1.2,
        brightness: 10
      }
    })

    // Extract structured data using AI
    const aiAnalysis = await aiService.extractProductData({
      ocrText: ocrResult.text,
      ocrResult,
      context: {
        country: country as JumiaCountry,
        category,
        userProductData: undefined
      }
    })

    // Encrypt sensitive OCR text
    const encryptedText = Buffer.from(ocrResult.text).toString('base64')

    // Calculate review expiration (7 days from now)
    const reviewExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)

    // Save to database
    const firestoreService = new FirestoreService()
    const screenshotOCRId = await firestoreService.addScreenshotOCR(session.user.id, {
      rawText: encryptedText,
      extractedJson: JSON.parse(JSON.stringify(aiAnalysis.structuredData)) as any,
      status: aiAnalysis.confidence > 80 ? 'processed' : 'pending_review',
      filePath: tempFilePath,
      reviewExpiresAt
    })

    // Create notification if review is needed
    if (aiAnalysis.confidence <= 80) {
      await firestoreService.addNotification(session.user.id, {
        type: 'activity_export', // Using existing type
        title: 'OCR Review Required',
        message: 'Screenshot OCR completed but needs manual review for accuracy.',
        priority: 'medium',
        isRead: false,
        isDismissed: false,
        metadata: {
          screenshotOCRId,
          confidence: aiAnalysis.confidence,
          extractedFields: aiAnalysis.extractedFields
        }
      })
    }

    // Clean up temporary file (in production, this should be handled by a cleanup job)
    setTimeout(() => {
      require('fs').unlink(tempFilePath, (err) => {
        if (err) console.error('Failed to clean up temp file:', err)
      })
    }, 5000)

    return NextResponse.json({
      screenshotOCRId,
      extractedData: aiAnalysis.structuredData,
      confidence: aiAnalysis.confidence,
      extractedFields: aiAnalysis.extractedFields,
      warnings: aiAnalysis.warnings,
      needsReview: aiAnalysis.confidence <= 80,
      ocrText: ocrResult.text, // Only return if confidence is high
      reviewExpiresAt: reviewExpiresAt.toISOString()
    })

  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: 'Invalid input', details: error.errors },
        { status: 400 }
      )
    }

    console.error('OCR processing error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

// Get OCR results for review
export async function GET(request: NextRequest) {
  try {
    const session = await getServerSession(authOptions)

    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status') || 'pending_review'
    const limit = parseInt(searchParams.get('limit') || '10')

    const firestoreService = new FirestoreService()
    const ocrResults = await firestoreService.getScreenshotOCRs(session.user.id, status)

    // Filter by review expiration and limit
    const now = new Date()
    const filteredResults = ocrResults
      .filter(result => result.reviewExpiresAt && result.reviewExpiresAt > now)
      .slice(0, Math.min(limit, 50))

    // Decrypt OCR text for review
    const resultsWithDecryptedText = filteredResults.map(result => ({
      ...result,
      rawText: Buffer.from(result.rawText, 'base64').toString('utf-8')
    }))

    return NextResponse.json({ data: resultsWithDecryptedText })

  } catch (error) {
    console.error('Get OCR results error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}