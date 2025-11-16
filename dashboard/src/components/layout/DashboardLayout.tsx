'use client';
import { Fragment, useEffect, useState } from 'react';
import { Menu, Transition } from '@headlessui/react';
import {
  UserCircleIcon,
  HomeIcon,
  LightBulbIcon,
  ArrowsRightLeftIcon,
  CloudArrowUpIcon,
  AdjustmentsHorizontalIcon,
  CreditCardIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  UserIcon,
  SunIcon,
  MoonIcon,
} from '@heroicons/react/24/outline';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { useAppStore } from '@/store/useAppStore';
import { useNotifications } from '@/hooks/useNotifications';
import { useToast } from '@/hooks/useToast';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { ToastContainer } from '@/components/notifications/ToastNotification';
import { cn } from '@/lib/utils';
import '@/styles/ecolist_dashboard_reduced.css';

const navigation = [
  { name: 'Home', href: '/', icon: HomeIcon },
  { name: 'Optimize', href: '/optimize', icon: LightBulbIcon },
  { name: 'Compare', href: '/compare', icon: ArrowsRightLeftIcon },
  { name: 'Upload', href: '/upload', icon: CloudArrowUpIcon },
  { name: 'Settings', href: '/settings', icon: AdjustmentsHorizontalIcon },
  { name: 'Plans', href: '/plans', icon: CreditCardIcon },
];

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname();
  const { session, user } = useAppStore();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    dismissNotification,
  } = useNotifications(user?.id);

  const { toasts, removeToast } = useToast();

  // Theme handling
  const [isDark, setIsDark] = useState<boolean>(true);
  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('theme') : null;
    const prefersDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    const nextDark = stored ? stored === 'dark' : prefersDark;
    setIsDark(nextDark);
    if (nextDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  const toggleTheme = () => {
    const next = !isDark;
    setIsDark(next);
    if (next) {
      document.documentElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
    } else {
      document.documentElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#050716] to-[#0a0d1a] dashboard-layout">
      {/* Top Navigation Bar */}
      <div className="fixed top-0 left-0 right-0 z-50 bg-gradient-to-r from-[#050716] to-[#0a0d1a] h-16">
        <div className="flex items-center justify-between h-full px-4 md:px-6">
          {/* Logo - always visible */}
          <div className="flex items-center">
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-purple-600 to-blue-600 flex items-center justify-center mr-2 shadow-lg">
              <span className="text-white font-bold text-xs">EC</span>
            </div>
            <h1 className="text-lg font-bold text-white">Ecolist</h1>
          </div>

          {/* Right side - Notifications, Theme, and Profile */}
          <div className="flex items-center gap-x-2 lg:gap-x-4">
            {/* Notifications */}
            <div className="relative">
              <NotificationBell
                unreadCount={unreadCount}
                notifications={notifications}
                onMarkAsRead={markAsRead}
                onMarkAllAsRead={markAllAsRead}
                onDismiss={dismissNotification}
                onViewAll={() => {
                  console.log('View all notifications');
                }}
              />
              {session && (
                <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-green-500 ring-2 ring-card" />
              )}
            </div>

            {/* Theme toggle replaces status text */}
            <button
              type="button"
              onClick={toggleTheme}
              className="hidden md:inline-flex items-center gap-x-2 rounded-full bg-gray-700 p-2 text-sm text-gray-300 hover:bg-gray-600 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-800"
              aria-label="Toggle theme"
              title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <SunIcon className="h-5 w-5" />
              ) : (
                <MoonIcon className="h-5 w-5" />
              )}
            </button>

            {/* Profile dropdown */}
            <Menu as="div" className="relative">
              <Menu.Button className="flex items-center gap-x-2 rounded-full bg-gray-700 p-2 text-sm text-gray-300 hover:bg-gray-600 hover:text-white transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 focus:ring-offset-gray-800">
                <UserCircleIcon className="h-5 w-5 lg:h-6 lg:w-6" />
                <span className="hidden xl:block">John Doe</span>
              </Menu.Button>

              <Transition
                as={Fragment}
                enter="transition ease-out duration-100"
                enterFrom="transform opacity-0 scale-95"
                enterTo="transform opacity-100 scale-100"
                leave="transition ease-in duration-75"
                leaveFrom="transform opacity-100 scale-100"
                leaveTo="transform opacity-0 scale-95"
              >
                <Menu.Items className="absolute right-0 z-50 mt-2 w-48 origin-top-right rounded-md bg-white dark:bg-gray-800 shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none">
                  <div className="py-1">
                    <Menu.Item>
                      {({ active }) => (
                        <Link
                          href="/settings"
                          className={cn(
                            'flex items-center gap-x-3 px-4 py-2 text-sm',
                            active
                              ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                              : 'text-gray-700 dark:text-gray-300'
                          )}
                        >
                          <UserIcon className="h-4 w-4" />
                          Profile
                        </Link>
                      )}
                    </Menu.Item>

                    <Menu.Item>
                      {({ active }) => (
                        <Link
                          href="/settings"
                          className={cn(
                            'flex items-center gap-x-3 px-4 py-2 text-sm',
                            active
                              ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                              : 'text-gray-700 dark:text-gray-300'
                          )}
                        >
                          <Cog6ToothIcon className="h-4 w-4" />
                          Settings
                        </Link>
                      )}
                    </Menu.Item>



                    <Menu.Item>
                      {({ active }) => (
                        <button
                          onClick={() => {
                            // Handle sign out
                            console.log('Sign out clicked');
                          }}
                          className={cn(
                            'flex w-full items-center gap-x-3 px-4 py-2 text-sm text-left',
                            active
                              ? 'bg-gray-100 dark:bg-gray-700 text-gray-900 dark:text-white'
                              : 'text-gray-700 dark:text-gray-300'
                          )}
                        >
                          <ArrowRightOnRectangleIcon className="h-4 w-4" />
                          Sign out
                        </button>
                      )}
                    </Menu.Item>
                  </div>
                </Menu.Items>
              </Transition>
            </Menu>

            {/* Mobile menu removed to prevent duplicate sidebar */}
          </div>
        </div>
      </div>

      {/* Mobile sidebar removed to avoid duplicate on large screens */}

      {/* Desktop layout: sidebar + main side-by-side */}
      <div className="flex w-full min-h-screen pt-16">
        {/* Compact Icon-Based Sidebar */}
        <aside className="hidden lg:block w-[70px] fixed left-2 top-20 h-[calc(100vh-6rem)] z-40 bg-[#1a1b23] rounded-2xl shadow-xl border border-gray-800/30">
          <div className="flex flex-col h-full p-1">
            {/* Navigation Section */}
            <nav className="flex-1 py-3" role="navigation" aria-label="Main navigation">
              <div className="space-y-1">
                {navigation.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.name}
                      href={item.href}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'flex flex-col items-center justify-center p-1.5 rounded-xl transition-all duration-300 group relative mx-1',
                        'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-transparent',
                        isActive
                          ? 'text-purple-400 bg-purple-500/20 shadow-md shadow-purple-500/25'
                          : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
                      )}
                      title={item.name}
                    >
                      <item.icon
                        className={cn(
                          'w-4 h-4 transition-all duration-300',
                          isActive
                            ? 'text-purple-400 drop-shadow-sm'
                            : 'text-gray-400 group-hover:text-white group-hover:scale-105'
                        )}
                        strokeWidth={1.5}
                        aria-hidden="true"
                      />
                      <span className={cn(
                        'text-[8px] font-medium mt-0.5 transition-all duration-300 text-center leading-tight',
                        isActive
                          ? 'text-purple-400 font-semibold'
                          : 'text-gray-400 group-hover:text-white'
                      )}>
                        {item.name}
                      </span>

                      {/* Active indicator bar on the left */}
                      {isActive && (
                        <div className="absolute left-0 top-1/2 transform -translate-y-1/2 w-0.5 h-5 bg-purple-400 rounded-r-full shadow-lg shadow-purple-400/50" />
                      )}
                    </Link>
                  );
                })}
              </div>
            </nav>
          </div>
        </aside>

        {/* Mobile/Tablet Bottom Navigation */}
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50 bg-gray-900/95 backdrop-blur-sm border-t border-gray-800/50">
          <nav className="flex justify-around py-2 px-2" role="navigation" aria-label="Mobile navigation">
            {navigation.slice(0, 5).map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  aria-current={isActive ? 'page' : undefined}
                  aria-label={item.name}
                  className={cn(
                    'flex flex-col items-center justify-center px-3 py-2 rounded-xl transition-all duration-300',
                    'focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-offset-2 focus:ring-offset-gray-900',
                    isActive
                      ? 'text-purple-400 bg-purple-500/20 shadow-md shadow-purple-500/25 ring-1 ring-purple-500/40'
                      : 'text-gray-400 hover:text-white hover:bg-gray-800/60'
                  )}
                >
                  <item.icon
                    className={cn(
                      'w-5 h-5 transition-all duration-300',
                      isActive ? 'text-purple-400 drop-shadow-sm scale-110' : 'text-gray-400'
                    )}
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                  <span className={cn(
                    'text-[10px] font-medium mt-1 transition-all duration-300',
                    isActive ? 'text-purple-400 font-semibold drop-shadow-sm' : 'text-gray-400'
                  )}>
                    {item.name}
                  </span>
                </Link>
              );
            })}
          </nav>
        </div>

        {/* Main content area */}
        <main className="flex-1 lg:ml-[74px] bg-gradient-to-br from-[#050716] to-[#0a0d1a] overflow-auto pb-16 lg:pb-0">
          <div className="p-4 md:p-6 lg:p-8 w-full max-w-none lg:max-w-screen-xl lg:mx-auto">
            <div className="w-full">
              {children}
            </div>
          </div>
        </main>
      </div>



      {/* Toast Notifications */}
      <ToastContainer
        notifications={toasts}
        onClose={removeToast}
        position="top-right"
      />
    </div>
  );
}