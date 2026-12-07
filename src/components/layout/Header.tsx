'use client';

import { useState, useEffect } from 'react';
import { cn } from '@/utils';
import { Menu, Bell, ChevronDown, LogOut, User, Settings, Globe, Check, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { getLocale, setLocale, t, formatDate } from '@/i18n';
import { usePathname } from 'next/navigation';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

interface NotificationItem {
  id: number;
  type: string;
  title: string;
  detail: string;
  href: string;
  is_read: number;
  created_at: string;
}

export function Header({ onMenuClick }: { onMenuClick?: () => void }) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const [notificationCount, setNotificationCount] = useState(0);
  const [notificationItems, setNotificationItems] = useState<NotificationItem[]>([]);
  const locale = getLocale();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    setCurrentDate(new Date());
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications');
      if (res.ok) {
        const { data } = await res.json();
        setNotificationCount(data.count || 0);
        setNotificationItems(data.items || []);
      }
    } catch {
      // Silently fail
    }
  };

  const markAsRead = async (ids: number[]) => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificationIds: ids }),
      });
      if (res.ok) {
        const { unreadCount } = await res.json();
        setNotificationCount(unreadCount);
        setNotificationItems(prev => 
          prev.map(item => ids.includes(item.id) ? { ...item, is_read: 1 } : item)
        );
      }
    } catch {
      // Silently fail
    }
  };

  const markAllAsRead = async () => {
    try {
      const res = await fetch('/api/notifications', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ markAllAsRead: true }),
      });
      if (res.ok) {
        const { unreadCount } = await res.json();
        setNotificationCount(unreadCount);
        setNotificationItems(prev => prev.map(item => ({ ...item, is_read: 1 })));
      }
    } catch {
      // Silently fail
    }
  };

  const handleNotificationClick = (item: NotificationItem) => {
    if (!item.is_read) {
      markAsRead([item.id]);
    }
    setNotificationsOpen(false);
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/login');
    router.refresh();
  };

  const hasUnread = notificationItems.some(item => !item.is_read);

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-gray-200">
      <div className="flex items-center justify-between h-16 px-4 lg:px-6">
        <div className="flex items-center gap-4">
          <button
            onClick={onMenuClick}
            className="lg:hidden p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            aria-label="Toggle menu"
          >
            <Menu className="h-6 w-6" />
          </button>

          <div className="hidden lg:flex items-center gap-2">
            <Link href="/dashboard" className="flex items-center gap-2">
              <div className="h-8 w-8 bg-indigo-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-lg">G</span>
              </div>
              <span className="font-bold text-xl text-gray-900">GEKKO <span className="text-indigo-600">SALON</span></span>
            </Link>
            <div className="h-6 w-px bg-gray-200 mx-2" />
            <nav className="flex items-center gap-1" aria-label="Breadcrumb">
              <span className="text-sm text-gray-500">{t('nav.workspace')}</span>
              <ChevronDown className="h-4 w-4 text-gray-400" />
              <strong className="text-sm text-gray-900" id="currentBreadcrumb">{getBreadcrumbLabel(pathname)}</strong>
            </nav>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 bg-gray-50 rounded-lg">
            <span className="text-sm text-gray-500">{currentDate ? formatDate(currentDate) : '—'}</span>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="relative p-2 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                aria-label={t('app.notifications')}
                aria-expanded={notificationsOpen}
              >
                <Bell className="h-5 w-5" />
                {notificationCount > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-medium">
                    {notificationCount > 9 ? '9+' : notificationCount}
                  </span>
                )}
              </button>
              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-72 bg-white rounded-lg shadow-lg border border-gray-200 py-2 z-50">
                  <div className="px-4 py-2 text-sm font-medium text-gray-900 border-b border-gray-100 flex items-center justify-between">
                    <span>{t('app.notifications')}</span>
                    {hasUnread && (
                      <Button 
                        variant="ghost" 
                        size="sm" 
                        className="text-xs px-2 py-1"
                        onClick={markAllAsRead}
                      >
                        <Check className="h-3 w-3 mr-1" />
                        Mark all read
                      </Button>
                    )}
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notificationItems.length === 0 ? (
                      <p className="px-4 py-4 text-sm text-gray-500 text-center">{t('app.noNotifications') || 'No notifications'}</p>
                    ) : (
                      notificationItems.map((item, i) => (
                        <button
                          key={item.id}
                          onClick={() => handleNotificationClick(item)}
                          className={`w-full px-4 py-2 text-sm text-left hover:bg-gray-50 transition-colors ${
                            !item.is_read ? 'bg-blue-50 border-l-2 border-indigo-500 pl-3.5' : ''
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <div className="flex-shrink-0 mt-0.5">
                              {!item.is_read && (
                                <span className="h-2 w-2 rounded-full bg-indigo-500 inline-block" />
                              )}
                              {item.is_read && (
                                <Mail className="h-4 w-4 text-gray-300" />
                              )}
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className={`font-medium ${!item.is_read ? 'text-gray-900' : 'text-gray-600'}`}>
                                {item.title}
                              </p>
                              <p className="text-xs text-gray-500 truncate">{item.detail}</p>
                            </div>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className="relative">
              <button
                onClick={() => setLocale(locale === 'en' ? 'bn' : 'en')}
                className="flex items-center gap-1 px-3 py-1.5 border border-gray-200 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                aria-label="Change language"
              >
                <Globe className="h-4 w-4" />
                <span className="capitalize">{locale === 'en' ? 'English' : 'বাংলা'}</span>
              </button>
            </div>

            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-gray-100 transition-colors"
                aria-label={t('app.profileOptions')}
                aria-expanded={profileOpen}
              >
                <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
                  <User className="h-5 w-5 text-indigo-700" />
                </div>
                <span className="hidden lg:block text-sm font-medium text-gray-900">{t('app.admin')}</span>
                <ChevronDown className="hidden lg:block h-4 w-4 text-gray-400" />
              </button>
              {profileOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-50">
                  <Link
                    href="/settings"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50"
                    onClick={() => setProfileOpen(false)}
                  >
                    <Settings className="h-4 w-4" />
                    {t('nav.settings')}
                  </Link>
                  <button
                    className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 hover:bg-gray-50"
                    onClick={handleLogout}
                  >
                    <LogOut className="h-4 w-4" />
                    {t('app.logout')}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function getBreadcrumbLabel(pathname: string): string {
  const labels: Record<string, string> = {
    '/dashboard': 'Overview',
    '/queue': 'Queue & Booking',
    '/billing': 'Billing / POS',
    '/customers': 'Customers',
    '/services': 'Services',
    '/staff': 'Staff & Commission',
    '/inventory': 'Inventory',
    '/reports': 'Aajker Hisab',
    '/settings': 'Settings',
  };

  for (const [path, label] of Object.entries(labels)) {
    if (pathname === path || pathname.startsWith(path + '/')) {
      return label;
    }
  }
  return 'Dashboard';
}