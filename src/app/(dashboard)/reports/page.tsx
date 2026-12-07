'use client';

import { useState, useEffect, useMemo } from 'react';
import { formatCurrency, formatNumber, formatDate, cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Table, Badge } from '@/components/ui/Table';
import { useApi } from '@/hooks/useApi';
import { useToast } from '@/components/ui/Toast';
import { t } from '@/i18n';
import { Download, Check, Square, AlertCircle, CheckCircle } from 'lucide-react';
import { Column } from '@/components/ui/Table';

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

interface Staff {
  id: number;
  name: string;
  role: string;
  commission: number;
  status: string;
}

const PAYMENT_CHANNELS = ['cash', 'bkash', 'nagad', 'card'];

export default function ReportsPage() {
  const { toasts, addToast } = useToast();
  const [checks, setChecks] = useState<Record<string, boolean>>({ check1: false, check2: false, check3: false, check4: false });
  const [dayClosed, setDayClosed] = useState(false);

  const { data: invoicesData } = useApi<any[]>('/api/invoices');
  const { data: staffData } = useApi<any[]>('/api/staff');
  const { data: customersData } = useApi<any[]>('/api/customers');

  const [invoices, setInvoices] = useState<any[]>([]);
  const [staff, setStaff] = useState<any[]>([]);

  useEffect(() => { if (invoicesData) setInvoices(invoicesData); }, [invoicesData]);
  useEffect(() => { if (staffData) setStaff(staffData); }, [staffData]);

  const revenue = invoices.reduce((sum, inv) => sum + (inv.paid || 0), 0);
  const channels = invoices.reduce((acc, inv) => {
    if (inv.method && inv.paid) {
      acc[inv.method] = (acc[inv.method] || 0) + inv.paid;
    }
    return acc;
  }, {} as Record<string, number>);
  const dues = invoices.filter(i => i.status === 'due' || i.status === 'partial');
  const duesTotal = dues.reduce((sum, i) => sum + (i.total - i.paid), 0);
  const clientsServed = invoices.length;

  const commissionColumns = useMemo<Column<any>[]>(() => [
    { key: 'member', header: t('staff.colMember'), render: (row: any) => row.name },
    { key: 'rate', header: t('staff.colRate'), render: (row: any) => `${row.commission}%` },
    { key: 'earnings', header: t('staff.colEarnings'), render: (row: any) => <strong>৳0</strong> },
  ], [t]);

  const handleCheckChange = (check: string, value: boolean) => {
    setChecks(prev => ({ ...prev, [check]: value }));
  };

  const handleCloseDay = () => {
    if (Object.values(checks).every(v => v)) {
      setDayClosed(true);
      addToast(t('reports.toastClosed'));
    }
  };

  const handleExport = () => {
    const ch = channels;
    const lines = [
      t('export.title'),
      `${t('export.generated')}: ${new Date().toLocaleString()}`,
      `${t('export.salon')}: GD-03 Salon`,
      '',
      `${t('reports.totalSales')}: ${formatCurrency(revenue)}`,
      ...PAYMENT_CHANNELS.map(c => `  - ${t('pay.' + c)}: ${formatCurrency(ch[c] || 0)}`),
      `${t('dashboard.clients')}: ${invoices.length}`,
      `${t('reports.outstanding')}: ${formatCurrency(duesTotal)} (${t('dashboard.invoicesCount', { n: dues.length })})`,
      '',
      t('export.note'),
    ];
    const blob = new Blob(["\uFEFF" + lines.join("\r\n")], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'gd03-aajker-hisab.txt';
    a.click();
    URL.revokeObjectURL(url);
    addToast(t('reports.toastExported'));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('reports.eyebrow')}</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{t('nav.reports')}</h1>
          <p className="text-gray-500 mt-1">{t('reports.subheading')}</p>
        </div>
        <Button onClick={handleExport}>
          <Download className="h-4 w-4 mr-2" />
          {t('reports.export')}
        </Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-500">{t('reports.totalSales')}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{formatCurrency(revenue)}</p>
          <p className="text-sm text-gray-500">{t('reports.collectionSummary')}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-500">{t('reports.cashExpected')}</p>
          <p className="text-3xl font-bold text-gray-900 mt-1">{formatCurrency(channels.cash || 0)}</p>
          <p className="text-sm text-gray-500">{t('reports.verifyCash')}</p>
        </div>
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <p className="text-sm font-medium text-gray-500">{t('reports.outstanding')}</p>
          <p className="text-3xl font-bold text-red-600 mt-1">{formatCurrency(duesTotal)}</p>
          <p className="text-sm text-gray-500">{t('reports.acrossInvoices')}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{t('reports.reconciliation')}</h2>
            <p className="text-sm text-gray-500">{t('reports.reconciliationSub')}</p>
          </div>
        </div>
        <div className="p-4 space-y-2">
          {PAYMENT_CHANNELS.map(c => (
            <div key={c} className="flex items-center justify-between p-2 rounded-lg bg-gray-50">
              <div className="flex items-center gap-2">
                <div className={cn('h-3 w-3 rounded', {
                  'bg-green-500': c === 'cash',
                  'bg-pink-500': c === 'bkash',
                  'bg-orange-500': c === 'nagad',
                  'bg-blue-500': c === 'card',
                })} />
                <span className="font-medium capitalize">{t('pay.' + c)}</span>
              </div>
              <div className="flex items-center gap-2">
                <strong>{formatCurrency(channels[c] || 0)}</strong>
                <span className="px-2 py-0.5 text-xs rounded bg-gray-200 text-gray-700">{t('reports.tag.' + c)}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{t('reports.checklistTitle')}</h2>
            <p className="text-sm text-gray-500">{t('reports.checklistSub')}</p>
          </div>
        </div>
        <div className="p-4 space-y-3">
          {['check1', 'check2', 'check3', 'check4'].map(key => (
            <label key={key} className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={checks[key]}
                onChange={e => handleCheckChange(key, e.target.checked)}
                disabled={dayClosed}
                className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
              />
              <span className="text-sm text-gray-700">{t('reports.' + key)}</span>
            </label>
          ))}
        </div>
        <div className="px-4 pb-4">
          <Button
            className="w-full"
            onClick={handleCloseDay}
            disabled={dayClosed || !Object.values(checks).every(v => v)}
          >
            {dayClosed ? t('reports.dayClosed') : t('reports.closeDay')}
          </Button>
        </div>
        {dayClosed && (
          <div className="px-4 pb-4 text-center text-green-600 text-sm">
            <CheckCircle className="h-4 w-4 inline mr-1" /> {t('reports.dayClosed')}
          </div>
        )}
        <p className="px-4 pb-4 text-center text-xs text-gray-500">{t('reports.noSms')}</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{t('reports.commissionToday')}</h2>
            <p className="text-sm text-gray-500">{t('reports.commissionSub')}</p>
          </div>
        </div>
        <Table
          columns={commissionColumns}
          data={staff}
          keyExtractor={row => row.id.toString()}
          emptyMessage={'No staff'}
        />
      </div>
    </div>
  );
}