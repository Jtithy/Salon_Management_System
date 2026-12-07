'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { formatCurrency, formatNumber, formatDate, cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Table';
import { Badge } from '@/components/ui/Table';
import { Table } from '@/components/ui/Table';
import { useApi } from '@/hooks/useApi';
import {
  ArrowUpRight,
  Users,
  AlertCircle,
  UserCheck,
  TrendingUp,
  DollarSign,
  Clock,
  Plus,
  Eye,
  ExternalLink,
  Download,
  Bell,
  CheckCircle,
  XCircle,
  Activity,
  Coffee,
  Scissors,
  User,
  Calendar,
} from 'lucide-react';
import { t, getLocale, setLocale, formatCurrency as i18nFormatCurrency, formatDate as i18nFormatDate } from '@/i18n';
import { useToast } from '@/components/ui/Toast';

interface Customer {
  id: number;
  name: string;
  phone: string;
  visits: number;
  spend: number;
  lastTs: string | null;
}

interface Service {
  id: number;
  name: string;
  category: string;
  duration: number;
  price: number;
  status: string;
}

interface Staff {
  id: number;
  name: string;
  role: string;
  commission: number;
  status: string;
}

interface QueueItem {
  id: number;
  token: number;
  customerId: number;
  serviceId: number;
  staffId: number | null;
  arrival: string;
  status: string;
}

interface Invoice {
  id: number;
  invoiceNumber: string;
  customerId: number | null;
  staffId: number | null;
  subtotal: number;
  discount: number;
  total: number;
  paid: number;
  method: string;
  status: string;
  created_at: string;
}

interface ActivityItem {
  icon: string;
  title: string;
  detail: string;
  time: string;
}

