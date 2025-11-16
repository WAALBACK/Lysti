import { NextRequest, NextResponse } from 'next/server';
import { specificationRecommendationEngine, SpecificationRequest } from '@/services/specificationRecommendationEngine';
import { JumiaRegion } from '@/types/scraped-data';

export async function POST(request: NextRequest) {
    try {
        const body = await request.json();

        // Validate required fields
        if (!body.userProduct || !body.userProduct.name) {
            return NextResponse.json(
                { error: 'Product name is required' },
                { status: 400 }
            );
        }

        // Construct specification request
        const specRequest: SpecificationRequest = {
            userProduct: {
                name: body.userProduct.name,
                category: body.userProduct.category,
                brand: body.userProduct.brand,
                model: body.userProduct.model,
                currentSpecifications: body.userProduct.currentSpecifications || {}
            },
            region: body.region || 'kenya',
            competitorLimit: body.competitorLimit || 20
        };

        console.log('[SpecificationsAPI] Processing request:', {
            productName: specRequest.userProduct.name,
            category: specRequest.userProduct.category,
            region: specRequest.region
        });

        // Generate specification recommendations
        const recommendations = await specificationRecommendationEngine.generateSpecificationRecommendations(specRequest);

        console.log('[SpecificationsAPI] Generated recommendations:', {
            count: recommendations.recommendations.length,
            confidence: recommendations.confidence,
            competitorCount: recommendations.dataQuality.competitorCount
        });

        return NextResponse.json({
            success: true,
            data: recommendations,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('[SpecificationsAPI] Error:', error);

        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to generate specification recommendations',
                timestamp: new Date().toISOString()
            },
            { status: 500 }
        );
    }
}

export async function GET(request: NextRequest) {
    const { searchParams } = new URL(request.url);
    const productName = searchParams.get('productName');
    const category = searchParams.get('category');
    const region = searchParams.get('region') as JumiaRegion || 'kenya';

    if (!productName) {
        return NextResponse.json(
            { error: 'Product name is required' },
            { status: 400 }
        );
    }

    try {
        const specRequest: SpecificationRequest = {
            userProduct: {
                name: productName,
                category: category || undefined
            },
            region,
            competitorLimit: 20
        };

        const recommendations = await specificationRecommendationEngine.generateSpecificationRecommendations(specRequest);

        return NextResponse.json({
            success: true,
            data: recommendations,
            timestamp: new Date().toISOString()
        });

    } catch (error) {
        console.error('[SpecificationsAPI] GET Error:', error);

        return NextResponse.json(
            {
                success: false,
                error: error instanceof Error ? error.message : 'Failed to generate specification recommendations',
                timestamp: new Date().toISOString()
            },
            { status: 500 }
        );
    }
}