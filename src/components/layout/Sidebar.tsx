'use client';

import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { cn } from '@/utils';
import {
  LayoutDashboard,
  ListTodo,
  CreditCard,
  Users,
  Scissors,
  UserCog,
  Package,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useState } from 'react';
import { t, getLocale } from '@/i18n';

const navigation = [
  { name: 'nav.dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'nav.queue', href: '/queue', icon: ListTodo },
  { name: 'nav.billing', href: '/billing', icon: CreditCard },
  { name: 'nav.customers', href: '/customers', icon: Users },
  { name: 'nav.services', href: '/services', icon: Scissors },
  { name: 'nav.staff', href: '/staff', icon: UserCog },
  { name: 'nav.inventory', href: '/inventory', icon: Package },
  { name: 'nav.reports', href: '/reports', icon: BarChart3 },
  { name: 'nav.settings', href: '/settings', icon: Settings },
];

export function Sidebar() {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);

  return (
    <aside
      className={cn(
        'h-full bg-white border-r border-gray-200 transition-all duration-300 flex flex-col flex-shrink-0',
        collapsed ? 'w-16' : 'w-64'
      )}
    >
      <div className="flex items-center justify-between h-16 px-4 border-b border-gray-200">
        {!collapsed && (
          <Link href="/dashboard" className="flex items-center gap-2" aria-label="GD-03">
            <div className="h-8 w-8 bg-indigo-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">G</span>
            </div>
            <span className="font-bold text-xl text-gray-900">GEKKO <span className="text-indigo-600">SALON</span></span>
          </Link>
        )}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
          aria-label={collapsed ? t('app.expandSidebar') : t('app.collapseSidebar')}
        >
          {collapsed ? <ChevronRight className="h-5 w-5" /> : <ChevronLeft className="h-5 w-5" />}
        </button>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
        {!collapsed && (
          <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
            {t('nav.workspace')}
          </p>
        )}

        {navigation.slice(0, 4).map(item => (
          <NavLink key={item.name} item={item} pathname={pathname} collapsed={collapsed} />
        ))}

        {!collapsed && (
          <p className="px-3 text-xs font-semibold text-gray-400 uppercase tracking-wider mt-6 mb-2">
            {t('nav.management')}
          </p>
        )}

        {navigation.slice(4).map(item => (
          <NavLink key={item.name} item={item} pathname={pathname} collapsed={collapsed} />
        ))}
      </nav>

      <div className="p-3 border-t border-gray-200">
        {!collapsed && (
          <div className="flex items-center gap-3 p-2">
            <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center">
              <span className="text-indigo-700 font-medium text-sm">GS</span>
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-gray-900 truncate">{t('app.admin')}</p>
              <p className="text-xs text-gray-500 truncate">{t('app.administrator')}</p>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function NavLink({
  item,
  pathname,
  collapsed,
}: {
  item: { name: string; href: string; icon: React.ComponentType<{ className?: string }> };
  pathname: string;
  collapsed: boolean;
}) {
  const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      className={cn(
        'flex items-center gap-3 px-3 py-2.5 rounded-lg transition-colors',
        isActive
          ? 'bg-indigo-50 text-indigo-700 font-medium'
          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
        collapsed && 'justify-center'
      )}
      aria-current={isActive ? 'page' : undefined}
      title={collapsed ? t(item.name) : undefined}
    >
      <Icon className="h-5 w-5 flex-shrink-0" aria-hidden="true" />
      {!collapsed && <span>{t(item.name)}</span>}
    </Link>
  );
}