export default function DashboardPage() {
  const locale = 'en';
  const { toasts, addToast } = useToast();
  const [currentDate, setCurrentDate] = useState<Date | null>(null);
  const [greetingKey, setGreetingKey] = useState<string>('morning');
  const [ownerName, setOwnerName] = useState<string>('Owner');
  const [stats, setStats] = useState({
    revenue: 0,
    revenueTrend: 0,
    clients: 0,
    clientsTrend: 0,
    dues: 0,
    duesInvoices: 0,
    staffOnDuty: 0,
    staffTotal: 0,
    waitingCount: 0,
    servingCount: 0,
    avgWait: 0,
    paymentChannels: { cash: 0, bkash: 0, nagad: 0, card: 0 },
  });
  const [recentCustomers, setRecentCustomers] = useState<Customer[]>([]);
  const [queuePreview, setQueuePreview] = useState<QueueItem[]>([]);
  const [recentActivity, setRecentActivity] = useState<ActivityItem[]>([]);

  const { data: customersData, loading: customersLoading } = useApi<Customer[]>('/api/customers');
  const { data: servicesData, loading: servicesLoading } = useApi<Service[]>('/api/services');
  const { data: staffData, loading: staffLoading } = useApi<Staff[]>('/api/staff');
  const { data: queueData, loading: queueLoading } = useApi<QueueItem[]>('/api/queue');
  const { data: invoicesData, loading: invoicesLoading } = useApi<Invoice[]>('/api/invoices');

  // Calculate avg wait time from queue data
  useEffect(() => {
    if (queueData) {
      const waiting = queueData.filter(q => q.status === 'waiting');
      if (waiting.length > 0) {
        const now = Date.now();
        const avgWaitMs = waiting.reduce((sum, q) => {
          const arrival = new Date(q.arrival).getTime();
          return sum + (now - arrival);
        }, 0) / waiting.length;
        const avgWaitMinutes = Math.round(avgWaitMs / (1000 * 60));
        setStats(prev => ({ ...prev, avgWait: avgWaitMinutes }));
      } else {
        setStats(prev => ({ ...prev, avgWait: 0 }));
      }
    }
  }, [queueData]);

  useEffect(() => {
    const now = new Date();
    setCurrentDate(now);
    const hour = now.getHours();
    if (hour < 12) setGreetingKey('morning');
    else if (hour < 17) setGreetingKey('afternoon');
    else if (hour < 20) setGreetingKey('evening');
    else setGreetingKey('night');
  }, []);

  // Fetch owner name from localStorage (set during login)
  useEffect(() => {
    const user = localStorage.getItem('gd03.user');
    if (user) {
      try {
        const parsed = JSON.parse(user);
        setOwnerName(parsed.email?.split('@')[0] || 'Owner');
      } catch {
        setOwnerName('Owner');
      }
    }
  }, []);

  useEffect(() => {
    if (customersData) {
      setRecentCustomers(customersData.slice(0, 5));
    }
  }, [customersData]);

  useEffect(() => {
    if (staffData) {
      const onDuty = staffData.filter(s => s.status === 'active').length;
      setStats(prev => ({
        ...prev,
        staffOnDuty: onDuty,
        staffTotal: staffData.length,
      }));
    }
  }, [staffData]);

  useEffect(() => {
    if (queueData) {
      const waiting = queueData.filter(q => q.status === 'waiting').length;
      const serving = queueData.filter(q => q.status === 'in_service').length;
      const preview = queueData
        .filter(q => q.status === 'waiting' || q.status === 'in_service')
        .slice(0, 5);
      setStats(prev => ({ ...prev, waitingCount: waiting, servingCount: serving }));
      setQueuePreview(preview);
    }
  }, [queueData]);

  useEffect(() => {
    if (invoicesData) {
      const total = invoicesData.reduce((sum, inv) => sum + (inv.paid || 0), 0);
      const dues = invoicesData.filter(inv => inv.status === 'due' || inv.status === 'partial');
      const duesTotal = dues.reduce((sum, inv) => sum + (inv.total - inv.paid), 0);
      const channels = { cash: 0, bkash: 0, nagad: 0, card: 0 };
      invoicesData.forEach(inv => {
        if (inv.method in channels) {
          channels[inv.method as keyof typeof channels] += inv.paid || 0;
        }
      });
      setStats(prev => ({
        ...prev,
        revenue: total,
        dues: duesTotal,
        duesInvoices: dues.length,
        paymentChannels: channels,
      }));
    }
  }, [invoicesData]);

  useEffect(() => {
    if (customersData && invoicesData) {
      const activity: ActivityItem[] = [];
      invoicesData.slice(0, 5).forEach(inv => {
        const customer = customersData.find(c => c.id === inv.customerId);
        activity.push({
          icon: '✓',
          title: `Bill #${inv.invoiceNumber} completed`,
          detail: `${customer?.name || 'Unknown'} · ${formatCurrency(inv.total)}`,
          time: formatTimeAgo(new Date(inv.created_at)),
        });
      });
      setRecentActivity(activity);
    }
  }, [customersData, invoicesData]);

  // Calculate trends by comparing with yesterday
  useEffect(() => {
    if (invoicesData) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const yesterday = new Date(today);
      yesterday.setDate(yesterday.getDate() - 1);

      const todayRevenue = invoicesData
        .filter(inv => new Date(inv.created_at) >= today)
        .reduce((sum, inv) => sum + (inv.paid || 0), 0);

      const yesterdayRevenue = invoicesData
        .filter(inv => {
          const d = new Date(inv.created_at);
          return d >= yesterday && d < today;
        })
        .reduce((sum, inv) => sum + (inv.paid || 0), 0);

      const todayClients = invoicesData
        .filter(inv => new Date(inv.created_at) >= today)
        .length;

      const yesterdayClients = invoicesData
        .filter(inv => {
          const d = new Date(inv.created_at);
          return d >= yesterday && d < today;
        })
        .length;

      const revenueTrend = yesterdayRevenue > 0 
        ? ((todayRevenue - yesterdayRevenue) / yesterdayRevenue) * 100 
        : (todayRevenue > 0 ? 100 : 0);
      
      const clientsTrend = yesterdayClients > 0
        ? ((todayClients - yesterdayClients) / yesterdayClients) * 100
        : (todayClients > 0 ? 100 : 0);

      setStats(prev => ({
        ...prev,
        revenue: todayRevenue,
        revenueTrend: Math.round(revenueTrend * 10) / 10,
        clients: todayClients,
        clientsTrend: Math.round(clientsTrend * 10) / 10,
      }));
    }
  }, [invoicesData]);

  const totalRevenue = stats.revenue;
  const channels = stats.paymentChannels;
  const totalCollected = Object.values(channels).reduce((a, b) => a + b, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">
            {currentDate ? i18nFormatDate(currentDate) : '—'} · {t('dashboard.eyebrow')}
          </p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">
            {t('greeting.' + greetingKey)}, <span className="text-indigo-600">{ownerName}</span>
            <span className="ml-2 text-2xl">👋</span>
          </h1>
          <p className="text-gray-500 mt-1">{t('dashboard.subheading')}</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" onClick={() => addToast(t('dashboard.export'), 'info')}>
            <Download className="h-4 w-4 mr-2" />
            {t('dashboard.export')}
          </Button>
          <Link href="/billing">
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              {t('dashboard.newBill')}
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title={t('dashboard.revenue')}
          value={formatCurrency(stats.revenue)}
          trend={`${stats.revenueTrend >= 0 ? '+' : ''}${stats.revenueTrend}%`}
          trendUp={stats.revenueTrend >= 0}
          icon={<DollarSign className="h-6 w-6 text-teal-600" />}
          iconBg="bg-teal-100"
        />
        <StatCard
          title={t('dashboard.clients')}
          value={formatNumber(stats.clients)}
          trend={`${stats.clientsTrend >= 0 ? '+' : ''}${stats.clientsTrend}%`}
          trendUp={stats.clientsTrend >= 0}
          icon={<Users className="h-6 w-6 text-orange-600" />}
          iconBg="bg-orange-100"
        />
        <StatCard
          title={t('dashboard.dues')}
          value={formatCurrency(stats.dues)}
          subtitle={t('dashboard.invoicesCount', { n: stats.duesInvoices })}
          icon={<AlertCircle className="h-6 w-6 text-amber-600" />}
          iconBg="bg-amber-100"
        />
        <StatCard
          title={t('dashboard.staffOnDuty')}
          value={stats.staffOnDuty.toString()}
          subtitle={t('dashboard.staffOff', { n: stats.staffTotal - stats.staffOnDuty })}
          icon={<UserCheck className="h-6 w-6 text-teal-600" />}
          iconBg="bg-teal-100"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <QueueStatsCard
          waiting={stats.waitingCount}
          serving={stats.servingCount}
          avgWait={stats.avgWait}
        />
        <PaymentOverviewCard
          total={totalCollected}
          channels={channels}
        />
        <StaffCard
          onDuty={stats.staffOnDuty}
          total={stats.staffTotal}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <LiveQueueCard queue={queuePreview} />
        <ActivityCard activity={recentActivity} />
      </div>
    </div>
  );
}

