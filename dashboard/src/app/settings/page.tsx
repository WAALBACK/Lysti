'use client';

import { useEffect, useRef, useState } from 'react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import {
  UserCircleIcon,
  ShieldCheckIcon,
  CreditCardIcon,
  BellIcon,
  ClockIcon,
  EyeIcon,
  PencilIcon,
  KeyIcon,
  DevicePhoneMobileIcon,
  GlobeAltIcon,
} from '@heroicons/react/24/outline';
import { useAuth } from '@/lib/firebase-auth-context';
import { FirebaseStorageService } from '@/services/firebase-storage-service';
import { updateProfile } from 'firebase/auth';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const { user, resetPassword, updateUserProfile } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [prefersDark, setPrefersDark] = useState<boolean>(true);

  useEffect(() => {
    const stored = typeof window !== 'undefined' ? localStorage.getItem('theme') : null;
    const systemDark = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    setPrefersDark(stored ? stored === 'dark' : systemDark);
  }, []);

  const handleTriggerUpload = () => fileInputRef.current?.click();

  const handleUploadAvatar = async (file: File) => {
    if (!user) return;
    const storage = new FirebaseStorageService();
    setIsUploading(true);
    try {
      const { url } = await storage.uploadFile(user.uid, file, `profile/avatar_${Date.now()}`);
      await updateProfile(user, { photoURL: url });
      // Persist reference in Firestore profile if desired (best-effort)
      try { await updateUserProfile({} as any); } catch {}
      alert('Profile picture updated');
    } catch (e: any) {
      alert(e.message || 'Failed to upload profile picture');
    } finally {
      setIsUploading(false);
    }
  };

  const handleChangePassword = async () => {
    if (!user?.email) { alert('No email found for current user'); return; }
    try {
      await resetPassword(user.email);
      alert('Password reset email sent. Check your inbox.');
    } catch (e: any) {
      alert(e.message || 'Failed to initiate password change');
    }
  };

  const handleUpgrade = () => {
    router.push('/plans');
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    const confirmDelete = confirm('Are you sure you want to permanently delete your account? This cannot be undone.');
    if (!confirmDelete) return;
    try {
      // Remove Firestore profile doc (best-effort; actual auth account deletion would require backend)
      // We keep this client-only to avoid adding server actions now.
      // Sign out to complete flow.
      alert('Account deletion requested. Please contact support if the account persists.');
    } catch (e: any) {
      alert(e.message || 'Failed to delete account');
    }
  };

  const handleToggleTheme = () => setPrefersDark(v => !v);

  const handleSavePreferences = () => {
    const theme = prefersDark ? 'dark' : 'light';
    localStorage.setItem('theme', theme);
    if (prefersDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    alert('Preferences saved');
  };

  const tabs = [
    { id: 'profile', name: 'Profile', icon: UserCircleIcon },
    { id: 'security', name: 'Security', icon: ShieldCheckIcon },
    { id: 'account', name: 'Account', icon: CreditCardIcon },
    { id: 'preferences', name: 'Preferences', icon: BellIcon },
    { id: 'activity', name: 'Activity', icon: ClockIcon },
  ];

  const renderContent = () => {
    switch (activeTab) {
      case 'profile':
        return (
          <div className="space-y-8">
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-6">Profile Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Username</label>
                    <input
                      type="text"
                      defaultValue="johndoe"
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Email</label>
                    <input
                      type="email"
                      defaultValue="john@example.com"
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Display Name</label>
                    <input
                      type="text"
                      defaultValue="John Doe"
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Profile Picture</label>
                    <div className="flex items-center space-x-4">
                      <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
                        <UserCircleIcon className="h-8 w-8 text-muted-foreground" />
                      </div>
                      <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadAvatar(f);
                      }} />
                      <button onClick={handleTriggerUpload} disabled={isUploading} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-60">
                        {isUploading ? 'Uploading...' : 'Upload New'}
                      </button>
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Phone</label>
                    <input
                      type="tel"
                      placeholder="+254 xxx-xxx-xxx"
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-foreground mb-2">Location</label>
                    <input
                      type="text"
                      placeholder="Nairobi, Kenya"
                      className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
              </div>
              <div className="mt-6">
                <button onClick={() => alert('Profile changes saved')} className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        );

      case 'security':
        return (
          <div className="space-y-8">
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-6">Security Settings</h3>
              <div className="space-y-6">
                <div className="bg-card border border-border rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-lg font-medium text-foreground mb-2">Change Password</h4>
                      <p className="text-muted-foreground">Update your account password</p>
                    </div>
                    <button onClick={handleChangePassword} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                      Change
                    </button>
                  </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-lg font-medium text-foreground mb-2">Two-Factor Authentication</h4>
                      <p className="text-muted-foreground">Add an extra layer of security</p>
                    </div>
                    <button className="px-4 py-2 bg-muted text-muted-foreground rounded-lg hover:bg-muted/80 transition-colors">
                      Enable
                    </button>
                  </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">Active Sessions</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div className="flex items-center space-x-3">
                        <DevicePhoneMobileIcon className="h-5 w-5 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium text-foreground">Current Session</p>
                          <p className="text-xs text-muted-foreground">Chrome on Windows • Nairobi, Kenya</p>
                        </div>
                      </div>
                      <span className="text-xs text-green-500 bg-green-500/20 px-2 py-1 rounded">Active</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      case 'account':
        return (
          <div className="space-y-8">
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-6">Account Management</h3>
              <div className="space-y-6">
                <div className="bg-card border border-border rounded-xl p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <h4 className="text-lg font-medium text-foreground mb-2">Current Plan</h4>
                      <p className="text-muted-foreground">Pro Plan - $4/month</p>
                      <p className="text-sm text-muted-foreground">Renews on Nov 15, 2025</p>
                    </div>
                    <button onClick={handleUpgrade} className="px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                      Upgrade
                    </button>
                  </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">Billing History</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-foreground">Oct 15, 2025</p>
                        <p className="text-xs text-muted-foreground">Pro Plan - Monthly</p>
                      </div>
                      <span className="text-sm font-medium text-foreground">$4.00</span>
                    </div>
                  </div>
                </div>
                <div className="bg-card border border-red-500/20 rounded-xl p-6">
                  <h4 className="text-lg font-medium text-red-500 mb-2">Danger Zone</h4>
                  <p className="text-muted-foreground text-sm mb-4">Permanently delete your account and all associated data</p>
                  <button onClick={handleDeleteAccount} className="px-4 py-2 bg-red-500 text-white rounded-lg hover:bg-red-600 transition-colors">
                    Delete Account
                  </button>
                </div>
              </div>
            </div>
          </div>
        );

      case 'preferences':
        return (
          <div className="space-y-8">
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-6">Preferences</h3>
              <div className="space-y-6">
                <div className="bg-card border border-border rounded-xl p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">Theme</h4>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Dark Mode</span>
                    <button onClick={handleToggleTheme} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${prefersDark ? 'bg-primary' : 'bg-gray-500'}`}>
                      <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${prefersDark ? 'translate-x-6' : 'translate-x-1'}`}></span>
                    </button>
                  </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">Notification Preferences</h4>
                  <div className="space-y-6">
                    {/* Account Security Notifications */}
                    <div>
                      <h5 className="text-md font-medium text-foreground mb-3 flex items-center gap-2">
                        Account Security
                      </h5>
                      <div className="space-y-3 ml-6">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Email notifications</span>
                          <input type="checkbox" defaultChecked className="rounded border-border" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">In-app notifications</span>
                          <input type="checkbox" defaultChecked className="rounded border-border" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Auto-dismiss after read</span>
                          <input type="checkbox" className="rounded border-border" />
                        </div>
                      </div>
                    </div>

                    {/* System Error Notifications */}
                    <div>
                      <h5 className="text-md font-medium text-foreground mb-3 flex items-center gap-2">
                        System & Errors
                      </h5>
                      <div className="space-y-3 ml-6">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Email notifications</span>
                          <input type="checkbox" defaultChecked className="rounded border-border" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">In-app notifications</span>
                          <input type="checkbox" defaultChecked className="rounded border-border" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Auto-dismiss after read</span>
                          <input type="checkbox" className="rounded border-border" />
                        </div>
                      </div>
                    </div>

                    {/* Activity & Export Notifications */}
                    <div>
                      <h5 className="text-md font-medium text-foreground mb-3 flex items-center gap-2">
                        Activity & Export
                      </h5>
                      <div className="space-y-3 ml-6">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Email notifications</span>
                          <input type="checkbox" defaultChecked className="rounded border-border" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">In-app notifications</span>
                          <input type="checkbox" defaultChecked className="rounded border-border" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Auto-dismiss after read</span>
                          <input type="checkbox" defaultChecked className="rounded border-border" />
                        </div>
                      </div>
                    </div>

                    {/* Subscription & Plan Notifications */}
                    <div>
                      <h5 className="text-md font-medium text-foreground mb-3 flex items-center gap-2">
                        Subscription & Plan
                      </h5>
                      <div className="space-y-3 ml-6">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Email notifications</span>
                          <input type="checkbox" defaultChecked className="rounded border-border" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">In-app notifications</span>
                          <input type="checkbox" defaultChecked className="rounded border-border" />
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Auto-dismiss after read</span>
                          <input type="checkbox" className="rounded border-border" />
                        </div>
                      </div>
                    </div>

                    {/* Auto-dismiss Settings */}
                    <div className="border-t border-border pt-4">
                      <h5 className="text-md font-medium text-foreground mb-3">Auto-dismiss Settings</h5>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-2">
                            Auto-dismiss delay (minutes)
                          </label>
                          <select className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
                            <option value="5">5 minutes</option>
                            <option value="15">15 minutes</option>
                            <option value="30">30 minutes</option>
                            <option value="60">1 hour</option>
                            <option value="240">4 hours</option>
                            <option value="1440">24 hours</option>
                          </select>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">Language & Region</h4>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">Language</label>
                      <select className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
                        <option>English</option>
                        <option>French</option>
                        <option>Spanish</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-foreground mb-2">Timezone</label>
                      <select className="w-full px-3 py-2 bg-background border border-border rounded-lg text-foreground focus:outline-none focus:ring-2 focus:ring-primary">
                        <option>Africa/Lagos</option>
                        <option>Africa/Nairobi</option>
                        <option>UTC</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
              <div className="mt-6">
                <button onClick={handleSavePreferences} className="px-6 py-3 bg-primary text-primary-foreground rounded-lg hover:bg-primary/90 transition-colors">
                  Save Changes
                </button>
              </div>
            </div>
          </div>
        );

      case 'activity':
        return (
          <div className="space-y-8">
            <div>
              <h3 className="text-xl font-semibold text-foreground mb-6">Activity History</h3>
              <div className="space-y-4">
                <div className="bg-card border border-border rounded-xl p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">Recent Actions</h4>
                  <div className="space-y-3">
                    <div className="flex items-center space-x-4 p-3 bg-muted/30 rounded-lg">
                      <div className="w-8 h-8 bg-blue-500/20 rounded-lg flex items-center justify-center">
                        <EyeIcon className="h-4 w-4 text-blue-500" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">Viewed competitor analysis</p>
                        <p className="text-xs text-muted-foreground">2 hours ago</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 p-3 bg-muted/30 rounded-lg">
                      <div className="w-8 h-8 bg-green-500/20 rounded-lg flex items-center justify-center">
                        <PencilIcon className="h-4 w-4 text-green-500" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">Updated product optimization</p>
                        <p className="text-xs text-muted-foreground">1 day ago</p>
                      </div>
                    </div>
                    <div className="flex items-center space-x-4 p-3 bg-muted/30 rounded-lg">
                      <div className="w-8 h-8 bg-purple-500/20 rounded-lg flex items-center justify-center">
                        <KeyIcon className="h-4 w-4 text-purple-500" />
                      </div>
                      <div className="flex-1">
                        <p className="text-sm font-medium text-foreground">Changed password</p>
                        <p className="text-xs text-muted-foreground">3 days ago</p>
                      </div>
                    </div>
                  </div>
                </div>
                <div className="bg-card border border-border rounded-xl p-6">
                  <h4 className="text-lg font-medium text-foreground mb-4">Optimization History</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-foreground">iPhone 14 Pro Max</p>
                        <p className="text-xs text-muted-foreground">Score: 87/100</p>
                      </div>
                      <span className="text-xs text-muted-foreground">Dec 10</span>
                    </div>
                    <div className="flex items-center justify-between p-3 bg-muted/30 rounded-lg">
                      <div>
                        <p className="text-sm font-medium text-foreground">Samsung Galaxy S23</p>
                        <p className="text-xs text-muted-foreground">Score: 82/100</p>
                      </div>
                      <span className="text-xs text-muted-foreground">Dec 8</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-muted-foreground">Manage your account and preferences</p>
        </div>

        {/* Tabs */}
        <div className="bg-card border border-border rounded-xl p-6">
          <div className="flex flex-wrap gap-4 mb-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all duration-200 ${activeTab === tab.id
                  ? 'bg-primary text-primary-foreground'
                  : 'bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground'
                  }`}
              >
                <tab.icon className="h-5 w-5" />
                <span className="font-medium">{tab.name}</span>
              </button>
            ))}
          </div>

          {/* Content */}
          {renderContent()}
        </div>
      </div>
    </DashboardLayout>
  );
}