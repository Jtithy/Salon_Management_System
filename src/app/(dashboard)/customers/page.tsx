'use client';

import { useState, useEffect, useMemo } from 'react';
import { formatCurrency, formatNumber, formatDate, cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Table } from '@/components/ui/Table';
import { useApi, useMutation } from '@/hooks/useApi';
import { useToast } from '@/components/ui/Toast';
import { t, formatDate as i18nFormatDate } from '@/i18n';
import { Plus, Search, UserPlus } from 'lucide-react';
import { Column } from '@/components/ui/Table';

interface Customer {
  id: number;
  name: string;
  phone: string;
  visits: number;
  spend: number;
  lastTs: string | null;
}

export default function CustomersPage() {
  const { toasts, addToast } = useToast();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', phone: '' });

  const { data: customersData, refetch: refetchCustomers } = useApi<Customer[]>('/api/customers');
  const [customers, setCustomers] = useState<Customer[]>([]);

  useEffect(() => { if (customersData) setCustomers(customersData); }, [customersData]);

  const addCustomerMutation = useMutation<Customer, { name: string; phone: string }>('/api/customers', 'POST');

  const filteredCustomers = useMemo(() =>
    customers.filter(c => `${c.name} ${c.phone}`.toLowerCase().includes(search.toLowerCase())),
    [customers, search]
  );

  const customerColumns = useMemo<Column<Customer>[]>(() => [
    { key: 'customer', header: t('customers.colCustomer'), render: (row: Customer) => (
      <div className="flex items-center gap-3">
        <div className="h-10 w-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-medium">
          {row.name.charAt(0)}
        </div>
        <div>
          <p className="font-medium text-gray-900">{row.name}</p>
          <p className="text-sm text-gray-500">{row.phone}</p>
        </div>
      </div>
    ) },
    { key: 'visits', header: t('customers.colVisits'), render: (row: Customer) => formatNumber(row.visits) },
    { key: 'spend', header: t('customers.colSpend'), render: (row: Customer) => formatCurrency(row.spend) },
    { key: 'last', header: t('customers.colLast'), render: (row: Customer) => row.lastTs ? formatDate(row.lastTs) : t('customers.noVisits') },
  ], [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addCustomerMutation.mutate(formData);
      addToast(t('common.added'));
      setModalOpen(false);
      setFormData({ name: '', phone: '' });
      refetchCustomers();
    } catch (error) {
      if ((error as Error).message.includes('already exists')) {
        addToast(t('customers.errDuplicate'), 'error');
      } else {
        addToast((error as Error).message, 'error');
      }
    }
  };

  const handleAddClick = () => {
    setFormData({ name: '', phone: '' });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('customers.eyebrow')}</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{t('nav.customers')}</h1>
          <p className="text-gray-500 mt-1">{t('customers.subheading')}</p>
        </div>
        <Button onClick={handleAddClick}>
          <UserPlus className="h-4 w-4 mr-2" />
          {t('customers.add')}
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{t('customers.directory')}</h2>
            <p className="text-sm text-gray-500">{t('customers.directorySub')}</p>
          </div>
          <Input
            placeholder={t('customers.searchPh')}
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-64"
          />
        </div>

        <Table
          columns={customerColumns}
          data={filteredCustomers}
          keyExtractor={row => row.id.toString()}
          emptyMessage={t('customers.noMatch')}
        />
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={t('customers.add')} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label={t('common.name')} placeholder={t('customers.namePh')} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
          <Input label={t('common.phone')} type="tel" placeholder={t('common.phonePh')} value={formData.phone} onChange={e => setFormData({...formData, phone: e.target.value})} required />
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit">{t('common.save')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}