function StatCard({
  title,
  value,
  trend,
  trendUp = true,
  subtitle,
  icon,
  iconBg,
}: {
  title: string;
  value: string;
  trend?: string;
  trendUp?: boolean;
  subtitle?: string;
  icon: React.ReactNode;
  iconBg: string;
}) {
  return (
    <Card>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500">{title}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {subtitle && <p className="text-sm text-gray-500 mt-1">{subtitle}</p>}
        </div>
        <div className={`p-3 rounded-xl ${iconBg}`}>{icon}</div>
      </div>
      {trend && (
        <div className="mt-4 flex items-center gap-1">
          <TrendingUp className={cn('h-4 w-4', trendUp ? 'text-green-600' : 'text-red-600')} />
          <span className={cn('text-sm font-medium', trendUp ? 'text-green-600' : 'text-red-600')}>
            {trend}
          </span>
          <span className="text-sm text-gray-500">{t('dashboard.vsYesterday')}</span>
        </div>
      )}
    </Card>
  );
}

function QueueStatsCard({ waiting, serving, avgWait }: { waiting: number; serving: number; avgWait: number }) {
  return (
    <Card header={<div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Live Queue</h2><Link href="/queue" className="text-sm text-indigo-600 hover:underline">View queue →</Link></div>}>
      <div className="flex gap-4 mb-4">
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-yellow-500" />
          <span className="text-sm font-medium text-gray-700">{waiting} {t('status.waiting')}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className="h-2 w-2 rounded-full bg-green-500" />
          <span className="text-sm font-medium text-gray-700">{serving} {t('status.in_service')}</span>
        </div>
      </div>
      <div className="flex items-center gap-2 text-sm text-gray-500">
        <Clock className="h-4 w-4" />
        <span>{t('time.minutes', { n: avgWait })}</span>
      </div>
      <Link href="/queue" className="mt-4 block text-center text-indigo-600 hover:underline font-medium">
        {t('dashboard.viewQueue')} →
      </Link>
    </Card>
  );
}

