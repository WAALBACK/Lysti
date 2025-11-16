'use client'

import React, { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Shield, Eye, Database, Clock, Download, Trash2, Info } from 'lucide-react'

interface PrivacySettings {
  dataCollectionConsent: boolean
  personalizationConsent: boolean
  historicalAnalysisConsent: boolean
  crossSessionTrackingConsent: boolean
  showPrivacyNotices: boolean
  dataRetentionPeriod: number
  consentDate?: string
  lastUpdated?: string
}

interface DataUsageInfo {
  consentStatus: Record<string, boolean>
  dataCollected: {
    historicalPatterns: number
    cachedRecommendations: number
    lastUpdated: string
  }
  dataUsage: {
    personalizationActive: boolean
    historicalAnalysisActive: boolean
    crossSessionTrackingActive: boolean
  }
  dataRetention: {
    patternCacheExpiry: string
    historicalPatternsRetention: string
    sessionDataRetention: string
  }
  userRights: {
    canViewData: boolean
    canExportData: boolean
    canDeleteData: boolean
    canRevokeConsent: boolean
  }
}

export default function PrivacySettingsPanel() {
  const [settings, setSettings] = useState<PrivacySettings | null>(null)
  const [dataUsage, setDataUsage] = useState<DataUsageInfo | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)

  useEffect(() => {
    loadPrivacySettings()
    loadDataUsageInfo()
  }, [])

  const loadPrivacySettings = async () => {
    try {
      const response = await fetch('/api/privacy-settings')
      const result = await response.json()
      
      if (result.success) {
        setSettings(result.data)
      } else {
        setMessage({ type: 'error', text: 'Failed to load privacy settings' })
      }
    } catch (error) {
      console.error('Error loading privacy settings:', error)
      setMessage({ type: 'error', text: 'Failed to load privacy settings' })
    } finally {
      setLoading(false)
    }
  }

  const loadDataUsageInfo = async () => {
    try {
      // This would be a separate API endpoint for transparency data
      const response = await fetch('/api/privacy-settings/transparency')
      if (response.ok) {
        const result = await response.json()
        setDataUsage(result.data)
      }
    } catch (error) {
      console.error('Error loading data usage info:', error)
    }
  }

  const updateSettings = async (newSettings: Partial<PrivacySettings>) => {
    if (!settings) return

    setSaving(true)
    try {
      const updatedSettings = { ...settings, ...newSettings }
      
      const response = await fetch('/api/privacy-settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(updatedSettings),
      })

      const result = await response.json()
      
      if (result.success) {
        setSettings(result.data)
        setMessage({ type: 'success', text: 'Privacy settings updated successfully' })
        
        // Reload data usage info to reflect changes
        await loadDataUsageInfo()
      } else {
        setMessage({ type: 'error', text: 'Failed to update privacy settings' })
      }
    } catch (error) {
      console.error('Error updating privacy settings:', error)
      setMessage({ type: 'error', text: 'Failed to update privacy settings' })
    } finally {
      setSaving(false)
    }
  }

  const exportUserData = async () => {
    try {
      const response = await fetch('/api/privacy-settings/export', {
        method: 'POST'
      })
      
      if (response.ok) {
        const blob = await response.blob()
        const url = window.URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = `user-data-export-${new Date().toISOString().split('T')[0]}.json`
        document.body.appendChild(a)
        a.click()
        window.URL.revokeObjectURL(url)
        document.body.removeChild(a)
        
        setMessage({ type: 'success', text: 'User data exported successfully' })
      } else {
        setMessage({ type: 'error', text: 'Failed to export user data' })
      }
    } catch (error) {
      console.error('Error exporting user data:', error)
      setMessage({ type: 'error', text: 'Failed to export user data' })
    }
  }

  const deleteAllData = async () => {
    if (!confirm('Are you sure you want to delete all your personalization data? This action cannot be undone.')) {
      return
    }

    try {
      const response = await fetch('/api/privacy-settings', {
        method: 'DELETE'
      })
      
      const result = await response.json()
      
      if (result.success) {
        setMessage({ type: 'success', text: 'All personalization data deleted successfully' })
        await loadPrivacySettings()
        await loadDataUsageInfo()
      } else {
        setMessage({ type: 'error', text: 'Failed to delete user data' })
      }
    } catch (error) {
      console.error('Error deleting user data:', error)
      setMessage({ type: 'error', text: 'Failed to delete user data' })
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!settings) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert>
            <AlertDescription>
              Failed to load privacy settings. Please try refreshing the page.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {message && (
        <Alert className={message.type === 'error' ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}>
          <AlertDescription className={message.type === 'error' ? 'text-red-800' : 'text-green-800'}>
            {message.text}
          </AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="settings" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="settings">Privacy Settings</TabsTrigger>
          <TabsTrigger value="transparency">Data Usage</TabsTrigger>
          <TabsTrigger value="rights">Your Rights</TabsTrigger>
        </TabsList>

        <TabsContent value="settings" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                AI Recommendations Privacy Controls
              </CardTitle>
              <CardDescription>
                Control how your data is used to personalize AI recommendations
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="data-collection">Data Collection</Label>
                    <p className="text-sm text-gray-600">
                      Allow collection of product listing data for AI recommendations
                    </p>
                  </div>
                  <Switch
                    id="data-collection"
                    checked={settings.dataCollectionConsent}
                    onCheckedChange={(checked) => updateSettings({ dataCollectionConsent: checked })}
                    disabled={saving}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="personalization">Personalization</Label>
                    <p className="text-sm text-gray-600">
                      Use your data to provide personalized recommendations
                    </p>
                  </div>
                  <Switch
                    id="personalization"
                    checked={settings.personalizationConsent}
                    onCheckedChange={(checked) => updateSettings({ personalizationConsent: checked })}
                    disabled={saving || !settings.dataCollectionConsent}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="historical-analysis">Historical Analysis</Label>
                    <p className="text-sm text-gray-600">
                      Analyze your successful patterns to improve future recommendations
                    </p>
                  </div>
                  <Switch
                    id="historical-analysis"
                    checked={settings.historicalAnalysisConsent}
                    onCheckedChange={(checked) => updateSettings({ historicalAnalysisConsent: checked })}
                    disabled={saving || !settings.personalizationConsent}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="cross-session">Cross-Session Tracking</Label>
                    <p className="text-sm text-gray-600">
                      Remember your preferences across different sessions
                    </p>
                  </div>
                  <Switch
                    id="cross-session"
                    checked={settings.crossSessionTrackingConsent}
                    onCheckedChange={(checked) => updateSettings({ crossSessionTrackingConsent: checked })}
                    disabled={saving || !settings.personalizationConsent}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-1">
                    <Label htmlFor="privacy-notices">Privacy Notices</Label>
                    <p className="text-sm text-gray-600">
                      Show privacy notices when using AI features
                    </p>
                  </div>
                  <Switch
                    id="privacy-notices"
                    checked={settings.showPrivacyNotices}
                    onCheckedChange={(checked) => updateSettings({ showPrivacyNotices: checked })}
                    disabled={saving}
                  />
                </div>
              </div>

              {settings.consentDate && (
                <div className="pt-4 border-t">
                  <p className="text-sm text-gray-600">
                    Consent given on: {new Date(settings.consentDate).toLocaleDateString()}
                  </p>
                  {settings.lastUpdated && (
                    <p className="text-sm text-gray-600">
                      Last updated: {new Date(settings.lastUpdated).toLocaleDateString()}
                    </p>
                  )}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="transparency" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Data Usage Transparency
              </CardTitle>
              <CardDescription>
                See exactly how your data is being used
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {dataUsage ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <h4 className="font-medium flex items-center gap-2">
                        <Database className="h-4 w-4" />
                        Data Collected
                      </h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span>Historical Patterns:</span>
                          <Badge variant="outline">{dataUsage.dataCollected.historicalPatterns}</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Cached Recommendations:</span>
                          <Badge variant="outline">{dataUsage.dataCollected.cachedRecommendations}</Badge>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <h4 className="font-medium flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        Data Retention
                      </h4>
                      <div className="space-y-1 text-sm">
                        <div className="flex justify-between">
                          <span>Pattern Cache:</span>
                          <span>{dataUsage.dataRetention.patternCacheExpiry}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Historical Data:</span>
                          <span>{dataUsage.dataRetention.historicalPatternsRetention}</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Session Data:</span>
                          <span>{dataUsage.dataRetention.sessionDataRetention}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <h4 className="font-medium">Active Features</h4>
                    <div className="flex flex-wrap gap-2">
                      {dataUsage.dataUsage.personalizationActive && (
                        <Badge className="bg-green-100 text-green-800">Personalization Active</Badge>
                      )}
                      {dataUsage.dataUsage.historicalAnalysisActive && (
                        <Badge className="bg-blue-100 text-blue-800">Historical Analysis Active</Badge>
                      )}
                      {dataUsage.dataUsage.crossSessionTrackingActive && (
                        <Badge className="bg-purple-100 text-purple-800">Cross-Session Tracking Active</Badge>
                      )}
                    </div>
                  </div>
                </>
              ) : (
                <div className="text-center py-8">
                  <Info className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">No data usage information available</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="rights" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Your Data Rights</CardTitle>
              <CardDescription>
                Manage your personal data and exercise your privacy rights
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Export Your Data</h4>
                    <p className="text-sm text-gray-600">
                      Download all your personalization data in JSON format
                    </p>
                  </div>
                  <Button onClick={exportUserData} variant="outline">
                    <Download className="h-4 w-4 mr-2" />
                    Export
                  </Button>
                </div>

                <div className="flex items-center justify-between p-4 border rounded-lg">
                  <div>
                    <h4 className="font-medium">Delete All Data</h4>
                    <p className="text-sm text-gray-600">
                      Permanently delete all your personalization data
                    </p>
                  </div>
                  <Button onClick={deleteAllData} variant="destructive">
                    <Trash2 className="h-4 w-4 mr-2" />
                    Delete
                  </Button>
                </div>
              </div>

              <div className="pt-4 border-t">
                <h4 className="font-medium mb-2">Privacy Rights Information</h4>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>• You can view all data we collect about you</p>
                  <p>• You can export your data at any time</p>
                  <p>• You can delete your data permanently</p>
                  <p>• You can revoke consent for data processing</p>
                  <p>• You can contact us with privacy concerns</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}