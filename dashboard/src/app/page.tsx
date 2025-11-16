'use client';

import { Suspense, lazy } from 'react';
import { useAppStore } from '@/store/useAppStore';
import { useUIStore } from '@/store/useUIStore';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';

// Lazy load heavy components for better performance
const DashboardOverview = lazy(() => import('@/components/dashboard/DashboardOverview').then(mod => ({ default: mod.DashboardOverview })));

export default function HomePage() {
  const { isLoading, error } = useAppStore();
  const { showError } = useUIStore();

  // Show error if there's one
  if (error) {
    showError('Error', error);
  }

  // Show loading state
  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <LoadingSpinner size="lg" />
      </div>
    );
  }

  // Developer bypass for login
  const DEV_MODE = true; // TODO: Re-enable login protection before production deployment.

  // If no session and no parameters, show dashboard immediately in dev
  if (DEV_MODE) {
    return (
      <DashboardLayout>
        <Suspense fallback={<LoadingSpinner size="lg" />}>
          <DashboardOverview />
        </Suspense>
      </DashboardLayout>
    );
  }

  // Main dashboard with session
  return (
    <DashboardLayout>
      <Suspense fallback={<LoadingSpinner size="lg" />}>
        <DashboardOverview />
      </Suspense>
    </DashboardLayout>
  );
}