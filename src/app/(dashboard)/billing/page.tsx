'use client';

import { useState, useEffect, useMemo } from 'react';
import { formatCurrency, formatNumber, cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Table, Badge } from '@/components/ui/Table';
import { useApi, useMutation } from '@/hooks/useApi';
import { useToast } from '@/components/ui/Toast';
import { t, formatDate } from '@/i18n';
import { Plus, Search, DollarSign, CreditCard, X, Trash2, ChevronDown } from 'lucide-react';
import { Column } from '@/components/ui/Table';

interface Service {
  id: number;
  name: string;
  category: string;
  duration: number;
  price: number;
  status: string;
  icon?: string;
}

interface Customer {
  id: number;
  name: string;
  phone: string;
  visits: number;
  spend: number;
  lastTs: string | null;
}

interface Staff {
  id: number;
  name: string;
  role: string;
  commission: number;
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

const PAYMENT_METHODS = [
  { value: 'cash', label: 'Cash' },
  { value: 'bkash', label: 'bKash' },
  { value: 'nagad', label: 'Nagad' },
  { value: 'card', label: 'Card' },
];

export default function BillingPage() {
  const { toasts, addToast } = useToast();
  const [search, setSearch] = useState('');
  const [selectedServices, setSelectedServices] = useState<number[]>([]);
  const [discount, setDiscount] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState('cash');
  const [amountPaid, setAmountPaid] = useState('');
  const [customerInput, setCustomerInput] = useState('');
  const [selectedStaff, setSelectedStaff] = useState('');
  const [duesOpen, setDuesOpen] = useState(false);
  const [duesSearch, setDuesSearch] = useState('');
  const [duesMethod, setDuesMethod] = useState('cash');

  const { data: servicesData } = useApi<any[]>('/api/services');
  const { data: customersData } = useApi<any[]>('/api/customers');
  const { data: staffData } = useApi<any[]>('/api/staff');
  const { data: invoicesData, refetch: refetchInvoices } = useApi<any[]>('/api/invoices');
  const { refetch: refetchCustomers } = useApi<any[]>('/api/customers');

  const createInvoiceMutation = useMutation<any, any>('/api/invoices', 'POST');
  const createInvoiceItemMutation = useMutation<any, any>('/api/invoice-items', 'POST');

  const [invoices, setInvoices] = useState<any[]>([]);
  const [duesInvoices, setDuesInvoices] = useState<any[]>([]);

  useEffect(() => { if (invoicesData) { setInvoices(invoicesData); setDuesInvoices(invoicesData.filter(i => i.status === 'due' || i.status === 'partial')); } }, [invoicesData]);

  const subtotal = useMemo(() => selectedServices.reduce((sum, id) => {
    const s = servicesData?.find(s => s.id === id);
    return sum + (s?.price || 0);
  }, 0), [selectedServices, servicesData]);

  const disc = useMemo(() => Math.min(Math.max(0, discount), subtotal), [discount, subtotal]);
  const total = useMemo(() => subtotal - disc, [subtotal, disc]);
  const paidNow = useMemo(() => amountPaid ? Math.min(Math.max(0, parseFloat(amountPaid)), total) : 0, [amountPaid, total]);
  const due = useMemo(() => total - paidNow, [total, paidNow]);

  const filteredServices = useMemo(() => servicesData?.filter(s =>
    s.status === 'active' && `${s.name} ${s.category}`.toLowerCase().includes(search.toLowerCase())
  ) || [], [servicesData, search]);

  const onDutyStaff = staffData?.filter(s => s.status === 'active') || [];

  const invoiceColumns = useMemo<Column<any>[]>(() => [
    { key: 'invoice', header: t('billing.colInvoice'), render: row => `#${formatNumber(row.id)}` },
    { key: 'customer', header: t('billing.colCustomer'), render: row => `Customer ${row.customerId}` },
    { key: 'total', header: t('billing.colTotal'), render: row => formatCurrency(row.total) },
    { key: 'paid', header: t('billing.colPaid'), render: row => (
      <div>
        <span className="font-medium">{formatCurrency(row.paid)}</span>
        <span className="ml-2 text-xs text-gray-500">· {t('pay.' + row.method)}</span>
      </div>
    ) },
    { key: 'due', header: t('billing.colDue'), render: row => formatCurrency(row.total - row.paid) },
    { key: 'status', header: t('billing.colStatus'), render: row => (
      <Badge variant={row.status === 'paid' ? 'success' : row.status === 'partial' ? 'warning' : row.status === 'due' ? 'danger' : 'gray'}>
        {t('status.' + row.status)}
      </Badge>
    ) },
  ], [t]);

  const dueColumns = useMemo<Column<any>[]>(() => [
    { key: 'invoice', header: t('billing.colInvoice'), render: row => `#${formatNumber(row.id)}` },
    { key: 'customer', header: t('billing.colCustomer'), render: row => `Customer ${row.customerId} · ${row.phone || ''}` },
    { key: 'due', header: t('billing.colDue'), render: row => <strong>{formatCurrency(row.total - row.paid)}</strong> },
    { key: 'collect', header: t('billing.collect'), render: row => (
      <div className="flex items-center gap-2">
        <Input type="number" min="1" max={row.total - row.paid} value={row.total - row.paid} className="w-24" />
        <Button size="sm" onClick={() => handleCollectDue(row.id, row.total - row.paid)}>{t('billing.collect')}</Button>
      </div>
    ) },
  ], [t]);

  const handleComplete = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedServices.length) return addToast(t('billing.errNoItems'), 'error');
    if (!customerInput.trim()) return addToast(t('billing.errNoCustomer'), 'error');

