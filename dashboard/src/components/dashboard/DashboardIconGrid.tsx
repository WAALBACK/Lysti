'use client';

import {
  HomeIcon,
  LightBulbIcon,
  DocumentTextIcon,
  CogIcon,
  CloudArrowUpIcon,
  ArrowPathIcon,
  CreditCardIcon,
} from '@heroicons/react/24/outline';
import { cn } from '@/lib/utils';
import { usePathname } from 'next/navigation';

const dashboardSections = [
  { name: 'Home', href: '/', icon: HomeIcon },
  { name: 'Optimize', href: '/optimize', icon: LightBulbIcon },
  { name: 'Plans', href: '/plans', icon: CreditCardIcon },
  { name: 'Uploads', href: '/upload', icon: CloudArrowUpIcon },
  { name: 'Settings', href: '/settings', icon: CogIcon },
  { name: 'Compare', href: '/compare', icon: ArrowPathIcon },
  { name: 'Report', href: '/report', icon: DocumentTextIcon },
];

export function DashboardIconGrid() {
  const pathname = usePathname();

  return (
    <nav className="mb-8">
      <div className="bg-gradient-to-br from-gray-800/50 to-gray-900/50 border border-gray-700/50 rounded-2xl shadow-2xl p-6">
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-7 gap-4">
          {dashboardSections.map((section) => {
            const isActive = pathname === section.href;
            
            return (
              <a
                key={section.name}
                href={section.href}
                className={cn(
                  'flex flex-col items-center gap-2 p-3 rounded-xl transition-all duration-300 hover:scale-105 group',
                  isActive
                    ? 'bg-gradient-to-br from-purple-600 to-blue-600 shadow-lg shadow-purple-500/30'
                    : 'hover:bg-gray-800/50'
                )}
              >
                <div
                  className={cn(
                    'w-10 h-10 rounded-xl flex items-center justify-center transition-all duration-300',
                    isActive
                      ? 'bg-white/20 shadow-inner'
                      : 'bg-gray-100 dark:bg-gray-800 group-hover:shadow-lg'
                  )}
                >
                  <section.icon
                    className="h-5 w-5 text-gray-700 dark:text-gray-300"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </div>
                <span
                  className={cn(
                    'text-xs font-medium text-center transition-colors',
                    isActive
                      ? 'text-white'
                      : 'text-gray-300 group-hover:text-white'
                  )}
                >
                  {section.name}
                </span>
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
