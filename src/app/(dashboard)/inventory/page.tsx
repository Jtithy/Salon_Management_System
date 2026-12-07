'use client';

import { useState, useEffect, useMemo } from 'react';
import { formatCurrency, formatNumber, cn } from '@/utils';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Table, Badge } from '@/components/ui/Table';
import { useApi, useMutation } from '@/hooks/useApi';
import { useToast } from '@/components/ui/Toast';
import { t, formatDate } from '@/i18n';
import { Plus, Search, Package, ArrowUp, AlertTriangle } from 'lucide-react';
import { Column } from '@/components/ui/Table';

interface InventoryItem {
  id: number;
  name: string;
  sku: string | null;
  quantity: number;
  unit: string;
  minimum: number;
  cost_price: number;
  category: string;
  updated_at: string;
}

export default function InventoryPage() {
  const { toasts, addToast } = useToast();
  const [modalOpen, setModalOpen] = useState(false);
  const [restockOpen, setRestockOpen] = useState(false);
  const [formData, setFormData] = useState({ name: '', category: '', stock: 10, minimum: 5 });
  const [restockData, setRestockData] = useState({ id: 0, qty: 10, name: '' });

  const { data: inventoryData, refetch: refetchInventory } = useApi<InventoryItem[]>('/api/inventory');
  const [inventory, setInventory] = useState<InventoryItem[]>([]);

  useEffect(() => { if (inventoryData) setInventory(inventoryData); }, [inventoryData]);

  const addInventoryMutation = useMutation<InventoryItem, { name: string; category: string; stock: number; minimum: number }>('/api/inventory', 'POST');

  const inventoryColumns = useMemo<Column<InventoryItem>[]>(() => [
    { key: 'product', header: t('inventory.colProduct'), render: (row: InventoryItem) => (
      <div>
        <p className="font-medium text-gray-900">{row.name}</p>
        <p className="text-sm text-gray-500">{row.sku || '—'}</p>
      </div>
    ) },
    { key: 'category', header: t('inventory.colCategory'), render: (row: InventoryItem) => row.category || '—' },
    { key: 'stock', header: t('inventory.colStock'), render: (row: InventoryItem) => (
      <div className="flex items-center gap-2">
        <span className={cn('font-medium', row.quantity < row.minimum ? 'text-red-600' : 'text-gray-900')}>
          {formatNumber(row.quantity)}
        </span>
        <span className="text-sm text-gray-500">{row.unit}</span>
      </div>
    ) },
    { key: 'minimum', header: t('inventory.colMin'), render: (row: InventoryItem) => formatNumber(row.minimum) },
    { key: 'status', header: t('inventory.colStatus'), render: (row: InventoryItem) => (
      <Badge variant={row.quantity < row.minimum ? 'danger' : 'success'}>
        {t(row.quantity < row.minimum ? 'status.low' : 'status.instock')}
      </Badge>
    ) },
    { key: 'actions', header: t('common.actions'), render: (row: InventoryItem) => (
      <button onClick={() => handleRestock(row)} className="p-1.5 rounded-lg text-indigo-600 hover:bg-indigo-50 transition-colors" title={t('inventory.restock')}>
        <ArrowUp className="h-4 w-4" />
      </button>
    ) },
  ], [t]);

  const handleAddSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await addInventoryMutation.mutate(formData);
      addToast(t('common.added'));
      setModalOpen(false);
      setFormData({ name: '', category: '', stock: 10, minimum: 5 });
      refetchInventory();
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleRestockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/inventory/${restockData.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: restockData.qty }),
      });
      if (!res.ok) throw new Error('Failed to restock');
      addToast(t('inventory.toastRestocked'));
      setRestockOpen(false);
      refetchInventory();
    } catch (error) {
      addToast((error as Error).message, 'error');
    }
  };

  const handleRestock = (item: any) => {
    setRestockData({ id: item.id, qty: 10, name: item.name });
    setRestockOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">{t('inventory.eyebrow')}</p>
          <h1 className="text-2xl font-bold text-gray-900 mt-1">{t('nav.inventory')}</h1>
          <p className="text-gray-500 mt-1">{t('inventory.subheading')}</p>
        </div>
        <Button onClick={() => setModalOpen(true)}>
          <Plus className="h-4 w-4 mr-2" />
          {t('inventory.add')}
        </Button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold">{t('inventory.stock')}</h2>
            <p className="text-sm text-gray-500">{t('inventory.stockSub')}</p>
          </div>
        </div>

        <Table
          columns={inventoryColumns}
          data={inventory}
          keyExtractor={row => row.id.toString()}
          emptyMessage={'No products'}
        />
      </div>

      <Modal isOpen={modalOpen} onClose={() => setModalOpen(false)} title={t('inventory.add')} size="md">
        <form onSubmit={e => { e.preventDefault(); }} className="space-y-4">
          <Input label={t('inventory.colProduct')} placeholder={t('inventory.namePh')} value={formData.name} onChange={e => setFormData({...formData, name: e.target.value})} required />
          <Input label={t('inventory.colCategory')} placeholder={t('inventory.catPh')} value={formData.category} onChange={e => setFormData({...formData, category: e.target.value})} required />
          <Input label={t('inventory.fStock')} type="number" min="0" value={formData.stock} onChange={e => setFormData({...formData, stock: parseInt(e.target.value) || 10})} required />
          <Input label={t('inventory.fMin')} type="number" min="0" value={formData.minimum} onChange={e => setFormData({...formData, minimum: parseInt(e.target.value) || 5})} required />
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={() => setModalOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit" onClick={() => { setModalOpen(false); }}>{t('common.save')}</Button>
          </div>
        </form>
      </Modal>

      <Modal isOpen={restockOpen} onClose={() => setRestockOpen(false)} title={t('inventory.restockTitle', { name: restockData.name })} size="sm">
        <form onSubmit={e => { e.preventDefault(); }} className="space-y-4">
          <Input label={t('inventory.fQty')} type="number" min="1" value={restockData.qty} onChange={e => setRestockData({...restockData, qty: parseInt(e.target.value) || 10})} required />
          <div className="flex justify-end gap-2 pt-4">
            <Button type="button" variant="secondary" onClick={() => setRestockOpen(false)}>{t('common.cancel')}</Button>
            <Button type="submit" onClick={() => { setRestockOpen(false); }}>{t('inventory.restock')}</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}