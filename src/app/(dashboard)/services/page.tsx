'use client';

import { useState, useEffect, useMemo } from 'react';
import { formatCurrency, formatNumber, cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Table } from '@/components/ui/Table';
import { useApi, useMutation } from '@/hooks/useApi';
import { useToast } from '@/components/ui/Toast';
import { t, formatDate } from '@/i18n';
import { Plus, Search, DollarSign, Clock, Edit } from 'lucide-react';
import { Column } from '@/components/ui/Table';

interface Service {
  id: number;
  name: string;
  category: string;
  duration: number;
  price: number;
  status: string;
}

export default function ServicesPage() {
  const { toasts, addToast } = useToast();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState({ name: '', category: '', duration: 30, price: 500 });

  const { data: servicesData, refetch: refetchServices } = useApi<Service[]>('/api/services');
  const [services, setServices] = useState<Service[]>([]);

  useEffect(() => { if (servicesData) setServices(servicesData); }, [servicesData]);

  const saveServiceMutation = useMutation<Service, { name: string; category: string; duration: number; price: number }>('/api/services', 'POST');
  const updateServiceMutation = useMutation<Service, { name: string; category: string; duration: number; price: number }>('/api/services', 'PUT');

  const filteredServices = useMemo(() =>
    services.filter(s => `${s.name} ${s.category}`.toLowerCase().includes(search.toLowerCase())),
    [services, search]
  );

  const serviceColumns = useMemo<Column<Service>[]>(() => [
    { key: 'service', header: t('services.colService'), render: (row: Service) => (
      <div>
        <p className="font-medium text-gray-900">{row.name}</p>
        <p className="text-sm text-gray-500">{row.category}</p>
      </div>
    ) },
    { key: 'category', header: t('services.colCategory'), render: (row: Service) => row.category },
    { key: 'duration', header: t('services.colDuration'), render: (row: Service) => (
      <div className="flex items-center gap-1">
        <Clock className="h-4 w-4 text-gray-400" />
        <span>{t('time.minutes', { n: row.duration })}</span>
      </div>
    ) },
    { key: 'price', header: t('services.colPrice'), render: (row: Service) => (
      <div className="flex items-center gap-1">
        <DollarSign className="h-4 w-4 text-gray-400" />
        <strong>{formatCurrency(row.price)}</strong>
      </div>
    ) },
    { key: 'actions', header: t('common.actions'), render: (row: Service) => (
      <button onClick={() => handleEdit(row)} className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition-colors" title={t('services.editPrice')}>
        <Edit className="h-4 w-4" />
      </button>
    ) },
  ], [t]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await fetch(`/api/services/${editingId}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });
      } else {
        await saveServiceMutation.mutate(formData);
      }
      addToast(editingId ? t('services.toastPrice') : t('common.added'));
      setModalOpen(false);
      setEditingId(null);
      setFormData({ name: '', category: '', duration: 30, price: 500 });
      refetchServices();
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleEdit = (service: Service) => {
    setEditingId(service.id);
    setFormData({
      name: service.name,
      category: service.category,
      duration: service.duration,
      price: service.price,
    });
    setModalOpen(true);
  };

  const handleAddClick = () => {
    setEditingId(null);
    setFormData({ name: '', category: '', duration: 30, price: 500 });
    setModalOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('services.eyebrow')}</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{t('nav.services')}</h1>
          <p className="text-gray-500 mt-1">{t('services.subheading')}</p>
        </div>
        <Button onClick={handleAddClick}>
          <Plus className="h-4 w-4 mr-2" />
          {t('services.add')}
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{t('services.menu')}</h2>
            <p className="text-sm text-gray-500">{t('services.menuSub')}</p>
          </div>
          <Input placeholder={t('billing.searchServices')} value={search} onChange={e => setSearch(e.target.value)} className="w-64" />
        </div>

        <Table
          columns={serviceColumns}
          data={filteredServices}
          keyExtractor={row => row.id.toString()}
          emptyMessage={t('services.noMatch')}
        />
      </div>

      <Modal isOpen={!!modalOpen} onClose={() => { setModalOpen(false); setEditingId(null); setFormData({ name: '', category: '', duration: 30, price: 500 }); }} title={editingId ? t('services.editTitle', { name: formData.name }) : t('services.add')} size="md">
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input label={t('services.fName')} placeholder={t('services.fNamePh')} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
          <Input label={t('services.colCategory')} placeholder={t('services.fCategoryPh')} value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} required />
          <Input label={t('services.fDuration')} type="number" min="1" max="1440" value={formData.duration} onChange={e => setFormData({...formData, duration: parseInt(e.target.value) || 30})} required />
          <Input label={t('services.fPrice')} type="number" min="0" step="0.01" value={formData.price} onChange={e => setFormData({...formData, price: parseFloat(e.target.value) || 500})} required />
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={() => { setModalOpen(false); setEditingId(null); setFormData({ name: '', category: '', duration: 30, price: 500 }); }}>{t('common.cancel')}</Button>
            <Button type="submit">{editingId ? t('common.save') : t('common.added')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}