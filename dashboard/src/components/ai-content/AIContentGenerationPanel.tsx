'use client';

import React, { useState, useCallback } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import {
  Wand2,
  FileText,
  Settings,
  DollarSign,
  Hash,
  Copy,
  CheckCircle,
  AlertCircle,
  TrendingUp,
  Target,
  Lightbulb
} from 'lucide-react';
import { VendorCenterProduct, JumiaRegion } from '@/types/scraped-data';
import {
  TitleOptimizationResponse,
  DescriptionGenerationResponse,
  SpecificationEnhancementResponse,
  PricingRecommendationResponse,
  KeywordExtractionResponse
} from '@/services/aiContentGenerationService';

interface AIContentGenerationPanelProps {
  userProduct: VendorCenterProduct;
  region: JumiaRegion;
  category?: string;
  onContentGenerated?: (type: string, content: any) => void;
}

interface GenerationState {
  isLoading: boolean;
  error: string | null;
  lastGenerated: Date | null;
}

export function AIContentGenerationPanel({
  userProduct,
  region,
  category,
  onContentGenerated
}: AIContentGenerationPanelProps) {
  // State for each generation type
  const [titleState, setTitleState] = useState<GenerationState>({
    isLoading: false,
    error: null,
    lastGenerated: null
  });
  const [descriptionState, setDescriptionState] = useState<GenerationState>({
    isLoading: false,
    error: null,
    lastGenerated: null
  });
  const [specsState, setSpecsState] = useState<GenerationState>({
    isLoading: false,
    error: null,
    lastGenerated: null
  });
  const [pricingState, setPricingState] = useState<GenerationState>({
    isLoading: false,
    error: null,
    lastGenerated: null
  });
  const [keywordsState, setKeywordsState] = useState<GenerationState>({
    isLoading: false,
    error: null,
    lastGenerated: null
  });

  // Results state
  const [titleResult, setTitleResult] = useState<TitleOptimizationResponse | null>(null);
  const [descriptionResult, setDescriptionResult] = useState<DescriptionGenerationResponse | null>(null);
  const [specsResult, setSpecsResult] = useState<SpecificationEnhancementResponse | null>(null);
  const [pricingResult, setPricingResult] = useState<PricingRecommendationResponse | null>(null);
  const [keywordsResult, setKeywordsResult] = useState<KeywordExtractionResponse | null>(null);

  // Form inputs
  const [titleInputs, setTitleInputs] = useState({
    currentTitle: userProduct.name,
    focusKeywords: ''
  });
  const [descriptionInputs, setDescriptionInputs] = useState({
    currentDescription: '',
    includeFeatures: true,
    includeSpecifications: true
  });
  const [specsInputs, setSpecsInputs] = useState({
    currentSpecifications: '{}'
  });
  const [pricingInputs, setPricingInputs] = useState({
    costPrice: '',
    targetMargin: '25'
  });

  // Copy to clipboard functionality
  const [copiedItems, setCopiedItems] = useState<Set<string>>(new Set());

  const copyToClipboard = useCallback(async (text: string, itemId: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedItems(prev => new Set([...prev, itemId]));
      setTimeout(() => {
        setCopiedItems(prev => {
          const newSet = new Set(prev);
          newSet.delete(itemId);
          return newSet;
        });
      }, 2000);
    } catch (error) {
      console.error('Failed to copy to clipboard:', error);
    }
  }, []);

  // API call helper
  const callAIService = useCallback(async (action: string, data: any) => {
    const response = await fetch('/api/ai-content-generation', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        action,
        userProduct,
        region,
        category,
        ...data
      }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || 'AI service request failed');
    }

    const result = await response.json();
    return result.data;
  }, [userProduct, region, category]);

  // Title optimization
  const optimizeTitle = useCallback(async () => {
    setTitleState({ isLoading: true, error: null, lastGenerated: null });

    try {
      const result = await callAIService('optimize-title', {
        currentTitle: titleInputs.currentTitle,
        focusKeywords: titleInputs.focusKeywords.split(',').map(k => k.trim()).filter(k => k)
      });

      setTitleResult(result);
      setTitleState({ isLoading: false, error: null, lastGenerated: new Date() });
      onContentGenerated?.('title', result);
    } catch (error) {
      setTitleState({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Title optimization failed',
        lastGenerated: null
      });
    }
  }, [titleInputs, callAIService, onContentGenerated]);

  // Description generation
  const generateDescription = useCallback(async () => {
    setDescriptionState({ isLoading: true, error: null, lastGenerated: null });

    try {
      const result = await callAIService('generate-description', {
        currentDescription: descriptionInputs.currentDescription,
        includeFeatures: descriptionInputs.includeFeatures,
        includeSpecifications: descriptionInputs.includeSpecifications
      });

      setDescriptionResult(result);
      setDescriptionState({ isLoading: false, error: null, lastGenerated: new Date() });
      onContentGenerated?.('description', result);
    } catch (error) {
      setDescriptionState({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Description generation failed',
        lastGenerated: null
      });
    }
  }, [descriptionInputs, callAIService, onContentGenerated]);

  // Specification enhancement
  const enhanceSpecifications = useCallback(async () => {
    setSpecsState({ isLoading: true, error: null, lastGenerated: null });

    try {
      let currentSpecs = {};
      try {
        currentSpecs = JSON.parse(specsInputs.currentSpecifications);
      } catch {
        currentSpecs = {};
      }

      const result = await callAIService('enhance-specifications', {
        currentSpecifications: currentSpecs
      });

      setSpecsResult(result);
      setSpecsState({ isLoading: false, error: null, lastGenerated: new Date() });
      onContentGenerated?.('specifications', result);
    } catch (error) {
      setSpecsState({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Specification enhancement failed',
        lastGenerated: null
      });
    }
  }, [specsInputs, callAIService, onContentGenerated]);

  // Pricing recommendation
  const recommendPricing = useCallback(async () => {
    setPricingState({ isLoading: true, error: null, lastGenerated: null });

    try {
      const result = await callAIService('recommend-pricing', {
        costPrice: pricingInputs.costPrice ? parseFloat(pricingInputs.costPrice) : undefined,
        targetMargin: pricingInputs.targetMargin ? parseFloat(pricingInputs.targetMargin) : undefined
      });

      setPricingResult(result);
      setPricingState({ isLoading: false, error: null, lastGenerated: new Date() });
      onContentGenerated?.('pricing', result);
    } catch (error) {
      setPricingState({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Pricing recommendation failed',
        lastGenerated: null
      });
    }
  }, [pricingInputs, callAIService, onContentGenerated]);

  // Keyword extraction
  const extractKeywords = useCallback(async () => {
    setKeywordsState({ isLoading: true, error: null, lastGenerated: null });

    try {
      const result = await callAIService('extract-keywords', {});

      setKeywordsResult(result);
      setKeywordsState({ isLoading: false, error: null, lastGenerated: new Date() });
      onContentGenerated?.('keywords', result);
    } catch (error) {
      setKeywordsState({
        isLoading: false,
        error: error instanceof Error ? error.message : 'Keyword extraction failed',
        lastGenerated: null
      });
    }
  }, [callAIService, onContentGenerated]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Wand2 className="h-5 w-5" />
            AI Content Generation
          </CardTitle>
          <CardDescription>
            Generate optimized content using competitor insights from scraped data
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div>
              <Label className="text-sm font-medium">Product</Label>
              <p className="text-sm text-muted-foreground">{userProduct.name}</p>
            </div>
            <div>
              <Label className="text-sm font-medium">Region</Label>
              <p className="text-sm text-muted-foreground">{region}</p>
            </div>
            <div>
              <Label className="text-sm font-medium">Category</Label>
              <p className="text-sm text-muted-foreground">{category || 'Auto-detected'}</p>
            </div>
          </div>

          <Tabs defaultValue="title" className="w-full">
            <TabsList className="grid w-full grid-cols-5">
              <TabsTrigger value="title">Title</TabsTrigger>
              <TabsTrigger value="description">Description</TabsTrigger>
              <TabsTrigger value="specifications">Specs</TabsTrigger>
              <TabsTrigger value="pricing">Pricing</TabsTrigger>
              <TabsTrigger value="keywords">Keywords</TabsTrigger>
            </TabsList>

            {/* Title Optimization Tab */}
            <TabsContent value="title" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="currentTitle">Current Title</Label>
                  <Input
                    id="currentTitle"
                    value={titleInputs.currentTitle}
                    onChange={(e) => setTitleInputs(prev => ({ ...prev, currentTitle: e.target.value }))}
                    placeholder="Enter current product title"
                  />
                </div>
                <div>
                  <Label htmlFor="focusKeywords">Focus Keywords (comma-separated)</Label>
                  <Input
                    id="focusKeywords"
                    value={titleInputs.focusKeywords}
                    onChange={(e) => setTitleInputs(prev => ({ ...prev, focusKeywords: e.target.value }))}
                    placeholder="wireless, bluetooth, premium"
                  />
                </div>
                <Button
                  onClick={optimizeTitle}
                  disabled={titleState.isLoading}
                  className="w-full"
                >
                  {titleState.isLoading ? (
                    <>
                      <LoadingSpinner className="mr-2 h-4 w-4" />
                      Optimizing Title...
                    </>
                  ) : (
                    <>
                      <Target className="mr-2 h-4 w-4" />
                      Optimize Title
                    </>
                  )}
                </Button>

                {titleState.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{titleState.error}</AlertDescription>
                  </Alert>
                )}

                {titleResult && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center justify-between">
                        Optimized Title
                        <Badge variant="secondary">
                          Score: {titleResult.seoScore}/100
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-3 bg-muted rounded-lg">
                        <div className="flex items-center justify-between">
                          <p className="font-medium">{titleResult.optimizedTitle}</p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(titleResult.optimizedTitle, 'title')}
                          >
                            {copiedItems.has('title') ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Keyword Improvements</Label>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {titleResult.keywordImprovements.map((keyword, index) => (
                            <Badge key={index} variant="outline">{keyword}</Badge>
                          ))}
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Competitor Insights</Label>
                        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
                          {titleResult.competitorInsights.map((insight, index) => (
                            <li key={index}>{insight}</li>
                          ))}
                        </ul>
                      </div>

                      <div className="flex items-center justify-between text-sm">
                        <span className="text-muted-foreground">
                          Confidence: {titleResult.confidence}%
                        </span>
                        {titleState.lastGenerated && (
                          <span className="text-muted-foreground">
                            Generated: {titleState.lastGenerated.toLocaleTimeString()}
                          </span>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* Description Generation Tab */}
            <TabsContent value="description" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="currentDescription">Current Description</Label>
                  <Textarea
                    id="currentDescription"
                    value={descriptionInputs.currentDescription}
                    onChange={(e) => setDescriptionInputs(prev => ({ ...prev, currentDescription: e.target.value }))}
                    placeholder="Enter current product description (optional)"
                    rows={3}
                  />
                </div>
                <div className="flex items-center space-x-4">
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={descriptionInputs.includeFeatures}
                      onChange={(e) => setDescriptionInputs(prev => ({ ...prev, includeFeatures: e.target.checked }))}
                    />
                    <span className="text-sm">Include Features</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      checked={descriptionInputs.includeSpecifications}
                      onChange={(e) => setDescriptionInputs(prev => ({ ...prev, includeSpecifications: e.target.checked }))}
                    />
                    <span className="text-sm">Include Specifications</span>
                  </label>
                </div>
                <Button
                  onClick={generateDescription}
                  disabled={descriptionState.isLoading}
                  className="w-full"
                >
                  {descriptionState.isLoading ? (
                    <>
                      <LoadingSpinner className="mr-2 h-4 w-4" />
                      Generating Description...
                    </>
                  ) : (
                    <>
                      <FileText className="mr-2 h-4 w-4" />
                      Generate Description
                    </>
                  )}
                </Button>

                {descriptionState.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{descriptionState.error}</AlertDescription>
                  </Alert>
                )}

                {descriptionResult && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center justify-between">
                        Optimized Description
                        <Badge variant="secondary">
                          Confidence: {descriptionResult.confidence}%
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-3 bg-muted rounded-lg">
                        <div className="flex items-start justify-between">
                          <p className="text-sm whitespace-pre-wrap flex-1">{descriptionResult.optimizedDescription}</p>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(descriptionResult.optimizedDescription, 'description')}
                            className="ml-2"
                          >
                            {copiedItems.has('description') ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Key Features</Label>
                        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
                          {descriptionResult.keyFeatures.map((feature, index) => (
                            <li key={index}>{feature}</li>
                          ))}
                        </ul>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Selling Points</Label>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {descriptionResult.sellingPoints.map((point, index) => (
                            <Badge key={index} variant="outline">{point}</Badge>
                          ))}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* Specifications Enhancement Tab */}
            <TabsContent value="specifications" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="currentSpecs">Current Specifications (JSON format)</Label>
                  <Textarea
                    id="currentSpecs"
                    value={specsInputs.currentSpecifications}
                    onChange={(e) => setSpecsInputs(prev => ({ ...prev, currentSpecifications: e.target.value }))}
                    placeholder='{"brand": "Example", "color": "Black"}'
                    rows={4}
                  />
                </div>
                <Button
                  onClick={enhanceSpecifications}
                  disabled={specsState.isLoading}
                  className="w-full"
                >
                  {specsState.isLoading ? (
                    <>
                      <LoadingSpinner className="mr-2 h-4 w-4" />
                      Enhancing Specifications...
                    </>
                  ) : (
                    <>
                      <Settings className="mr-2 h-4 w-4" />
                      Enhance Specifications
                    </>
                  )}
                </Button>

                {specsState.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{specsState.error}</AlertDescription>
                  </Alert>
                )}

                {specsResult && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Enhanced Specifications</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="p-3 bg-muted rounded-lg">
                        <div className="flex items-start justify-between">
                          <pre className="text-sm whitespace-pre-wrap flex-1">
                            {JSON.stringify(specsResult.enhancedSpecifications, null, 2)}
                          </pre>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => copyToClipboard(JSON.stringify(specsResult.enhancedSpecifications, null, 2), 'specs')}
                            className="ml-2"
                          >
                            {copiedItems.has('specs') ? (
                              <CheckCircle className="h-4 w-4 text-green-500" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Missing Specifications</Label>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {specsResult.missingSpecs.map((spec, index) => (
                            <Badge key={index} variant="destructive">{spec}</Badge>
                          ))}
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Competitor Advantages</Label>
                        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
                          {specsResult.competitorAdvantages.map((advantage, index) => (
                            <li key={index}>{advantage}</li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* Pricing Recommendation Tab */}
            <TabsContent value="pricing" className="space-y-4">
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="costPrice">Cost Price ({userProduct.currency})</Label>
                    <Input
                      id="costPrice"
                      type="number"
                      value={pricingInputs.costPrice}
                      onChange={(e) => setPricingInputs(prev => ({ ...prev, costPrice: e.target.value }))}
                      placeholder="0.00"
                    />
                  </div>
                  <div>
                    <Label htmlFor="targetMargin">Target Margin (%)</Label>
                    <Input
                      id="targetMargin"
                      type="number"
                      value={pricingInputs.targetMargin}
                      onChange={(e) => setPricingInputs(prev => ({ ...prev, targetMargin: e.target.value }))}
                      placeholder="25"
                    />
                  </div>
                </div>
                <Button
                  onClick={recommendPricing}
                  disabled={pricingState.isLoading}
                  className="w-full"
                >
                  {pricingState.isLoading ? (
                    <>
                      <LoadingSpinner className="mr-2 h-4 w-4" />
                      Analyzing Pricing...
                    </>
                  ) : (
                    <>
                      <DollarSign className="mr-2 h-4 w-4" />
                      Recommend Pricing
                    </>
                  )}
                </Button>

                {pricingState.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{pricingState.error}</AlertDescription>
                  </Alert>
                )}

                {pricingResult && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg flex items-center justify-between">
                        Pricing Recommendation
                        <Badge variant="secondary">
                          {pricingResult.competitorAnalysis.pricePosition}
                        </Badge>
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-4">
                        <div className="p-3 bg-muted rounded-lg">
                          <Label className="text-sm font-medium">Recommended Price</Label>
                          <p className="text-2xl font-bold text-green-600">
                            {pricingResult.recommendedPrice.toFixed(2)} {userProduct.currency}
                          </p>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <Label className="text-sm font-medium">Price Range</Label>
                          <p className="text-lg">
                            {pricingResult.priceRange.min.toFixed(2)} - {pricingResult.priceRange.max.toFixed(2)} {userProduct.currency}
                          </p>
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Competitor Analysis</Label>
                        <div className="grid grid-cols-3 gap-2 mt-2 text-sm">
                          <div>Average: {pricingResult.competitorAnalysis.averagePrice.toFixed(2)}</div>
                          <div>Lowest: {pricingResult.competitorAnalysis.lowestPrice.toFixed(2)}</div>
                          <div>Highest: {pricingResult.competitorAnalysis.highestPrice.toFixed(2)}</div>
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Profit Analysis</Label>
                        <div className="grid grid-cols-3 gap-2 mt-2 text-sm">
                          <div>Margin: {pricingResult.profitAnalysis.margin.toFixed(1)}%</div>
                          <div>Profit: {pricingResult.profitAnalysis.profit.toFixed(2)}</div>
                          <div>ROI: {pricingResult.profitAnalysis.roi.toFixed(1)}%</div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            {/* Keywords Extraction Tab */}
            <TabsContent value="keywords" className="space-y-4">
              <div className="space-y-4">
                <Button
                  onClick={extractKeywords}
                  disabled={keywordsState.isLoading}
                  className="w-full"
                >
                  {keywordsState.isLoading ? (
                    <>
                      <LoadingSpinner className="mr-2 h-4 w-4" />
                      Extracting Keywords...
                    </>
                  ) : (
                    <>
                      <Hash className="mr-2 h-4 w-4" />
                      Extract Keywords
                    </>
                  )}
                </Button>

                {keywordsState.error && (
                  <Alert variant="destructive">
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>{keywordsState.error}</AlertDescription>
                  </Alert>
                )}

                {keywordsResult && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Keyword Analysis</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div>
                        <Label className="text-sm font-medium">Primary Keywords</Label>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {keywordsResult.primaryKeywords.map((keyword, index) => (
                            <Badge key={index} variant="default">{keyword}</Badge>
                          ))}
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Secondary Keywords</Label>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {keywordsResult.secondaryKeywords.map((keyword, index) => (
                            <Badge key={index} variant="secondary">{keyword}</Badge>
                          ))}
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Missing Keywords</Label>
                        <div className="flex flex-wrap gap-2 mt-2">
                          {keywordsResult.missingKeywords.map((keyword, index) => (
                            <Badge key={index} variant="destructive">{keyword}</Badge>
                          ))}
                        </div>
                      </div>

                      <div>
                        <Label className="text-sm font-medium">Keyword Gaps</Label>
                        <ul className="list-disc list-inside text-sm text-muted-foreground mt-2 space-y-1">
                          {keywordsResult.keywordGaps.map((gap, index) => (
                            <li key={index}>{gap}</li>
                          ))}
                        </ul>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}