    const phone = customerInput.match(/01\d{9}/)?.[0] || '';
    const nameOnly = customerInput.replace(phone, '').trim();

    try {
      const invoice = await createInvoiceMutation.mutate({
        invoiceNumber: `INV-${Date.now()}`,
        customerId: null,
        staffId: selectedStaff ? parseInt(selectedStaff) : null,
        subtotal,
        discount: disc,
        total,
        paidAmount: paidNow,
        paymentMethod,
        status: paidNow >= total ? 'paid' : 'partial',
      });
      const inv = invoice.data;

      for (const sid of selectedServices) {
        const s = servicesData?.find(s => s.id === sid);
        if (s) {
          await createInvoiceItemMutation.mutate({
            invoiceId: inv.id,
            serviceId: s.id,
            itemName: s.name,
            quantity: 1,
            unitPrice: s.price,
            lineTotal: s.price,
          });
        }
      }

      addToast(paidNow >= total ? t('billing.toastPaid', { id: { ref: inv.id } }) : t('billing.toastDone', { id: { ref: inv.id }, due: formatCurrency(due) }));
      setSelectedServices([]);
      setDiscount(0);
      setAmountPaid('');
      setCustomerInput('');
      setSelectedStaff('');
      refetchInvoices();
      refetchCustomers();
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleCollectDue = async (id: number, amount: number) => {
    try {
      const inv = invoices.find(i => i.id === id);
      if (!inv) return;

      const res = await fetch(`/api/invoices/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ paidAmount: inv.paid + amount, status: (inv.total - inv.paid - amount <= 0) ? 'paid' : 'partial', method: duesMethod }),
      });
      if (!res.ok) throw new Error('Failed to collect due');
      addToast(t('billing.toastCollected', { amount: formatCurrency(amount) }));
      setDuesSearch('');
      refetchInvoices();
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('billing.eyebrow')}</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{t('nav.billing')}</h1>
          <p className="text-gray-500 mt-1">{t('billing.subheading')}</p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={() => setDuesOpen(true)}>
            <DollarSign className="h-4 w-4 mr-2" />
            {t('billing.dueLookup')}
            <kbd className="ml-2 px-1.5 py-0.5 bg-gray-100 rounded text-xs">F3</kbd>
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">{t('billing.chooseServices')}</h2>
                <p className="text-sm text-gray-500">{t('billing.tapToAdd')}</p>
              </div>
              <Input placeholder={t('billing.searchServices')} value={search} onChange={e => setSearch(e.target.value)} className="w-64" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4">
              {filteredServices?.map(s => (
                <button
                  key={s.id}
                  onClick={() => setSelectedServices(prev => prev.includes(s.id) ? prev.filter(id => id !== s.id) : [...prev, s.id])}
                  className={cn(
                    'p-4 border-2 rounded-xl text-left transition-all',
                    selectedServices.includes(s.id)
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-gray-200 hover:border-indigo-300'
                  )}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-2xl">{s.icon || '✂️'}</span>
                    <Badge variant="info">{t('time.minutes', { n: s.duration })}</Badge>
                  </div>
                  <p className="font-medium text-gray-900">{s.name}</p>
                  <p className="text-sm text-gray-500">{s.category}</p>
                  <p className="text-lg font-bold text-indigo-600 mt-1">{formatCurrency(s.price)}</p>
                </button>
              ))}
              {filteredServices?.length === 0 && (
                <p className="col-span-full text-center text-gray-500 py-8">{t('billing.noServices')}</p>
              )}
            </div>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">{t('billing.currentBill')}</h2>
                <p className="text-sm text-gray-500">{t('billing.invoicePreview')}</p>
              </div>
              <Button variant="ghost" size="sm" onClick={() => { setSelectedServices([]); setDiscount(0); setAmountPaid(''); setCustomerInput(''); setSelectedStaff(''); addToast(t('billing.toastCleared')); }}>
                <Trash2 className="h-4 w-4 mr-1" />
                {t('billing.clearAll')}
              </Button>
            </div>

            <div className="p-4 space-y-4 border-b border-gray-200">
              <Input label={t('billing.customerLabel')} placeholder={t('billing.customerPh')} value={customerInput} onChange={e => setCustomerInput(e.target.value)} list="customerList" />
              <datalist id="customerList">
                {customersData?.map(c => <option key={c.id} value={`${c.name} ${c.phone}`} />)}
              </datalist>

              <Select label={t('billing.stylistLabel')} options={[{ value: '', label: t('common.anyBarber') }, ...onDutyStaff.map(s => ({ value: s.id.toString(), label: s.name }))]} value={selectedStaff} onChange={e => setSelectedStaff(e.target.value)} />
            </div>

            <div className="p-4 space-y-3 border-b border-gray-200">
              {selectedServices.map((id, i) => {
                const s = servicesData?.find(sv => sv.id === id);
                return s ? (
                  <div key={s.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{s.icon || '✂️'}</span>
                      <div>
                        <p className="font-medium text-gray-900">{s.name}</p>
                        <p className="text-sm text-gray-500">{t('time.minutes', { n: s.duration })}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <strong>{formatCurrency(s.price)}</strong>
                      <button onClick={() => setSelectedServices(prev => prev.filter(x => x !== id))} className="p-1 rounded text-gray-400 hover:text-red-600 hover:bg-red-50">
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ) : null;
              })}
              {selectedServices.length === 0 && (
                <div className="text-center py-8 text-gray-500">{t('billing.empty')}</div>
              )}
            </div>

            <div className="p-4 space-y-3 border-b border-gray-200">
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">{t('billing.discountShort')}</span>
                <Input type="number" min="0" max={subtotal} value={discount} onChange={e => setDiscount(Math.min(Math.max(0, parseFloat(e.target.value) || 0), subtotal))} className="w-32" />
              </div>
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-500">{t('billing.subtotal')}</span>
                <span className="font-medium">{formatCurrency(subtotal)}</span>
              </div>
              <div className="flex items-center justify-between text-red-600">
                <span className="text-sm">{t('billing.discountShort')}</span>
                <span className="font-medium">− {formatCurrency(disc)}</span>
              </div>
              <div className="flex items-center justify-between text-lg font-bold border-t border-gray-200 pt-3">
                <span>{t('billing.total')}</span>
                <span>{formatCurrency(total)}</span>
              </div>
            </div>

            <div className="p-4 space-y-4">
              <label className="text-sm font-medium text-gray-700">{t('billing.paymentMethod')}</label>
              <div className="flex gap-2 flex-wrap">
                {PAYMENT_METHODS.map(m => (
                  <button
                    key={m.value}
                    onClick={() => setPaymentMethod(m.value)}
                    className={cn(
                      'px-4 py-2 rounded-lg border-2 font-medium transition-colors',
                      paymentMethod === m.value
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700'
                        : 'border-gray-200 hover:border-indigo-300'
                    )}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              <Input label={t('billing.received')} type="number" min="0" max={total} step="0.01" value={amountPaid} onChange={e => setAmountPaid(e.target.value)} />

              <div className="flex items-center justify-between bg-gray-50 p-3 rounded-lg">
                <span className="text-sm text-gray-500">{t('billing.remainingDue')}</span>
                <strong className="text-xl text-red-600">{formatCurrency(due)}</strong>
              </div>

              <Button className="w-full" size="lg" onClick={handleComplete} disabled={!selectedServices.length || !customerInput.trim()}>
                <DollarSign className="h-5 w-5 mr-2" />
                {t('billing.complete')}
                <span className="ml-2">⌨️ <kbd className="px-1.5 py-0.5 bg-gray-100 rounded text-xs">F2</kbd></span>
              </Button>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="p-4 border-b border-gray-200 flex items-center justify-between">
              <div>
                <h2 className="text-lg font-semibold">{t('billing.invoices')}</h2>
                <p className="text-sm text-gray-500">{t('billing.invoicesSub')}</p>
              </div>
            </div>
            <Table
              columns={invoiceColumns}
              data={invoices}
              keyExtractor={row => row.id.toString()}
              emptyMessage={t('billing.noInvoices')}
            />
          </div>
        </div>
      </div>

      <Modal isOpen={duesOpen} onClose={() => setDuesOpen(false)} title={t('billing.dueTitle')} size="lg">
        <div className="space-y-4">
          <div className="flex gap-2">
            <Input placeholder={t('billing.dueSearchPh')} value={duesSearch} onChange={e => setDuesSearch(e.target.value)} className="flex-1" />
            <Select options={PAYMENT_METHODS} value={duesMethod} onChange={e => setDuesMethod(e.target.value)} className="w-40" />
          </div>
          <Table
            columns={dueColumns}
            data={invoices.filter(i => (i.status === 'due' || i.status === 'partial') && `${i.id} ${i.customerId}`.toLowerCase().includes(duesSearch.toLowerCase()))}
            keyExtractor={row => row.id.toString()}
            emptyMessage={t('billing.noDues')}
          />
        </div>
        <div className="flex justify-end">
          <Button variant="secondary" onClick={() => setDuesOpen(false)}>{t('common.close')}</Button>
        </div>
      </Modal>
    </div>
  );
}