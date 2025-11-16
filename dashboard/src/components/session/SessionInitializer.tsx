'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/store/useAppStore';
import { useUIStore } from '@/store/useUIStore';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { SessionData } from '@/types';

interface SessionInitializerProps {
  sessionId: string;
  token: string;
  source: string;
}

export function SessionInitializer({ 
  sessionId, 
  token, 
  source 
}: SessionInitializerProps) {
  const router = useRouter();
  const { initializeFromExtension, validateSession, setLoading, setError } = useAppStore();
  const { showError, showSuccess } = useUIStore();
  const [status, setStatus] = useState<'validating' | 'loading' | 'error' | 'success'>('validating');

  useEffect(() => {
    initializeSession();
  }, [sessionId, token]);

  const initializeSession = async () => {
    try {
      setStatus('validating');
      setLoading(true);

      // Validate session with extension
      const isValid = await validateSession(sessionId, token);
      
      if (!isValid) {
        setStatus('error');
        setError('Invalid session. Please try again from the extension.');
        showError('Session Error', 'Invalid session credentials. Please try again from the extension.');
        return;
      }

      setStatus('loading');

      // Simulate fetching session data from extension
      // In a real implementation, this would communicate with the Chrome extension
      const sessionData = await fetchSessionData(sessionId, token);

      if (sessionData) {
        setStatus('success');
        initializeFromExtension(sessionData);
        showSuccess('Session Initialized', 'Successfully loaded your product data from the extension.');
        
        // Clear URL parameters and redirect to clean dashboard
        router.replace('/');
      } else {
        throw new Error('Failed to load session data');
      }

    } catch (error) {
      setStatus('error');
      const message = error instanceof Error ? error.message : 'Unknown error occurred';
      setError(message);
      showError('Initialization Error', message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSessionData = async (sessionId: string, token: string): Promise<SessionData | null> => {
    // Simulate API call to validate and fetch session data
    // In production, this would communicate with the Chrome extension background script
    
    return new Promise((resolve) => {
      setTimeout(() => {
        // Mock session data for demonstration
        const mockSessionData: SessionData = {
          sessionId,
          sessionToken: token,
          userId: 'demo_user_123',
          productData: {
            title: 'Samsung Galaxy A54 5G Smartphone - 128GB',
            price: 185000,
            originalPrice: 220000,
            discount: 16,
            category: 'Mobile Phones',
            brand: 'Samsung',
            url: 'https://www.jumia.com.ng/samsung-galaxy-a54-5g',
            country: 'Nigeria',
            extractedAt: Date.now(),
            availability: 'in_stock',
            rating: 4.3,
            reviewCount: 127,
          },
          profitData: {
            costPrice: 150000,
            sellingPrice: 185000,
            shippingCost: 2000,
            packagingCost: 500,
            commissionRate: 8,
            commissionAmount: 14800,
            totalCosts: 167300,
            netProfit: 17700,
            profitMargin: 9.6,
            roi: 11.8,
            breakevenPrice: 167300,
            currency: {
              country: 'Kenya',
              currency: 'KES',
              symbol: 'KSh',
              locale: 'en-KE',
            },
            calculatedAt: Date.now(),
          },
          extensionContext: {
            version: '1.0.0',
            userAgent: navigator.userAgent,
            currentUrl: 'https://www.jumia.com.ng/samsung-galaxy-a54-5g',
            domain: 'www.jumia.com.ng',
            timestamp: Date.now(),
          },
          createdAt: Date.now(),
          source: source as 'extension' | 'manual',
        };

        resolve(mockSessionData);
      }, 2000); // Simulate network delay
    });
  };

  const getStatusMessage = () => {
    switch (status) {
      case 'validating':
        return 'Validating session...';
      case 'loading':
        return 'Loading your product data...';
      case 'success':
        return 'Success! Redirecting to dashboard...';
      case 'error':
        return 'Failed to initialize session';
      default:
        return 'Initializing...';
    }
  };

  const getStatusColor = () => {
    switch (status) {
      case 'success':
        return 'text-green-600';
      case 'error':
        return 'text-red-600';
      default:
        return 'text-blue-600';
    }
  };

  return (
    <div className="max-w-md w-full space-y-8 p-8">
      <div className="text-center">
        <div className="mx-auto h-12 w-12 flex items-center justify-center rounded-full bg-blue-100 mb-4">
          {status === 'error' ? (
            <svg className="h-6 w-6 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          ) : status === 'success' ? (
            <svg className="h-6 w-6 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
          ) : (
            <LoadingSpinner size="md" color="primary" />
          )}
        </div>
        
        <h2 className="text-2xl font-bold text-gray-900 mb-2">
          Initializing Dashboard
        </h2>
        
        <p className={`text-sm ${getStatusColor()}`}>
          {getStatusMessage()}
        </p>

        {status === 'validating' || status === 'loading' ? (
          <div className="mt-6">
            <div className="bg-gray-200 rounded-full h-2 overflow-hidden">
              <div 
                className="bg-blue-600 h-2 rounded-full transition-all duration-1000 ease-out"
                style={{ 
                  width: status === 'validating' ? '30%' : '70%' 
                }}
              />
            </div>
          </div>
        ) : null}

        {status === 'error' && (
          <div className="mt-6">
            <button
              onClick={initializeSession}
              className="btn-primary"
            >
              Try Again
            </button>
          </div>
        )}

        <div className="mt-8 text-xs text-gray-500">
          <p>Session ID: {sessionId.slice(-8)}</p>
          <p>Source: {source}</p>
        </div>
      </div>
    </div>
  );
}