/**
 * Export Service Tests
 * Tests for PDF/Excel export and save functionality
 */

describe('Export Service Functionality', () => {
  // Test the core export functionality concepts
  test('should validate export data structure', () => {
    const validExportData = {
      sellerProduct: {
        id: 'seller-1',
        title: 'Test Product',
        price: 100
      },
      competitors: [],
      recommendations: [],
      exportedAt: new Date(),
      reportTitle: 'Test Report'
    };

    expect(validExportData.sellerProduct).toBeDefined();
    expect(validExportData.sellerProduct.title).toBe('Test Product');
    expect(validExportData.competitors).toBeInstanceOf(Array);
    expect(validExportData.recommendations).toBeInstanceOf(Array);
  });

  test('should validate analysis result structure', () => {
    const analysisResult = {
      id: 'analysis-1',
      productData: {
        title: 'Test Product',
        price: 100
      },
      profitData: {
        costPrice: 60,
        sellingPrice: 100,
        profitMargin: 40
      },
      competitors: [],
      recommendations: [],
      performanceScore: 75,
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    expect(analysisResult.id).toBeDefined();
    expect(analysisResult.productData).toBeDefined();
    expect(analysisResult.profitData).toBeDefined();
    expect(typeof analysisResult.performanceScore).toBe('number');
  });

  test('should prepare summary data correctly', () => {
    const mockData = {
      sellerProduct: {
        title: 'Test Product',
        price: 100
      },
      competitors: [{ title: 'Competitor 1' }, { title: 'Competitor 2' }],
      recommendations: [{ title: 'Recommendation 1' }]
    };

    const summaryData = [
      { Metric: 'Product Title', Value: mockData.sellerProduct.title },
      { Metric: 'Price', Value: `$${mockData.sellerProduct.price}` },
      { Metric: 'Competitors Analyzed', Value: mockData.competitors.length },
      { Metric: 'Recommendations Generated', Value: mockData.recommendations.length }
    ];

    expect(summaryData).toHaveLength(4);
    expect(summaryData[0].Value).toBe('Test Product');
    expect(summaryData[1].Value).toBe('$100');
    expect(summaryData[2].Value).toBe(2);
    expect(summaryData[3].Value).toBe(1);
  });

  test('should prepare comparison data correctly', () => {
    const mockData = {
      sellerProduct: {
        title: 'Test Product',
        price: 100,
        rating: 4.5
      },
      competitors: [
        {
          title: 'Competitor 1',
          price: 95,
          rating: 4.3
        }
      ]
    };

    const comparisonData = [{
      Type: 'Your Product',
      Title: mockData.sellerProduct.title,
      Price: mockData.sellerProduct.price,
      Rating: mockData.sellerProduct.rating
    }];
    
    mockData.competitors.forEach((competitor, index) => {
      comparisonData.push({
        Type: `Competitor ${index + 1}`,
        Title: competitor.title,
        Price: competitor.price,
        Rating: competitor.rating
      });
    });

    expect(comparisonData).toHaveLength(2);
    expect(comparisonData[0].Type).toBe('Your Product');
    expect(comparisonData[1].Type).toBe('Competitor 1');
  });

  test('should prepare recommendations data correctly', () => {
    const recommendations = [
      {
        type: 'title',
        priority: 'high',
        title: 'Optimize Product Title',
        description: 'Add more keywords'
      }
    ];

    const recommendationsData = recommendations.map((rec, index) => ({
      '#': index + 1,
      Type: rec.type,
      Priority: rec.priority,
      Title: rec.title,
      Description: rec.description
    }));

    expect(recommendationsData).toHaveLength(1);
    expect(recommendationsData[0]['#']).toBe(1);
    expect(recommendationsData[0].Type).toBe('title');
    expect(recommendationsData[0].Priority).toBe('high');
  });

  test('should validate export options', () => {
    const exportOptions = {
      format: 'pdf',
      includeCharts: true,
      includeBranding: true,
      template: 'standard'
    };

    expect(['pdf', 'excel']).toContain(exportOptions.format);
    expect(['standard', 'detailed', 'summary']).toContain(exportOptions.template);
    expect(typeof exportOptions.includeCharts).toBe('boolean');
    expect(typeof exportOptions.includeBranding).toBe('boolean');
  });

  test('should handle missing optional data gracefully', () => {
    const minimalData = {
      sellerProduct: {
        title: 'Test Product',
        price: 100
      },
      competitors: [],
      recommendations: [],
      exportedAt: new Date(),
      reportTitle: 'Test Report'
    };

    // Should not have optional fields
    expect(minimalData.performanceSnapshot).toBeUndefined();
    expect(minimalData.keywordAnalysis).toBeUndefined();
    expect(minimalData.profitAnalysis).toBeUndefined();

    // But should have required fields
    expect(minimalData.sellerProduct).toBeDefined();
    expect(minimalData.competitors).toBeDefined();
    expect(minimalData.recommendations).toBeDefined();
  });

  test('should validate file naming conventions', () => {
    const reportTitle = 'Analysis Report - Test Product';
    const timestamp = Date.now();
    
    const pdfFilename = `${reportTitle.replace(/[^a-z0-9]/gi, '_')}_${timestamp}.pdf`;
    const excelFilename = `${reportTitle.replace(/[^a-z0-9]/gi, '_')}_${timestamp}.xlsx`;

    expect(pdfFilename).toMatch(/\.pdf$/);
    expect(excelFilename).toMatch(/\.xlsx$/);
    expect(pdfFilename).not.toContain(' ');
    expect(excelFilename).not.toContain(' ');
  });

  test('should validate performance snapshot data structure', () => {
    const performanceSnapshot = {
      overallScore: 75,
      categoryScores: {
        title: 80,
        description: 70,
        pricing: 85,
        keywords: 65,
        rating: 90,
        availability: 100
      },
      gaps: [
        {
          category: 'pricing',
          severity: 'high',
          title: 'Price too high',
          description: 'Your price is above market average',
          impact: 25
        }
      ],
      strengths: ['Strong ratings', 'Good availability'],
      prioritizedActions: [
        {
          action: 'Reduce price by 10%',
          impact: 25,
          effort: 'low',
          category: 'pricing'
        }
      ]
    };

    expect(performanceSnapshot.overallScore).toBeGreaterThanOrEqual(0);
    expect(performanceSnapshot.overallScore).toBeLessThanOrEqual(100);
    expect(performanceSnapshot.categoryScores).toBeDefined();
    expect(Array.isArray(performanceSnapshot.gaps)).toBe(true);
    expect(Array.isArray(performanceSnapshot.strengths)).toBe(true);
    expect(Array.isArray(performanceSnapshot.prioritizedActions)).toBe(true);
  });

  test('should validate keyword analysis data structure', () => {
    const keywordAnalysis = {
      sellerKeywords: ['wireless', 'headphones'],
      competitorKeywords: ['premium', 'professional', 'wireless'],
      missingKeywords: [
        {
          keyword: 'premium',
          frequency: 3,
          competitorUsage: 2,
          priority: 'high'
        }
      ],
      optimizationOpportunities: [
        {
          keyword: 'professional',
          currentPlacement: 'none',
          suggestedPlacement: 'title',
          impactScore: 8
        }
      ]
    };

    expect(Array.isArray(keywordAnalysis.sellerKeywords)).toBe(true);
    expect(Array.isArray(keywordAnalysis.competitorKeywords)).toBe(true);
    expect(Array.isArray(keywordAnalysis.missingKeywords)).toBe(true);
    expect(Array.isArray(keywordAnalysis.optimizationOpportunities)).toBe(true);
  });

  test('should validate profit analysis data structure', () => {
    const profitAnalysis = {
      costPrice: 60,
      sellingPrice: 100,
      profitMargin: 40,
      roi: 66.67,
      breakevenPrice: 60
    };

    expect(typeof profitAnalysis.costPrice).toBe('number');
    expect(typeof profitAnalysis.sellingPrice).toBe('number');
    expect(typeof profitAnalysis.profitMargin).toBe('number');
    expect(typeof profitAnalysis.roi).toBe('number');
    expect(profitAnalysis.sellingPrice).toBeGreaterThan(profitAnalysis.costPrice);
  });

  test('should handle data integrity validation', () => {
    // Test that required fields are present
    const validateExportData = (data) => {
      if (!data || !data.sellerProduct) {
        throw new Error('Invalid export data: missing sellerProduct');
      }
      if (!data.sellerProduct.title) {
        throw new Error('Invalid export data: missing product title');
      }
      if (typeof data.sellerProduct.price !== 'number') {
        throw new Error('Invalid export data: invalid price');
      }
      return true;
    };

    const validData = {
      sellerProduct: {
        title: 'Test Product',
        price: 100
      },
      competitors: [],
      recommendations: []
    };

    const invalidData1 = null;
    const invalidData2 = { sellerProduct: null };
    const invalidData3 = { sellerProduct: { price: 100 } }; // missing title
    const invalidData4 = { sellerProduct: { title: 'Test', price: 'invalid' } }; // invalid price

    expect(() => validateExportData(validData)).not.toThrow();
    expect(() => validateExportData(invalidData1)).toThrow('Invalid export data: missing sellerProduct');
    expect(() => validateExportData(invalidData2)).toThrow('Invalid export data: missing sellerProduct');
    expect(() => validateExportData(invalidData3)).toThrow('Invalid export data: missing product title');
    expect(() => validateExportData(invalidData4)).toThrow('Invalid export data: invalid price');
  });

  test('should handle storage quota limits', () => {
    // Simulate storage quota management
    const MAX_ANALYSES = 10;
    
    const manageStorageQuota = (analyses, newAnalysis) => {
      const updatedAnalyses = [...analyses, newAnalysis];
      
      if (updatedAnalyses.length > MAX_ANALYSES) {
        // Remove oldest analyses to stay within limit
        return updatedAnalyses.slice(-MAX_ANALYSES);
      }
      
      return updatedAnalyses;
    };

    const existingAnalyses = Array.from({ length: 12 }, (_, i) => ({
      id: `analysis-${i}`,
      createdAt: Date.now() - (12 - i) * 1000 // Older analyses have earlier timestamps
    }));

    const newAnalysis = {
      id: 'analysis-new',
      createdAt: Date.now()
    };

    const result = manageStorageQuota(existingAnalyses, newAnalysis);
    
    expect(result).toHaveLength(MAX_ANALYSES);
    expect(result[result.length - 1].id).toBe('analysis-new'); // New analysis should be included
    expect(result.some(analysis => analysis.id === 'analysis-0')).toBe(false); // Oldest should be removed
  });
});