function PaymentOverviewCard({ total, channels }: { total: number; channels: Record<string, number> }) {
  const CHANNELS = ['cash', 'bkash', 'nagad', 'card'];
  const colors = {
    cash: 'bg-green-500',
    bkash: 'bg-pink-500',
    nagad: 'bg-orange-500',
    card: 'bg-blue-500',
  };

  return (
    <Card header={<div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Payment Overview</h2><span className="text-xs text-gray-500">{t('dashboard.demoFigures')}</span></div>}>
      <div className="mb-4">
        <p className="text-3xl font-bold text-gray-900">{formatCurrency(total)}</p>
        <p className="text-sm text-gray-500">{t('dashboard.collected')}</p>
      </div>
      <div className="h-32 relative">
        <svg viewBox="0 0 100 100" className="w-full h-full">
          {CHANNELS.map((channel, i) => {
            const value = channels[channel] || 0;
            const percentage = total > 0 ? (value / total) * 100 : 0;
            const start = CHANNELS.slice(0, i).reduce((acc, ch) => acc + ((channels[ch] || 0) / total) * 100, 0);
            return (
              <circle
                key={channel}
                cx="50"
                cy="50"
                r="40"
                fill="none"
                stroke={colors[channel as keyof typeof colors]}
                strokeWidth="12"
                strokeDasharray={`${percentage} 100`}
                strokeDashoffset={`${-start}`}
                strokeLinecap="round"
                className="transition-all duration-1000"
              />
            );
          })}
        </svg>
      </div>
      <div className="grid grid-cols-4 gap-2 text-center">
        {CHANNELS.map(channel => (
          <div key={channel} className="p-2 rounded-lg bg-gray-50">
            <div className="w-2 h-2 rounded-full mx-auto mb-1" style={{ backgroundColor: colors[channel as keyof typeof colors] }} />
            <p className="text-xs font-medium capitalize text-gray-700">{channel}</p>
            <p className="text-xs text-gray-500">{formatCurrency(channels[channel] || 0)}</p>
          </div>
        ))}
      </div>
    </Card>
  );
}

function StaffCard({ onDuty, total }: { onDuty: number; total: number }) {
  return (
    <Card header={<h2 className="text-lg font-semibold">Staff on Duty</h2>}>
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-gray-600">{t('dashboard.staffOnDuty')}</span>
          <span className="text-2xl font-bold text-gray-900">{onDuty} / {total}</span>
        </div>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
          <div
            className="h-full bg-indigo-600 rounded-full transition-all duration-500"
            style={{ width: `${total > 0 ? (onDuty / total) * 100 : 0}%` }}
          />
        </div>
        <p className="text-sm text-gray-500 text-center">
          {t('dashboard.staffOff', { n: total - onDuty })}
        </p>
      </div>
    </Card>
  );
}

function LiveQueueCard({ queue }: { queue: QueueItem[] }) {
  return (
    <Card header={<div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Live Queue</h2><Link href="/queue" className="text-sm text-indigo-600 hover:underline">View queue →</Link></div>}>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 border-b border-gray-200">
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Client</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Service</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Barber</th>
              <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {queue.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-4 py-8 text-center text-gray-500">No clients in queue</td>
              </tr>
            ) : (
              queue.map((q, i) => (
                <tr key={q.id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-medium text-sm">
                        {t('common.anyBarber').charAt(0)}
                      </div>
                      <span className="font-medium">Client {q.customerId}</span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-gray-900">Service {q.serviceId}</td>
                  <td className="px-4 py-3 text-gray-900">{q.staffId ? `Staff ${q.staffId}` : t('common.anyBarber')}</td>
                  <td className="px-4 py-3">
                    <Badge variant={q.status === 'waiting' ? 'warning' : q.status === 'in_service' ? 'success' : 'gray'}>
                      {t('status.' + q.status)}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

function ActivityCard({ activity }: { activity: ActivityItem[] }) {
  return (
    <Card header={<div className="flex items-center justify-between"><h2 className="text-lg font-semibold">Recent Activity</h2><Link href="/reports" className="text-sm text-indigo-600 hover:underline">View reports →</Link></div>}>
      <div className="space-y-3">
        {activity.length === 0 ? (
          <p className="text-gray-500 text-center py-4">No recent activity</p>
        ) : (
          activity.map((a, i) => (
            <div key={i} className="flex items-start gap-3 p-3 rounded-lg hover:bg-gray-50">
              <div className="h-8 w-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-medium text-sm">
                {a.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-medium text-gray-900">{a.title}</p>
                <p className="text-sm text-gray-500">{a.detail}</p>
              </div>
              <span className="text-xs text-gray-400 whitespace-nowrap">{a.time}</span>
            </div>
          ))
        )}
      </div>
    </Card>
  );
}

function formatTimeAgo(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hr ago`;
  return formatDate(date.toISOString());
}