import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import { UIState, Notification } from '@/types';

interface UIStore extends UIState {
  // Sidebar
  setSidebarOpen: (open: boolean) => void;
  toggleSidebar: () => void;
  
  // Theme
  setTheme: (theme: 'light' | 'dark') => void;
  toggleTheme: () => void;
  
  // Notifications
  addNotification: (notification: Omit<Notification, 'id'>) => void;
  removeNotification: (id: string) => void;
  clearNotifications: () => void;
  
  // UI helpers
  showSuccess: (title: string, message?: string) => void;
  showError: (title: string, message?: string) => void;
  showWarning: (title: string, message?: string) => void;
  showInfo: (title: string, message?: string) => void;
}

const initialState: UIState = {
  sidebarOpen: false,
  theme: 'light',
  notifications: [],
};

export const useUIStore = create<UIStore>()(
  devtools(
    (set, get) => ({
      ...initialState,

      // Sidebar management
      setSidebarOpen: (sidebarOpen) => 
        set({ sidebarOpen }, false, 'setSidebarOpen'),

      toggleSidebar: () => 
        set((state) => ({ sidebarOpen: !state.sidebarOpen }), false, 'toggleSidebar'),

      // Theme management
      setTheme: (theme) => {
        set({ theme }, false, 'setTheme');
        
        // Update document class for theme
        if (typeof document !== 'undefined') {
          document.documentElement.classList.toggle('dark', theme === 'dark');
        }
      },

      toggleTheme: () => {
        const { theme } = get();
        const newTheme = theme === 'light' ? 'dark' : 'light';
        get().setTheme(newTheme);
      },

      // Notification management
      addNotification: (notification) => {
        const id = `notification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        const newNotification: Notification = {
          ...notification,
          id,
          duration: notification.duration || 5000,
        };

        set((state) => ({
          notifications: [...state.notifications, newNotification]
        }), false, 'addNotification');

        // Auto-remove notification after duration
        if (newNotification.duration && newNotification.duration > 0) {
          setTimeout(() => {
            get().removeNotification(id);
          }, newNotification.duration);
        }
      },

      removeNotification: (id) =>
        set((state) => ({
          notifications: state.notifications.filter(n => n.id !== id)
        }), false, 'removeNotification'),

      clearNotifications: () =>
        set({ notifications: [] }, false, 'clearNotifications'),

      // Convenience methods
      showSuccess: (title, message) => {
        get().addNotification({
          type: 'success',
          title,
          message,
          duration: 4000,
        });
      },

      showError: (title, message) => {
        get().addNotification({
          type: 'error',
          title,
          message,
          duration: 6000,
        });
      },

      showWarning: (title, message) => {
        get().addNotification({
          type: 'warning',
          title,
          message,
          duration: 5000,
        });
      },

      showInfo: (title, message) => {
        get().addNotification({
          type: 'info',
          title,
          message,
          duration: 4000,
        });
      },
    }),
    {
      name: 'jumia-optimizer-ui-store',
    }
  )
);